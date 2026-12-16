import { describe, expect, it } from 'vitest'

import type { Actor, TicketState, TicketStatus } from '../src/domain/ticketWorkflow'

import {
  checkTicketChange,
  computeDueAt,
  isOverdue,
  statusTimestamps,
  TICKET_STATUSES,
  TRANSITIONS,
} from '../src/domain/ticketWorkflow'

const admin = { id: 1, role: 'admin' } satisfies Actor
const agent = { id: 2, role: 'agent' } satisfies Actor
const otherAgentId = 3

const ticket = (status: TicketStatus, assignee: null | number = agent.id): TicketState => ({
  assignee,
  status,
})

const fields = (violations: { field: string }[]) => violations.map(({ field }) => field)

describe('status transitions', () => {
  it('allows exactly the moves listed in TRANSITIONS', () => {
    for (const from of TICKET_STATUSES) {
      for (const to of TICKET_STATUSES) {
        if (from === to) continue
        const violations = checkTicketChange({
          actor: admin,
          after: ticket(to),
          before: ticket(from),
        })
        const allowed = TRANSITIONS[from].includes(to)
        expect(violations.length === 0, `${from} -> ${to}`).toBe(allowed)
      }
    }
  })

  it('names the allowed next statuses when it rejects a move', () => {
    const [violation] = checkTicketChange({
      actor: admin,
      after: ticket('resolved'),
      before: ticket('open'),
    })
    expect(violation.field).toBe('status')
    expect(violation.message).toContain('Allowed next: In progress, Closed')
  })

  it('accepts an edit that leaves the status alone', () => {
    expect(
      checkTicketChange({ actor: agent, after: ticket('closed'), before: ticket('closed') }),
    ).toEqual([])
  })

  it('requires new tickets to start as Open', () => {
    expect(checkTicketChange({ actor: agent, after: ticket('open', null), before: null })).toEqual(
      [],
    )
    expect(
      fields(checkTicketChange({ actor: agent, after: ticket('in_progress'), before: null })),
    ).toEqual(['status'])
  })

  it('lets only an admin reopen a closed ticket', () => {
    const change = { after: ticket('in_progress'), before: ticket('closed') }
    expect(checkTicketChange({ actor: admin, ...change })).toEqual([])
    expect(fields(checkTicketChange({ actor: agent, ...change }))).toEqual(['status'])
  })

  it('lets an agent reopen a resolved ticket', () => {
    expect(
      checkTicketChange({ actor: agent, after: ticket('in_progress'), before: ticket('resolved') }),
    ).toEqual([])
  })
})

describe('assignee rules', () => {
  it('requires an assignee once work has started', () => {
    const violations = checkTicketChange({
      actor: admin,
      after: ticket('in_progress', null),
      before: ticket('open', null),
    })
    expect(fields(violations)).toEqual(['assignee'])
  })

  it('does not require an assignee to close an open ticket', () => {
    expect(
      checkTicketChange({
        actor: admin,
        after: ticket('closed', null),
        before: ticket('open', null),
      }),
    ).toEqual([])
  })

  it('lets an agent take an unassigned ticket', () => {
    expect(
      checkTicketChange({
        actor: agent,
        after: ticket('open', agent.id),
        before: ticket('open', null),
      }),
    ).toEqual([])
  })

  it('stops an agent from assigning a ticket to someone else', () => {
    const violations = checkTicketChange({
      actor: agent,
      after: ticket('open', otherAgentId),
      before: ticket('open', null),
    })
    expect(fields(violations)).toEqual(['assignee'])
  })

  it('lets an agent release their own ticket while it is still Open', () => {
    expect(
      checkTicketChange({
        actor: agent,
        after: ticket('open', null),
        before: ticket('open', agent.id),
      }),
    ).toEqual([])
  })

  it('lets an admin assign to anyone', () => {
    expect(
      checkTicketChange({
        actor: admin,
        after: ticket('in_progress', otherAgentId),
        before: ticket('in_progress', agent.id),
      }),
    ).toEqual([])
  })

  it('treats the same id as number and string as unchanged', () => {
    expect(
      checkTicketChange({
        actor: agent,
        after: { assignee: String(otherAgentId), status: 'open' },
        before: ticket('open', otherAgentId),
      }),
    ).toEqual([])
  })

  it('skips role rules for trusted server-side code but keeps the workflow', () => {
    expect(
      checkTicketChange({
        actor: null,
        after: ticket('open', otherAgentId),
        before: ticket('open', null),
      }),
    ).toEqual([])
    expect(
      fields(checkTicketChange({ actor: null, after: ticket('resolved'), before: ticket('open') })),
    ).toEqual(['status'])
  })
})

describe('status timestamps', () => {
  const now = new Date('2026-06-01T12:00:00.000Z')
  const empty = { closedAt: null, resolvedAt: null }

  it('stamps resolvedAt on entering Resolved', () => {
    expect(
      statusTimestamps({ after: 'resolved', before: 'in_progress', current: empty, now }),
    ).toEqual({
      closedAt: null,
      resolvedAt: now.toISOString(),
    })
  })

  it('stamps closedAt and keeps resolvedAt on entering Closed', () => {
    const resolvedAt = '2026-05-30T09:00:00.000Z'
    expect(
      statusTimestamps({
        after: 'closed',
        before: 'resolved',
        current: { closedAt: null, resolvedAt },
        now,
      }),
    ).toEqual({ closedAt: now.toISOString(), resolvedAt })
  })

  it('clears both on reopen', () => {
    const current = { closedAt: '2026-05-31T09:00:00.000Z', resolvedAt: '2026-05-30T09:00:00.000Z' }
    expect(statusTimestamps({ after: 'in_progress', before: 'closed', current, now })).toEqual(
      empty,
    )
  })

  it('changes nothing when the status did not change', () => {
    const current = { closedAt: null, resolvedAt: '2026-05-30T09:00:00.000Z' }
    expect(statusTimestamps({ after: 'resolved', before: 'resolved', current, now })).toBe(current)
  })
})

describe('deadline', () => {
  const createdAt = new Date('2026-06-01T12:00:00.000Z')

  it('derives the deadline from the priority', () => {
    expect(computeDueAt(createdAt, 'urgent').toISOString()).toBe('2026-06-01T16:00:00.000Z')
    expect(computeDueAt(createdAt, 'low').toISOString()).toBe('2026-06-08T12:00:00.000Z')
  })

  it('is overdue only when unfinished and past the deadline', () => {
    const dueAt = '2026-06-01T16:00:00.000Z'
    const before = new Date('2026-06-01T15:59:00.000Z')
    const after = new Date('2026-06-01T16:01:00.000Z')

    expect(isOverdue({ dueAt, status: 'open' }, before)).toBe(false)
    expect(isOverdue({ dueAt, status: 'open' }, after)).toBe(true)
    expect(isOverdue({ dueAt, status: 'resolved' }, after)).toBe(false)
    expect(isOverdue({ dueAt: null, status: 'open' }, after)).toBe(false)
  })
})
