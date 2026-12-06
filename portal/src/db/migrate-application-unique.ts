/**
 * One application per person per role: a unique index on (job, email in lower case). Additive and safe
 * to re-run. If the table already holds the same person twice for one role, nothing is changed and the
 * duplicates are listed, so a person can decide which to keep (this script never deletes an application).
 *
 *   npm run db:migrate-application-unique
 */
import { sql } from "./sql";

async function main() {
  const duplicates = await sql`
    select job_id, lower(candidate_email) as email, count(*)::int as copies
    from applications
    group by job_id, lower(candidate_email)
    having count(*) > 1
  `;

  if (duplicates.length > 0) {
    console.error(`Found ${duplicates.length} person/role pairs with more than one application. Nothing was changed.`);
    for (const row of duplicates) console.error(`  job ${row.job_id}: ${row.email} (${row.copies} applications)`);
    console.error("Delete the extra applications in the portal, then run this again.");
    process.exit(1);
  }

  await sql`create unique index if not exists applications_job_email_idx on applications (job_id, lower(candidate_email))`;
  const [{ n }] = await sql`select count(*)::int as n from applications`;
  console.log(`applications are unique per role and email (${n} applications checked)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
