import { ObjectId, type Document, type Filter } from "mongodb";
import { collections } from "../config/db.js";
import type { AuthUser, Role, ScholarProfileDoc, UserDoc } from "../types/index.js";
import { forbidden, notFound } from "../utils/http.js";
import { escapeRegex, idString, toObjectId } from "../utils/ids.js";
import {
  serializeProfile,
  serializeUser,
  type SerializedProfile,
} from "../utils/serialize.js";
import { getRelationship, type RelationshipState } from "./partner.service.js";

export interface ScholarListItem {
  id: string;
  name: string;
  image: string | null;
  email?: string;
  profile: SerializedProfile | null;
  relationship: RelationshipState;
  matchReasons?: string[];
  score?: number;
}

type ProfileWithUser = ScholarProfileDoc & { user: UserDoc };

export async function ensureProfile(userId: ObjectId): Promise<ScholarProfileDoc> {
  const now = new Date();
  const existing = await collections.scholarProfiles.findOne({ userId });
  if (existing) return existing;

  await collections.scholarProfiles.updateOne(
    { userId },
    {
      $setOnInsert: {
        userId,
        bio: "",
        institution: "",
        educationLevel: "",
        department: "",
        subjects: [],
        studyMethods: [],
        availableDays: [],
        preferredTime: "",
        learningGoals: "",
        location: "",
        visibility: "public",
        createdAt: now,
        updatedAt: now,
      },
    },
    { upsert: true },
  );
  const created = await collections.scholarProfiles.findOne({ userId });
  if (!created) throw new Error("Failed to initialize scholar profile");
  return created;
}

export async function getMyProfile(userId: ObjectId): Promise<{
  user: ReturnType<typeof serializeUser>;
  profile: SerializedProfile | null;
}> {
  const profile = await ensureProfile(userId);
  const user = await collections.users.findOne({ _id: userId });
  if (!user) throw notFound("Account not found.");
  return {
    user: serializeUser(user, { includeEmail: true, includeRole: true }),
    profile: serializeProfile(profile),
  };
}

export async function updateMyProfile(
  user: AuthUser,
  input: Record<string, unknown>,
): Promise<{ user: ReturnType<typeof serializeUser>; profile: SerializedProfile | null }> {
  const userId = new ObjectId(user.id);
  const now = new Date();
  await ensureProfile(userId);

  const userSet: Record<string, unknown> = { updatedAt: now };
  if (typeof input.name === "string") userSet.name = input.name;
  if (typeof input.image === "string") userSet.image = input.image.length > 0 ? input.image : null;

  const profileSet: Record<string, unknown> = { updatedAt: now };
  const profileFields = [
    "bio",
    "institution",
    "educationLevel",
    "department",
    "subjects",
    "studyMethods",
    "availableDays",
    "preferredTime",
    "learningGoals",
    "location",
    "visibility",
  ] as const;

  for (const field of profileFields) {
    if (input[field] !== undefined) profileSet[field] = input[field];
  }

  await Promise.all([
    collections.users.updateOne({ _id: userId }, { $set: userSet }),
    collections.scholarProfiles.updateOne({ userId }, { $set: profileSet }),
  ]);

  return getMyProfile(userId);
}

async function relationshipMap(
  viewerId: ObjectId | null,
  otherIds: ObjectId[],
): Promise<Map<string, RelationshipState>> {
  const map = new Map<string, RelationshipState>();
  for (const id of otherIds) {
    map.set(idString(id), {
      isPartner: false,
      outgoingPendingId: null,
      incomingPendingId: null,
    });
  }
  if (!viewerId || otherIds.length === 0) return map;

  const docs = await collections.partnerRequests
    .find(
      {
        $or: [
          { fromUserId: viewerId, toUserId: { $in: otherIds } },
          { fromUserId: { $in: otherIds }, toUserId: viewerId },
        ],
      },
      { projection: { fromUserId: 1, toUserId: 1, status: 1 } },
    )
    .toArray();

  for (const doc of docs) {
    const other = doc.fromUserId.equals(viewerId) ? doc.toUserId : doc.fromUserId;
    const state = map.get(idString(other));
    if (!state) continue;
    if (doc.status === "accepted") state.isPartner = true;
    if (doc.status === "pending") {
      if (doc.fromUserId.equals(viewerId)) state.outgoingPendingId = idString(doc._id);
      else state.incomingPendingId = idString(doc._id);
    }
  }
  return map;
}

export interface ListScholarsInput {
  page: number;
  limit: number;
  q?: string;
  subject?: string;
  educationLevel?: string;
  institution?: string;
  availability?: string;
}

export async function listScholars(
  input: ListScholarsInput,
  viewerId: ObjectId | null,
): Promise<{ items: ScholarListItem[]; total: number }> {
  const profileMatch: Filter<ScholarProfileDoc> = { visibility: "public" };
  if (input.subject) profileMatch.subjects = input.subject;
  if (input.educationLevel) profileMatch.educationLevel = input.educationLevel;
  if (input.institution) {
    profileMatch.institution = new RegExp(escapeRegex(input.institution), "i");
  }
  if (input.availability) profileMatch.availableDays = input.availability;

  const userMatch: Record<string, unknown> = { "user.role": "scholar", "user.status": "active" };
  if (input.q) userMatch["user.name"] = new RegExp(escapeRegex(input.q), "i");

  const pipeline: Document[] = [
    { $match: profileMatch },
    { $lookup: { from: "user", localField: "userId", foreignField: "_id", as: "user" } },
    { $unwind: "$user" },
    { $match: userMatch },
    { $sort: { updatedAt: -1, _id: -1 } },
    {
      $facet: {
        items: [
          { $skip: (input.page - 1) * input.limit },
          { $limit: input.limit },
        ],
        total: [{ $count: "count" }],
      },
    },
  ];

  const [result] = await collections.scholarProfiles
    .aggregate<{ items: ProfileWithUser[]; total: Array<{ count: number }> }>(pipeline)
    .toArray();

  const items = result?.items ?? [];
  const total = result?.total[0]?.count ?? 0;
  const relMap = await relationshipMap(
    viewerId,
    items.map((item) => item.userId),
  );

  return {
    items: items.map((item) => {
      const base = serializeUser(item.user, { includeEmail: false });
      return {
        id: idString(item.userId),
        name: base?.name ?? "Scholar",
        image: base?.image ?? null,
        profile: serializeProfile(item),
        relationship: relMap.get(idString(item.userId)) ?? {
          isPartner: false,
          outgoingPendingId: null,
          incomingPendingId: null,
        },
      };
    }),
    total,
  };
}

export async function getScholarById(
  id: string,
  viewerId: ObjectId | null,
  viewerRole: Role | null,
): Promise<ScholarListItem> {
  const userId = toObjectId(id, "scholar id");
  const user = await collections.users.findOne({ _id: userId });
  if (!user || user.role !== "scholar") throw notFound("Scholar not found.");
  if (user.status === "suspended" && viewerRole !== "admin") {
    throw notFound("Scholar not found.");
  }

  const profile = await collections.scholarProfiles.findOne({ userId });
  const isSelf = viewerId?.equals(userId) ?? false;
  const relationship = viewerId
    ? await getRelationship(viewerId, userId)
    : { isPartner: false, outgoingPendingId: null, incomingPendingId: null };

  if (
    profile?.visibility === "private" &&
    !isSelf &&
    viewerRole !== "admin" &&
    !relationship.isPartner
  ) {
    throw forbidden("This scholar keeps their profile private.");
  }

  const base = serializeUser(user, {
    includeEmail: isSelf || viewerRole === "admin" || relationship.isPartner,
  });

  return {
    id: idString(userId),
    name: base?.name ?? "Scholar",
    image: base?.image ?? null,
    ...(base?.email ? { email: base.email } : {}),
    profile: serializeProfile(profile),
    relationship,
  };
}

export async function getSuggestedScholars(
  viewerId: ObjectId,
  limit: number,
): Promise<ScholarListItem[]> {
  const viewerProfile = await ensureProfile(viewerId);

  const [requests, profiles] = await Promise.all([
    collections.partnerRequests
      .find(
        {
          $or: [{ fromUserId: viewerId }, { toUserId: viewerId }],
          status: { $in: ["pending", "accepted"] },
        },
        { projection: { fromUserId: 1, toUserId: 1 } },
      )
      .toArray(),
    collections.scholarProfiles
      .aggregate<ProfileWithUser>([
        {
          $match: {
            visibility: "public",
            userId: { $ne: viewerId },
          },
        },
        { $lookup: { from: "user", localField: "userId", foreignField: "_id", as: "user" } },
        { $unwind: "$user" },
        { $match: { "user.role": "scholar", "user.status": "active" } },
        { $limit: 400 },
      ])
      .toArray(),
  ]);

  const excluded = new Set<string>([idString(viewerId)]);
  for (const request of requests) {
    excluded.add(idString(request.fromUserId));
    excluded.add(idString(request.toUserId));
  }

  const candidates = profiles.filter((profile) => !excluded.has(idString(profile.userId)));

  const scored = candidates
    .map((candidate) => {
      const sharedSubjects = candidate.subjects.filter((subject) =>
        viewerProfile.subjects.includes(subject),
      );
      const sharedDays = candidate.availableDays.filter((day) =>
        viewerProfile.availableDays.includes(day),
      );
      const sharedMethods = candidate.studyMethods.filter((method) =>
        viewerProfile.studyMethods.includes(method),
      );
      const sameLevel =
        Boolean(viewerProfile.educationLevel) &&
        candidate.educationLevel === viewerProfile.educationLevel;
      const sameInstitution =
        Boolean(viewerProfile.institution) &&
        candidate.institution.toLowerCase() === viewerProfile.institution.toLowerCase();
      const sameTime =
        Boolean(viewerProfile.preferredTime) &&
        candidate.preferredTime === viewerProfile.preferredTime;

      const score =
        sharedSubjects.length * 3 +
        sharedDays.length * 2 +
        sharedMethods.length +
        (sameLevel ? 2 : 0) +
        (sameInstitution ? 2 : 0) +
        (sameTime ? 1 : 0);

      const matchReasons: string[] = [];
      if (sharedSubjects.length > 0) {
        matchReasons.push(`Shares ${sharedSubjects.slice(0, 2).join(", ")}`);
      }
      if (sameLevel) matchReasons.push(`Also ${candidate.educationLevel}`);
      if (sharedDays.length > 0) matchReasons.push(`Free on ${sharedDays[0]}`);
      if (sameInstitution) matchReasons.push("Same institution");
      if (sameTime) matchReasons.push(`Prefers ${candidate.preferredTime.toLowerCase()}`);

      const base = serializeUser(candidate.user, { includeEmail: false });
      return {
        id: idString(candidate.userId),
        name: base?.name ?? "Scholar",
        image: base?.image ?? null,
        profile: serializeProfile(candidate),
        relationship: {
          isPartner: false,
          outgoingPendingId: null,
          incomingPendingId: null,
        },
        matchReasons,
        score,
      } satisfies ScholarListItem;
    })
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.name.localeCompare(b.name))
    .slice(0, limit);

  return scored;
}
