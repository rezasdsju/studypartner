import { fromNodeHeaders } from "better-auth/node";
import type { RequestHandler } from "express";
import { auth } from "../config/auth.js";
import { collections } from "../config/db.js";
import { ObjectId } from "mongodb";
import type { AuthUser } from "../types/index.js";
import { ApiError, asyncHandler, forbidden, unauthorized } from "../utils/http.js";

async function resolveUser(headers: Headers): Promise<AuthUser | null> {
  let session;
  try {
    session = await auth.api.getSession({ headers });
  } catch {
    return null;
  }
  if (!session?.user) return null;

  const user = session.user as unknown as Record<string, unknown>;
  const role = user.role === "admin" ? "admin" : "scholar";
  const status = user.status === "suspended" ? "suspended" : "active";

  return {
    id: String(user.id),
    email: String(user.email ?? ""),
    name: String(user.name ?? ""),
    role,
    status,
    image: (user.image as string | null | undefined) ?? null,
  };
}

/** Populates req.authUser when a valid session exists, but never rejects. */
export const optionalAuth: RequestHandler = asyncHandler(async (req, _res, next) => {
  const user = await resolveUser(fromNodeHeaders(req.headers));
  if (user && user.status === "active") {
    req.authUser = user;
  }
  next();
});

/** Rejects unauthenticated and suspended users. */
export const requireAuth: RequestHandler = asyncHandler(async (req, _res, next) => {
  const user = await resolveUser(fromNodeHeaders(req.headers));
  if (!user) throw unauthorized();

  // Re-read status so suspensions take effect immediately, even with a cached session.
  const fresh = await collections.users.findOne(
    { _id: new ObjectId(user.id) },
    { projection: { status: 1, role: 1 } },
  );
  if (!fresh) throw unauthorized("This account no longer exists.");
  if (fresh.status === "suspended") {
    throw new ApiError(
      403,
      "Your account has been suspended. Please contact the platform administrator.",
      "ACCOUNT_SUSPENDED",
    );
  }

  req.authUser = {
    ...user,
    role: fresh.role === "admin" ? "admin" : "scholar",
    status: "active",
  };
  next();
});

/** Requires an authenticated admin. Always use after requireAuth is unnecessary. */
export const requireAdmin: RequestHandler = asyncHandler(async (req, _res, next) => {
  const user = await resolveUser(fromNodeHeaders(req.headers));
  if (!user) throw unauthorized();

  const fresh = await collections.users.findOne(
    { _id: new ObjectId(user.id) },
    { projection: { status: 1, role: 1 } },
  );
  if (!fresh) throw unauthorized("This account no longer exists.");
  if (fresh.status === "suspended") {
    throw new ApiError(403, "Your account has been suspended.", "ACCOUNT_SUSPENDED");
  }
  if (fresh.role !== "admin") throw forbidden("Administrator access is required.");

  req.authUser = { ...user, role: "admin", status: "active" };
  next();
});

export function currentUser(req: { authUser?: AuthUser }): AuthUser {
  if (!req.authUser) throw unauthorized();
  return req.authUser;
}
