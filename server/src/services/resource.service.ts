import { ObjectId, type Document } from "mongodb";
import { collections } from "../config/db.js";
import type { AuthUser, ResourceDoc } from "../types/index.js";
import { forbidden, notFound } from "../utils/http.js";
import { escapeRegex, idString, toObjectId, uniqueObjectIds } from "../utils/ids.js";
import { serializeUser } from "../utils/serialize.js";
import { recordActivity } from "./activity.service.js";
import { notifyMany } from "./notification.service.js";
import { requireGroupMembership } from "./group.service.js";

export interface ResourceView {
  id: string;
  title: string;
  description: string;
  subject: string;
  type: ResourceDoc["type"];
  url: string;
  uploader: { id: string; name: string; image: string | null } | null;
  group: { id: string; name: string } | null;
  isOwner: boolean;
  canDelete: boolean;
  createdAt: string;
}

type ResourceWithId = ResourceDoc & { _id: ObjectId };

async function hydrate(
  resources: ResourceWithId[],
  user: AuthUser,
): Promise<ResourceView[]> {
  if (resources.length === 0) return [];
  const userId = new ObjectId(user.id);
  const [users, groups, managedGroups] = await Promise.all([
    collections.users
      .find({ _id: { $in: uniqueObjectIds(resources.map((resource) => resource.uploadedBy)) } })
      .toArray(),
    collections.studyGroups
      .find({
        _id: {
          $in: resources
            .map((resource) => resource.groupId)
            .filter((id): id is ObjectId => Boolean(id)),
        },
      })
      .project({ name: 1, managerIds: 1 })
      .toArray(),
    collections.studyGroups
      .find({ managerIds: userId }, { projection: { _id: 1 } })
      .toArray(),
  ]);

  const userMap = new Map(users.map((item) => [idString(item._id), item]));
  const groupMap = new Map(groups.map((group) => [idString(group._id), group]));
  const managedSet = new Set(managedGroups.map((group) => idString(group._id)));

  return resources.map((resource) => {
    const uploader = userMap.get(idString(resource.uploadedBy));
    const uploaderSummary = serializeUser(uploader, { includeEmail: false });
    const group = resource.groupId ? groupMap.get(idString(resource.groupId)) : null;
    const isOwner = resource.uploadedBy.equals(userId);
    const isGroupManager = resource.groupId ? managedSet.has(idString(resource.groupId)) : false;
    return {
      id: idString(resource._id),
      title: resource.title,
      description: resource.description,
      subject: resource.subject,
      type: resource.type,
      url: resource.url,
      uploader: uploaderSummary
        ? { id: uploaderSummary.id, name: uploaderSummary.name, image: uploaderSummary.image }
        : null,
      group: group ? { id: idString(group._id), name: group.name } : null,
      isOwner,
      canDelete: isOwner || isGroupManager || user.role === "admin",
      createdAt: resource.createdAt.toISOString(),
    };
  });
}

export interface ListResourcesInput {
  page: number;
  limit: number;
  q?: string;
  subject?: string;
  type?: string;
  groupId?: string;
  mine?: boolean;
}

export async function listResources(
  user: AuthUser,
  input: ListResourcesInput,
): Promise<{ items: ResourceView[]; total: number }> {
  const userId = new ObjectId(user.id);
  const groupIds = await collections.studyGroups.distinct("_id", { memberIds: userId });

  const filter: Document = {
    $or: [
      { groupId: null },
      { groupId: { $in: groupIds } },
      { uploadedBy: userId },
    ],
  };

  if (input.groupId) {
    const groupId = toObjectId(input.groupId, "group id");
    await requireGroupMembership(groupId, userId);
    filter.groupId = groupId;
    delete filter.$or;
  }
  if (input.mine) {
    filter.uploadedBy = userId;
    delete filter.$or;
  }
  if (input.subject) filter.subject = input.subject;
  if (input.type) filter.type = input.type;
  if (input.q) {
    const regex = new RegExp(escapeRegex(input.q), "i");
    filter.$and = [{ $or: [{ title: regex }, { description: regex }] }];
  }

  const [docs, total] = await Promise.all([
    collections.resources
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((input.page - 1) * input.limit)
      .limit(input.limit)
      .toArray(),
    collections.resources.countDocuments(filter),
  ]);

  return { items: await hydrate(docs, user), total };
}

export async function getResource(user: AuthUser, resourceIdRaw: string): Promise<ResourceView> {
  const resourceId = toObjectId(resourceIdRaw, "resource id");
  const resource = await collections.resources.findOne({ _id: resourceId });
  if (!resource) throw notFound("Resource not found.");

  if (resource.groupId) {
    const userId = new ObjectId(user.id);
    const isMember = await collections.studyGroups.countDocuments({
      _id: resource.groupId,
      memberIds: userId,
    });
    if (!isMember && user.role !== "admin" && !resource.uploadedBy.equals(userId)) {
      throw forbidden("This resource is shared with a group you are not part of.");
    }
  }

  const [view] = await hydrate([resource], user);
  return view!;
}

export interface CreateResourceInput {
  title: string;
  description?: string;
  subject: string;
  type: ResourceDoc["type"];
  url: string;
  groupId?: string | null;
}

export async function createResource(
  user: AuthUser,
  input: CreateResourceInput,
): Promise<ResourceView> {
  const userId = new ObjectId(user.id);
  const groupId = input.groupId ? toObjectId(input.groupId, "group id") : null;
  const group = groupId ? await requireGroupMembership(groupId, userId) : null;

  const now = new Date();
  const result = await collections.resources.insertOne({
    title: input.title,
    description: input.description ?? "",
    subject: input.subject,
    type: input.type,
    url: input.url,
    uploadedBy: userId,
    groupId,
    createdAt: now,
    updatedAt: now,
  });

  if (groupId && group) {
    const recipients = group.memberIds.filter((memberId) => !memberId.equals(userId));
    await notifyMany(
      recipients.map((memberId) => ({
        userId: memberId,
        type: "resource_shared" as const,
        title: "New resource shared",
        message: `${user.name} shared "${input.title}" in ${group!.name}.`,
        link: "/dashboard/scholar/resources",
      })),
    );
  }

  await recordActivity(
    userId,
    "resource_shared",
    `Shared the resource "${input.title}".`,
    { resourceId: idString(result.insertedId) },
  );

  const created = await collections.resources.findOne({ _id: result.insertedId });
  const [view] = await hydrate([created as ResourceWithId], user);
  return view!;
}

export async function deleteResource(
  user: AuthUser,
  resourceIdRaw: string,
): Promise<void> {
  const resourceId = toObjectId(resourceIdRaw, "resource id");
  const userId = new ObjectId(user.id);
  const resource = await collections.resources.findOne({ _id: resourceId });
  if (!resource) throw notFound("Resource not found.");

  const isOwner = resource.uploadedBy.equals(userId);
  let isGroupManager = false;
  if (resource.groupId) {
    isGroupManager = Boolean(
      await collections.studyGroups.findOne(
        { _id: resource.groupId, managerIds: userId },
        { projection: { _id: 1 } },
      ),
    );
  }
  if (!isOwner && !isGroupManager && user.role !== "admin") {
    throw forbidden("You cannot delete this resource.");
  }

  await collections.resources.deleteOne({ _id: resourceId });
  await recordActivity(userId, "resource_deleted", `Deleted the resource "${resource.title}".`);
}

export async function countMyResources(userId: ObjectId): Promise<number> {
  return collections.resources.countDocuments({ uploadedBy: userId });
}
