import type { ObjectId } from "mongodb";
import { collections } from "../config/db.js";
import { idString } from "../utils/ids.js";

export async function recordActivity(
  userId: ObjectId,
  type: string,
  message: string,
  meta: Record<string, unknown> = {},
): Promise<void> {
  await collections.activities.insertOne({
    userId,
    type,
    message,
    meta,
    createdAt: new Date(),
  });
}

export interface SerializedActivity {
  id: string;
  type: string;
  message: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

export async function listActivities(
  userId: ObjectId,
  limit = 12,
): Promise<SerializedActivity[]> {
  const docs = await collections.activities
    .find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();

  return docs.map((doc) => ({
    id: idString(doc._id as ObjectId),
    type: doc.type,
    message: doc.message,
    meta: doc.meta ?? {},
    createdAt: doc.createdAt.toISOString(),
  }));
}
