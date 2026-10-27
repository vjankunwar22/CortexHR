-- AlterTable
ALTER TABLE "AuditLog" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "Company" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "Department" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "Designation" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "Employee" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "EmployeeJob" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "Grade" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "Location" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "Outbox" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "RefreshToken" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "Role" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "RolePermission" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "User" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "UserRole" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- CreateTable
CREATE TABLE "BankAccount" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL DEFAULT (current_setting('app.tenant_id'))::uuid,
    "employeeId" UUID NOT NULL,
    "bankName" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "branchCode" TEXT,

    CONSTRAINT "BankAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmergencyContact" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL DEFAULT (current_setting('app.tenant_id'))::uuid,
    "employeeId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "relationship" TEXT NOT NULL,
    "phone" TEXT NOT NULL,

    CONSTRAINT "EmergencyContact_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BankAccount_employeeId_key" ON "BankAccount"("employeeId");

-- CreateIndex
CREATE INDEX "EmergencyContact_employeeId_idx" ON "EmergencyContact"("employeeId");

-- AddForeignKey
ALTER TABLE "BankAccount" ADD CONSTRAINT "BankAccount_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmergencyContact" ADD CONSTRAINT "EmergencyContact_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "EmergencyContact" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EmergencyContact" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "EmergencyContact"
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

ALTER TABLE "BankAccount" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BankAccount" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "BankAccount"
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::uuid);
