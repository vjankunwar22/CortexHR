import { router } from "../../../../lib";
import { updateDepartmentHandler } from "./handlers/update-department.handler";
import { orgCrudRouter } from "./org-crud.router";
import { orgManageProcedure } from "./procedure";
import { companySchema } from "./schemas/company.schema";
import { departmentSchema, updateDepartmentSchema } from "./schemas/department.schema";
import { designationSchema } from "./schemas/designation.schema";
import { gradeSchema } from "./schemas/grade.schema";
import { locationSchema } from "./schemas/location.schema";

const departmentCrud = orgCrudRouter(departmentSchema, { key: "department", entity: "Department" });

export const orgStructureRouter = router({
  company: orgCrudRouter(companySchema, { key: "company", entity: "Company" }),
  location: orgCrudRouter(locationSchema, { key: "location", entity: "Location" }),
  designation: orgCrudRouter(designationSchema, { key: "designation", entity: "Designation" }),
  grade: orgCrudRouter(gradeSchema, { key: "grade", entity: "Grade" }, { level: "asc" }),
  // Reparenting needs a cycle check, so department swaps in its own update.
  department: router({
    list: departmentCrud.list,
    create: departmentCrud.create,
    delete: departmentCrud.delete,
    update: orgManageProcedure
      .input(updateDepartmentSchema)
      .mutation(({ ctx, input }) => updateDepartmentHandler({ ctx, input })),
  }),
});
