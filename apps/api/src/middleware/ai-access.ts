import type { AiFeature } from "@golden-age/shared";
import type { Context, Next } from "hono";
import { AppError, ForbiddenError } from "../lib/errors";
import {
  getUserFeatureAccess,
  isSuperAdminEmail,
} from "../modules/ai-access/ai-access.service";

export async function requireSuperAdmin(c: Context, next: Next) {
  const user = c.get("user");
  if (!user || !isSuperAdminEmail(user.email)) {
    throw new ForbiddenError("Super admin access required");
  }
  await next();
}

export function requireAiAccess(feature: AiFeature) {
  return async (c: Context, next: Next) => {
    const user = c.get("user");
    if (!user) {
      throw new ForbiddenError("Authentication required");
    }

    const access = await getUserFeatureAccess(user.sub, user.email, feature);
    if (!access.allowed) {
      throw new AppError(
        "AI feature access requires super admin approval.",
        403,
        "AI_ACCESS_REQUIRED",
        { feature, status: access.status },
      );
    }

    await next();
  };
}
