BEGIN;
ALTER TABLE "Leave" ADD COLUMN "submittedAt" TIMESTAMP(3), ADD COLUMN "feedback" TEXT;
CREATE UNIQUE INDEX "Leave_active_per_student" ON "Leave" ("meetingId","studentId")
  WHERE "status" IN ('draft','pending','approved');
CREATE INDEX "Leave_meetingId_studentId_idx" ON "Leave" ("meetingId","studentId");
DROP INDEX "Leave_meetingId_studentId_key";
COMMIT;
