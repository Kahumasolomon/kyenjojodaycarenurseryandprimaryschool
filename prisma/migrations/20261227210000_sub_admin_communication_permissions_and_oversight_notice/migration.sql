ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'SUB_ADMIN';

ALTER TABLE "User"
ADD COLUMN "oversightNoticeAcknowledgedAt" TIMESTAMP(3);

CREATE TABLE "SubAdminPermission" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "permission" TEXT NOT NULL,
  "grantedById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SubAdminPermission_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SubAdminPermission_userId_permission_key"
ON "SubAdminPermission"("userId", "permission");
CREATE INDEX "SubAdminPermission_grantedById_createdAt_idx"
ON "SubAdminPermission"("grantedById", "createdAt");

ALTER TABLE "SubAdminPermission"
ADD CONSTRAINT "SubAdminPermission_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SubAdminPermission"
ADD CONSTRAINT "SubAdminPermission_grantedById_fkey"
FOREIGN KEY ("grantedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
