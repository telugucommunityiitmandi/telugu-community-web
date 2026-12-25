import "server-only";

import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { getEnv } from "@/env";
import { site } from "@/config/site";
import { isAllowedHd, isAllowedInstituteEmail } from "@/lib/identity";
import { db } from "@/db";
import { account, session, user, verification } from "@/db/auth-schema";

const errorMessage =
  "Please sign in with a verified IIT Mandi institute email address.";

export const auth = betterAuth({
  appName: site.name,
  baseURL: getEnv().BETTER_AUTH_URL,
  secret: getEnv().BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user, session, account, verification },
  }),
  emailAndPassword: { enabled: false },
  socialProviders: {
    google: {
      clientId: getEnv().GOOGLE_CLIENT_ID,
      clientSecret: getEnv().GOOGLE_CLIENT_SECRET,
      hd: "*",
      prompt: "select_account",
      mapProfileToUser: (profile) => {
        if (process.env.NODE_ENV !== "production" && process.env.AUTH_DEBUG_HD === "1") {
          const emailDomain =
            profile.email.trim().toLowerCase().split("@").pop() ?? "";
          console.info("[auth] Google hosted-domain diagnostic", {
            emailDomain,
            hd: profile.hd ?? null,
          });
        }

        if (!isAllowedHd(profile.hd)) {
          throw new APIError("FORBIDDEN", { message: errorMessage });
        }
        return {};
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (createdUser, context) => {
          if (createdUser.emailVerified && isAllowedInstituteEmail(createdUser.email)) {
            return;
          }
          if (context?.path.startsWith("/callback")) {
            throw new APIError("FORBIDDEN", {
              code: "institute_email_required",
              message: "institute_email_required",
            });
          }
          throw new APIError("FORBIDDEN", { message: errorMessage });
        },
      },
    },
    session: {
      create: {
        before: async (createdSession, context) => {
          const existingUser = context
            ? await context.context.internalAdapter.findUserById(createdSession.userId)
            : null;
          if (
            existingUser?.emailVerified
            && isAllowedInstituteEmail(existingUser.email)
          ) {
            return;
          }
          if (context?.path.startsWith("/callback")) {
            throw new APIError("FORBIDDEN", {
              code: "institute_email_required",
              message: "institute_email_required",
            });
          }
          throw new APIError("FORBIDDEN", { message: errorMessage });
        },
      },
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 1000,
    // The default memory limiter is per-instance on serverless.
    customRules: {
      "/sign-in/*": { window: 60, max: 1000 },
    },
  },
  advanced: {
    ipAddress: { disableIpTracking: true },
  },
  onAPIError: { errorURL: "/auth/error" },
  plugins: [nextCookies()],
});
