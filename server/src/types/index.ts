import type { ObjectId } from "mongodb";

export type Role = "scholar" | "admin";
export type UserStatus = "active" | "suspended";
export type PartnerRequestStatus = "pending" | "accepted" | "rejected" | "cancelled";
export type GroupVisibility = "public" | "private";
export type JoinRequestStatus = "pending" | "accepted" | "rejected" | "cancelled";
export type SessionStatus = "scheduled" | "completed" | "cancelled";
export type InvitationStatus = "pending" | "accepted" | "declined";
export type ResourceType = "pdf" | "document" | "link" | "notes";
export type ReportTargetType = "user" | "group" | "resource" | "session";
export type ReportStatus = "open" | "reviewed" | "resolved" | "dismissed";
export type NotificationType =
  | "partner_request"
  | "partner_accepted"
  | "group_join_request"
  | "group_join_accepted"
  | "group_join_rejected"
  | "group_member_removed"
  | "session_invitation"
  | "session_updated"
  | "session_cancelled"
  | "session_completed"
  | "resource_shared"
  | "report_received"
  | "account_status";

/** Better Auth `user` collection (plus our role/status fields). */
export interface UserDoc {
  _id?: ObjectId;
  id?: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role: Role;
  status: UserStatus;
  suspendedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ScholarProfileDoc {
  _id?: ObjectId;
  userId: ObjectId;
  bio: string;
  institution: string;
  educationLevel: string;
  department: string;
  subjects: string[];
  studyMethods: string[];
  availableDays: string[];
  preferredTime: string;
  learningGoals: string;
  location: string;
  visibility: "public" | "private";
  createdAt: Date;
  updatedAt: Date;
}

export interface PartnerRequestDoc {
  _id?: ObjectId;
  fromUserId: ObjectId;
  toUserId: ObjectId;
  message: string;
  status: PartnerRequestStatus;
  respondedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface StudyGroupDoc {
  _id?: ObjectId;
  name: string;
  description: string;
  subject: string;
  coverImage: string | null;
  maxMembers: number;
  visibility: GroupVisibility;
  creatorId: ObjectId;
  memberIds: ObjectId[];
  managerIds: ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

export interface GroupJoinRequestDoc {
  _id?: ObjectId;
  groupId: ObjectId;
  userId: ObjectId;
  message: string;
  status: JoinRequestStatus;
  respondedBy?: ObjectId | null;
  respondedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface StudySessionDoc {
  _id?: ObjectId;
  title: string;
  description: string;
  subject: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  meetingType: "online" | "offline";
  location: string;
  meetingLink: string;
  organizerId: ObjectId;
  groupId: ObjectId | null;
  participantIds: ObjectId[];
  status: SessionStatus;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SessionInvitationDoc {
  _id?: ObjectId;
  sessionId: ObjectId;
  inviteeId: ObjectId;
  inviterId: ObjectId;
  status: InvitationStatus;
  respondedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ResourceDoc {
  _id?: ObjectId;
  title: string;
  description: string;
  subject: string;
  type: ResourceType;
  url: string;
  uploadedBy: ObjectId;
  groupId: ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationDoc {
  _id?: ObjectId;
  userId: ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
  read: boolean;
  createdAt: Date;
}

export interface ReportDoc {
  _id?: ObjectId;
  reporterId: ObjectId;
  targetType: ReportTargetType;
  targetId: ObjectId;
  targetOwnerId?: ObjectId | null;
  reason: string;
  details: string;
  status: ReportStatus;
  resolutionNote?: string;
  reviewedBy?: ObjectId | null;
  reviewedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ActivityDoc {
  _id?: ObjectId;
  userId: ObjectId;
  type: string;
  message: string;
  meta?: Record<string, unknown>;
  createdAt: Date;
}

export interface ContactMessageDoc {
  _id?: ObjectId;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt: Date;
}

/** Authenticated principal attached by the auth middleware. */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: UserStatus;
  image?: string | null;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      authUser?: AuthUser;
      valid?: {
        body?: unknown;
        query?: unknown;
        params?: unknown;
      };
    }
  }
}
