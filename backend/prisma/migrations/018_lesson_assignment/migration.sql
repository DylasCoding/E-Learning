ALTER TABLE "Lesson"
  ADD COLUMN "assignmentId" TEXT,
  ADD CONSTRAINT "Lesson_assignmentId_fkey" FOREIGN KEY ("assignmentId")
    REFERENCES "Assignment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
