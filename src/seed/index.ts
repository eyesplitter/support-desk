/**
 * Resets the database to a realistic demo state: `npm run seed`.
 *
 * Everything in the app's tables is deleted first. To run it against anything
 * other than a local database, set SEED_ALLOW_REMOTE=true next to DATABASE_URL.
 *
 * Staff accounts are created through Payload so passwords are hashed the normal
 * way. The bulk data is inserted with Drizzle in batches: creating ~13,000
 * documents one by one through the Local API takes minutes against a remote
 * database, and the values written here already satisfy the workflow rules.
 */
import type { PostgresAdapter } from '@payloadcms/db-postgres'
import type { File } from 'payload'

import { faker } from '@faker-js/faker'
import { sql } from '@payloadcms/db-postgres'
import { randomBytes } from 'crypto'
import { getPayload } from 'payload'
import sharp from 'sharp'

import type { TicketPriority, TicketStatus } from '../domain/ticketWorkflow'

import { computeDueAt, SLA_HOURS } from '../domain/ticketWorkflow'
import { env } from '../env'
import {
  comments,
  comments_rels,
  customers,
  tags,
  tickets,
  tickets_rels,
} from '../payload-generated-schema'
import config from '../payload.config'
import type { TicketContent } from './content'

import { commentThread, TAGS, ticketContent } from './content'

const COUNTS = { agents: 8, customers: 400, tickets: 3000 }
const HISTORY_DAYS = 180
const BATCH_SIZE = 1000
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

const now = new Date()
// Same data on every run, so screenshots and bug reports stay comparable.
faker.seed(20261216)

function requiredEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Set ${name} before seeding. See .env.example.`)
  return value
}

function assertSafeTarget(): string {
  const host = new URL(env.databaseUrl).hostname
  const isLocal = host === 'localhost' || host === '127.0.0.1'
  if (!isLocal && process.env.SEED_ALLOW_REMOTE !== 'true') {
    throw new Error(
      `Refusing to wipe the database at ${host}. Set SEED_ALLOW_REMOTE=true if that is what you want.`,
    )
  }
  return host
}

function batches<T>(rows: T[]): T[][] {
  const result: T[][] = []
  for (let start = 0; start < rows.length; start += BATCH_SIZE) {
    result.push(rows.slice(start, start + BATCH_SIZE))
  }
  return result
}

/** Picks a key of `weights` with probability proportional to its weight. */
function weighted<T extends string>(weights: Partial<Record<T, number>>): T {
  const entries = Object.entries(weights) as [T, number][]
  return faker.helpers.weightedArrayElement(entries.map(([value, weight]) => ({ value, weight })))
}

/** Old tickets are mostly finished; fresh ones are mostly still in the queue. */
function statusForAge(ageMs: number): TicketStatus {
  if (ageMs < 2 * DAY) {
    return weighted({ in_progress: 30, open: 55, resolved: 5, waiting_on_customer: 10 })
  }
  if (ageMs < 14 * DAY) {
    return weighted({
      closed: 20,
      in_progress: 25,
      open: 12,
      resolved: 25,
      waiting_on_customer: 18,
    })
  }
  return weighted({ closed: 75, in_progress: 4, open: 2, resolved: 15, waiting_on_customer: 4 })
}

const iso = (time: number): string => new Date(Math.min(time, now.getTime())).toISOString()

/** Small generated files, so the seed needs no binary fixtures in the repo. */
async function demoFiles(): Promise<File[]> {
  const files: File[] = []

  for (let index = 1; index <= 8; index++) {
    const label = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600">
      <text x="480" y="310" font-family="sans-serif" font-size="40" fill="white" text-anchor="middle">Screenshot ${index} (demo data)</text>
    </svg>`
    const data = await sharp({
      create: { background: faker.color.rgb(), channels: 3, height: 600, width: 960 },
    })
      .composite([{ input: Buffer.from(label) }])
      .png()
      .toBuffer()
    files.push({ name: `screenshot-${index}.png`, data, mimetype: 'image/png', size: data.length })
  }

  for (let index = 1; index <= 4; index++) {
    const lines = Array.from(
      { length: 25 },
      () =>
        `${faker.date.recent({ days: 3 }).toISOString()} ERROR request ${faker.string.uuid()} failed: upstream timeout`,
    )
    const data = Buffer.from(lines.join('\n'))
    files.push({ name: `error-log-${index}.txt`, data, mimetype: 'text/plain', size: data.length })
  }

  return files
}

const host = assertSafeTarget()
const adminPassword = requiredEnv('SEED_ADMIN_PASSWORD')
const agentPassword = requiredEnv('SEED_AGENT_PASSWORD')

const payload = await getPayload({ config })
const db = (payload.db as unknown as PostgresAdapter).drizzle
const log = (message: string) => payload.logger.info(`[seed] ${message}`)

log(`Resetting database at ${host}`)
// Through Payload first, so the stored files are removed from object storage too.
await payload.delete({ collection: 'attachments', where: { id: { exists: true } } })
await db.execute(sql`
  TRUNCATE TABLE tickets, comments, customers, tags, attachments, users, payload_preferences
  RESTART IDENTITY CASCADE
`)

// --- Staff ---------------------------------------------------------------
await payload.create({
  collection: 'users',
  data: { name: 'Ada Admin', email: 'admin@example.com', password: adminPassword, role: 'admin' },
})
const agentIds: number[] = []
for (let index = 0; index < COUNTS.agents; index++) {
  const isDemoLogin = index === 0
  const agent = await payload.create({
    collection: 'users',
    data: isDemoLogin
      ? { name: 'Alex Agent', email: 'agent@example.com', password: agentPassword, role: 'agent' }
      : {
          name: faker.person.fullName(),
          email: `agent${index}@example.com`,
          // Nobody logs in as these; they exist so tickets have a spread of assignees.
          password: randomBytes(24).toString('base64url'),
          role: 'agent',
        },
  })
  agentIds.push(agent.id)
}
log(`Created 1 admin and ${agentIds.length} agents`)

// --- Tags and customers --------------------------------------------------
const tagRows = await db.insert(tags).values(TAGS).returning({ id: tags.id, name: tags.name })
const tagIdByName = new Map(tagRows.map(({ id, name }) => [name, id]))

const customerIds: number[] = []
const customerRows = Array.from({ length: COUNTS.customers }, (_, index) => {
  const firstName = faker.person.firstName()
  const lastName = faker.person.lastName()
  const company = faker.datatype.boolean(0.85) ? faker.company.name() : null
  const createdAt = iso(
    now.getTime() - faker.number.int({ max: 2 * 365 * DAY, min: HISTORY_DAYS * DAY }),
  )
  return {
    name: `${firstName} ${lastName}`,
    company,
    createdAt,
    // The index keeps addresses unique whatever names faker repeats.
    email: faker.internet
      .email({ firstName, lastName: `${lastName}${index}`, provider: 'example.com' })
      .toLowerCase(),
    plan: weighted({ enterprise: 10, free: 55, pro: 35 }),
    updatedAt: createdAt,
  }
})
for (const batch of batches(customerRows)) {
  const inserted = await db.insert(customers).values(batch).returning({ id: customers.id })
  customerIds.push(...inserted.map(({ id }) => id))
}
log(`Created ${tagRows.length} tags and ${customerIds.length} customers`)

// --- Attachments ---------------------------------------------------------
const attachmentIds: number[] = []
for (const file of await demoFiles()) {
  const attachment = await payload.create({ collection: 'attachments', data: {}, file })
  attachmentIds.push(attachment.id)
}
log(`Uploaded ${attachmentIds.length} attachments`)

// --- Tickets -------------------------------------------------------------
type TicketPlan = {
  commentAuthor: number
  content: TicketContent
  /** Comments are written between creation and this moment. */
  lastActivity: number
  row: typeof tickets.$inferInsert
}

const usedSubjects = new Set<string>()

const ticketPlans: TicketPlan[] = Array.from({ length: COUNTS.tickets }, () => {
  const createdAt =
    now.getTime() - faker.number.int({ max: HISTORY_DAYS * DAY, min: 10 * 60 * 1000 })
  const status = statusForAge(now.getTime() - createdAt)
  const priority: TicketPriority = weighted({ high: 22, low: 20, normal: 50, urgent: 8 })
  const content = ticketContent(faker, usedSubjects)

  // The workflow requires an owner once work has started; see domain/ticketWorkflow.ts.
  const hasAssignee =
    status === 'open'
      ? faker.datatype.boolean(0.3)
      : status !== 'closed' || faker.datatype.boolean(0.9)
  const assignee = hasAssignee ? faker.helpers.arrayElement(agentIds) : null

  const wasResolved = status === 'resolved' || (status === 'closed' && assignee !== null)
  const resolvedAt = wasResolved
    ? createdAt + faker.number.int({ max: SLA_HOURS[priority] * 1.5 * HOUR, min: HOUR })
    : null
  const closedAt =
    status === 'closed'
      ? (resolvedAt ?? createdAt) + faker.number.int({ max: 72 * HOUR, min: HOUR })
      : null
  const lastActivity = Math.min(closedAt ?? resolvedAt ?? now.getTime(), now.getTime())

  return {
    commentAuthor: assignee ?? faker.helpers.arrayElement(agentIds),
    content,
    lastActivity,
    row: {
      assignee,
      closedAt: closedAt === null ? null : iso(closedAt),
      createdAt: iso(createdAt),
      customer: faker.helpers.arrayElement(customerIds),
      description: content.description,
      dueAt: computeDueAt(new Date(createdAt), priority).toISOString(),
      priority,
      resolvedAt: resolvedAt === null ? null : iso(resolvedAt),
      status,
      subject: content.subject,
      updatedAt: iso(lastActivity),
    },
  }
})

const ticketIds: number[] = []
for (const batch of batches(ticketPlans)) {
  const inserted = await db
    .insert(tickets)
    .values(batch.map(({ row }) => row))
    .returning({ id: tickets.id })
  ticketIds.push(...inserted.map(({ id }) => id))
}

// Many-to-many: one row per (ticket, tag) in the relationship table.
const ticketTagRows = ticketPlans.flatMap((plan, index) =>
  plan.content.tags.map((name, order) => ({
    order: order + 1,
    parent: ticketIds[index],
    path: 'tags',
    tagsID: tagIdByName.get(name)!,
  })),
)
for (const batch of batches(ticketTagRows)) {
  await db.insert(tickets_rels).values(batch)
}
log(`Created ${ticketIds.length} tickets with ${ticketTagRows.length} tag links`)

// --- Comments ------------------------------------------------------------
const commentRows = ticketPlans.flatMap((plan, index) => {
  const created = new Date(plan.row.createdAt!).getTime()
  const status = plan.row.status as TicketStatus
  const length =
    status === 'open' ? faker.number.int({ max: 2, min: 0 }) : faker.number.int({ max: 7, min: 1 })
  // Oldest first, so the thread reads in the order it was written.
  const times = Array.from({ length }, () =>
    faker.number.int({ max: Math.max(plan.lastActivity, created + 1), min: created }),
  ).sort((a, b) => a - b)

  return commentThread(faker, { content: plan.content, length, status }).map(
    (comment, position) => ({
      ...comment,
      author: faker.datatype.boolean(0.85)
        ? plan.commentAuthor
        : faker.helpers.arrayElement(agentIds),
      createdAt: iso(times[position]),
      ticket: ticketIds[index],
      updatedAt: iso(times[position]),
    }),
  )
})

const commentIds: number[] = []
for (const batch of batches(commentRows)) {
  const inserted = await db.insert(comments).values(batch).returning({ id: comments.id })
  commentIds.push(...inserted.map(({ id }) => id))
}

// Comments that mention an attachment get one; a few others do too.
const commentAttachmentRows = commentIds
  .filter((_id, index) => /attach/i.test(commentRows[index].body) || faker.datatype.boolean(0.04))
  .flatMap((commentId) =>
    faker.helpers.arrayElements(attachmentIds, { max: 2, min: 1 }).map((attachmentsID, order) => ({
      attachmentsID,
      order: order + 1,
      parent: commentId,
      path: 'attachments',
    })),
  )
for (const batch of batches(commentAttachmentRows)) {
  await db.insert(comments_rels).values(batch)
}
log(`Created ${commentIds.length} comments, ${commentAttachmentRows.length} attachment links`)

log('Done. Log in as admin@example.com or agent@example.com with the SEED_* passwords.')
