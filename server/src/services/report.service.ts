import { MongoServerError, ObjectId } from "mongodb";
import { collections } from "../config/db.js";
import type {
  AuthUser,
  ReportDoc,
  ReportStatus,
  ReportTargetType,
} from "../types/index.js";
import { badRequest, conflict, notFound } from "../utils/http.js";
import { idString, toObjectId } from "../utils/ids.js";
import { serializeUser } from "../utils/serialize.js";
import { recordActivity } from "./activity.service.js";
import { notify } from "./notification.service.js";
import { deleteGroup } from "./group.service.js";
import { deleteSession } from "./session.service.js";

export interface ReportView {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  reason: string;
  details: string;
  status: ReportStatus;
  resolutionNote: string;
  reporter: { id: string; name: string; email?: string } | null;
  targetOwner: { id: string; name: string; email?: string } | null;
  createdAt: string;
  updatedAt: string;
}

interface ResolvedTarget {
  label: string;
  ownerId: ObjectId | null;
}

async function resolveTarget(type: ReportTargetType, id: ObjectId): Promise<ResolvedTarget> {
  switch (type) {
    case "user": {
      const user = await collections.users.findOne({ _id: id });
      return { label: user?.name ?? "Unknown user", ownerId: user?._id ?? null };
    }
    case "group": {
      const group = await collections.studyGroups.findOne({ _id: id });
      return { label: group?.name ?? "Deleted group", ownerId: group?.creatorId ?? null };
    }
    case "resource": {
      const resource = await collections.resources.findOne({ _id: id });
      return { label: resource?.title ?? "Deleted resource", ownerId: resource?.uploadedBy ?? null };
    }
    case "session": {
      const session = await collections.studySessions.findOne({ _id: id });
      return { label: session?.title ?? "Deleted session", ownerId: session?.organizerId ?? null };
    }
  }
}

export async function createReport(
  user: AuthUser,
  input: { targetType: ReportTargetType; targetId: string; reason: string; details?: string },
): Promise<ReportView> {
  const reporterId = new ObjectId(user.id);
  const targetId = toObjectId(input.targetId, "target id");

  if (input.targetType === "user" && targetId.equals(reporterId)) {
    throw badRequest("You cannot report yourself.");
  }

  const target = await resolveTarget(input.targetType, targetId);
  if (!target.ownerId) throw notFound("The reported item no longer exists.");
  if (target.ownerId.equals(reporterId) && input.targetType !== "user") {
    throw badRequest("You cannot report your own content.");
  }

  const now = new Date();
  try {
    const result = await collections.reports.insertOne({
      reporterId,
      targetType: input.targetType,
      targetId,
      targetOwnerId: target.ownerId,
      reason: input.reason,
      details: input.details ?? "",
      status: "open",
      resolutionNote: "",
      reviewedBy: null,
      reviewedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    const admins = await collections.users
      .find({ role: "admin", status: "active" }, { projection: { _id: 1 } })
      .toArray();
    await Promise.all(
      admins.map((admin) =>
        notify({
          userId: admin._id,
          type: "report_received",
          title: "New moderation report",
          message: `${user.name} reported a ${input.targetType}: ${input.reason}`,
          link: "/dashboard/admin/reports",
        }),
      ),
    );
    await recordActivity(reporterId, "report_created", `Reported a ${input.targetType}.`);

    const created = await collections.reports.findOne({ _id: result.insertedId });
    const [view] = await hydrateReports([created as ReportDoc & { _id: ObjectId }]);
    return view!;
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw conflict("You already have an open report for this item.");
    }
    throw error;
  }
}

async function hydrateReports(reports: Array<ReportDoc & { _id: ObjectId }>): Promise<ReportView[]> {
  if (reports.length === 0) return [];

  const userIds = new Map<string, ObjectId>();
  for (const report of reports) {
    userIds.set(idString(report.reporterId), report.reporterId);
    if (report.targetOwnerId) userIds.set(idString(report.targetOwnerId), report.targetOwnerId);
  }

  const [users, targets] = await Promise.all([
    collections.users.find({ _id: { $in: [...userIds.values()] } }).toArray(),
    Promise.all(
      reports.map(async (report) => ({
        id: idString(report._id),
        target: await resolveTarget(report.targetType, report.targetId),
      })),
    ),
  ]);

  const userMap = new Map(users.map((item) => [idString(item._id), item]));
  const targetMap = new Map(targets.map((entry) => [entry.id, entry.target]));

  return reports.map((report) => {
    const reporter = serializeUser(userMap.get(idString(report.reporterId)), { includeEmail: true });
    const owner = report.targetOwnerId
      ? serializeUser(userMap.get(idString(report.targetOwnerId)), { includeEmail: true })
      : null;
    const target = targetMap.get(idString(report._id));
    return {
      id: idString(report._id),
      targetType: report.targetType,
      targetId: idString(report.targetId),
      targetLabel: target?.label ?? "Removed item",
      reason: report.reason,
      details: report.details,
      status: report.status,
      resolutionNote: report.resolutionNote ?? "",
      reporter: reporter
        ? { id: reporter.id, name: reporter.name, email: reporter.email }
        : null,
      targetOwner: owner ? { id: owner.id, name: owner.name, email: owner.email } : null,
      createdAt: report.createdAt.toISOString(),
      updatedAt: report.updatedAt.toISOString(),
    };
  });
}

export async function listMyReports(
  user: AuthUser,
  page: number,
  limit: number,
): Promise<{ items: ReportView[]; total: number }> {
  const reporterId = new ObjectId(user.id);
  const filter = { reporterId };
  const [docs, total] = await Promise.all([
    collections.reports
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    collections.reports.countDocuments(filter),
  ]);
  return { items: await hydrateReports(docs), total };
}

export async function listReports(
  input: {
    page: number;
    limit: number;
    status?: ReportStatus;
    targetType?: ReportTargetType;
  },
  reporterId?: ObjectId,
): Promise<{ items: ReportView[]; total: number }> {
  const filter = {
    ...(reporterId ? { reporterId } : {}),
    ...(input.status ? { status: input.status } : {}),
    ...(input.targetType ? { targetType: input.targetType } : {}),
  };
  const [docs, total] = await Promise.all([
    collections.reports
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((input.page - 1) * input.limit)
      .limit(input.limit)
      .toArray(),
    collections.reports.countDocuments(filter),
  ]);
  return { items: await hydrateReports(docs), total };
}

export async function updateReport(
  admin: AuthUser,
  reportIdRaw: string,
  input: {
    status: ReportStatus;
    resolutionNote?: string;
    action?: "none" | "suspend_user" | "delete_content";
  },
): Promise<ReportView> {
  const reportId = toObjectId(reportIdRaw, "report id");
  const adminId = new ObjectId(admin.id);
  const report = await collections.reports.findOne({ _id: reportId });
  if (!report) throw notFound("Report not found.");

  let actionNote = "";

  if (input.action === "suspend_user" && report.targetOwnerId) {
    const owner = await collections.users.findOne({ _id: report.targetOwnerId });
    if (!owner) throw notFound("The reported user no longer exists.");
    if (owner.role === "admin") throw badRequest("Administrator accounts cannot be suspended here.");
    await collections.users.updateOne(
      { _id: owner._id },
      { $set: { status: "suspended", suspendedAt: new Date(), updatedAt: new Date() } },
    );
    await collections.authSessions.deleteMany({ userId: owner._id });
    await notify({
      userId: owner._id,
      type: "account_status",
      title: "Account suspended",
      message: "Your account was suspended following a moderation review.",
      link: "/contact",
    });
    actionNote = " The reported account was suspended.";
  }

  if (input.action === "delete_content") {
    if (report.targetType === "resource") {
      await collections.resources.deleteOne({ _id: report.targetId });
      actionNote = " The reported resource was removed.";
    } else if (report.targetType === "group") {
      await deleteGroup(admin, idString(report.targetId));
      actionNote = " The reported group was removed.";
    } else if (report.targetType === "session") {
      await deleteSession(admin, idString(report.targetId));
      actionNote = " The reported session was removed.";
    } else {
      throw badRequest("User reports cannot be resolved with delete_content. Suspend the account instead.");
    }
  }

  const now = new Date();
  await collections.reports.updateOne(
    { _id: reportId },
    {
      $set: {
        status: input.status,
        resolutionNote: `${input.resolutionNote ?? ""}${actionNote}`.trim(),
        reviewedBy: adminId,
        reviewedAt: now,
        updatedAt: now,
      },
    },
  );

  await notify({
    userId: report.reporterId,
    type: "report_received",
    title: "Your report was reviewed",
    message: `A moderator marked your report as ${input.status}.${actionNote}`,
    link: "/dashboard/scholar/settings",
  });
  await recordActivity(adminId, "report_reviewed", `Reviewed a report (${input.status}).`);

  const updated = await collections.reports.findOne({ _id: reportId });
  const [view] = await hydrateReports([updated as ReportDoc & { _id: ObjectId }]);
  return view!;
}

export async function countOpenReports(): Promise<number> {
  return collections.reports.countDocuments({ status: "open" });
}
