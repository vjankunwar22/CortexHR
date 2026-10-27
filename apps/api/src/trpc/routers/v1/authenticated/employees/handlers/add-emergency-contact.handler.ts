import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { AddEmergencyContactService } from "../../../../../../services/employee/add-emergency-contact.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";
import type { EmergencyContactInput } from "../schemas/contact.schema";

export const addEmergencyContactHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<EmergencyContactInput>) => {
    return AddEmergencyContactService.execute({ ctx, input });
  },
);
