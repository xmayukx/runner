-- Additive only: the previous release keeps working while this is applied.
ALTER TABLE "User" ADD COLUMN "creditBalance" INTEGER,
  ADD COLUMN "googleChannelId" TEXT,
  ADD COLUMN "drivePageToken" TEXT,
  ADD COLUMN "driveWatchAddress" TEXT,
  ADD COLUMN "driveWatchStarted" TIMESTAMP(3),
  ADD COLUMN "driveWatchExpires" TIMESTAMP(3);

CREATE TABLE "Run" (
  "id" TEXT NOT NULL,
  "workflowId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "triggerKey" TEXT NOT NULL,
  "fileName" TEXT NOT NULL,
  "fileUrl" TEXT,
  "status" TEXT NOT NULL DEFAULT 'queued',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finishedAt" TIMESTAMP(3),
  CONSTRAINT "Run_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RunStep" (
  "id" TEXT NOT NULL,
  "runId" TEXT NOT NULL,
  "nodeId" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "position" INTEGER NOT NULL,
  "status" TEXT NOT NULL,
  "detail" TEXT,
  "charged" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "RunStep_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Run_workflowId_triggerKey_key" ON "Run"("workflowId", "triggerKey");
CREATE INDEX "Run_userId_createdAt_idx" ON "Run"("userId", "createdAt");
CREATE UNIQUE INDEX "RunStep_runId_nodeId_key" ON "RunStep"("runId", "nodeId");

ALTER TABLE "Run" ADD CONSTRAINT "Run_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "Workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RunStep" ADD CONSTRAINT "RunStep_runId_fkey" FOREIGN KEY ("runId") REFERENCES "Run"("id") ON DELETE CASCADE ON UPDATE CASCADE;
