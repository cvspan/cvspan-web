const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Record ids are UUIDs. Anything else in a link (a typo, an old link) is "not found", not a database error. */
export function isUuid(value: string | undefined | null): value is string {
  return typeof value === "string" && uuid.test(value);
}
