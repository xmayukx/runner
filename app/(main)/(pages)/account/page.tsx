import { Page } from "@/components/global/page";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import Image from "next/image";
import React from "react";

export default async function AccountPage() {
  const clerkId = await requireUserId();
  const user = await db.user.findUnique({ where: { clerkId } });
  if (!user) return null;

  return (
    <Page title="Settings" description="These details come from your sign-in account." className="max-w-2xl">
      <section className="flex items-center gap-4 rounded-xl border bg-card p-4">
        {user.profileImage && <Image src={user.profileImage} alt="" width={64} height={64} className="rounded-full" />}
        <dl className="min-w-0 text-sm">
          <dt className="text-muted-foreground">Name</dt>
          <dd className="truncate">{user.name || "Not set"}</dd>
          <dt className="pt-2 text-muted-foreground">Email</dt>
          <dd className="truncate">{user.email}</dd>
        </dl>
      </section>
    </Page>
  );
}
