import "server-only";
import { makeAttemptLimiter } from "./attempt-limiter";

/**
 * Limits how many "forgot my password" emails one address can trigger, so the form cannot be used to
 * flood someone's inbox. Three requests per 15 minutes per address, counted whatever the outcome.
 * In memory, one count per server process; kept on globalThis so a dev-server reload does not reset it.
 */
const globalForLimiter = globalThis as unknown as { __cvspanResetLimiter?: ReturnType<typeof makeAttemptLimiter> };

export const resetLimiter = (globalForLimiter.__cvspanResetLimiter ??= makeAttemptLimiter({ max: 3, windowMs: 15 * 60_000 }));
