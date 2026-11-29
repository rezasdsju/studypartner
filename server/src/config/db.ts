import {
  MongoClient,
  type ClientSession,
  type Collection,
  type Db,
  MongoServerError,
} from "mongodb";
import { env } from "./env.js";
import type {
  ActivityDoc,
  ContactMessageDoc,
  GroupJoinRequestDoc,
  NotificationDoc,
  PartnerRequestDoc,
  ReportDoc,
  ResourceDoc,
  ScholarProfileDoc,
  SessionInvitationDoc,
  StudyGroupDoc,
  StudySessionDoc,
  UserDoc,
} from "../types/index.js";

export const client = new MongoClient(env.MONGODB_URI, {
  maxPoolSize: 20,
  retryWrites: true,
  serverSelectionTimeoutMS: 15_000,
});

export const db: Db = client.db(env.MONGODB_DB);

export const collections: {
  users: Collection<UserDoc>;
  scholarProfiles: Collection<ScholarProfileDoc>;
  partnerRequests: Collection<PartnerRequestDoc>;
  studyGroups: Collection<StudyGroupDoc>;
  groupJoinRequests: Collection<GroupJoinRequestDoc>;
  studySessions: Collection<StudySessionDoc>;
  sessionInvitations: Collection<SessionInvitationDoc>;
  resources: Collection<ResourceDoc>;
  notifications: Collection<NotificationDoc>;
  reports: Collection<ReportDoc>;
  activities: Collection<ActivityDoc>;
  contactMessages: Collection<ContactMessageDoc>;
  authSessions: Collection<Record<string, unknown>>;
  accounts: Collection<Record<string, unknown>>;
} = {
  users: db.collection<UserDoc>("user"),
  scholarProfiles: db.collection<ScholarProfileDoc>("scholarProfiles"),
  partnerRequests: db.collection<PartnerRequestDoc>("partnerRequests"),
  studyGroups: db.collection<StudyGroupDoc>("studyGroups"),
  groupJoinRequests: db.collection<GroupJoinRequestDoc>("groupJoinRequests"),
  studySessions: db.collection<StudySessionDoc>("studySessions"),
  sessionInvitations: db.collection<SessionInvitationDoc>("sessionInvitations"),
  resources: db.collection<ResourceDoc>("resources"),
  notifications: db.collection<NotificationDoc>("notifications"),
  reports: db.collection<ReportDoc>("reports"),
  activities: db.collection<ActivityDoc>("activities"),
  contactMessages: db.collection<ContactMessageDoc>("contactMessages"),
  authSessions: db.collection("session"),
  accounts: db.collection("account"),
};

export async function connectDB(): Promise<void> {
  await client.connect();
  await db.command({ ping: 1 });
}

export async function disconnectDB(): Promise<void> {
  await client.close();
}

function isTransactionUnsupported(error: unknown): boolean {
  if (error instanceof MongoServerError) {
    return error.code === 20 || error.code === 303 || error.codeName === "IllegalOperation";
  }
  return false;
}

/**
 * Run work inside a transaction when the deployment supports it (Atlas / replica
 * set). Falls back to sequential execution for standalone MongoDB servers.
 */
export async function runTransaction<T>(
  fn: (session: ClientSession | null) => Promise<T>,
): Promise<T> {
  const session = client.startSession();
  try {
    try {
      let result: T | undefined;
      await session.withTransaction(async () => {
        result = await fn(session);
      });
      return result as T;
    } catch (error) {
      if (isTransactionUnsupported(error)) {
        return fn(null);
      }
      throw error;
    }
  } finally {
    await session.endSession();
  }
}

/** Create all application indexes (idempotent). */
export async function ensureIndexes(): Promise<void> {
  await Promise.all([
    collections.users.createIndex({ role: 1, status: 1 }),
    collections.users.createIndex({ name: "text", email: "text" }, { name: "user_search_idx" }),
    collections.scholarProfiles.createIndex({ userId: 1 }, { unique: true }),
    collections.scholarProfiles.createIndex({ visibility: 1, subjects: 1 }),
    collections.scholarProfiles.createIndex({ institution: 1, educationLevel: 1 }),
    collections.partnerRequests.createIndex({ fromUserId: 1, toUserId: 1, status: 1 }),
    collections.partnerRequests.createIndex({ toUserId: 1, status: 1, createdAt: -1 }),
    collections.partnerRequests.createIndex(
      { fromUserId: 1, toUserId: 1 },
      {
        unique: true,
        partialFilterExpression: { status: "pending" },
        name: "partner_pending_unique",
      },
    ),
    collections.studyGroups.createIndex({ visibility: 1, subject: 1, createdAt: -1 }),
    collections.studyGroups.createIndex({ memberIds: 1 }),
    collections.studyGroups.createIndex({ creatorId: 1 }),
    collections.studyGroups.createIndex({ name: "text", description: "text", subject: "text" }),
    collections.groupJoinRequests.createIndex({ groupId: 1, status: 1 }),
    collections.groupJoinRequests.createIndex({ userId: 1, status: 1 }),
    collections.groupJoinRequests.createIndex(
      { groupId: 1, userId: 1 },
      {
        unique: true,
        partialFilterExpression: { status: "pending" },
        name: "join_pending_unique",
      },
    ),
    collections.studySessions.createIndex({ date: 1, startTime: 1 }),
    collections.studySessions.createIndex({ organizerId: 1, date: 1 }),
    collections.studySessions.createIndex({ participantIds: 1, date: 1 }),
    collections.studySessions.createIndex({ groupId: 1, date: 1 }),
    collections.sessionInvitations.createIndex(
      { sessionId: 1, inviteeId: 1 },
      { unique: true },
    ),
    collections.sessionInvitations.createIndex({ inviteeId: 1, status: 1 }),
    collections.resources.createIndex({ subject: 1, type: 1, createdAt: -1 }),
    collections.resources.createIndex({ uploadedBy: 1, createdAt: -1 }),
    collections.resources.createIndex({ groupId: 1, createdAt: -1 }),
    collections.resources.createIndex({ title: "text", description: "text" }),
    collections.notifications.createIndex({ userId: 1, read: 1, createdAt: -1 }),
    collections.notifications.createIndex({ userId: 1, createdAt: -1 }),
    collections.reports.createIndex({ status: 1, createdAt: -1 }),
    collections.reports.createIndex({ reporterId: 1, createdAt: -1 }),
    collections.reports.createIndex(
      { reporterId: 1, targetType: 1, targetId: 1 },
      {
        unique: true,
        partialFilterExpression: { status: "open" },
        name: "report_open_unique",
      },
    ),
    collections.activities.createIndex({ userId: 1, createdAt: -1 }),
    collections.activities.createIndex({ createdAt: -1 }),
    collections.contactMessages.createIndex({ createdAt: -1 }),
    collections.contactMessages.createIndex({ read: 1 }),
  ]);
}
