/**
 * Applicant review: read and unread applications, and how many people viewed each role on the website.
 * Adds three columns and nothing else. Safe to re-run. Existing applications start as unread.
 *
 *   npm run db:migrate-applicant-review
 */
import { sql } from "./sql";

async function main() {
  await sql`alter table applications add column if not exists opened_at timestamptz`;
  await sql`alter table applications add column if not exists opened_by uuid references users(id) on delete set null`;
  await sql`alter table job_listings add column if not exists views integer not null default 0`;
  const [{ unread }] = await sql`select count(*)::int as unread from applications where opened_at is null`;
  console.log(`applications can be read or unread (${unread} unread), and roles count their website views`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
