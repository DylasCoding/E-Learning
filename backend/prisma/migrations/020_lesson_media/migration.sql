ALTER TABLE "Attachment"
  ADD COLUMN "durationSeconds" INTEGER,
  ADD COLUMN "captionName" TEXT,
  ADD COLUMN "captions" JSONB;
