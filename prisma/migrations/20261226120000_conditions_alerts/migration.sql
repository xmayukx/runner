-- additive only: both columns are optional, so the previous version keeps working
ALTER TABLE "Run" ADD COLUMN "mimeType" TEXT;
ALTER TABLE "Workflows" ADD COLUMN "alertApp" TEXT;
