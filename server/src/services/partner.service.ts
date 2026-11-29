import { MongoServerError, ObjectId } from "mongodb";
import { collections } from "../config/db.js";
import type { AuthUser, PartnerRequestDoc, ScholarProfileDoc, UserDoc } from "../types/index.js";
import { conflict, forbidden, notFound } from "../utils/http.js";
import { idString, toObjectId } from "../utils/ids.js";
import { serializeProfile, serializeUser, type SerializedProfile } from "../utils/serialize.js";
import { recordActivity } from "./activity.service.js";
import { notify } from "./notification.service.js";

export interface PartnerUserView {
  id: string;
  name: string;
  image: string | null;
  email?: string;
  profile: SerializedProfile | null;
}

export interface PartnerRequestView {
  id: string;
  message: string;
  status: PartnerRequestDoc["status"];
  direction: "incoming" | "outgoing";
  createdAt: string;
  respondedAt: string | null;
  otherUser: PartnerUserView | null;
}

type RequestWithId = PartnerRequestDoc & { _id: ObjectId };

interface Related {
  userMap: Map<string, UserDoc>;
  profileMap: Map<string, ScholarProfileDoc>;
}

async function loadRelated(ids: ObjectId[]): Promise<Related> {
  const unique = [...new Map(ids.map((id) => [idString(id), id])).values()];
  const [users, profiles] = await Promise.all([
    collections.users.find({ _id: { $in: unique } }).toArray(),
    collections.scholarProfiles.find({ userId: { $in: unique } }).toArray(),
  ]);
  const userMap = new Map<string, UserDoc>(
    users.map((user) => [idString(user._id), user]),
  );
  const profileMap = new Map<string, ScholarProfileDoc>(
    profiles.map((profile) => [idString(profile.userId), profile]),
  );
  return { userMap, profileMap };
}

function serializePartnerUser(
  userId: ObjectId,
  related: Related,
  includeEmail: boolean,
): PartnerUserView | null {
  const key = idString(userId);
  const user = related.userMap.get(key);
  if (!user) return null;
  const base = serializeUser(user, { includeEmail });
  if (!base) return null;
  return {
    id: base.id,
    name: base.name,
    image: base.image,
    ...(base.email ? { email: base.email } : {}),
    profile: serializeProfile(related.profileMap.get(key) ?? null),
  };
}

async function hydrate(requests: RequestWithId[], viewerId: ObjectId): Promise<PartnerRequestView[]> {
  const otherIds = requests.map((request) =>
    request.fromUserId.equals(viewerId) ? request.toUserId : request.fromUserId,
  );
  const related = await loadRelated(otherIds);

  return requests.map((request) => {
    const isIncoming = request.toUserId.equals(viewerId);
    const otherId = isIncoming ? request.fromUserId : request.toUserId;
    return {
      id: idString(request._id),
      message: request.message,
      status: request.status,
      direction: isIncoming ? "incoming" : "outgoing",
      createdAt: request.createdAt.toISOString(),
      respondedAt: request.respondedAt ? request.respondedAt.toISOString() : null,
      otherUser: serializePartnerUser(otherId, related, true),
    };
  });
}

export async function arePartners(a: ObjectId, b: ObjectId): Promise<boolean> {
  const found = await collections.partnerRequests.findOne(
    {
      status: "accepted",
      $or: [
        { fromUserId: a, toUserId: b },
        { fromUserId: b, toUserId: a },
      ],
    },
    { projection: { _id: 1 } },
  );
  return Boolean(found);
}

export interface RelationshipState {
  isPartner: boolean;
  outgoingPendingId: string | null;
  incomingPendingId: string | null;
}

export async function getRelationship(
  viewerId: ObjectId,
  otherId: ObjectId,
): Promise<RelationshipState> {
  const docs = await collections.partnerRequests
    .find(
      {
        $or: [
          { fromUserId: viewerId, toUserId: otherId },
          { fromUserId: otherId, toUserId: viewerId },
        ],
      },
      { projection: { fromUserId: 1, status: 1 } },
    )
    .toArray();

  let isPartner = false;
  let outgoingPendingId: string | null = null;
  let incomingPendingId: string | null = null;

  for (const doc of docs) {
    if (doc.status === "accepted") isPartner = true;
    if (doc.status === "pending") {
      if (idString(doc.fromUserId) === idString(viewerId)) {
        outgoingPendingId = idString(doc._id);
      } else {
        incomingPendingId = idString(doc._id);
      }
    }
  }
  return { isPartner, outgoingPendingId, incomingPendingId };
}

export async function sendPartnerRequest(
  user: AuthUser,
  input: { toUserId: string; message?: string },
): Promise<PartnerRequestView> {
  const fromUserId = new ObjectId(user.id);
  const toUserId = toObjectId(input.toUserId, "scholar id");

  if (fromUserId.equals(toUserId)) {
    throw conflict("You cannot send a study partner request to yourself.");
  }

  const target = await collections.users.findOne({ _id: toUserId });
  if (!target || target.role !== "scholar") throw notFound("That scholar could not be found.");
  if (target.status === "suspended") throw conflict("That scholar's account is not active.");

  if (await arePartners(fromUserId, toUserId)) {
    throw conflict("You are already study partners.");
  }

  const existing = await collections.partnerRequests.findOne({
    status: "pending",
    $or: [
      { fromUserId, toUserId },
      { fromUserId: toUserId, toUserId: fromUserId },
    ],
  });
  if (existing) {
    throw conflict(
      existing.fromUserId.equals(fromUserId)
        ? "You already have a pending request with this scholar."
        : "This scholar has already sent you a request. Check your incoming requests.",
    );
  }

  const now = new Date();
  let insertedId: ObjectId;
  try {
    const result = await collections.partnerRequests.insertOne({
      fromUserId,
      toUserId,
      message: input.message ?? "",
      status: "pending",
      respondedAt: null,
      createdAt: now,
      updatedAt: now,
    });
    insertedId = result.insertedId;
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw conflict("A pending request already exists with this scholar.");
    }
    throw error;
  }

  await notify({
    userId: toUserId,
    type: "partner_request",
    title: "New study partner request",
    message: `${user.name} would like to study with you.`,
    link: "/dashboard/scholar/requests",
  });
  await recordActivity(
    fromUserId,
    "partner_request_sent",
    `Sent a study partner request to ${target.name}.`,
  );

  const created = await collections.partnerRequests.findOne({ _id: insertedId });
  const views = await hydrate([created as RequestWithId], fromUserId);
  return views[0]!;
}

async function respond(
  user: AuthUser,
  requestId: string,
  status: "accepted" | "rejected",
): Promise<PartnerRequestView> {
  const userId = new ObjectId(user.id);
  const id = toObjectId(requestId);

  const existing = await collections.partnerRequests.findOne({ _id: id });
  if (!existing) throw notFound("Partner request not found.");
  if (!existing.toUserId.equals(userId)) {
    throw forbidden("Only the recipient can respond to this request.");
  }
  if (existing.status !== "pending") {
    throw conflict(`This request was already ${existing.status}.`);
  }

  const now = new Date();
  const updated = await collections.partnerRequests.findOneAndUpdate(
    { _id: id, toUserId: userId, status: "pending" },
    { $set: { status, respondedAt: now, updatedAt: now } },
    { returnDocument: "after" },
  );
  if (!updated) throw conflict("This request is no longer pending.");

  const [actor, sender] = await Promise.all([
    collections.users.findOne({ _id: userId }),
    collections.users.findOne({ _id: existing.fromUserId }),
  ]);

  if (status === "accepted") {
    await notify({
      userId: existing.fromUserId,
      type: "partner_accepted",
      title: "Study partner request accepted",
      message: `${actor?.name ?? "A scholar"} accepted your study partner request.`,
      link: "/dashboard/scholar/partners",
    });
    await Promise.all([
      recordActivity(
        userId,
        "partner_accepted",
        `You are now study partners with ${sender?.name ?? "a scholar"}.`,
      ),
      recordActivity(
        existing.fromUserId,
        "partner_accepted",
        `${actor?.name ?? "A scholar"} accepted your partner request.`,
      ),
    ]);
  }

  const views = await hydrate([updated], userId);
  return views[0]!;
}

export const acceptPartnerRequest = (user: AuthUser, requestId: string) =>
  respond(user, requestId, "accepted");

export const rejectPartnerRequest = (user: AuthUser, requestId: string) =>
  respond(user, requestId, "rejected");

export async function cancelPartnerRequest(user: AuthUser, requestId: string): Promise<void> {
  const userId = new ObjectId(user.id);
  const id = toObjectId(requestId);

  const existing = await collections.partnerRequests.findOne({ _id: id });
  if (!existing) throw notFound("Partner request not found.");
  if (!existing.fromUserId.equals(userId)) {
    throw forbidden("Only the sender can cancel this request.");
  }
  if (existing.status !== "pending") {
    throw conflict("Only pending requests can be cancelled.");
  }

  const result = await collections.partnerRequests.deleteOne({
    _id: id,
    fromUserId: userId,
    status: "pending",
  });
  if (result.deletedCount === 0) throw conflict("This request is no longer pending.");
}

export async function listReceivedRequests(
  user: AuthUser,
  page: number,
  limit: number,
  status?: PartnerRequestDoc["status"],
): Promise<{ items: PartnerRequestView[]; total: number }> {
  const userId = new ObjectId(user.id);
  const filter = { toUserId: userId, ...(status ? { status } : {}) };
  const [docs, total] = await Promise.all([
    collections.partnerRequests
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    collections.partnerRequests.countDocuments(filter),
  ]);
  return { items: await hydrate(docs, userId), total };
}

export async function listSentRequests(
  user: AuthUser,
  page: number,
  limit: number,
  status?: PartnerRequestDoc["status"],
): Promise<{ items: PartnerRequestView[]; total: number }> {
  const userId = new ObjectId(user.id);
  const filter = { fromUserId: userId, ...(status ? { status } : {}) };
  const [docs, total] = await Promise.all([
    collections.partnerRequests
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    collections.partnerRequests.countDocuments(filter),
  ]);
  return { items: await hydrate(docs, userId), total };
}

export async function listPartners(
  user: AuthUser,
  page: number,
  limit: number,
): Promise<{ items: PartnerUserView[]; total: number }> {
  const userId = new ObjectId(user.id);
  const filter = {
    status: "accepted" as const,
    $or: [{ fromUserId: userId }, { toUserId: userId }],
  };
  const [docs, total] = await Promise.all([
    collections.partnerRequests
      .find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    collections.partnerRequests.countDocuments(filter),
  ]);

  const otherIds = docs.map((doc) =>
    doc.fromUserId.equals(userId) ? doc.toUserId : doc.fromUserId,
  );
  const related = await loadRelated(otherIds);
  const items = otherIds
    .map((id) => serializePartnerUser(id, related, true))
    .filter((value): value is PartnerUserView => value !== null);

  return { items, total };
}

export async function removePartner(user: AuthUser, partnerId: string): Promise<void> {
  const userId = new ObjectId(user.id);
  const otherId = toObjectId(partnerId, "partner id");
  if (userId.equals(otherId)) throw conflict("Invalid partner.");

  const result = await collections.partnerRequests.deleteOne({
    status: "accepted",
    $or: [
      { fromUserId: userId, toUserId: otherId },
      { fromUserId: otherId, toUserId: userId },
    ],
  });
  if (result.deletedCount === 0) throw notFound("This scholar is not in your partner list.");

  const actor = await collections.users.findOne({ _id: userId }, { projection: { name: 1 } });
  await notify({
    userId: otherId,
    type: "partner_accepted",
    title: "Study partner removed",
    message: `${actor?.name ?? "A scholar"} removed you from their study partners.`,
    link: "/dashboard/scholar/partners",
  });
  await recordActivity(userId, "partner_removed", "Removed a study partner.");
}

export async function countPartners(userId: ObjectId): Promise<number> {
  return collections.partnerRequests.countDocuments({
    status: "accepted",
    $or: [{ fromUserId: userId }, { toUserId: userId }],
  });
}

export async function countPendingIncoming(userId: ObjectId): Promise<number> {
  return collections.partnerRequests.countDocuments({ toUserId: userId, status: "pending" });
}
