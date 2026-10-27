import { router } from "../../../../lib";
import { changeJobHandler } from "./handlers/change-job.handler";
import { createEmployeeHandler } from "./handlers/create.handler";
import { getEmployeeHandler } from "./handlers/get.handler";
import { listEmployeesHandler } from "./handlers/list.handler";
import { updateEmployeeHandler } from "./handlers/update.handler";
import { employeeReadProcedure, employeeWriteProcedure } from "./procedure";
import {
  changeJobSchema,
  createEmployeeSchema,
  idSchema,
  listEmployeesSchema,
  updateEmployeeSchema,
} from "./schemas/employee.schema";

export const employeesRouter = router({
  list: employeeReadProcedure
    .input(listEmployeesSchema)
    .query(({ ctx, input }) => listEmployeesHandler({ ctx, input })),
  get: employeeReadProcedure
    .input(idSchema)
    .query(({ ctx, input }) => getEmployeeHandler({ ctx, input })),
  create: employeeWriteProcedure
    .input(createEmployeeSchema)
    .mutation(({ ctx, input }) => createEmployeeHandler({ ctx, input })),
  update: employeeWriteProcedure
    .input(updateEmployeeSchema)
    .mutation(({ ctx, input }) => updateEmployeeHandler({ ctx, input })),
  changeJob: employeeWriteProcedure
    .input(changeJobSchema)
    .mutation(({ ctx, input }) => changeJobHandler({ ctx, input })),
});
