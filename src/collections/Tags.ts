import type { CollectionConfig } from 'payload'

import { adminOnly, authenticated, hiddenFromAgents } from '../access/roles'

export const Tags: CollectionConfig = {
  slug: 'tags',
  admin: {
    defaultColumns: ['name', 'description'],
    group: 'Administration',
    hidden: hiddenFromAgents,
    useAsTitle: 'name',
  },
  access: {
    create: adminOnly,
    delete: adminOnly,
    // Agents pick tags on tickets, so they can read them, but the vocabulary is admin-managed.
    read: authenticated,
    update: adminOnly,
  },
  defaultSort: 'name',
  fields: [
    {
      name: 'name',
      type: 'text',
      admin: { description: 'Short topic label, e.g. "billing". Must be unique.' },
      index: true,
      maxLength: 40,
      required: true,
      unique: true,
    },
    {
      name: 'description',
      type: 'text',
      admin: { description: 'When agents should apply this tag.' },
      maxLength: 200,
    },
  ],
}
