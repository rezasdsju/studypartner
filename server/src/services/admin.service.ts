import { ObjectId, type Document } from "mongodb";
import { collections, runTransaction } from "../config/db.js";
import { env } from "../config/env.js";
import type { AuthUser, ReportDoc, UserDoc, UserStatus } from "../types/index.js";
import { badRequest, conflict, notFound } from "../utils/http.js";
import { escapeRegex, idString, toObjectId } from "../utils/ids.js";
import { serializeProfile, serializeUser } from "../utils/serialize.js";
import { recordActivity } from "./activity.service.js";
import { notify } from "./notification.service.js";
import { deleteGroup } from "./group.service.js";
import { deleteSession } from "./session.service.js";

export interface AdminUserView {
  id: string;
  name: string;
  email: string;
  image: string | null;
  status: UserStatus;
  createdAt: string;
  profile: ReturnType<typeof serializeProfile>;
}

export async function getOverview(): Promise<Record<string, unknown>> {
  const [
    totalScholars,
    activeScholars,
    suspendedScholars,
    totalGroups,
    totalSessions,
    totalResources,
    pendingReports,
    recentUsers,
    recentReports,
    completedSessions,
    upcomingSessions,
  ] = await Promise.all([
    collections.users.countDocuments({ role: "scholar" }),
    collections.users.countDocuments({ role: "scholar", status: "active" }),
    collections.users.countDocuments({ role: "scholar", status: "suspended" }),
    collections.studyGroups.countDocuments(),
    collections.studySessions.countDocuments(),
    collections.resources.countDocuments(),
    collections.reports.countDocuments({ status: "open" }),
    collections.users
      .find({ role: "scholar" })
      .sort({ createdAt: -1 })
      .limit(5)
      .project({ name: 1, email: 1, image: 1, status: 1, createdAt: 1 })
      .toArray(),
    collections.reports.find({}).sort({ createdAt: -1 }).limit(5).toArray(),
    collections.studySessions.countDocuments({ status: "completed" }),
    collections.studySessions.countDocuments({
      status: "scheduled",
      date: { $gte: new Date().toISOString().slice(0, 10) },
    }),
  ]);

  return {
    stats: {
      totalScholars,
      activeScholars,
      suspendedScholars,
      totalGroups,
      totalSessions,
      totalResources,
      pendingReports,
      completedSessions,
      upcomingSessions,
    },
    recentUsers: recentUsers.map((user) => serializeUser(user, { includeEmail: true, includeRole: true })),
    recentReports: recentReports.map((report) => ({
      id: idString(report._id as ObjectId),
      targetType: report.targetType,
      reason: report.reason,
      status: report.status,
      createdAt: report.createdAt.toISOString(),
    })),
  };
}

export async function listUsers(input: {
  page: number;
  limit: number;
  q?: string;
  status?: UserStatus;
}): Promise<{ items: AdminUserView[]; total: number }> {
  const match: Document = { role: "scholar" };
  if (input.status) match.status = input.status;
  if (input.q) {
    const regex = new RegExp(escapeRegex(input.q), "i");
    match.$or = [{ name: regex }, { email: regex }];
  }

  const pipeline: Document[] = [
    { $match: match },
    {
      $lookup: {
        from: "scholarProfiles",
        localField: "_id",
        foreignField: "userId",
        as: "profileDoc",
      },
    },
    { $addFields: { profileDoc: { $arrayElemAt: ["$profileDoc", 0] } } },
    { $sort: { createdAt: -1 } },
    {
      $facet: {
        items: [{ $skip: (input.page - 1) * input.limit }, { $limit: input.limit }],
        total: [{ $count: "count" }],
      },
    },
  ];

  const [result] = await collections.users
    .aggregate<{
      items: Array<UserDoc & { _id: ObjectId; profileDoc?: Parameters<typeof serializeProfile>[0] }>;
      total: Array<{ count: number }>;
    }>(pipeline)
    .toArray();

  const items = (result?.items ?? []).map((user) => {
    const summary = serializeUser(user, { includeEmail: true, includeRole: true })!;
    return {
      id: summary.id,
      name: summary.name,
      email: summary.email ?? "",
      image: summary.image,
      status: user.status,
      createdAt: user.createdAt.toISOString(),
      profile: serializeProfile(user.profileDoc),
    };
  });

  return { items, total: result?.total[0]?.count ?? 0 };
}

export async function getUserDetail(idRaw: string): Promise<Record<string, unknown>> {
  const userId = toObjectId(idRaw, "user id");
  const user = await collections.users.findOne({ _id: userId });
  if (!user) throw notFound("User not found.");

  const [profile, partnerCount, groupCount, sessionCount, resourceCount, reportsAgainst] =
    await Promise.all([
      collections.scholarProfiles.findOne({ userId }),
      collections.partnerRequests.countDocuments({
        status: "accepted",
        $or: [{ fromUserId: userId }, { toUserId: userId }],
      }),
      collections.studyGroups.countDocuments({ memberIds: userId }),
      collections.studySessions.countDocuments({
        $or: [{ organizerId: userId }, { participantIds: userId }],
      }),
      collections.resources.countDocuments({ uploadedBy: userId }),
      collections.reports.countDocuments({ targetOwnerId: userId }),
    ]);

  return {
    user: serializeUser(user, { includeEmail: true, includeRole: true }),
    profile: serializeProfile(profile),
    stats: { partnerCount, groupCount, sessionCount, resourceCount, reportsAgainst },
  };
}

export async function updateUserStatus(
  admin: AuthUser,
  idRaw: string,
  status: UserStatus,
  reason = "",
): Promise<AdminUserView> {
  const userId = toObjectId(idRaw, "user id");
  if (userId.equals(new ObjectId(admin.id))) {
    throw badRequest("You cannot change your own account status.");
  }
  const user = await collections.users.findOne({ _id: userId });
  if (!user) throw notFound("User not found.");
  if (user.role === "admin") throw badRequest("Administrator accounts cannot be suspended.");

  if (user.status === status) {
    throw conflict(`This account is already ${status}.`);
  }

  const now = new Date();
  await collections.users.updateOne(
    { _id: userId },
    {
      $set: {
        status,
        suspendedAt: status === "suspended" ? now : null,
        updatedAt: now,
      },
    },
  );

  if (status === "suspended") {
    await collections.authSessions.deleteMany({ userId });
  }

  await notify({
    userId,
    type: "account_status",
    title: status === "suspended" ? "Account suspended" : "Account reactivated",
    message:
      status === "suspended"
        ? `Your account was suspended by an administrator.${reason ? ` Reason: ${reason}` : ""}`
        : "Your account was reactivated. Welcome back!",
    link: status === "suspended" ? "/contact" : "/dashboard/scholar",
  });
  await recordActivity(
    new ObjectId(admin.id),
    "user_status_changed",
    `${status === "suspended" ? "Suspended" : "Reactivated"} ${user.email}.`,
  );

  const profile = await collections.scholarProfiles.findOne({ userId });
  const summary = serializeUser(user, { includeEmail: true, includeRole: true })!;
  return {
    id: summary.id,
    name: summary.name,
    email: summary.email ?? "",
    image: summary.image,
    status,
    createdAt: user.createdAt.toISOString(),
    profile: serializeProfile(profile),
  };
}

export async function deleteUser(admin: AuthUser, idRaw: string, confirm: boolean): Promise<void> {
  if (!confirm) {
    throw badRequest("Account deletion requires explicit confirmation.");
  }
  const userId = toObjectId(idRaw, "user id");
  if (userId.equals(new ObjectId(admin.id))) {
    throw badRequest("You cannot delete your own account from the admin panel.");
  }
  const user = await collections.users.findOne({ _id: userId });
  if (!user) throw notFound("User not found.");
  if (user.role === "admin") throw badRequest("Administrator accounts cannot be deleted here.");

  const ownedGroups = await collections.studyGroups
    .find({ creatorId: userId }, { projection: { _id: 1 } })
    .toArray();
  for (const group of ownedGroups) {
    await deleteGroup(admin, idString(group._id));
  }

  await runTransaction(async (session) => {
    const opts = { session: session ?? undefined };
    const organizedSessions = await collections.studySessions
      .find(
        { organizerId: userId },
        { projection: { _id: 1 }, session: session ?? undefined },
      )
      .toArray();
    const sessionIds = organizedSessions.map((item) => item._id);

    // Transactions cannot run parallel operations on the same session.
    await collections.scholarProfiles.deleteMany({ userId }, opts);
    await collections.partnerRequests.deleteMany(
      { $or: [{ fromUserId: userId }, { toUserId: userId }] },
      opts,
    );
    await collections.groupJoinRequests.deleteMany({ userId }, opts);
    await collections.sessionInvitations.deleteMany(
      { $or: [{ inviteeId: userId }, { inviterId: userId }] },
      opts,
    );
    await collections.sessionInvitations.deleteMany({ sessionId: { $in: sessionIds } }, opts);
    await collections.studySessions.deleteMany({ organizerId: userId }, opts);
    await collections.studySessions.updateMany(
      { participantIds: userId },
      { $pull: { participantIds: userId } },
      opts,
    );
    await collections.studyGroups.updateMany(
      {},
      { $pull: { memberIds: userId, managerIds: userId } },
      opts,
    );
    await collections.resources.deleteMany({ uploadedBy: userId }, opts);
    await collections.notifications.deleteMany({ userId }, opts);
    await collections.activities.deleteMany({ userId }, opts);
    await collections.reports.deleteMany({ reporterId: userId }, opts);
    await collections.reports.deleteMany({ targetOwnerId: userId }, opts);
    await collections.users.deleteOne({ _id: userId }, opts);
    await collections.authSessions.deleteMany({ userId }, opts);
    await collections.accounts.deleteMany({ userId }, opts);
  });

  await recordActivity(
    new ObjectId(admin.id),
    "user_deleted",
    `Deleted the account ${user.email}.`,
  );
}

export async function listAdminGroups(input: {
  page: number;
  limit: number;
  q?: string;
  visibility?: "public" | "private";
  subject?: string;
}): Promise<{ items: Record<string, unknown>[]; total: number }> {
  const match: Document = {};
  if (input.visibility) match.visibility = input.visibility;
  if (input.subject) match.subject = input.subject;
  if (input.q) {
    const regex = new RegExp(escapeRegex(input.q), "i");
    match.$or = [{ name: regex }, { description: regex }];
  }

  const pipeline: Document[] = [
    { $match: match },
    { $lookup: { from: "user", localField: "creatorId", foreignField: "_id", as: "creator" } },
    { $unwind: { path: "$creator", preserveNullAndEmptyArrays: true } },
    { $addFields: { memberCount: { $size: "$memberIds" } } },
    { $sort: { createdAt: -1 } },
    {
      $facet: {
        items: [{ $skip: (input.page - 1) * input.limit }, { $limit: input.limit }],
        total: [{ $count: "count" }],
      },
    },
  ];

  const [result] = await collections.studyGroups
    .aggregate<{
      items: Array<{
        _id: ObjectId;
        name: string;
        description: string;
        subject: string;
        coverImage: string | null;
        visibility: "public" | "private";
        maxMembers: number;
        memberCount: number;
        createdAt: Date;
        creator?: UserDoc;
      }>;
      total: Array<{ count: number }>;
    }>(pipeline)
    .toArray();

  const items = (result?.items ?? []).map((group) => {
    const creator = serializeUser(group.creator, { includeEmail: true });
    return {
      id: idString(group._id),
      name: group.name,
      description: group.description,
      subject: group.subject,
      coverImage: group.coverImage,
      visibility: group.visibility,
      maxMembers: group.maxMembers,
      memberCount: group.memberCount,
      createdAt: group.createdAt.toISOString(),
      creator: creator ? { id: creator.id, name: creator.name, email: creator.email } : null,
    };
  });

  return { items, total: result?.total[0]?.count ?? 0 };
}

export async function getAdminGroupDetail(idRaw: string): Promise<Record<string, unknown>> {
  const groupId = toObjectId(idRaw, "group id");
  const group = await collections.studyGroups.findOne({ _id: groupId });
  if (!group) throw notFound("Study group not found.");

  const [creator, members, pendingRequests] = await Promise.all([
    collections.users.findOne({ _id: group.creatorId }),
    collections.users.find({ _id: { $in: group.memberIds } }).toArray(),
    collections.groupJoinRequests.countDocuments({ groupId, status: "pending" }),
  ]);

  const managerKeys = new Set(group.managerIds.map((id) => idString(id)));
  return {
    id: idString(group._id),
    name: group.name,
    description: group.description,
    subject: group.subject,
    coverImage: group.coverImage,
    visibility: group.visibility,
    maxMembers: group.maxMembers,
    memberCount: group.memberIds.length,
    pendingRequests,
    createdAt: group.createdAt.toISOString(),
    creator: serializeUser(creator, { includeEmail: true }),
    members: members.map((member) => {
      const summary = serializeUser(member, { includeEmail: true })!;
      return {
        id: summary.id,
        name: summary.name,
        email: summary.email,
        image: summary.image,
        isManager: managerKeys.has(summary.id),
      };
    }),
  };
}

export async function listAdminResources(input: {
  page: number;
  limit: number;
  q?: string;
  subject?: string;
  type?: string;
}): Promise<{ items: Record<string, unknown>[]; total: number }> {
  const filter: Document = {};
  if (input.subject) filter.subject = input.subject;
  if (input.type) filter.type = input.type;
  if (input.q) filter.title = new RegExp(escapeRegex(input.q), "i");

  const [docs, total] = await Promise.all([
    collections.resources
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((input.page - 1) * input.limit)
      .limit(input.limit)
      .toArray(),
    collections.resources.countDocuments(filter),
  ]);

  const [users, groups] = await Promise.all([
    collections.users
      .find({ _id: { $in: docs.map((doc) => doc.uploadedBy) } })
      .toArray(),
    collections.studyGroups
      .find({
        _id: {
          $in: docs
            .map((doc) => doc.groupId)
            .filter((id): id is ObjectId => Boolean(id)),
        },
      })
      .project({ name: 1 })
      .toArray(),
  ]);
  const userMap = new Map(users.map((user) => [idString(user._id), user]));
  const groupMap = new Map(groups.map((group) => [idString(group._id), group]));

  return {
    items: docs.map((resource) => {
      const uploader = serializeUser(userMap.get(idString(resource.uploadedBy)), {
        includeEmail: true,
      });
      return {
        id: idString(resource._id),
        title: resource.title,
        description: resource.description,
        subject: resource.subject,
        type: resource.type,
        url: resource.url,
        createdAt: resource.createdAt.toISOString(),
        uploader: uploader ? { id: uploader.id, name: uploader.name, email: uploader.email } : null,
        group: resource.groupId
          ? { id: idString(resource.groupId), name: groupMap.get(idString(resource.groupId))?.name ?? "Deleted group" }
          : null,
      };
    }),
    total,
  };
}

export async function listAdminSessions(input: {
  page: number;
  limit: number;
  q?: string;
  status?: string;
}): Promise<{ items: Record<string, unknown>[]; total: number }> {
  const filter: Document = {};
  if (input.status) filter.status = input.status;
  if (input.q) filter.title = new RegExp(escapeRegex(input.q), "i");

  const [docs, total] = await Promise.all([
    collections.studySessions
      .find(filter)
      .sort({ date: -1, startTime: -1 })
      .skip((input.page - 1) * input.limit)
      .limit(input.limit)
      .toArray(),
    collections.studySessions.countDocuments(filter),
  ]);

  const [users, groups] = await Promise.all([
    collections.users
      .find({ _id: { $in: docs.map((doc) => doc.organizerId) } })
      .toArray(),
    collections.studyGroups
      .find({
        _id: {
          $in: docs
            .map((doc) => doc.groupId)
            .filter((id): id is ObjectId => Boolean(id)),
        },
      })
      .project({ name: 1 })
      .toArray(),
  ]);
  const userMap = new Map(users.map((user) => [idString(user._id), user]));
  const groupMap = new Map(groups.map((group) => [idString(group._id), group]));

  return {
    items: docs.map((session) => {
      const organizer = serializeUser(userMap.get(idString(session.organizerId)), {
        includeEmail: true,
      });
      return {
        id: idString(session._id),
        title: session.title,
        subject: session.subject,
        date: session.date,
        startTime: session.startTime,
        endTime: session.endTime,
        meetingType: session.meetingType,
        status: session.status,
        participantCount: session.participantIds.length,
        createdAt: session.createdAt.toISOString(),
        organizer: organizer ? { id: organizer.id, name: organizer.name, email: organizer.email } : null,
        group: session.groupId
          ? { id: idString(session.groupId), name: groupMap.get(idString(session.groupId))?.name ?? "Deleted group" }
          : null,
      };
    }),
    total,
  };
}

export async function deleteAdminGroup(admin: AuthUser, groupId: string): Promise<void> {
  await deleteGroup(admin, groupId);
}

export async function deleteAdminSession(admin: AuthUser, sessionId: string): Promise<void> {
  await deleteSession(admin, sessionId);
}

export async function listAdminActivities(): Promise<Record<string, unknown>[]> {
  const docs = await collections.activities
    .find({})
    .sort({ createdAt: -1 })
    .limit(30)
    .toArray();
  const users = await collections.users
    .find({ _id: { $in: docs.map((doc) => doc.userId) } })
    .project({ name: 1, email: 1 })
    .toArray();
  const userMap = new Map(users.map((user) => [idString(user._id), user]));

  return docs.map((doc) => {
    const user = userMap.get(idString(doc.userId));
    return {
      id: idString(doc._id as ObjectId),
      type: doc.type,
      message: doc.message,
      createdAt: doc.createdAt.toISOString(),
      user: user ? { id: idString(user._id), name: user.name, email: user.email } : null,
    };
  });
}

export async function getPlatformSettings(): Promise<Record<string, unknown>> {
  return {
    appName: "StudyPartner",
    environment: env.NODE_ENV,
    databaseName: env.MONGODB_DB,
    googleAuthEnabled: env.googleEnabled,
    fileStorageProvider: env.cloudinaryEnabled ? "cloudinary" : "external-url-only",
    clientOrigin: env.CLIENT_URL,
    apiBaseUrl: env.BETTER_AUTH_URL,
    uploadsEnabled: env.cloudinaryEnabled,
  };
}
