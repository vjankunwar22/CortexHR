import { router } from "../../../../lib";
import { addEmergencyContactHandler } from "./handlers/add-emergency-contact.handler";
import { changeJobHandler } from "./handlers/change-job.handler";
import { createEmployeeHandler } from "./handlers/create.handler";
import { getBankAccountHandler } from "./handlers/get-bank-account.handler";
import { getOrgChartHandler } from "./handlers/get-org-chart.handler";
import { getEmployeeHandler } from "./handlers/get.handler";
import { importEmployeesHandler } from "./handlers/import.handler";
import { listEmergencyContactsHandler } from "./handlers/list-emergency-contacts.handler";
import { listEmployeesHandler } from "./handlers/list.handler";
import { removeEmergencyContactHandler } from "./handlers/remove-emergency-contact.handler";
import { updateEmployeeHandler } from "./handlers/update.handler";
import { upsertBankAccountHandler } from "./handlers/upsert-bank-account.handler";
import {
  employeeImportProcedure,
  employeeReadProcedure,
  employeeWriteProcedure,
} from "./procedure";
import {
  bankAccountSchema,
  emergencyContactSchema,
  removeEmergencyContactSchema,
} from "./schemas/contact.schema";
import {
  changeJobSchema,
  createEmployeeSchema,
  idSchema,
  listEmployeesSchema,
  updateEmployeeSchema,
} from "./schemas/employee.schema";
import { importEmployeesSchema } from "./schemas/import.schema";

export const employeesRouter = router({
  list: employeeReadProcedure
    .input(listEmployeesSchema)
    .query(({ ctx, input }) => listEmployeesHandler({ ctx, input })),
  get: employeeReadProcedure
    .input(idSchema)
    .query(({ ctx, input }) => getEmployeeHandler({ ctx, input })),
  orgChart: employeeReadProcedure.query(({ ctx }) => getOrgChartHandler({ ctx, input: undefined })),
  create: employeeWriteProcedure
    .input(createEmployeeSchema)
    .mutation(({ ctx, input }) => createEmployeeHandler({ ctx, input })),
  update: employeeWriteProcedure
    .input(updateEmployeeSchema)
    .mutation(({ ctx, input }) => updateEmployeeHandler({ ctx, input })),
  changeJob: employeeWriteProcedure
    .input(changeJobSchema)
    .mutation(({ ctx, input }) => changeJobHandler({ ctx, input })),
  import: employeeImportProcedure
    .input(importEmployeesSchema)
    .mutation(({ ctx, input }) => importEmployeesHandler({ ctx, input })),
  emergencyContacts: router({
    list: employeeReadProcedure
      .input(idSchema)
      .query(({ ctx, input }) => listEmergencyContactsHandler({ ctx, input })),
    add: employeeWriteProcedure
      .input(emergencyContactSchema)
      .mutation(({ ctx, input }) => addEmergencyContactHandler({ ctx, input })),
    remove: employeeWriteProcedure
      .input(removeEmergencyContactSchema)
      .mutation(({ ctx, input }) => removeEmergencyContactHandler({ ctx, input })),
  }),
  bankAccount: router({
    get: employeeWriteProcedure
      .input(idSchema)
      .query(({ ctx, input }) => getBankAccountHandler({ ctx, input })),
    set: employeeWriteProcedure
      .input(bankAccountSchema)
      .mutation(({ ctx, input }) => upsertBankAccountHandler({ ctx, input })),
  }),
});
