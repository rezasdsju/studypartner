import type { ObjectId } from "mongodb";
import { collections } from "../config/db.js";
import type { NotificationType } from "../types/index.js";
import { notFound } from "../utils/http.js";
import { idString } from "../utils/ids.js";

interface NotifyInput {
  userId: ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
}

export async function notify(input: NotifyInput): Promise<void> {
  await collections.notifications.insertOne({
    userId: input.userId,
    type: input.type,
    title: input.title,
    message: input.message,
    link: input.link,
    read: false,
    createdAt: new Date(),
  });
}

export async function notifyMany(inputs: NotifyInput[]): Promise<void> {
  if (inputs.length === 0) return;
  await collections.notifications.insertMany(
    inputs.map((input) => ({
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
      link: input.link,
      read: false,
      createdAt: new Date(),
    })),
  );
}

export interface SerializedNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
  read: boolean;
  createdAt: string;
}

export async function listNotifications(
  userId: ObjectId,
  page: number,
  limit: number,
): Promise<{ items: SerializedNotification[]; total: number; unread: number }> {
  const [docs, total, unread] = await Promise.all([
    collections.notifications
      .find({ userId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    collections.notifications.countDocuments({ userId }),
    collections.notifications.countDocuments({ userId, read: false }),
  ]);

  return {
    items: docs.map((doc) => ({
      id: idString(doc._id as ObjectId),
      type: doc.type,
      title: doc.title,
      message: doc.message,
      link: doc.link,
      read: doc.read,
      createdAt: doc.createdAt.toISOString(),
    })),
    total,
    unread,
  };
}

export async function unreadCount(userId: ObjectId): Promise<number> {
  return collections.notifications.countDocuments({ userId, read: false });
}

export async function markNotificationRead(userId: ObjectId, id: ObjectId): Promise<void> {
  const result = await collections.notifications.updateOne(
    { _id: id, userId },
    { $set: { read: true } },
  );
  if (result.matchedCount === 0) throw notFound("Notification not found.");
}

export async function markAllNotificationsRead(userId: ObjectId): Promise<number> {
  const result = await collections.notifications.updateMany(
    { userId, read: false },
    { $set: { read: true } },
  );
  return result.modifiedCount;
}

export async function deleteNotification(userId: ObjectId, id: ObjectId): Promise<void> {
  const result = await collections.notifications.deleteOne({ _id: id, userId });
  if (result.deletedCount === 0) throw notFound("Notification not found.");
}
