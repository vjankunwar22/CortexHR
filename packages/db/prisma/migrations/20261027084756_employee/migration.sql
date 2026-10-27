-- CreateEnum
CREATE TYPE "EmployeeStatus" AS ENUM ('ACTIVE', 'ON_LEAVE', 'TERMINATED');

-- AlterTable
ALTER TABLE "AuditLog" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "Company" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "Department" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

-- AlterTable
ALTER TABLE "Designation" ALTER COLUMN "tenantId" SET DEFAULT (current_setting('app.tenant_id'))::uuid;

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
CREATE TABLE "EmployeeJob" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL DEFAULT (current_setting('app.tenant_id'))::uuid,
    "employeeId" UUID NOT NULL,
    "effectiveFrom" DATE NOT NULL,
    "companyId" UUID,
    "departmentId" UUID,
    "designationId" UUID,
    "gradeId" UUID,
    "locationId" UUID,
    "managerId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmployeeJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Employee" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL DEFAULT (current_setting('app.tenant_id'))::uuid,
    "userId" UUID,
    "employeeNo" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "workEmail" TEXT,
    "phone" TEXT,
    "dateOfBirth" DATE,
    "joinDate" DATE NOT NULL,
    "status" "EmployeeStatus" NOT NULL DEFAULT 'ACTIVE',
    "companyId" UUID,
    "departmentId" UUID,
    "designationId" UUID,
    "gradeId" UUID,
    "locationId" UUID,
    "managerId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Employee_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EmployeeJob_employeeId_effectiveFrom_key" ON "EmployeeJob"("employeeId", "effectiveFrom");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_userId_key" ON "Employee"("userId");

-- CreateIndex
CREATE INDEX "Employee_tenantId_managerId_idx" ON "Employee"("tenantId", "managerId");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_tenantId_employeeNo_key" ON "Employee"("tenantId", "employeeNo");

-- AddForeignKey
ALTER TABLE "EmployeeJob" ADD CONSTRAINT "EmployeeJob_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_designationId_fkey" FOREIGN KEY ("designationId") REFERENCES "Designation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_gradeId_fkey" FOREIGN KEY ("gradeId") REFERENCES "Grade"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Employee" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Employee" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "Employee"
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

ALTER TABLE "EmployeeJob" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EmployeeJob" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "EmployeeJob"
  USING ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), '')::uuid);
