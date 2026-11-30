/**
 * Emailed password links: one new table, password_links. Additive and safe to re-run; it changes nothing
 * that exists. (On a brand new database, `npm run db:push` creates it with everything else.)
 *
 *   npm run db:migrate-password-links
 */
import { sql } from "./sql";

async function main() {
  await sql`
    create table if not exists password_links (
      id uuid primary key default gen_random_uuid(),
      user_id uuid not null references users(id) on delete cascade,
      token_hash text not null,
      purpose text not null,
      expires_at timestamptz not null,
      used_at timestamptz,
      created_at timestamptz not null default now()
    )
  `;
  await sql`create unique index if not exists password_links_hash_idx on password_links (token_hash)`;
  await sql`create index if not exists password_links_user_idx on password_links (user_id)`;
  const [{ n }] = await sql`select count(*)::int as n from password_links`;
  console.log(`password_links ready (${n} links)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
