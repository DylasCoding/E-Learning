CREATE TABLE "LecturerNote" (
  "classId" TEXT NOT NULL,
  "studentId" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  PRIMARY KEY ("classId", "studentId"),
  FOREIGN KEY ("classId", "studentId") REFERENCES "Enrollment"("classId", "studentId")
    ON DELETE CASCADE ON UPDATE CASCADE
);
