/**
 * Ticket workflow rules.
 *
 * Pure functions with no framework imports, so the same rules are used by the
 * collection hook (admin form, REST, bulk actions), by the seed script and by
 * the unit tests.
 */

export const TICKET_STATUSES = [
  'open',
  'in_progress',
  'waiting_on_customer',
  'resolved',
  'closed',
] as const
export type TicketStatus = (typeof TICKET_STATUSES)[number]

export const TICKET_PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const
export type TicketPriority = (typeof TICKET_PRIORITIES)[number]

export const STATUS_LABELS: Record<TicketStatus, string> = {
  open: 'Open',
  in_progress: 'In progress',
  waiting_on_customer: 'Waiting on customer',
  resolved: 'Resolved',
  closed: 'Closed',
}

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: 'Low',
  normal: 'Normal',
  high: 'High',
  urgent: 'Urgent',
}

/** Which statuses a ticket may move to from each status. */
export const TRANSITIONS: Record<TicketStatus, readonly TicketStatus[]> = {
  open: ['in_progress', 'closed'],
  in_progress: ['waiting_on_customer', 'resolved'],
  waiting_on_customer: ['in_progress', 'resolved', 'closed'],
  resolved: ['closed', 'in_progress'],
  closed: ['in_progress'],
}

/** Work in these statuses must have an owner. */
const STATUSES_REQUIRING_ASSIGNEE: readonly TicketStatus[] = [
  'in_progress',
  'waiting_on_customer',
  'resolved',
]

const FINISHED_STATUSES: readonly TicketStatus[] = ['resolved', 'closed']

/** Hours from creation until a ticket is overdue. */
export const SLA_HOURS: Record<TicketPriority, number> = {
  urgent: 4,
  high: 24,
  normal: 72,
  low: 168,
}

export type UserId = number | string
export type Actor = { id: UserId; role: 'admin' | 'agent' }
export type TicketState = { assignee: UserId | null; status: TicketStatus }
export type WorkflowViolation = { field: 'assignee' | 'status'; message: string }

/**
 * Checks a ticket create or update against the workflow.
 *
 * @param actor the user making the change, or null for trusted server-side code
 * @param before the stored ticket, or null when the ticket is being created
 * @param after the ticket as it would be saved
 * @returns the rules that were broken; empty when the change is allowed
 */
export function checkTicketChange({
  actor,
  after,
  before,
}: {
  actor: Actor | null
  after: TicketState
  before: TicketState | null
}): WorkflowViolation[] {
  const violations: WorkflowViolation[] = []

  if (!before) {
    if (after.status !== 'open') {
      violations.push({ field: 'status', message: 'New tickets start as Open.' })
    }
  } else if (after.status !== before.status) {
    const allowed = TRANSITIONS[before.status]
    if (!allowed.includes(after.status)) {
      violations.push({
        field: 'status',
        message:
          `A ticket cannot go from ${STATUS_LABELS[before.status]} to ${STATUS_LABELS[after.status]}. ` +
          `Allowed next: ${allowed.map((status) => STATUS_LABELS[status]).join(', ')}.`,
      })
    } else if (before.status === 'closed' && actor && actor.role !== 'admin') {
      violations.push({ field: 'status', message: 'Only an admin can reopen a closed ticket.' })
    }
  }

  if (STATUSES_REQUIRING_ASSIGNEE.includes(after.status) && after.assignee === null) {
    violations.push({
      field: 'assignee',
      message: `A ticket needs an assignee to be ${STATUS_LABELS[after.status]}.`,
    })
  }

  const previousAssignee = before?.assignee ?? null
  const assigneeChanged = String(after.assignee) !== String(previousAssignee)
  if (assigneeChanged && actor?.role === 'agent') {
    const takesForSelf = String(after.assignee) === String(actor.id)
    const releasesOwn = after.assignee === null && String(previousAssignee) === String(actor.id)
    if (!takesForSelf && !releasesOwn) {
      violations.push({
        field: 'assignee',
        message: 'Agents can only assign tickets to themselves. Ask an admin to reassign.',
      })
    }
  }

  return violations
}

/**
 * Timestamps that follow from a status change: set when the ticket enters
 * Resolved or Closed, cleared when it is reopened.
 */
export function statusTimestamps({
  after,
  before,
  current,
  now,
}: {
  after: TicketStatus
  before: TicketStatus | null
  current: { closedAt: string | null; resolvedAt: string | null }
  now: Date
}): { closedAt: string | null; resolvedAt: string | null } {
  if (after === before) return current
  if (!FINISHED_STATUSES.includes(after)) return { closedAt: null, resolvedAt: null }
  if (after === 'resolved') return { closedAt: null, resolvedAt: now.toISOString() }
  return { closedAt: now.toISOString(), resolvedAt: current.resolvedAt }
}

export function computeDueAt(createdAt: Date, priority: TicketPriority): Date {
  return new Date(createdAt.getTime() + SLA_HOURS[priority] * 60 * 60 * 1000)
}

/** A ticket is overdue when its due time has passed and it is not resolved or closed. */
export function isOverdue(
  ticket: { dueAt?: null | string; status: TicketStatus },
  now: Date = new Date(),
): boolean {
  if (!ticket.dueAt || FINISHED_STATUSES.includes(ticket.status)) return false
  return new Date(ticket.dueAt).getTime() < now.getTime()
}

/** Plain-text description of the rules, given to the field assistant as context. */
export function describeWorkflow(): string {
  const transitions = TICKET_STATUSES.map(
    (status) =>
      `- ${STATUS_LABELS[status]} -> ${TRANSITIONS[status].map((next) => STATUS_LABELS[next]).join(', ')}`,
  )
  const sla = TICKET_PRIORITIES.map(
    (priority) => `${PRIORITY_LABELS[priority]}: ${SLA_HOURS[priority]}h`,
  )

  return [
    'Status workflow (allowed moves):',
    ...transitions,
    'New tickets always start as Open.',
    `An assignee is required for: ${STATUSES_REQUIRING_ASSIGNEE.map((status) => STATUS_LABELS[status]).join(', ')}.`,
    'Only an admin can reopen a Closed ticket.',
    'Agents can assign a ticket only to themselves; admins can assign to anyone.',
    `"Due at" is set automatically from the priority, counted from creation (${sla.join(', ')}).`,
    '"Resolved at" and "Closed at" are set automatically on status changes and cleared on reopen.',
  ].join('\n')
}
