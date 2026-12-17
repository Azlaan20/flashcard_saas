import { auth, clerkClient } from "@clerk/nextjs/server";
import { scope, Failure } from "./domain.mjs";
export async function identity() {
  const { userId, sessionId } = await auth();
  scope(userId);
  const client = await clerkClient();
  const session = await client.sessions.getSession(sessionId);
  if (session.status !== "active" || session.userId !== userId)
    throw new Failure(401, "Session ended. Please sign in again.");
  return userId;
}
