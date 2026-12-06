/**
 * The newsletter: two new tables, newsletter_subscribers and newsletter_issues. Additive and safe to
 * re-run; it changes nothing that exists. (On a brand new database, `npm run db:push` creates them with
 * everything else.)
 *
 *   npm run db:migrate-newsletter
 */
import { sql } from "./sql";

async function main() {
  await sql`
    create table if not exists newsletter_subscribers (
      id uuid primary key default gen_random_uuid(),
      email text not null,
      status text not null default 'pending',
      source text,
      confirmation_sent_at timestamptz,
      confirmed_at timestamptz,
      unsubscribed_at timestamptz,
      created_at timestamptz not null default now()
    )
  `;
  await sql`create unique index if not exists newsletter_subscribers_email_idx on newsletter_subscribers (email)`;
  await sql`create index if not exists newsletter_subscribers_status_idx on newsletter_subscribers (status)`;

  await sql`
    create table if not exists newsletter_issues (
      id uuid primary key default gen_random_uuid(),
      subject text not null,
      preview text,
      body text not null default '',
      status text not null default 'draft',
      sent_at timestamptz,
      recipient_count integer not null default 0,
      failed_count integer not null default 0,
      created_by uuid references users(id) on delete set null,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )
  `;
  await sql`create index if not exists newsletter_issues_status_idx on newsletter_issues (status)`;

  const [{ subscribers }] = await sql`select count(*)::int as subscribers from newsletter_subscribers`;
  const [{ issues }] = await sql`select count(*)::int as issues from newsletter_issues`;
  console.log(`newsletter ready (${subscribers} subscribers, ${issues} issues)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
