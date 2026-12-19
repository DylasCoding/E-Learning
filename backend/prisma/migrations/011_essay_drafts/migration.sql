CREATE TABLE "EssayDraft" (
    "id" TEXT PRIMARY KEY,
    "assignmentId" TEXT NOT NULL REFERENCES "Assignment"("id") ON UPDATE CASCADE ON DELETE RESTRICT,
    "studentId" TEXT NOT NULL REFERENCES "User"("id") ON UPDATE CASCADE ON DELETE RESTRICT,
    "version" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "link" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "EssayDraft_assignmentId_studentId_key" ON "EssayDraft"("assignmentId", "studentId");
ALTER TABLE "Submission" ADD COLUMN "sourceDraftId" TEXT;
CREATE UNIQUE INDEX "Submission_sourceDraftId_key" ON "Submission"("sourceDraftId");
