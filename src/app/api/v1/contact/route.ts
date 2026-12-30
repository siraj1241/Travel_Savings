import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { created } from "@/server/common/responses";
import { rateLimit } from "@/server/middlewares/rate-limit";
import { getCurrentUser } from "@/server/middlewares/auth";
import { complaintSchema } from "@/server/modules/users/user.validation";
import { createComplaint } from "@/server/modules/admin/admin.service";

export const POST = route(async (req: NextRequest) => {
  rateLimit(req, "contact", 5, 60_000);
  const user = await getCurrentUser(req);
  const input = await validateBody(req, complaintSchema);
  const complaint = createComplaint({ ...input, userId: user?.id ?? null });
  return created(complaint, "Thanks — our support team will get back to you within 24 hours");
});
