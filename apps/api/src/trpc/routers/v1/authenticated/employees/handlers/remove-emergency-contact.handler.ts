import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { RemoveEmergencyContactService } from "../../../../../../services/employee/remove-emergency-contact.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";
import type { RemoveEmergencyContactInput } from "../schemas/contact.schema";

export const removeEmergencyContactHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<RemoveEmergencyContactInput>) => {
    return RemoveEmergencyContactService.execute({ ctx, input });
  },
);
