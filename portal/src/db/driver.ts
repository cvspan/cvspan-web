export type Driver = "neon" | "postgres";

/** Which driver a connection string needs: a *.neon.tech host uses Neon's HTTP driver, anything else postgres.js. */
export function driverFor(connectionString: string, forced = process.env.DATABASE_DRIVER): Driver {
  if (forced === "neon" || forced === "postgres") return forced;
  try {
    return new URL(connectionString).hostname.endsWith(".neon.tech") ? "neon" : "postgres";
  } catch {
    return "postgres";
  }
}
