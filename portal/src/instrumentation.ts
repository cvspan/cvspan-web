/**
 * Runs once when the portal server starts, and finishes before it serves any page: brings the database
 * up to date (see src/db/schema-updates.ts), so a deploy never needs a manual migration step.
 * Set SKIP_SCHEMA_UPDATES=1 to turn this off.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.SKIP_SCHEMA_UPDATES === "1") return;
  const { applySchemaUpdates } = await import("./db/schema-updates");
  await applySchemaUpdates();
}
