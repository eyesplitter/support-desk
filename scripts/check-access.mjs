/**
 * Checks the access rules against a running, seeded instance:
 *
 *   npm run check:access                        # http://localhost:3000
 *   npm run check:access -- https://example.com
 *
 * Logs in as the two demo accounts and attempts what each of them must not be
 * able to do. Every request is either read-only or expected to be refused, so
 * a passing run leaves the data as it was.
 *
 * Needs SEED_ADMIN_PASSWORD and SEED_AGENT_PASSWORD (the npm script reads .env).
 */

const base = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const results = []

function check(name, ok, detail = '') {
  results.push(ok)
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : `  (${detail})`}`)
}

/** Node's fetch sends no Origin header; Payload's CSRF check requires one with a cookie. */
async function request(session, method, path, { body, form, origin = base } = {}) {
  const response = await fetch(`${base}${path}`, {
    body: form ?? (body ? JSON.stringify(body) : undefined),
    headers: {
      ...(session ? { Cookie: session.cookie } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      Origin: origin,
    },
    method,
  })
  const json = await response.json().catch(() => null)
  return { json, status: response.status }
}

async function expectStatus(name, expected, pending) {
  const { status } = await pending
  check(name, status === expected, `expected ${expected}, got ${status}`)
}

async function login(email, password) {
  if (!password) throw new Error(`No password for ${email}: set the SEED_* variables.`)
  const response = await fetch(`${base}/api/users/login`, {
    body: JSON.stringify({ email, password }),
    headers: { 'Content-Type': 'application/json', Origin: base },
    method: 'POST',
  })
  const { user } = await response.json()
  if (!user) throw new Error(`Could not log in as ${email} (HTTP ${response.status}).`)
  const cookie = response.headers
    .getSetCookie()
    .map((value) => value.split(';')[0])
    .join('; ')
  return { cookie, user }
}

/** First ticket matching a `where` query string, or a failed check if there is none. */
async function findTicket(session, description, where) {
  const { json } = await request(session, 'GET', `/api/tickets?limit=1&depth=0&${where}`)
  const ticket = json?.docs?.[0]
  if (!ticket) check(`seed data has ${description}`, false, 'run npm run seed')
  return ticket
}

const agent = await login('agent@example.com', process.env.SEED_AGENT_PASSWORD)
const admin = await login('admin@example.com', process.env.SEED_ADMIN_PASSWORD)
const json = (body) => ({ body })

console.log(`\nAnonymous, ${base}`)
await expectStatus('cannot list tickets', 403, request(null, 'GET', '/api/tickets?limit=1'))
await expectStatus('cannot list users', 403, request(null, 'GET', '/api/users?limit=1'))
await expectStatus(
  'cannot use the assistant',
  401,
  request(null, 'POST', '/api/assistant', json({ collection: 'tickets', messages: [] })),
)
await expectStatus(
  'cannot run a bulk action',
  401,
  request(null, 'POST', '/api/tickets/bulk-action', json({ action: 'close', ids: [1] })),
)

console.log('\nAgent')
await request(agent, 'PATCH', `/api/users/${agent.user.id}`, json({ role: 'admin' }))
const me = await request(agent, 'GET', '/api/users/me')
check('cannot promote themselves to admin', me.json?.user?.role === 'agent')

const crossOrigin = await request(agent, 'GET', '/api/users/me', {
  origin: 'https://evil.example',
})
check('session cookie is ignored for a foreign origin (CSRF)', crossOrigin.json?.user === null)

await expectStatus(
  'cannot create a customer',
  403,
  request(agent, 'POST', '/api/customers', json({ email: 'x@example.com', name: 'X' })),
)
await expectStatus(
  'cannot create a user',
  403,
  request(agent, 'POST', '/api/users', json({ email: 'x@example.com', name: 'X', role: 'admin' })),
)
await expectStatus(
  'cannot create a tag',
  403,
  request(agent, 'POST', '/api/tags', json({ name: 'x' })),
)
await expectStatus(
  'cannot open the assistant for a form hidden from them',
  404,
  request(
    agent,
    'POST',
    '/api/assistant',
    json({ collection: 'users', messages: [{ content: 'What is this?', role: 'user' }] }),
  ),
)

const someoneElses = await findTicket(
  agent,
  "another agent's ticket",
  `where[and][0][assignee][exists]=true&where[and][1][assignee][not_equals]=${agent.user.id}`,
)
if (someoneElses) {
  await expectStatus(
    "cannot edit another agent's ticket",
    403,
    request(agent, 'PATCH', `/api/tickets/${someoneElses.id}`, json({ priority: 'low' })),
  )
  await expectStatus(
    'cannot delete a ticket',
    403,
    request(agent, 'DELETE', `/api/tickets/${someoneElses.id}`),
  )
}

const unassigned = await findTicket(
  agent,
  'an unassigned open ticket',
  'where[and][0][status][equals]=open&where[and][1][assignee][exists]=false',
)
if (unassigned) {
  const path = `/api/tickets/${unassigned.id}`
  await expectStatus(
    'cannot skip the workflow (Open to Resolved)',
    400,
    request(agent, 'PATCH', path, json({ status: 'resolved' })),
  )
  await expectStatus(
    'cannot start work without an assignee',
    400,
    request(agent, 'PATCH', path, json({ status: 'in_progress' })),
  )
  await expectStatus(
    'cannot assign a ticket to someone else',
    400,
    request(agent, 'PATCH', path, json({ assignee: admin.user.id })),
  )
}

const ownClosed = await findTicket(
  agent,
  'a closed ticket of the demo agent',
  `where[and][0][status][equals]=closed&where[and][1][assignee][equals]=${agent.user.id}`,
)
if (ownClosed) {
  await expectStatus(
    'cannot reopen a closed ticket',
    400,
    request(agent, 'PATCH', `/api/tickets/${ownClosed.id}`, json({ status: 'in_progress' })),
  )
}

const attachments = await request(agent, 'GET', '/api/attachments?limit=1&depth=0')
const attachment = attachments.json?.docs?.[0]
if (attachment) {
  await expectStatus('can download an attachment', 200, request(agent, 'GET', attachment.url))
  await expectStatus(
    'anonymous cannot download the same attachment',
    403,
    request(null, 'GET', attachment.url),
  )
  await expectStatus(
    'cannot delete an attachment',
    403,
    request(agent, 'DELETE', `/api/attachments/${attachment.id}`),
  )
}

const disguised = new FormData()
disguised.append('file', new Blob(['<script>alert(1)</script>'], { type: 'image/png' }), 'x.png')
disguised.append('_payload', '{}')
await expectStatus(
  'cannot upload HTML renamed to .png',
  400,
  request(agent, 'POST', '/api/attachments', { form: disguised }),
)

console.log('\nAdmin')
const anyTicket = await findTicket(admin, 'a ticket', 'sort=id')
if (anyTicket) {
  await expectStatus(
    'cannot delete a customer who still has tickets',
    409,
    request(admin, 'DELETE', `/api/customers/${anyTicket.customer}`),
  )
}
const closed = await findTicket(admin, 'a closed ticket', 'where[status][equals]=closed')
if (closed) {
  await expectStatus(
    'cannot move a ticket from Closed straight to Open',
    400,
    request(admin, 'PATCH', `/api/tickets/${closed.id}`, json({ status: 'open' })),
  )
}

const failed = results.filter((ok) => !ok).length
console.log(`\n${results.length - failed} passed, ${failed} failed`)
process.exit(failed === 0 ? 0 : 1)
