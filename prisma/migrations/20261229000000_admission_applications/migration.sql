CREATE TABLE "AdmissionApplication" (
    "id" TEXT NOT NULL,
    "applicationNo" TEXT NOT NULL,
    "accessTokenHash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "pendingIdentityKey" TEXT,
    "data" JSONB NOT NULL,
    "photoUrl" TEXT NOT NULL,
    "pdfVersion" INTEGER NOT NULL DEFAULT 1,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "approvedAt" TIMESTAMP(3),
    "approvedById" TEXT,
    "officialLearnerId" TEXT,
    "rejectedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    CONSTRAINT "AdmissionApplication_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AdmissionApplication_applicationNo_key" ON "AdmissionApplication"("applicationNo");
CREATE UNIQUE INDEX "AdmissionApplication_pendingIdentityKey_key" ON "AdmissionApplication"("pendingIdentityKey");
CREATE INDEX "AdmissionApplication_status_expiresAt_idx" ON "AdmissionApplication"("status", "expiresAt");
CREATE INDEX "AdmissionApplication_submittedAt_idx" ON "AdmissionApplication"("submittedAt");
