export type Role = "scholar" | "admin";
export type UserStatus = "active" | "suspended";
export type PartnerRequestStatus = "pending" | "accepted" | "rejected" | "cancelled";
export type GroupVisibility = "public" | "private";
export type SessionStatus = "scheduled" | "completed" | "cancelled";
export type InvitationStatus = "pending" | "accepted" | "declined";
export type ResourceType = "pdf" | "document" | "link" | "notes";
export type ReportTargetType = "user" | "group" | "resource" | "session";
export type ReportStatus = "open" | "reviewed" | "resolved" | "dismissed";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  unread?: number;
}

export interface User {
  id: string;
  name: string;
  email?: string;
  image: string | null;
  role?: Role;
  status?: UserStatus;
  createdAt?: string;
}

export interface ScholarProfile {
  id: string;
  userId: string;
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
  visibility: GroupVisibility;
  createdAt?: string;
  updatedAt?: string;
}

export interface RelationshipState {
  isPartner: boolean;
  outgoingPendingId: string | null;
  incomingPendingId: string | null;
}

export interface ScholarListItem {
  id: string;
  name: string;
  image: string | null;
  email?: string;
  profile: ScholarProfile | null;
  relationship: RelationshipState;
  matchReasons?: string[];
  score?: number;
}

export interface PartnerUser {
  id: string;
  name: string;
  image: string | null;
  email?: string;
  profile: ScholarProfile | null;
}

export interface PartnerRequest {
  id: string;
  message: string;
  status: PartnerRequestStatus;
  direction: "incoming" | "outgoing";
  createdAt: string;
  respondedAt: string | null;
  otherUser: PartnerUser | null;
}

export interface GroupMember {
  id: string;
  name: string;
  image: string | null;
  isManager: boolean;
}

export interface Group {
  id: string;
  name: string;
  description: string;
  subject: string;
  coverImage: string | null;
  maxMembers: number;
  memberCount: number;
  visibility: GroupVisibility;
  creator: { id: string; name: string; image: string | null } | null;
  members?: GroupMember[];
  isMember: boolean;
  isManager: boolean;
  isCreator: boolean;
  hasPendingRequest: boolean;
  joinRequest?: { id: string; status: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface JoinRequest {
  id: string;
  message: string;
  status: string;
  createdAt: string;
  user: { id: string; name: string; image: string | null; email?: string } | null;
}

export interface SessionPerson {
  id: string;
  name: string;
  image: string | null;
}

export interface SessionInvitation {
  id: string;
  invitee: SessionPerson | null;
  status: InvitationStatus;
}

export interface StudySession {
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
  status: SessionStatus;
  organizer: SessionPerson | null;
  group: { id: string; name: string } | null;
  participants: SessionPerson[];
  invitations: SessionInvitation[];
  myInvitation: { id: string; status: InvitationStatus } | null;
  isOrganizer: boolean;
  canManage: boolean;
  createdAt: string;
}

export interface Resource {
  id: string;
  title: string;
  description: string;
  subject: string;
  type: ResourceType;
  url: string;
  uploader: { id: string; name: string; image: string | null } | null;
  group: { id: string; name: string } | null;
  isOwner: boolean;
  canDelete: boolean;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string;
  read: boolean;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  type: string;
  message: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

export interface Report {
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

export interface DashboardData {
  stats: {
    partners: number;
    pendingRequests: number;
    joinedGroups: number;
    upcomingSessions: number;
    completedSessions: number;
    unreadNotifications: number;
    sharedResources: number;
  };
  suggestions: ScholarListItem[];
  activities: ActivityItem[];
  upcomingSessions: StudySession[];
  incomingRequests: PartnerRequest[];
}

export interface AdminStats {
  totalScholars: number;
  activeScholars: number;
  suspendedScholars: number;
  totalGroups: number;
  totalSessions: number;
  totalResources: number;
  pendingReports: number;
  completedSessions: number;
  upcomingSessions: number;
}

export interface AdminOverview {
  stats: AdminStats;
  recentUsers: User[];
  recentReports: Array<{
    id: string;
    targetType: ReportTargetType;
    reason: string;
    status: ReportStatus;
    createdAt: string;
  }>;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  status: UserStatus;
  createdAt: string;
  profile: ScholarProfile | null;
}

export interface AdminUserDetail {
  user: User;
  profile: ScholarProfile | null;
  stats: {
    partnerCount: number;
    groupCount: number;
    sessionCount: number;
    resourceCount: number;
    reportsAgainst: number;
  };
}

export interface AdminGroup {
  id: string;
  name: string;
  description: string;
  subject: string;
  coverImage: string | null;
  visibility: GroupVisibility;
  maxMembers: number;
  memberCount: number;
  createdAt: string;
  creator: { id: string; name: string; email?: string } | null;
}

export interface AdminGroupDetail {
  id: string;
  name: string;
  description: string;
  subject: string;
  coverImage: string | null;
  visibility: GroupVisibility;
  maxMembers: number;
  memberCount: number;
  pendingRequests: number;
  createdAt: string;
  creator: User | null;
  members: Array<{ id: string; name: string; email?: string; image: string | null; isManager: boolean }>;
}

export interface AdminResource {
  id: string;
  title: string;
  description: string;
  subject: string;
  type: ResourceType;
  url: string;
  createdAt: string;
  uploader: { id: string; name: string; email?: string } | null;
  group: { id: string; name: string } | null;
}

export interface AdminSession {
  id: string;
  title: string;
  subject: string;
  date: string;
  startTime: string;
  endTime: string;
  meetingType: "online" | "offline";
  status: SessionStatus;
  participantCount: number;
  createdAt: string;
  organizer: { id: string; name: string; email?: string } | null;
  group: { id: string; name: string } | null;
}

export interface AdminActivity {
  id: string;
  type: string;
  message: string;
  createdAt: string;
  user: { id: string; name: string; email?: string } | null;
}

export interface PlatformSettings {
  appName: string;
  environment: string;
  databaseName: string;
  googleAuthEnabled: boolean;
  fileStorageProvider: string;
  clientOrigin: string;
  apiBaseUrl: string;
  uploadsEnabled: boolean;
}
