-- DropIndex
DROP INDEX "Connections_type_key";

-- DropIndex
DROP INDEX "DiscordWebhook_channelId_key";

-- DropIndex
DROP INDEX "Notion_databaseId_key";

-- DropIndex
DROP INDEX "Notion_workspaceId_key";

-- DropIndex
DROP INDEX "Slack_slackAccessToken_key";

-- CreateTable
CREATE TABLE "ProcessedCheckout" (
    "sessionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProcessedCheckout_pkey" PRIMARY KEY ("sessionId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Connections_userId_type_key" ON "Connections"("userId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "DiscordWebhook_userId_channelId_key" ON "DiscordWebhook"("userId", "channelId");

-- CreateIndex
CREATE UNIQUE INDEX "Notion_userId_workspaceId_key" ON "Notion"("userId", "workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "Slack_userId_teamId_key" ON "Slack"("userId", "teamId");

