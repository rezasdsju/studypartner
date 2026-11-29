import { ObjectId } from "mongodb";
import { badRequest } from "./http.js";

const HEX_24 = /^[a-f\d]{24}$/i;

export function isObjectIdString(value: string): boolean {
  return HEX_24.test(value);
}

export function toObjectId(value: string, field = "id"): ObjectId {
  if (!isObjectIdString(value)) {
    throw badRequest(`Invalid ${field}.`);
  }
  return new ObjectId(value);
}

/** Accepts a string or ObjectId and normalizes it to an ObjectId. */
export function asObjectId(value: string | ObjectId, field = "id"): ObjectId {
  if (value instanceof ObjectId) return value;
  return toObjectId(value, field);
}

export function idString(value: ObjectId | string): string {
  return typeof value === "string" ? value : value.toHexString();
}

export function uniqueObjectIds(values: Array<string | ObjectId>): ObjectId[] {
  const seen = new Set<string>();
  const result: ObjectId[] = [];
  for (const value of values) {
    const id = asObjectId(value);
    const key = id.toHexString();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(id);
    }
  }
  return result;
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Current UTC timestamp used consistently by date filters. */
export function now(): Date {
  return new Date();
}
