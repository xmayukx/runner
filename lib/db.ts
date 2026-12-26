import { PrismaClient } from "@prisma/client";

declare global {
  var prisma: PrismaClient | undefined;
}

// a sleeping database can take longer to wake than Prisma's default 5 seconds
function patientUrl() {
  const url = process.env.DATABASE_URL;
  if (!url || url.includes("connect_timeout=")) return undefined;
  return `${url}${url.includes("?") ? "&" : "?"}connect_timeout=15`;
}

const url = patientUrl();

export const db = globalThis.prisma || new PrismaClient(url ? { datasourceUrl: url } : undefined);

if (process.env.NODE_ENV !== "production") globalThis.prisma = db;
