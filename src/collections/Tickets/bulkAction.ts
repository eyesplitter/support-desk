import type { Endpoint, PayloadRequest } from 'payload'

import { APIError, Forbidden, ValidationError } from 'payload'

import type { Ticket } from '../../payload-types'

/** One page of the list view holds at most this many rows. */
export const MAX_BULK_IDS = 100

type TicketPatch = Partial<Pick<Ticket, 'assignee' | 'status'>>

/** The custom list actions. Keys are part of the endpoint's contract with the toolbar. */
export const BULK_ACTIONS = {
  assign_to_me: (user) => ({ assignee: user.id }),
  close: () => ({ status: 'closed' }),
  resolve: () => ({ status: 'resolved' }),
} satisfies Record<string, (user: NonNullable<PayloadRequest['user']>) => TicketPatch>

export type BulkAction = keyof typeof BULK_ACTIONS

export type BulkActionResult = {
  /** Tickets that were left unchanged, each with the reason. */
  failed: { id: number; message: string }[]
  updated: number
}

function parseBody(body: unknown): { action: BulkAction; ids: number[] } | null {
  if (!body || typeof body !== 'object') return null
  const { action, ids } = body as { action?: unknown; ids?: unknown }

  if (typeof action !== 'string' || !Object.hasOwn(BULK_ACTIONS, action)) return null
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > MAX_BULK_IDS) return null
  if (!ids.every((id) => Number.isInteger(id) && id > 0)) return null

  return { action: action as BulkAction, ids: [...new Set(ids as number[])] }
}

function reason(error: unknown): string {
  if (error instanceof ValidationError) {
    return error.data.errors.map(({ message }) => message).join(' ')
  }
  if (error instanceof Forbidden) return 'You are not allowed to edit this ticket.'
  if (error instanceof APIError && error.isPublic) return error.message
  return 'Unexpected error.'
}

/**
 * POST /api/tickets/bulk-action  { action, ids }
 *
 * Each ticket goes through the normal update operation with the caller's
 * access, so the access rules and the workflow hook apply exactly as they do
 * to a single edit. One bad ticket does not abort the rest: the response says
 * how many were updated and why each of the others was not.
 */
export const bulkActionEndpoint: Endpoint = {
  handler: async (req) => {
    if (!req.user) {
      return Response.json({ error: 'You must be logged in.' }, { status: 401 })
    }

    const body = parseBody(await req.json?.().catch(() => null))
    if (!body) {
      return Response.json(
        { error: `Expected { action, ids } with 1 to ${MAX_BULK_IDS} ticket ids.` },
        { status: 400 },
      )
    }

    const data = BULK_ACTIONS[body.action](req.user)
    const result: BulkActionResult = { failed: [], updated: 0 }

    for (const id of body.ids) {
      try {
        await req.payload.update({
          id,
          collection: 'tickets',
          data,
          depth: 0,
          overrideAccess: false,
          req,
        })
        result.updated += 1
      } catch (error) {
        if (!(error instanceof APIError))
          req.payload.logger.error({ err: error, msg: `Bulk action failed for ticket ${id}` })
        result.failed.push({ id, message: reason(error) })
      }
    }

    return Response.json(result)
  },
  method: 'post',
  path: '/bulk-action',
}
