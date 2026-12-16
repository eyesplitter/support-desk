import type { Access, CollectionConfig } from 'payload'

import { adminOnly, authenticated, isAdmin } from '../../access/roles'
import {
  describeWorkflow,
  isOverdue,
  PRIORITY_LABELS,
  STATUS_LABELS,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../../domain/ticketWorkflow'
import { bulkActionEndpoint } from './bulkAction'
import { deleteComments, enforceWorkflow } from './hooks'

/** Agents edit tickets that are theirs or that nobody has taken yet. */
const adminOrOwnOrUnassigned: Access = ({ req }) => {
  if (!req.user) return false
  if (isAdmin(req.user)) return true
  return {
    or: [{ assignee: { equals: req.user.id } }, { assignee: { exists: false } }],
  }
}

/** Derived, read-only fields are shown once the ticket exists; they are empty on the create form. */
const onlyOnExisting = (data: Record<string, unknown>): boolean => Boolean(data?.id)

export const Tickets: CollectionConfig = {
  slug: 'tickets',
  admin: {
    components: {
      beforeListTable: ['/components/TicketListToolbar#TicketListToolbar'],
    },
    defaultColumns: ['subject', 'status', 'priority', 'customer', 'assignee', 'dueAt', 'overdue'],
    group: 'Support',
    listSearchableFields: ['subject', 'description'],
    pagination: { defaultLimit: 25, limits: [25, 50, 100] },
    useAsTitle: 'subject',
  },
  access: {
    create: authenticated,
    delete: adminOnly,
    read: authenticated,
    update: adminOrOwnOrUnassigned,
  },
  // Extra context for the field assistant, generated from the rules themselves.
  custom: {
    assistantNotes: describeWorkflow(),
  },
  defaultSort: '-createdAt',
  endpoints: [bulkActionEndpoint],
  hooks: {
    beforeChange: [enforceWorkflow],
    beforeDelete: [deleteComments],
  },
  // The work queue is read as "unfinished tickets, most urgent deadline first".
  indexes: [{ fields: ['status', 'dueAt'] }],
  fields: [
    {
      name: 'subject',
      type: 'text',
      admin: { description: 'One-line summary of the problem, as the customer would phrase it.' },
      maxLength: 200,
      required: true,
    },
    {
      name: 'description',
      type: 'textarea',
      admin: {
        description: 'What happened, what was expected, and steps to reproduce. Plain text.',
        rows: 6,
      },
      maxLength: 10000,
      required: true,
    },
    {
      name: 'comments',
      type: 'join',
      admin: {
        defaultColumns: ['body', 'author', 'internal', 'createdAt'],
        description:
          'Replies and internal notes, newest first. Add or edit them without leaving the ticket.',
      },
      collection: 'comments',
      defaultLimit: 10,
      defaultSort: '-createdAt',
      on: 'ticket',
    },
    {
      name: 'status',
      type: 'select',
      admin: {
        description:
          'Where the ticket is in the workflow. New tickets start as Open. Only certain moves are allowed, e.g. Open to In progress; the form tells you if a move is not.',
        position: 'sidebar',
      },
      defaultValue: 'open',
      index: true,
      options: TICKET_STATUSES.map((value) => ({ label: STATUS_LABELS[value], value })),
      required: true,
    },
    {
      name: 'priority',
      type: 'select',
      admin: {
        description:
          'How urgent the problem is. Sets the deadline: Urgent 4h, High 24h, Normal 72h, Low 7 days.',
        position: 'sidebar',
      },
      defaultValue: 'normal',
      index: true,
      options: TICKET_PRIORITIES.map((value) => ({ label: PRIORITY_LABELS[value], value })),
      required: true,
    },
    {
      name: 'customer',
      type: 'relationship',
      admin: {
        description: 'Who reported the problem. Start typing a name to search.',
        position: 'sidebar',
      },
      index: true,
      relationTo: 'customers',
      required: true,
    },
    {
      name: 'assignee',
      type: 'relationship',
      admin: {
        description:
          'Who is working on it. Required before the ticket can move past Open. Agents can only pick themselves.',
        position: 'sidebar',
      },
      index: true,
      relationTo: 'users',
    },
    {
      name: 'tags',
      type: 'relationship',
      admin: {
        description: 'Topics, used for filtering and reporting. Pick any that apply.',
        position: 'sidebar',
      },
      hasMany: true,
      relationTo: 'tags',
    },
    {
      name: 'dueAt',
      type: 'date',
      admin: {
        condition: onlyOnExisting,
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Deadline, calculated from the priority and the creation time. Not editable.',
        position: 'sidebar',
        readOnly: true,
      },
      index: true,
    },
    {
      name: 'overdue',
      type: 'checkbox',
      admin: {
        components: {
          // A red "Overdue" badge in the list instead of the default true/false.
          Cell: '/components/OverdueCell#OverdueCell',
        },
        condition: onlyOnExisting,
        description:
          'Calculated: the deadline has passed and the ticket is not resolved or closed.',
        disableListFilter: true,
        position: 'sidebar',
        readOnly: true,
      },
      hooks: {
        afterRead: [
          ({ siblingData }) => isOverdue({ dueAt: siblingData.dueAt, status: siblingData.status }),
        ],
      },
      virtual: true,
    },
    {
      name: 'resolvedAt',
      type: 'date',
      admin: {
        condition: onlyOnExisting,
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Set automatically when the ticket becomes Resolved.',
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'closedAt',
      type: 'date',
      admin: {
        condition: onlyOnExisting,
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Set automatically when the ticket becomes Closed.',
        position: 'sidebar',
        readOnly: true,
      },
    },
  ],
}
