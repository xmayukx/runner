import { db } from "@/lib/db";
import { auth, currentUser } from "@clerk/nextjs/server";

/** Creates the database row on first visit, so sign-up works without the webhook. */
export async function ensureUser() {
  const { userId } = await auth();
  if (!userId) return;
  try {
    // currentUser() is a call to Clerk, so only make it for someone new
    if (await db.user.findUnique({ where: { clerkId: userId }, select: { id: true } })) return;
    const user = await currentUser();
    const email = user?.emailAddresses[0]?.emailAddress;
    if (!user || !email) return;
    await db.user.upsert({
      where: { clerkId: user.id },
      update: {},
      create: {
        clerkId: user.id,
        email,
        name: user.firstName ?? "",
        profileImage: user.imageUrl,
      },
    });
  } catch (error) {
    console.error("Could not create user", error instanceof Error ? error.message : error);
  }
}
