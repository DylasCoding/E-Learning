ALTER TABLE "Lesson" ADD COLUMN "notifyStudents" BOOLEAN NOT NULL DEFAULT true;

-- A lesson can reuse immutable media. Each copy has its own owner, resource and tickets.
CREATE INDEX "Attachment_objectKey_idx" ON "Attachment"("objectKey");
CREATE UNIQUE INDEX "Attachment_unshared_key" ON "Attachment"("objectKey") WHERE "kind" <> 'lesson';
DROP INDEX "Attachment_objectKey_key";
