import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { APIError } from "better-auth/api";
import { ObjectId } from "mongodb";
import { env } from "./env.js";
import { client, collections, db } from "./db.js";

const socialProviders = env.googleEnabled
  ? {
      google: {
        clientId: env.GOOGLE_CLIENT_ID as string,
        clientSecret: env.GOOGLE_CLIENT_SECRET as string,
      },
    }
  : undefined;

export const auth = betterAuth({
  appName: "StudyPartner",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: mongodbAdapter(db, { client }),
  trustedOrigins: env.clientOrigins,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
  },
  ...(socialProviders ? { socialProviders } : {}),
  user: {
    additionalFields: {
      // `input: false` means the client can never set these values.
      role: {
        type: "string",
        required: false,
        defaultValue: "scholar",
        input: false,
      },
      status: {
        type: "string",
        required: false,
        defaultValue: "active",
        input: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  advanced: {
    database: { joins: true },
    defaultCookieAttributes: {
      sameSite: env.cookieSameSite,
      secure: env.isProd,
      httpOnly: true,
      path: "/",
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 120,
  },
  databaseHooks: {
    user: {
      create: {
        // Force the default role/status server-side, regardless of input.
        before: async (user) => ({
          data: {
            ...user,
            role: "scholar",
            status: "active",
          },
        }),
      },
    },
    session: {
      create: {
        before: async (session) => {
          const userId = new ObjectId(String(session.userId));
          const user = await collections.users.findOne(
            { _id: userId },
            { projection: { status: 1 } },
          );
          if (user?.status === "suspended") {
            throw new APIError("FORBIDDEN", {
              message: "Your account has been suspended. Please contact the platform administrator.",
            });
          }
          return { data: session };
        },
      },
    },
  },
});

export type Auth = typeof auth;
