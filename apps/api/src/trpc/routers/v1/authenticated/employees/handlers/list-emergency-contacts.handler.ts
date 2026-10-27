import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { ListEmergencyContactsService } from "../../../../../../services/employee/list-emergency-contacts.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";
import type { IdInput } from "../schemas/employee.schema";

export const listEmergencyContactsHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<IdInput>) => {
    return ListEmergencyContactsService.execute({ ctx, input });
  },
);
