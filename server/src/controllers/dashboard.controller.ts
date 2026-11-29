import { ObjectId } from "mongodb";
import { currentUser } from "../middleware/auth.js";
import { listActivities } from "../services/activity.service.js";
import { countMyGroups } from "../services/group.service.js";
import { unreadCount } from "../services/notification.service.js";
import {
  countPartners,
  countPendingIncoming,
  listReceivedRequests,
} from "../services/partner.service.js";
import { countMyResources } from "../services/resource.service.js";
import { getSuggestedScholars } from "../services/scholar.service.js";
import {
  countCompletedSessions,
  countUpcomingSessions,
  listSessions,
} from "../services/session.service.js";
import { asyncHandler, sendSuccess } from "../utils/http.js";

export const scholarDashboardController = asyncHandler(async (req, res) => {
  const user = currentUser(req);
  const userId = new ObjectId(user.id);

  const [
    partners,
    pendingRequests,
    joinedGroups,
    upcomingSessions,
    completedSessions,
    unreadNotifications,
    sharedResources,
  ] = await Promise.all([
    countPartners(userId),
    countPendingIncoming(userId),
    countMyGroups(userId),
    countUpcomingSessions(userId),
    countCompletedSessions(userId),
    unreadCount(userId),
    countMyResources(userId),
  ]);

  const [suggestions, activities, sessions, requests] = await Promise.all([
    getSuggestedScholars(userId, 4),
    listActivities(userId, 8),
    listSessions(user, { page: 1, limit: 5, scope: "upcoming" }),
    listReceivedRequests(user, 1, 3, "pending"),
  ]);

  sendSuccess(res, {
    stats: {
      partners,
      pendingRequests,
      joinedGroups,
      upcomingSessions,
      completedSessions,
      unreadNotifications,
      sharedResources,
    },
    suggestions,
    activities,
    upcomingSessions: sessions.items,
    incomingRequests: requests.items,
  });
});
