import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth/auth";

// Node.js is the default runtime; Cache Components rejects explicit runtime exports.

export const { GET, POST } = toNextJsHandler(auth);
