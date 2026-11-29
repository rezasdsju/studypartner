import { MongoServerError, ObjectId, type Document } from "mongodb";
import { collections, runTransaction } from "../config/db.js";
import type { AuthUser, GroupJoinRequestDoc, StudyGroupDoc, UserDoc } from "../types/index.js";
import { conflict, forbidden, notFound } from "../utils/http.js";
import { escapeRegex, idString, toObjectId, uniqueObjectIds } from "../utils/ids.js";
import { serializeUser } from "../utils/serialize.js";
import { recordActivity } from "./activity.service.js";
import { notify, notifyMany } from "./notification.service.js";

export interface GroupMemberView {
  id: string;
  name: string;
  image: string | null;
  isManager: boolean;
}

export interface GroupView {
  id: string;
  name: string;
  description: string;
  subject: string;
  coverImage: string | null;
  maxMembers: number;
  memberCount: number;
  visibility: "public" | "private";
  creator: { id: string; name: string; image: string | null } | null;
  members?: GroupMemberView[];
  isMember: boolean;
  isManager: boolean;
  isCreator: boolean;
  hasPendingRequest: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface JoinRequestView {
  id: string;
  message: string;
  status: GroupJoinRequestDoc["status"];
  createdAt: string;
  user: { id: string; name: string; image: string | null; email?: string } | null;
}

type GroupWithCreator = StudyGroupDoc & { _id: ObjectId; creator: UserDoc; memberCount: number };

function toGroupView(
  group: GroupWithCreator,
  viewerId: ObjectId | null,
  pendingGroupIds: Set<string> = new Set(),
): GroupView {
  const viewerKey = viewerId ? idString(viewerId) : null;
  const memberKeys = group.memberIds.map((id) => idString(id));
  const managerKeys = group.managerIds.map((id) => idString(id));
  const creator = serializeUser(group.creator, { includeEmail: false });
  return {
    id: idString(group._id),
    name: group.name,
    description: group.description,
    subject: group.subject,
    coverImage: group.coverImage ?? null,
    maxMembers: group.maxMembers,
    memberCount: group.memberCount ?? group.memberIds.length,
    visibility: group.visibility,
    creator: creator ? { id: creator.id, name: creator.name, image: creator.image } : null,
    isMember: viewerKey ? memberKeys.includes(viewerKey) : false,
    isManager: viewerKey ? managerKeys.includes(viewerKey) : false,
    isCreator: viewerKey ? idString(group.creatorId) === viewerKey : false,
    hasPendingRequest: pendingGroupIds.has(idString(group._id)),
    createdAt: group.createdAt.toISOString(),
    updatedAt: group.updatedAt.toISOString(),
  };
}

export interface ListGroupsInput {
  page: number;
  limit: number;
  q?: string;
  subject?: string;
  visibility?: "public" | "private";
  mine?: boolean;
}

export async function listGroups(
  input: ListGroupsInput,
  viewerId: ObjectId | null,
): Promise<{ items: GroupView[]; total: number }> {
  const match: Document = {};
  if (input.mine) {
    if (!viewerId) return { items: [], total: 0 };
    match.memberIds = viewerId;
  } else {
    match.$or = [{ visibility: "public" }, ...(viewerId ? [{ memberIds: viewerId }] : [])];
  }
  if (input.subject) match.subject = input.subject;
  if (input.visibility) match.visibility = input.visibility;
  if (input.q) {
    const regex = new RegExp(escapeRegex(input.q), "i");
    match.$and = [{ $or: [{ name: regex }, { description: regex }, { subject: regex }] }];
  }

  const pipeline: Document[] = [
    { $match: match },
    { $lookup: { from: "user", localField: "creatorId", foreignField: "_id", as: "creator" } },
    { $unwind: { path: "$creator", preserveNullAndEmptyArrays: true } },
    { $addFields: { memberCount: { $size: "$memberIds" } } },
    { $sort: { createdAt: -1, _id: -1 } },
    {
      $facet: {
        items: [{ $skip: (input.page - 1) * input.limit }, { $limit: input.limit }],
        total: [{ $count: "count" }],
      },
    },
  ];

  const [result] = await collections.studyGroups
    .aggregate<{ items: GroupWithCreator[]; total: Array<{ count: number }> }>(pipeline)
    .toArray();

  const items = result?.items ?? [];
  const pendingGroupIds = new Set<string>();
  if (viewerId && items.length > 0) {
    const requests = await collections.groupJoinRequests
      .find(
        {
          userId: viewerId,
          groupId: { $in: items.map((group) => group._id) },
          status: "pending",
        },
        { projection: { groupId: 1 } },
      )
      .toArray();
    for (const request of requests) pendingGroupIds.add(idString(request.groupId));
  }

  return {
    items: items.map((group) => toGroupView(group, viewerId, pendingGroupIds)),
    total: result?.total[0]?.count ?? 0,
  };
}

async function loadGroupWithCreator(groupId: ObjectId): Promise<GroupWithCreator | null> {
  const [group] = await collections.studyGroups
    .aggregate<GroupWithCreator>([
      { $match: { _id: groupId } },
      { $lookup: { from: "user", localField: "creatorId", foreignField: "_id", as: "creator" } },
      { $unwind: { path: "$creator", preserveNullAndEmptyArrays: true } },
      { $addFields: { memberCount: { $size: "$memberIds" } } },
    ])
    .toArray();
  return group ?? null;
}

export async function getGroup(
  groupIdRaw: string,
  viewerId: ObjectId | null,
): Promise<GroupView & { joinRequest: { id: string; status: string } | null }> {
  const groupId = toObjectId(groupIdRaw, "group id");
  const group = await loadGroupWithCreator(groupId);
  if (!group) throw notFound("Study group not found.");

  const isMember = viewerId ? group.memberIds.some((id) => id.equals(viewerId)) : false;

  const [users, pending] = await Promise.all([
    isMember
      ? collections.users.find({ _id: { $in: group.memberIds } }).toArray()
      : Promise.resolve([] as UserDoc[]),
    viewerId
      ? collections.groupJoinRequests.findOne(
          { groupId, userId: viewerId, status: { $in: ["pending", "accepted"] } },
          { sort: { createdAt: -1 } },
        )
      : Promise.resolve(null),
  ]);

  const managerKeys = new Set(group.managerIds.map((id) => idString(id)));
  const members: GroupMemberView[] = users.map((user) => {
    const summary = serializeUser(user, { includeEmail: false });
    return {
      id: idString(user._id!),
      name: summary?.name ?? "Scholar",
      image: summary?.image ?? null,
      isManager: managerKeys.has(idString(user._id!)),
    };
  });

  const base = toGroupView(group, viewerId, new Set(pending ? [idString(group._id)] : []));
  return {
    ...base,
    members,
    joinRequest: pending ? { id: idString(pending._id), status: pending.status } : null,
  };
}

export interface CreateGroupInput {
  name: string;
  description: string;
  subject: string;
  coverImage?: string;
  maxMembers: number;
  visibility: "public" | "private";
}

export async function createGroup(user: AuthUser, input: CreateGroupInput): Promise<GroupView> {
  const userId = new ObjectId(user.id);
  const now = new Date();
  const result = await collections.studyGroups.insertOne({
    name: input.name,
    description: input.description,
    subject: input.subject,
    coverImage: input.coverImage ? input.coverImage : null,
    maxMembers: input.maxMembers,
    visibility: input.visibility,
    creatorId: userId,
    memberIds: [userId],
    managerIds: [userId],
    createdAt: now,
    updatedAt: now,
  });

  await recordActivity(userId, "group_created", `Created the study group "${input.name}".`);
  const created = await loadGroupWithCreator(result.insertedId);
  return toGroupView(created!, userId);
}

export async function updateGroup(
  user: AuthUser,
  groupIdRaw: string,
  input: Record<string, unknown>,
): Promise<GroupView> {
  const groupId = toObjectId(groupIdRaw, "group id");
  const userId = new ObjectId(user.id);
  const group = await collections.studyGroups.findOne({ _id: groupId });
  if (!group) throw notFound("Study group not found.");

  const isManager = group.managerIds.some((id) => id.equals(userId));
  if (!isManager && user.role !== "admin") {
    throw forbidden("Only group managers can update this group.");
  }

  const set: Record<string, unknown> = { updatedAt: new Date() };
  for (const field of ["name", "description", "subject", "visibility", "maxMembers"] as const) {
    if (input[field] !== undefined) set[field] = input[field];
  }
  if (input.coverImage !== undefined) {
    set.coverImage = input.coverImage ? input.coverImage : null;
  }

  if (typeof set.maxMembers === "number" && set.maxMembers < group.memberIds.length) {
    throw conflict(
      `This group already has ${group.memberIds.length} members. The limit cannot be lower than that.`,
    );
  }

  await collections.studyGroups.updateOne({ _id: groupId }, { $set: set });
  await recordActivity(userId, "group_updated", `Updated the study group "${group.name}".`);

  const updated = await loadGroupWithCreator(groupId);
  return toGroupView(updated!, userId);
}

export async function deleteGroup(
  user: AuthUser,
  groupIdRaw: string,
): Promise<void> {
  const groupId = toObjectId(groupIdRaw, "group id");
  const userId = new ObjectId(user.id);
  const group = await collections.studyGroups.findOne({ _id: groupId });
  if (!group) throw notFound("Study group not found.");

  if (user.role !== "admin" && !group.creatorId.equals(userId)) {
    throw forbidden("Only the group creator or an administrator can delete this group.");
  }

  const members = group.memberIds;
  await runTransaction(async (session) => {
    await collections.groupJoinRequests.deleteMany({ groupId }, { session: session ?? undefined });
    await collections.studyGroups.updateMany(
      { _id: groupId },
      { $set: { memberIds: [], managerIds: [] } },
      { session: session ?? undefined },
    );
    await collections.studySessions.updateMany(
      { groupId },
      { $set: { groupId: null, updatedAt: new Date() } },
      { session: session ?? undefined },
    );
    await collections.resources.deleteMany({ groupId }, { session: session ?? undefined });
    await collections.studyGroups.deleteOne({ _id: groupId }, { session: session ?? undefined });
  });

  await notifyMany(
    members
      .filter((memberId) => !memberId.equals(userId))
      .map((memberId) => ({
        userId: memberId,
        type: "group_member_removed" as const,
        title: "Study group deleted",
        message: `The group "${group.name}" was deleted by its owner.`,
        link: "/dashboard/scholar/groups",
      })),
  );
  await recordActivity(userId, "group_deleted", `Deleted the study group "${group.name}".`);
}

export interface JoinResult {
  status: "joined" | "requested";
  requestId?: string;
  group: GroupView;
}

export async function joinGroup(
  user: AuthUser,
  groupIdRaw: string,
  message = "",
): Promise<JoinResult> {
  const groupId = toObjectId(groupIdRaw, "group id");
  const userId = new ObjectId(user.id);
  const group = await collections.studyGroups.findOne({ _id: groupId });
  if (!group) throw notFound("Study group not found.");
  if (group.memberIds.some((id) => id.equals(userId))) {
    throw conflict("You are already a member of this group.");
  }
  if (group.memberIds.length >= group.maxMembers) {
    throw conflict("This group is full.");
  }

  const now = new Date();

  if (group.visibility === "private") {
    let requestId: string;
    try {
      const result = await collections.groupJoinRequests.insertOne({
        groupId,
        userId,
        message,
        status: "pending",
        respondedBy: null,
        respondedAt: null,
        createdAt: now,
        updatedAt: now,
      });
      requestId = idString(result.insertedId);
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000) {
        throw conflict("You already have a pending request to join this group.");
      }
      throw error;
    }

    await notify({
      userId: group.creatorId,
      type: "group_join_request",
      title: "New group join request",
      message: `${user.name} requested to join "${group.name}".`,
      link: `/dashboard/scholar/groups/${idString(group._id)}`,
    });
    await recordActivity(userId, "group_join_requested", `Requested to join "${group.name}".`);

    return { status: "requested", requestId, group: (await getGroupForViewer(groupId, userId)) };
  }

  const updated = await collections.studyGroups.updateOne(
    {
      _id: groupId,
      memberIds: { $ne: userId },
      $expr: { $lt: [{ $size: "$memberIds" }, "$maxMembers"] },
    },
    { $addToSet: { memberIds: userId }, $set: { updatedAt: now } },
  );
  if (updated.modifiedCount === 0) {
    throw conflict("This group is full or you already joined.");
  }

  await notify({
    userId: group.creatorId,
    type: "group_join_accepted",
    title: "New group member",
    message: `${user.name} joined "${group.name}".`,
    link: `/dashboard/scholar/groups/${idString(group._id)}`,
  });
  await recordActivity(userId, "group_joined", `Joined the study group "${group.name}".`);

  return { status: "joined", group: await getGroupForViewer(groupId, userId) };
}

async function getGroupForViewer(groupId: ObjectId, viewerId: ObjectId): Promise<GroupView> {
  const group = await loadGroupWithCreator(groupId);
  if (!group) throw notFound("Study group not found.");
  return toGroupView(group, viewerId);
}

export async function leaveGroup(user: AuthUser, groupIdRaw: string): Promise<void> {
  const groupId = toObjectId(groupIdRaw, "group id");
  const userId = new ObjectId(user.id);
  const group = await collections.studyGroups.findOne({ _id: groupId });
  if (!group) throw notFound("Study group not found.");
  if (group.creatorId.equals(userId)) {
    throw conflict("The group owner cannot leave. Transfer ownership or delete the group instead.");
  }
  if (!group.memberIds.some((id) => id.equals(userId))) {
    throw conflict("You are not a member of this group.");
  }

  await collections.studyGroups.updateOne(
    { _id: groupId },
    { $pull: { memberIds: userId, managerIds: userId }, $set: { updatedAt: new Date() } },
  );
  await notify({
    userId: group.creatorId,
    type: "group_member_removed",
    title: "Member left your group",
    message: `${user.name} left "${group.name}".`,
    link: `/dashboard/scholar/groups/${idString(group._id)}`,
  });
  await recordActivity(userId, "group_left", `Left the study group "${group.name}".`);
}

export async function removeGroupMember(
  user: AuthUser,
  groupIdRaw: string,
  memberIdRaw: string,
): Promise<void> {
  const groupId = toObjectId(groupIdRaw, "group id");
  const memberId = toObjectId(memberIdRaw, "member id");
  const userId = new ObjectId(user.id);

  const group = await collections.studyGroups.findOne({ _id: groupId });
  if (!group) throw notFound("Study group not found.");
  const isManager = group.managerIds.some((id) => id.equals(userId));
  if (!isManager && user.role !== "admin") {
    throw forbidden("Only group managers can remove members.");
  }
  if (group.creatorId.equals(memberId)) {
    throw conflict("The group owner cannot be removed.");
  }
  if (!group.memberIds.some((id) => id.equals(memberId))) {
    throw notFound("That scholar is not a member of this group.");
  }

  await collections.studyGroups.updateOne(
    { _id: groupId },
    { $pull: { memberIds: memberId, managerIds: memberId }, $set: { updatedAt: new Date() } },
  );
  await notify({
    userId: memberId,
    type: "group_member_removed",
    title: "Removed from study group",
    message: `You were removed from "${group.name}".`,
    link: "/dashboard/scholar/groups",
  });
  await recordActivity(userId, "group_member_removed", `Removed a member from "${group.name}".`);
}

export async function listJoinRequests(
  user: AuthUser,
  groupIdRaw: string,
): Promise<JoinRequestView[]> {
  const groupId = toObjectId(groupIdRaw, "group id");
  const userId = new ObjectId(user.id);
  const group = await collections.studyGroups.findOne({ _id: groupId });
  if (!group) throw notFound("Study group not found.");
  if (!group.managerIds.some((id) => id.equals(userId)) && user.role !== "admin") {
    throw forbidden("Only group managers can review join requests.");
  }

  const requests = await collections.groupJoinRequests
    .find({ groupId, status: "pending" })
    .sort({ createdAt: 1 })
    .toArray();
  const users = await collections.users
    .find({ _id: { $in: requests.map((request) => request.userId) } })
    .toArray();
  const userMap = new Map(users.map((item) => [idString(item._id), item]));

  return requests.map((request) => {
    const found = userMap.get(idString(request.userId));
    const summary = serializeUser(found, { includeEmail: true });
    return {
      id: idString(request._id),
      message: request.message,
      status: request.status,
      createdAt: request.createdAt.toISOString(),
      user: summary
        ? { id: summary.id, name: summary.name, image: summary.image, email: summary.email }
        : null,
    };
  });
}

export async function respondToJoinRequest(
  user: AuthUser,
  groupIdRaw: string,
  requestIdRaw: string,
  action: "accept" | "reject",
): Promise<void> {
  const groupId = toObjectId(groupIdRaw, "group id");
  const requestId = toObjectId(requestIdRaw, "request id");
  const userId = new ObjectId(user.id);

  const [group, request] = await Promise.all([
    collections.studyGroups.findOne({ _id: groupId }),
    collections.groupJoinRequests.findOne({ _id: requestId, groupId }),
  ]);
  if (!group) throw notFound("Study group not found.");
  if (!request) throw notFound("Join request not found.");
  if (!group.managerIds.some((id) => id.equals(userId)) && user.role !== "admin") {
    throw forbidden("Only group managers can review join requests.");
  }
  if (request.status !== "pending") throw conflict("This request was already handled.");

  const now = new Date();

  if (action === "reject") {
    await collections.groupJoinRequests.updateOne(
      { _id: requestId, status: "pending" },
      { $set: { status: "rejected", respondedBy: userId, respondedAt: now, updatedAt: now } },
    );
    await notify({
      userId: request.userId,
      type: "group_join_rejected",
      title: "Group request declined",
      message: `Your request to join "${group.name}" was declined.`,
      link: "/dashboard/scholar/groups",
    });
    return;
  }

  const alreadyMember = group.memberIds.some((id) => id.equals(request.userId));
  if (!alreadyMember) {
    const updated = await collections.studyGroups.updateOne(
      {
        _id: groupId,
        memberIds: { $ne: request.userId },
        $expr: { $lt: [{ $size: "$memberIds" }, "$maxMembers"] },
      },
      { $addToSet: { memberIds: request.userId }, $set: { updatedAt: now } },
    );
    if (updated.modifiedCount === 0) {
      throw conflict("This group is full. Raise the member limit before accepting more scholars.");
    }
  }

  await collections.groupJoinRequests.updateOne(
    { _id: requestId, status: "pending" },
    { $set: { status: "accepted", respondedBy: userId, respondedAt: now, updatedAt: now } },
  );
  await notify({
    userId: request.userId,
    type: "group_join_accepted",
    title: "Group request accepted",
    message: `You are now a member of "${group.name}".`,
    link: `/dashboard/scholar/groups/${idString(group._id)}`,
  });
  await recordActivity(request.userId, "group_joined", `Joined the study group "${group.name}".`);
}

export async function countMyGroups(userId: ObjectId): Promise<number> {
  return collections.studyGroups.countDocuments({ memberIds: userId });
}

export async function countManagedGroups(userId: ObjectId): Promise<number> {
  return collections.studyGroups.countDocuments({ managerIds: userId });
}

export async function getGroupMemberIds(groupId: ObjectId): Promise<ObjectId[]> {
  const group = await collections.studyGroups.findOne(
    { _id: groupId },
    { projection: { memberIds: 1 } },
  );
  return group?.memberIds ?? [];
}

export async function isGroupMember(groupId: ObjectId, userId: ObjectId): Promise<boolean> {
  const count = await collections.studyGroups.countDocuments({ _id: groupId, memberIds: userId });
  return count > 0;
}

/** Used when creating group sessions / resources. */
export async function requireGroupMembership(
  groupId: ObjectId,
  userId: ObjectId,
): Promise<StudyGroupDoc> {
  const group = await collections.studyGroups.findOne({ _id: groupId });
  if (!group) throw notFound("Study group not found.");
  if (!group.memberIds.some((id) => id.equals(userId))) {
    throw forbidden("You must be a member of this group to do that.");
  }
  return group;
}

export function memberObjectIds(group: StudyGroupDoc): ObjectId[] {
  return uniqueObjectIds(group.memberIds);
}
