import type { CollectionBeforeDeleteHook, CollectionConfig } from 'payload'

import { APIError } from 'payload'

import { adminOnly, authenticated } from '../access/roles'

/**
 * The database sets a ticket's customer to NULL when the customer row is deleted,
 * which would leave tickets without the customer they require. Refuse instead.
 */
const refuseDeleteWithTickets: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const { totalDocs } = await req.payload.count({
    collection: 'tickets',
    req,
    where: { customer: { equals: id } },
  })
  if (totalDocs > 0) {
    throw new APIError(
      `This customer has ${totalDocs} ticket(s). Delete or move the tickets first.`,
      409,
      undefined,
      true,
    )
  }
}

export const Customers: CollectionConfig = {
  slug: 'customers',
  admin: {
    defaultColumns: ['name', 'email', 'company', 'plan', 'createdAt'],
    group: 'Support',
    listSearchableFields: ['name', 'email', 'company'],
    useAsTitle: 'name',
  },
  access: {
    create: adminOnly,
    delete: adminOnly,
    read: authenticated,
    update: adminOnly,
  },
  hooks: {
    beforeDelete: [refuseDeleteWithTickets],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      admin: { description: 'Full name of the contact person.' },
      maxLength: 120,
      required: true,
    },
    {
      name: 'email',
      type: 'email',
      admin: { description: 'Address replies are sent to. Must be unique: one record per person.' },
      index: true,
      required: true,
      unique: true,
    },
    {
      name: 'company',
      type: 'text',
      admin: { description: 'Organisation the contact belongs to. Leave empty for individuals.' },
      index: true,
      maxLength: 120,
    },
    {
      name: 'plan',
      type: 'select',
      admin: {
        description:
          'Subscription tier. Informational: agents use it to judge how urgent a ticket is.',
        position: 'sidebar',
      },
      defaultValue: 'free',
      index: true,
      options: [
        { label: 'Free', value: 'free' },
        { label: 'Pro', value: 'pro' },
        { label: 'Enterprise', value: 'enterprise' },
      ],
      required: true,
    },
    {
      name: 'notes',
      type: 'textarea',
      admin: { description: 'Internal notes about this customer. Never shown to the customer.' },
      maxLength: 2000,
    },
    {
      name: 'tickets',
      type: 'join',
      admin: {
        defaultColumns: ['subject', 'status', 'priority', 'assignee', 'updatedAt'],
        description:
          'Tickets opened by this customer. Create or open one without leaving the page.',
      },
      collection: 'tickets',
      defaultLimit: 10,
      defaultSort: '-updatedAt',
      on: 'customer',
    },
  ],
}
