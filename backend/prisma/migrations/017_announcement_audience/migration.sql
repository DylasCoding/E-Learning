ALTER TABLE "Announcement"
  ADD COLUMN "recipientIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "commentsDisabled" BOOLEAN NOT NULL DEFAULT false;
