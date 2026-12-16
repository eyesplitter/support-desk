'use client'

import { Button, toast, useAuth, useConfig, useSelection } from '@payloadcms/ui'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'

import type { BulkAction, BulkActionResult } from '../collections/Tickets/bulkAction'

import './TicketListToolbar.scss'

const SLUG = 'tickets'
const UNFINISHED = 'open,in_progress,waiting_on_customer'

type Condition = [field: string, operator: string, value: string]

/** Builds a list URL in the shape Payload's own filter UI produces, so the filters stay editable. */
function filterURL(listPath: string, conditions: Condition[]): string {
  const params = new URLSearchParams()
  conditions.forEach(([field, operator, value], index) => {
    params.set(`where[or][0][and][${index}][${field}][${operator}]`, value)
  })
  return `${listPath}?${params.toString()}`
}

const ACTIONS: { action: BulkAction; label: string }[] = [
  { action: 'assign_to_me', label: 'Assign to me' },
  { action: 'resolve', label: 'Resolve' },
  { action: 'close', label: 'Close' },
]

function summarize({ failed, updated }: BulkActionResult): string {
  if (failed.length === 0) return `${updated} updated.`
  // One example is enough for a toast; the same rule usually rejects the whole group.
  return `${updated} updated, ${failed.length} left unchanged. #${failed[0].id}: ${failed[0].message}`
}

/**
 * Rendered above the tickets table: one-click queue filters, and bulk actions
 * for the rows ticked in the table.
 */
export const TicketListToolbar: React.FC = () => {
  const { user } = useAuth()
  // The admin and API prefixes are configurable in Payload, so they are read, not assumed.
  const {
    config: { routes },
  } = useConfig()
  const listPath = `${routes.admin}/collections/${SLUG}`
  const filter = (conditions: Condition[]) => filterURL(listPath, conditions)
  // Only the rows ticked on this page: "select all across pages" is not expanded here.
  const { selectedIDs, toggleAll } = useSelection()
  const router = useRouter()
  const [pending, setPending] = useState(false)

  // A function builds its URL on click: a timestamp rendered into the markup
  // would differ between the server render and hydration.
  const quickFilters: { href: (() => string) | string; label: string }[] = [
    { href: listPath, label: 'All' },
    {
      href: filter([
        ['assignee', 'equals', String(user?.id ?? '')],
        ['status', 'in', UNFINISHED],
      ]),
      label: 'My queue',
    },
    {
      href: filter([
        ['assignee', 'exists', 'false'],
        ['status', 'equals', 'open'],
      ]),
      label: 'Unassigned',
    },
    {
      href: () =>
        filter([
          ['dueAt', 'less_than', new Date().toISOString()],
          ['status', 'in', UNFINISHED],
        ]),
      label: 'Overdue',
    },
    {
      href: filter([
        ['priority', 'equals', 'urgent'],
        ['status', 'in', UNFINISHED],
      ]),
      label: 'Urgent',
    },
  ]

  const run = async (action: BulkAction) => {
    setPending(true)
    try {
      const response = await fetch(`${routes.api}/${SLUG}/bulk-action`, {
        body: JSON.stringify({ action, ids: selectedIDs.map(Number) }),
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })
      const result = await response.json()
      if (!response.ok) {
        toast.error(result.error ?? 'The action failed.')
        return
      }
      const message = summarize(result as BulkActionResult)
      if (result.updated > 0) toast.success(message)
      else toast.error(message)
      // With rows selected, toggleAll() clears the selection.
      toggleAll()
      router.refresh()
    } catch {
      toast.error('Could not reach the server. Nothing was changed.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="ticket-toolbar">
      <nav aria-label="Queue filters" className="ticket-toolbar__filters">
        {quickFilters.map(({ href, label }) =>
          typeof href === 'string' ? (
            <Link className="ticket-toolbar__filter" href={href} key={label}>
              {label}
            </Link>
          ) : (
            <button
              className="ticket-toolbar__filter"
              key={label}
              onClick={() => router.push(href())}
              type="button"
            >
              {label}
            </button>
          ),
        )}
      </nav>
      {selectedIDs.length > 0 && (
        <div className="ticket-toolbar__actions">
          <span>{selectedIDs.length} on this page:</span>
          {ACTIONS.map(({ action, label }) => (
            <Button
              buttonStyle="secondary"
              disabled={pending}
              key={action}
              onClick={() => void run(action)}
              size="small"
            >
              {label}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}
