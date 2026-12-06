/**
 * Database updates the portal applies to itself when it starts, before it serves a single page.
 *
 * Every statement only adds what is missing ("if not exists"), so running them on every start is safe
 * and quick, and a deploy is all it takes to bring the live database up to date: nobody has to copy a
 * database address or run a script by hand. Nothing here deletes or rewrites data.
 *
 * To add an update: append an entry. Never edit or remove one that has shipped.
 */
import { neon } from "@neondatabase/serverless";
import postgres from "postgres";
import { driverFor } from "./driver";

type Update = {
  name: string;
  statements: string[];
  /** Optional check that must return no rows, or the update is skipped and logged instead. */
  blockedBy?: { query: string; reason: string };
};

export const schemaUpdates: Update[] = [
  {
    name: "password links",
    statements: [
      `create table if not exists password_links (
        id uuid primary key default gen_random_uuid(),
        user_id uuid not null references users(id) on delete cascade,
        token_hash text not null,
        purpose text not null,
        expires_at timestamptz not null,
        used_at timestamptz,
        created_at timestamptz not null default now()
      )`,
      `create unique index if not exists password_links_hash_idx on password_links (token_hash)`,
      `create index if not exists password_links_user_idx on password_links (user_id)`,
    ],
  },
  {
    name: "newsletter",
    statements: [
      `create table if not exists newsletter_subscribers (
        id uuid primary key default gen_random_uuid(),
        email text not null,
        status text not null default 'pending',
        source text,
        confirmation_sent_at timestamptz,
        confirmed_at timestamptz,
        unsubscribed_at timestamptz,
        created_at timestamptz not null default now()
      )`,
      `create unique index if not exists newsletter_subscribers_email_idx on newsletter_subscribers (email)`,
      `create index if not exists newsletter_subscribers_status_idx on newsletter_subscribers (status)`,
      `create table if not exists newsletter_issues (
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
      )`,
      `create index if not exists newsletter_issues_status_idx on newsletter_issues (status)`,
    ],
  },
  {
    name: "one application per person per role",
    blockedBy: {
      query: `select 1 from applications group by job_id, lower(candidate_email) having count(*) > 1 limit 1`,
      reason: "someone has applied twice for the same role; delete the extra application in the portal and restart",
    },
    statements: [`create unique index if not exists applications_job_email_idx on applications (job_id, lower(candidate_email))`],
  },
  {
    name: "read and unread applications, role views",
    statements: [
      `alter table applications add column if not exists opened_at timestamptz`,
      `alter table applications add column if not exists opened_by uuid references users(id) on delete set null`,
      `alter table job_listings add column if not exists views integer not null default 0`,
    ],
  },
];

type Run = (text: string) => Promise<unknown[]>;

function connect(url: string): { run: Run; close: () => Promise<void> } {
  if (driverFor(url) === "neon") {
    const client = neon(url);
    return { run: (text) => client.query(text) as Promise<unknown[]>, close: async () => undefined };
  }
  const client = postgres(url, { max: 1, connect_timeout: 10, onnotice: () => undefined });
  return { run: (text) => client.unsafe(text) as Promise<unknown[]>, close: () => client.end({ timeout: 5 }) };
}

/** Applies every update in order. Problems are logged, never thrown, so a hiccup cannot stop the portal starting. */
export async function applySchemaUpdates(url = process.env.DATABASE_URL) {
  if (!url) return;
  let connection: ReturnType<typeof connect>;
  try {
    connection = connect(url);
  } catch (error) {
    console.error("[schema] could not reach the database:", error instanceof Error ? error.message : error);
    return;
  }
  const { run, close } = connection;
  const started = Date.now();
  try {
    try {
      await run("select 1");
    } catch (error) {
      // Database down or unreachable: say so once and let the portal start, rather than wait on every update.
      console.error("[schema] could not reach the database, updates not checked:", error instanceof Error ? error.message : error);
      return;
    }
    for (const update of schemaUpdates) {
      try {
        if (update.blockedBy && (await run(update.blockedBy.query)).length > 0) {
          console.warn(`[schema] skipped "${update.name}": ${update.blockedBy.reason}`);
          continue;
        }
        for (const statement of update.statements) await run(statement);
      } catch (error) {
        console.error(`[schema] "${update.name}" failed:`, error instanceof Error ? error.message : error);
      }
    }
    console.log(`[schema] database up to date (${schemaUpdates.length} updates checked in ${Date.now() - started} ms)`);
  } finally {
    await close().catch(() => undefined);
  }
}
