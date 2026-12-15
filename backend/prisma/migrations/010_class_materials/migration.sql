ALTER TABLE "Announcement" ADD COLUMN "reminder" TEXT;
ALTER TABLE "Meeting" ADD COLUMN "agenda" TEXT, ADD COLUMN "meetingUrl" TEXT;
ALTER TABLE "Attachment" ADD COLUMN "filename" TEXT;
