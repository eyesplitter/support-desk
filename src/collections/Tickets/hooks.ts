import type { CollectionBeforeChangeHook, CollectionBeforeDeleteHook } from 'payload'

import { ValidationError } from 'payload'

import type { TicketState, UserId } from '../../domain/ticketWorkflow'

import { checkTicketChange, computeDueAt, statusTimestamps } from '../../domain/ticketWorkflow'

/** A relationship value is an id, or the populated document when depth > 0. */
const relationId = (value: unknown): null | UserId => {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'object') return (value as { id: UserId }).id
  return value as UserId
}

/**
 * Applies the workflow on every write, whichever way it arrives (admin form,
 * REST, bulk action): rejects invalid changes with field-level errors, then
 * sets the fields that are derived from status and priority.
 */
export const enforceWorkflow: CollectionBeforeChangeHook = ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  const stored = operation === 'update' ? originalDoc : null
  // `data` holds only the submitted fields on a partial update.
  const merged = { ...stored, ...data }

  const before: null | TicketState = stored
    ? { assignee: relationId(stored.assignee), status: stored.status }
    : null
  const after: TicketState = {
    assignee: relationId(merged.assignee),
    status: merged.status ?? 'open',
  }

  const violations = checkTicketChange({
    actor: req.user ? { id: req.user.id, role: req.user.role } : null,
    after,
    before,
  })
  if (violations.length > 0) {
    throw new ValidationError({
      collection: 'tickets',
      errors: violations.map(({ field, message }) => ({ message, path: field })),
      req,
    })
  }

  const now = new Date()
  // Derived fields are computed from stored values only, so client-sent values are discarded.
  Object.assign(
    data,
    statusTimestamps({
      after: after.status,
      before: before?.status ?? null,
      current: { closedAt: stored?.closedAt ?? null, resolvedAt: stored?.resolvedAt ?? null },
      now,
    }),
  )
  data.dueAt = computeDueAt(
    stored ? new Date(stored.createdAt) : now,
    merged.priority ?? 'normal',
  ).toISOString()

  return data
}

/**
 * Comments require a ticket, so they go first. Runs in the same transaction as
 * the ticket delete (`req` is passed through), so a failure rolls both back.
 */
export const deleteComments: CollectionBeforeDeleteHook = async ({ id, req }) => {
  await req.payload.delete({
    collection: 'comments',
    req,
    where: { ticket: { equals: id } },
  })
}
