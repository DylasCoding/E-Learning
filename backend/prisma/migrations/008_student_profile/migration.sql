ALTER TABLE "User"
  ADD COLUMN "birthDate" DATE,
  ADD COLUMN "academicYear" INTEGER CHECK ("academicYear" BETWEEN 1 AND 4);
