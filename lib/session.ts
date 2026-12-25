import { auth } from "@clerk/nextjs/server";

/** The signed-in Clerk user id. Server actions must never take it from the browser. */
export async function requireUserId() {
  const { userId } = await auth();
  if (!userId) throw new Error("Not signed in");
  return userId;
}
