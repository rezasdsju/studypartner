import { ObjectId, type Document } from "mongodb";
import { collections } from "../config/db.js";
import type {
  AuthUser,
  InvitationStatus,
  SessionInvitationDoc,
  StudySessionDoc,
  UserDoc,
} from "../types/index.js";
import { badRequest, conflict, forbidden, notFound } from "../utils/http.js";
import { escapeRegex, idString, toObjectId, uniqueObjectIds } from "../utils/ids.js";
import { serializeUser } from "../utils/serialize.js";
import { recordActivity } from "./activity.service.js";
import { notify, notifyMany } from "./notification.service.js";
import { arePartners } from "./partner.service.js";
import { getGroupMemberIds, requireGroupMembership } from "./group.service.js";

export interface SessionPerson {
  id: string;
  name: string;
  image: string | null;
}

export interface SessionInvitationView {
  id: string;
  invitee: SessionPerson | null;
  status: InvitationStatus;
}

export interface SessionView {
  id: string;
  title: string;
  description: string;
  subject: string;
  date: string;
  startTime: string;
  endTime: string;
  meetingType: "online" | "offline";
  location: string;
  meetingLink: string;
  status: StudySessionDoc["status"];
  organizer: SessionPerson | null;
  group: { id: string; name: string } | null;
  participants: SessionPerson[];
  invitations: SessionInvitationView[];
  myInvitation: { id: string; status: InvitationStatus } | null;
  isOrganizer: boolean;
  canManage: boolean;
  createdAt: string;
}

type SessionWithId = StudySessionDoc & { _id: ObjectId };

function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

function person(user: UserDoc | undefined): SessionPerson | null {
  const summary = serializeUser(user, { includeEmail: false });
  return summary ? { id: summary.id, name: summary.name, image: summary.image } : null;
}

async function hydrate(
  sessions: SessionWithId[],
  viewerId: ObjectId,
): Promise<SessionView[]> {
  if (sessions.length === 0) return [];
  const sessionIds = sessions.map((session) => session._id);
  const [users, groups, invitations] = await Promise.all([
    collections.users
      .find({
        _id: {
          $in: uniqueObjectIds(
            sessions.flatMap((session) => [session.organizerId, ...session.participantIds]),
          ),
        },
      })
      .toArray(),
    collections.studyGroups
      .find({
        _id: {
          $in: uniqueObjectIds(
            sessions.map((session) => session.groupId).filter((id): id is ObjectId => Boolean(id)),
          ),
        },
      })
      .project({ name: 1 })
      .toArray(),
    collections.sessionInvitations
      .find({ sessionId: { $in: sessionIds } })
      .sort({ createdAt: 1 })
      .toArray(),
  ]);

  const userMap = new Map(users.map((user) => [idString(user._id), user]));
  const groupMap = new Map(groups.map((group) => [idString(group._id), group]));
  const invitationMap = new Map<string, SessionInvitationDoc[]>();
  for (const invitation of invitations) {
    const key = idString(invitation.sessionId);
    const list = invitationMap.get(key) ?? [];
    list.push(invitation);
    invitationMap.set(key, list);
  }

  return sessions.map((session) => {
    const key = idString(session._id);
    const sessionInvitations = invitationMap.get(key) ?? [];
    const mine = sessionInvitations.find((invitation) => invitation.inviteeId.equals(viewerId));
    const organizer = userMap.get(idString(session.organizerId));
    const group = session.groupId ? groupMap.get(idString(session.groupId)) : null;
    return {
      id: key,
      title: session.title,
      description: session.description,
      subject: session.subject,
      date: session.date,
      startTime: session.startTime,
      endTime: session.endTime,
      meetingType: session.meetingType,
      location: session.location,
      meetingLink: session.meetingLink,
      status: session.status,
      organizer: person(organizer),
      group: group ? { id: idString(group._id), name: group.name } : null,
      participants: session.participantIds
        .map((participantId) => person(userMap.get(idString(participantId))))
        .filter((value): value is SessionPerson => value !== null),
      invitations: sessionInvitations.map((invitation) => ({
        id: idString(invitation._id!),
        invitee: person(userMap.get(idString(invitation.inviteeId))),
        status: invitation.status,
      })),
      myInvitation: mine ? { id: idString(mine._id!), status: mine.status } : null,
      isOrganizer: session.organizerId.equals(viewerId),
      canManage: session.organizerId.equals(viewerId),
      createdAt: session.createdAt.toISOString(),
    };
  });
}

async function invitedSessionIds(userId: ObjectId): Promise<ObjectId[]> {
  const invitations = await collections.sessionInvitations
    .find({ inviteeId: userId }, { projection: { sessionId: 1 } })
    .toArray();
  return invitations.map((invitation) => invitation.sessionId);
}

export interface ListSessionsInput {
  page: number;
  limit: number;
  scope: "upcoming" | "past" | "all" | "invited" | "organized";
  groupId?: string;
  status?: StudySessionDoc["status"];
  q?: string;
}

export async function listSessions(
  user: AuthUser,
  input: ListSessionsInput,
): Promise<{ items: SessionView[]; total: number }> {
  const userId = new ObjectId(user.id);
  const invitations = await invitedSessionIds(userId);
  const today = todayString();

  const access: Document[] = [{ organizerId: userId }, { participantIds: userId }];
  if (invitations.length > 0) access.push({ _id: { $in: invitations } });

  const filter: Document = { $or: access };

  if (input.scope === "invited") {
    filter._id = { $in: invitations };
    filter.organizerId = { $ne: userId };
    filter.participantIds = { $ne: userId };
  }
  if (input.scope === "organized") filter.organizerId = userId;

  if (input.scope === "upcoming") {
    filter.status = "scheduled";
    filter.date = { $gte: today };
  } else if (input.scope === "past") {
    filter.$and = [
      {
        $or: [
          { date: { $lt: today } },
          { status: { $in: ["completed", "cancelled"] } },
        ],
      },
    ];
  }

  if (input.status) filter.status = input.status;
  if (input.groupId) filter.groupId = toObjectId(input.groupId, "group id");
  if (input.q) {
    filter.title = new RegExp(escapeRegex(input.q), "i");
  }

  const sort: Record<string, 1 | -1> =
    input.scope === "past" ? { date: -1, startTime: -1 } : { date: 1, startTime: 1 };

  const [docs, total] = await Promise.all([
    collections.studySessions
      .find(filter)
      .sort(sort)
      .skip((input.page - 1) * input.limit)
      .limit(input.limit)
      .toArray(),
    collections.studySessions.countDocuments(filter),
  ]);

  return { items: await hydrate(docs, userId), total };
}

export async function getSession(
  user: AuthUser,
  sessionIdRaw: string,
): Promise<SessionView> {
  const sessionId = toObjectId(sessionIdRaw, "session id");
  const userId = new ObjectId(user.id);
  const session = await collections.studySessions.findOne({ _id: sessionId });
  if (!session) throw notFound("Study session not found.");

  const isInvitee = Boolean(
    await collections.sessionInvitations.findOne({ sessionId, inviteeId: userId }),
  );
  let groupMember = false;
  if (session.groupId) {
    groupMember = (await getGroupMemberIds(session.groupId)).some((id) => id.equals(userId));
  }
  const allowed =
    session.organizerId.equals(userId) ||
    session.participantIds.some((id) => id.equals(userId)) ||
    isInvitee ||
    groupMember ||
    user.role === "admin";
  if (!allowed) throw forbidden("You do not have access to this session.");

  const [view] = await hydrate([session], userId);
  return view!;
}

async function assertInviteesAllowed(
  organizerId: ObjectId,
  inviteeIds: ObjectId[],
  groupId: ObjectId | null,
): Promise<void> {
  const filtered = inviteeIds.filter((id) => !id.equals(organizerId));
  if (filtered.length === 0) return;

  const users = await collections.users
    .find({ _id: { $in: filtered } })
    .toArray();
  if (users.length !== filtered.length) {
    throw badRequest("One or more invited scholars could not be found.");
  }
  if (users.some((user) => user.status !== "active" || user.role !== "scholar")) {
    throw badRequest("You can only invite active scholars.");
  }

  const groupMemberIds = groupId
    ? (await getGroupMemberIds(groupId)).map((id) => idString(id))
    : [];

  const partnerDocs = await collections.partnerRequests
    .find(
      {
        status: "accepted",
        $or: [{ fromUserId: organizerId }, { toUserId: organizerId }],
      },
      { projection: { fromUserId: 1, toUserId: 1 } },
    )
    .toArray();
  const partnerIds = new Set(
    partnerDocs.map((doc) =>
      doc.fromUserId.equals(organizerId) ? idString(doc.toUserId) : idString(doc.fromUserId),
    ),
  );
  const groupSet = new Set(groupMemberIds);

  const invalid = filtered.filter(
    (id) => !partnerIds.has(idString(id)) && !groupSet.has(idString(id)),
  );
  if (invalid.length > 0) {
    const names = users
      .filter((user) => invalid.some((id) => id.equals(user._id)))
      .map((user) => user.name)
      .slice(0, 3);
    throw badRequest(
      `You can only invite study partners or members of the selected group. Remove: ${names.join(", ")}.`,
    );
  }
}

function assertFuture(date: string, startTime: string): void {
  const start = new Date(`${date}T${startTime}:00`);
  if (Number.isNaN(start.getTime())) throw badRequest("Invalid session date or time.");
  if (start.getTime() < Date.now() - 5 * 60 * 1000) {
    throw badRequest("Choose a date and start time in the future.");
  }
}

export interface CreateSessionInput {
  title: string;
  description?: string;
  subject: string;
  date: string;
  startTime: string;
  endTime: string;
  meetingType: "online" | "offline";
  location?: string;
  meetingLink?: string;
  groupId?: string | null;
  inviteeIds?: string[];
}

export async function createSession(
  user: AuthUser,
  input: CreateSessionInput,
): Promise<SessionView> {
  const organizerId = new ObjectId(user.id);
  const groupId = input.groupId ? toObjectId(input.groupId, "group id") : null;
  if (groupId) await requireGroupMembership(groupId, organizerId);

  const inviteeIds = uniqueObjectIds(input.inviteeIds ?? []).filter(
    (id) => !id.equals(organizerId),
  );
  await assertInviteesAllowed(organizerId, inviteeIds, groupId);
  assertFuture(input.date, input.startTime);

  if (input.meetingType === "online" && !input.meetingLink) {
    throw badRequest("Add a meeting link for online sessions.");
  }
  if (input.meetingType === "offline" && !input.location) {
    throw badRequest("Add a location for in-person sessions.");
  }

  const now = new Date();
  const result = await collections.studySessions.insertOne({
    title: input.title,
    description: input.description ?? "",
    subject: input.subject,
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    meetingType: input.meetingType,
    location: input.location ?? "",
    meetingLink: input.meetingLink ?? "",
    organizerId,
    groupId,
    participantIds: [organizerId],
    status: "scheduled",
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  if (inviteeIds.length > 0) {
    await collections.sessionInvitations.insertMany(
      inviteeIds.map((inviteeId) => ({
        sessionId: result.insertedId,
        inviteeId,
        inviterId: organizerId,
        status: "pending" as const,
        respondedAt: null,
        createdAt: now,
        updatedAt: now,
      })),
    );
    await notifyMany(
      inviteeIds.map((inviteeId) => ({
        userId: inviteeId,
        type: "session_invitation" as const,
        title: "Study session invitation",
        message: `${user.name} invited you to "${input.title}" on ${input.date} at ${input.startTime}.`,
        link: "/dashboard/scholar/sessions",
      })),
    );
  }

  await recordActivity(
    organizerId,
    "session_created",
    `Scheduled the study session "${input.title}".`,
  );

  const created = await collections.studySessions.findOne({ _id: result.insertedId });
  const [view] = await hydrate([created as SessionWithId], organizerId);
  return view!;
}

export interface UpdateSessionInput {
  title?: string;
  description?: string;
  subject?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  meetingType?: "online" | "offline";
  location?: string;
  meetingLink?: string;
  groupId?: string | null;
  status?: StudySessionDoc["status"];
  inviteeIds?: string[];
}

export async function updateSession(
  user: AuthUser,
  sessionIdRaw: string,
  input: UpdateSessionInput,
): Promise<SessionView> {
  const sessionId = toObjectId(sessionIdRaw, "session id");
  const userId = new ObjectId(user.id);
  const session = await collections.studySessions.findOne({ _id: sessionId });
  if (!session) throw notFound("Study session not found.");
  if (!session.organizerId.equals(userId) && user.role !== "admin") {
    throw forbidden("Only the organizer can update this session.");
  }

  const next = {
    ...session,
    ...input,
    groupId:
      input.groupId === undefined
        ? session.groupId
        : input.groupId
          ? toObjectId(input.groupId, "group id")
          : null,
  };

  if (next.endTime <= next.startTime) {
    throw badRequest("The end time must be after the start time.");
  }
  if (next.meetingType === "online" && !next.meetingLink) {
    throw badRequest("Add a meeting link for online sessions.");
  }
  if (next.meetingType === "offline" && !next.location) {
    throw badRequest("Add a location for in-person sessions.");
  }
  if (next.groupId && !next.groupId.equals(session.groupId ?? new ObjectId())) {
    await requireGroupMembership(next.groupId, userId);
  }

  if (
    (input.date && input.date !== session.date) ||
    (input.startTime && input.startTime !== session.startTime)
  ) {
    assertFuture(next.date, next.startTime);
  }

  const inviteeIds = input.inviteeIds ? uniqueObjectIds(input.inviteeIds) : [];
  if (inviteeIds.length > 0) {
    await assertInviteesAllowed(userId, inviteeIds, next.groupId ?? null);
  }

  const now = new Date();
  const set: Record<string, unknown> = {
    title: next.title,
    description: next.description,
    subject: next.subject,
    date: next.date,
    startTime: next.startTime,
    endTime: next.endTime,
    meetingType: next.meetingType,
    location: next.location,
    meetingLink: next.meetingLink,
    groupId: next.groupId,
    status: next.status,
    updatedAt: now,
  };
  if (next.status === "completed" && !session.completedAt) set.completedAt = now;

  await collections.studySessions.updateOne({ _id: sessionId }, { $set: set });

  const existingInvitations = await collections.sessionInvitations
    .find({ sessionId }, { projection: { inviteeId: 1 } })
    .toArray();
  const existingSet = new Set(existingInvitations.map((invitation) => idString(invitation.inviteeId)));
  const newInvitees = inviteeIds.filter((id) => !existingSet.has(idString(id)));

  if (newInvitees.length > 0) {
    await collections.sessionInvitations.insertMany(
      newInvitees.map((inviteeId) => ({
        sessionId,
        inviteeId,
        inviterId: userId,
        status: "pending" as const,
        respondedAt: null,
        createdAt: now,
        updatedAt: now,
      })),
    );
    await notifyMany(
      newInvitees.map((inviteeId) => ({
        userId: inviteeId,
        type: "session_invitation" as const,
        title: "Study session invitation",
        message: `${user.name} invited you to "${next.title}" on ${next.date} at ${next.startTime}.`,
        link: "/dashboard/scholar/sessions",
      })),
    );
  }

  const recipients = uniqueObjectIds([
    ...session.participantIds,
    ...existingInvitations.map((invitation) => invitation.inviteeId),
    ...newInvitees,
  ]).filter((id) => !id.equals(userId));

  const cancelled = next.status === "cancelled" && session.status !== "cancelled";
  const completed = next.status === "completed" && session.status !== "completed";

  if (recipients.length > 0 && (cancelled || completed || !cancelled)) {
    await notifyMany(
      recipients.map((recipientId) => ({
        userId: recipientId,
        type: cancelled ? ("session_cancelled" as const) : ("session_updated" as const),
        title: cancelled ? "Study session cancelled" : "Study session updated",
        message: cancelled
          ? `"${next.title}" on ${next.date} was cancelled.`
          : `"${next.title}" was updated by ${user.name}.`,
        link: "/dashboard/scholar/sessions",
      })),
    );
  }

  await recordActivity(
    userId,
    cancelled ? "session_cancelled" : "session_updated",
    cancelled ? `Cancelled the session "${next.title}".` : `Updated the session "${next.title}".`,
  );

  const updated = await collections.studySessions.findOne({ _id: sessionId });
  const [view] = await hydrate([updated as SessionWithId], userId);
  return view!;
}

export async function deleteSession(user: AuthUser, sessionIdRaw: string): Promise<void> {
  const sessionId = toObjectId(sessionIdRaw, "session id");
  const userId = new ObjectId(user.id);
  const session = await collections.studySessions.findOne({ _id: sessionId });
  if (!session) throw notFound("Study session not found.");
  if (!session.organizerId.equals(userId) && user.role !== "admin") {
    throw forbidden("Only the organizer can cancel this session.");
  }

  const invitations = await collections.sessionInvitations
    .find({ sessionId }, { projection: { inviteeId: 1 } })
    .toArray();

  await collections.sessionInvitations.deleteMany({ sessionId });
  await collections.studySessions.deleteOne({ _id: sessionId });

  const recipients = uniqueObjectIds([
    ...session.participantIds,
    ...invitations.map((invitation) => invitation.inviteeId),
  ]).filter((id) => !id.equals(userId));

  await notifyMany(
    recipients.map((recipientId) => ({
      userId: recipientId,
      type: "session_cancelled" as const,
      title: "Study session cancelled",
      message: `"${session.title}" on ${session.date} was cancelled.`,
      link: "/dashboard/scholar/sessions",
    })),
  );
  await recordActivity(userId, "session_cancelled", `Cancelled the session "${session.title}".`);
}

export async function respondToInvitation(
  user: AuthUser,
  sessionIdRaw: string,
  invitationIdRaw: string,
  action: "accept" | "decline",
): Promise<SessionView> {
  const sessionId = toObjectId(sessionIdRaw, "session id");
  const invitationId = toObjectId(invitationIdRaw, "invitation id");
  const userId = new ObjectId(user.id);

  const [session, invitation] = await Promise.all([
    collections.studySessions.findOne({ _id: sessionId }),
    collections.sessionInvitations.findOne({ _id: invitationId, sessionId }),
  ]);
  if (!session) throw notFound("Study session not found.");
  if (!invitation) throw notFound("Invitation not found.");
  if (!invitation.inviteeId.equals(userId)) {
    throw forbidden("This invitation belongs to another scholar.");
  }
  if (invitation.status !== "pending") throw conflict("This invitation was already answered.");
  if (session.status !== "scheduled") {
    throw conflict("This session is no longer accepting responses.");
  }

  const now = new Date();
  const status = action === "accept" ? "accepted" : "declined";

  await collections.sessionInvitations.updateOne(
    { _id: invitationId, status: "pending" },
    { $set: { status, respondedAt: now, updatedAt: now } },
  );

  if (action === "accept") {
    await collections.studySessions.updateOne(
      { _id: sessionId },
      { $addToSet: { participantIds: userId }, $set: { updatedAt: now } },
    );
    await recordActivity(userId, "session_joined", `Joined the session "${session.title}".`);
  }

  await notify({
    userId: session.organizerId,
    type: action === "accept" ? "session_updated" : "session_updated",
    title: action === "accept" ? "Session invitation accepted" : "Session invitation declined",
    message: `${user.name} ${action === "accept" ? "accepted" : "declined"} your invitation to "${session.title}".`,
    link: `/dashboard/scholar/sessions`,
  });

  const updated = await collections.studySessions.findOne({ _id: sessionId });
  const [view] = await hydrate([updated as SessionWithId], userId);
  return view!;
}

export async function countUpcomingSessions(userId: ObjectId): Promise<number> {
  return collections.studySessions.countDocuments({
    status: "scheduled",
    date: { $gte: todayString() },
    $or: [{ organizerId: userId }, { participantIds: userId }],
  });
}

export async function countCompletedSessions(userId: ObjectId): Promise<number> {
  return collections.studySessions.countDocuments({
    status: "completed",
    $or: [{ organizerId: userId }, { participantIds: userId }],
  });
}

export async function countMyInvitations(userId: ObjectId): Promise<number> {
  return collections.sessionInvitations.countDocuments({ inviteeId: userId, status: "pending" });
}
