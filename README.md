# Support Desk

A support ticket tracker: an admin panel for a support team, built with Payload CMS on
managed Postgres and S3-compatible object storage.

- **Live:** https://support-desk-phi-seven.vercel.app
- **Logins:** `admin@example.com` (admin) and `agent@example.com` (agent). The passwords are in the submission
  message, not in this repository.

## What is in it

| Area           | What was built                                                                                                                                              |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Models         | Tickets, Comments, Customers, Tags, Attachments, Users                                                                                                      |
| Relationships  | Ticket → Customer and → assignee (foreign keys), Ticket ↔ Tags (many-to-many), Comment → Ticket, Comment ↔ Attachments (files)                              |
| Business logic | Ticket status workflow with role rules, required assignee, derived deadline and timestamps                                                                  |
| Roles          | Admin and Agent, enforced per collection, per row and per field                                                                                             |
| Admin          | Search, filters and chosen columns on the main lists; quick queue filters and bulk actions on tickets; comments and tickets edited inline from their parent |
| AI             | "Field help" chat in the admin header, answering from the form's own field configuration                                                                    |
| Data           | `npm run seed`: 400 customers, 3,000 tickets, about 12,000 comments                                                                                         |

## Stack, and why

**Payload CMS 3 (TypeScript, Next.js, React).** TypeScript and React are what I am
strongest in, and Payload is the option in that ecosystem whose admin is generated from the
schema rather than assembled by hand. The schema, access rules and hooks are plain
TypeScript in the repository, so they are reviewable and testable. Access control is
written as functions that can return a query constraint, which makes row-level rules
("agents edit their own or unassigned tickets") a few lines.

What I considered instead:

- **Django admin** fits this brief best out of the box (list filters, inlines and bulk
  actions are built in). I do not write Python daily and would not be able to defend the
  result as well.
- **Strapi / Directus** keep roles and much of the configuration in the database, edited
  through the UI. That is harder to review and to reproduce from a repository.
- **react-admin / Refine** are toolkits for building an admin by hand, which is the
  opposite of what was asked.

What Payload costs me compared with Django: there is no built-in "custom bulk action", so
that is a small React component and an endpoint; and related records are edited in a
drawer over the parent page rather than as rows inside the parent form.

**Postgres on Neon**, because the data is relational and Neon has a free managed tier.
**Cloudflare R2** for files: S3-compatible and no egress fees.
**Vercel** for hosting: the first-class target for a Next.js app, with HTTPS by default.
**Claude Haiku** for the assistant: the cheapest current Claude model is enough for short
answers over one page of provided context.

## Architecture decisions

**Business rules live in one framework-free module.**
[src/domain/ticketWorkflow.ts](src/domain/ticketWorkflow.ts) holds the status transitions,
assignee rules, timestamps and deadline as pure functions. A collection hook
([src/collections/Tickets/hooks.ts](src/collections/Tickets/hooks.ts)) applies them on
every write, so the admin form, the REST API and the bulk actions cannot disagree. The
same module produces the rules text the AI assistant is given.

The rules:

- Allowed moves: Open → In progress or Closed; In progress → Waiting on customer or
  Resolved; Waiting → In progress, Resolved or Closed; Resolved → Closed or back to In
  progress; Closed → In progress.
- New tickets start as Open. In progress, Waiting and Resolved require an assignee.
- Only an admin can reopen a closed ticket. Agents can assign a ticket only to themselves.
- The deadline is derived from priority (Urgent 4h, High 24h, Normal 72h, Low 7 days).
  `resolvedAt` and `closedAt` are set and cleared by the status change. Values for these
  fields sent by a client are ignored.

**Roles.** Defined in [src/access/roles.ts](src/access/roles.ts).

|              | Admin      | Agent                                               |
| ------------ | ---------- | --------------------------------------------------- |
| Tickets      | everything | read all; create; edit own or unassigned; no delete |
| Comments     | everything | read all; create; edit own; no delete               |
| Customers    | everything | read-only (form fields disabled, no Create button)  |
| Attachments  | everything | upload and read                                     |
| Users, Tags  | everything | hidden from the admin; own profile only             |
| `role` field | editable   | cannot change, including their own                  |

**Agents are users, not a separate model.** An agent is "someone who can log in and be
assigned tickets"; a second table would duplicate identity.

**Schema changes go through migrations only.** Payload's development "push" mode is
turned off, so the local database is built by the same migration files as production. The
deploy runs `payload migrate` before `next build`; a failing migration fails the deploy.

**Configuration fails loudly.** [src/env.ts](src/env.ts) is the only place that reads
`process.env`. A missing database URL, secret or (in production) storage setting stops the
app at startup with a message naming the variable. There is no embedded-database or
local-disk fallback in production. In development, uploads may go to `./media`, with a
warning.

**Files.** Every upload passes through the server, which checks the real file type from
the file's bytes and enforces a 4 MB limit; only PNG, JPEG, WebP, GIF, PDF and plain text
are accepted (no SVG or HTML, which can carry scripts). The bucket is private: downloads
go through Payload, so only logged-in staff can fetch an attachment. The price of
server-side checking is the size limit, because Vercel caps request bodies at 4.5 MB.

**The seed inserts in bulk.** Staff accounts are created through Payload so passwords are
hashed normally. The other 15,000 or so rows are inserted with Drizzle in batches, because one
Local API call per document takes minutes against a remote database.

## AI field assistant

The "Field help" button in the header opens a chat about the form on screen.

- **Grounding.** [src/assistant/fieldContext.ts](src/assistant/fieldContext.ts) reads the
  collection's live field configuration (label, type, required, options, limits, and the
  `admin.description` help text shown under each field) and renders it into the system
  prompt, followed by the workflow rules generated from the domain module. Nothing is
  written for the assistant separately, so it cannot drift from the form.
- **What the model does not get:** no record data, no tools. It can only produce text.
- **Failure.** A missing key, a timeout (20 s), a rate limit or a provider error each
  become a short message in the widget; the question is put back in the input for a retry.
  The rest of the admin is unaffected.
- **Abuse and cost.** Logged-in staff only; questions up to 500 characters; at most 7
  messages of history; output capped; 10 questions per user per minute. The per-user limit
  is in memory, so on serverless hosting it is per instance. The hard ceiling is the spend
  limit set on the API key.
- **Prompt injection.** Instructions and context are in the system prompt; the question is
  a separate user message. The worst outcome of a hostile question is a wrong answer shown
  to the person who typed it. Answers are rendered as plain text.

## Security

- Passwords: PBKDF2-SHA256, 600,000 iterations, per-user salt (Payload's default).
- Sessions: HTTP-only, `SameSite=Lax`, `Secure` cookie in production; 8-hour expiry;
  server-side sessions, so logging out revokes the token. Five failed logins lock an
  account for 10 minutes.
- CSRF: cookie-authenticated requests are accepted only from the app's own origin.
- Authorization is enforced on the server for every operation; hiding things in the UI is
  on top of that, not instead of it.
- Input: field types, lengths and enums are validated by Payload and backed by database
  constraints (NOT NULL, unique, enum types, foreign keys). The two custom endpoints
  validate their bodies by hand.
- GraphQL is disabled; nothing uses it.
- Headers: `nosniff`, `X-Frame-Options: DENY`, HSTS, strict referrer policy.
- No secrets in the repository; everything comes from environment variables.

## Run it locally

Requires Node 22.23.5 or newer and Docker.

```bash
npm install
cp .env.example .env          # fill in PAYLOAD_SECRET and the two SEED_* passwords
docker compose up -d          # local Postgres
npm run payload -- migrate    # create the schema
npm run seed                  # demo data (wipes the app's tables first)
npm run dev                   # http://localhost:3000
```

Log in as `admin@example.com` or `agent@example.com` with the passwords from `.env`.
The S3 and Anthropic variables are optional locally: without them uploads go to `./media`
and the assistant says it is not set up.

```bash
npm test             # unit tests
npm run check:access # role and upload rules against the running local server
npm run lint
npm run typecheck
```

The seed refuses to run against a non-local database unless `SEED_ALLOW_REMOTE=true`.

## Deployment

Vercel, with the build command `npm run ci` (migrate, then build; set in
[vercel.json](vercel.json)). Environment variables
set in Vercel: `DATABASE_URL`, `PAYLOAD_SECRET`, `S3_BUCKET`, `S3_ENDPOINT`,
`S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `ANTHROPIC_API_KEY`. The allowed origin for
CSRF is taken from Vercel's own variables.

## Tests

Unit tests cover the code where a mistake is most expensive and least visible:

- the ticket workflow: every pair of statuses, the role rules, timestamps and the deadline;
- the assistant's field context: help text and options are included, hidden fields are not;
- the rate limiter.

Access rules, uploads and CSRF are checked against a running, seeded instance by
[scripts/check-access.mjs](scripts/check-access.mjs) (`npm run check:access`). It logs in
as each role and attempts what that role must not be able to do: 22 checks, all of them
read-only or expected to be refused. It needs a running server, so it is not part of
`npm test`; turning it into integration tests is the first thing I would add.

## Deliberately skipped

- **OAuth login.** Payload has no built-in OAuth. Adding it properly means deciding how a
  new OAuth user gets a role; the safe answer is that they get none until an admin grants
  one, which needs a pending state and an approval screen. Local login with lockout was
  the better use of the time.
- **Email.** No mail adapter is configured, so there is no self-service password reset; an
  admin resets passwords.
- **A customer-facing side.** Customers are records, not accounts.
- **Direct-to-bucket uploads.** They would lift the 4 MB limit but move type checking out
  of the server.
- **Bulk actions across pages.** The custom actions work on the rows ticked on the current
  page (up to 100). Each ticket is updated on its own, so that the access rules and the
  workflow apply per ticket and the response can say why a ticket was skipped; 100 tickets
  take about 2.5 seconds on the deployed app. Applying an action to every match of a
  filter belongs in a background job.
- **End-to-end browser tests.**

## With more time

- An audit trail on tickets (who changed status or assignee, and when).
- Integration tests for the access rules against a real database.
- Deactivating staff instead of deleting them: deleting a user currently leaves their
  in-progress tickets without an assignee.
- A database CHECK constraint mirroring "these statuses require an assignee", as defence
  in depth behind the hook.
- Full-text search. List search is `ILIKE` over subject and description, which is fine at
  thousands of rows and not at millions.
- A shared store for the assistant's rate limit, and streamed answers.
- Business-hours deadlines instead of wall-clock hours.
