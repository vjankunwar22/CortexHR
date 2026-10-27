-- DropForeignKey
ALTER TABLE "Department" DROP CONSTRAINT "Department_parentId_fkey";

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

-- AddForeignKey
ALTER TABLE "Department" ADD CONSTRAINT "Department_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
