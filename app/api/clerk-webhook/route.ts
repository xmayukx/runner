import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import { Webhook } from "svix";

type Event = {
  type: string;
  data: {
    id: string;
    email_addresses?: { email_address: string }[];
    first_name?: string;
    image_url?: string;
  };
};

export async function POST(req: Request) {
  const secret = process.env.CLERK_WEBHOOK_SECRET;
  if (!secret) return new NextResponse("Webhook secret not set", { status: 503 });

  let event: Event;
  try {
    event = new Webhook(secret).verify(
      await req.text(),
      Object.fromEntries(req.headers),
    ) as Event;
  } catch {
    return new NextResponse("Invalid signature", { status: 401 });
  }

  if (event.type === "user.created" || event.type === "user.updated") {
    const { id, email_addresses, first_name, image_url } = event.data;
    const email = email_addresses?.[0]?.email_address;
    if (email) {
      const profile = { email, name: first_name ?? "", profileImage: image_url ?? "" };
      await db.user.upsert({
        where: { clerkId: id },
        update: profile,
        create: { clerkId: id, ...profile },
      });
    }
  }
  return new NextResponse("ok");
}
