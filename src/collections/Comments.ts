import type { Access, CollectionBeforeValidateHook, CollectionConfig } from 'payload'

import { adminOnly, authenticated, isAdmin } from '../access/roles'

const adminOrAuthor: Access = ({ req }) => {
  if (!req.user) return false
  if (isAdmin(req.user)) return true
  return { author: { equals: req.user.id } }
}

/**
 * The author is always the logged-in user; a value sent by the client is ignored.
 * The column is nullable on purpose: comments outlive a deleted staff account.
 */
const setAuthor: CollectionBeforeValidateHook = ({ data, operation, req }) => {
  if (data && operation === 'create' && req.user) {
    data.author = req.user.id
  }
  return data
}

export const Comments: CollectionConfig = {
  slug: 'comments',
  admin: {
    defaultColumns: ['body', 'ticket', 'author', 'internal', 'createdAt'],
    group: 'Support',
    listSearchableFields: ['body'],
    useAsTitle: 'body',
  },
  access: {
    create: authenticated,
    delete: adminOnly,
    read: authenticated,
    update: adminOrAuthor,
  },
  defaultSort: '-createdAt',
  hooks: {
    beforeValidate: [setAuthor],
  },
  fields: [
    {
      name: 'ticket',
      type: 'relationship',
      admin: { description: 'The ticket this comment belongs to.' },
      index: true,
      relationTo: 'tickets',
      required: true,
    },
    {
      name: 'body',
      type: 'textarea',
      admin: { description: 'The reply or note. Plain text, up to 5000 characters.' },
      maxLength: 5000,
      required: true,
    },
    {
      name: 'internal',
      type: 'checkbox',
      admin: {
        description:
          'Tick for a note that only staff should see. Leave unticked for a reply to the customer.',
      },
      defaultValue: false,
      index: true,
      label: 'Internal note',
    },
    {
      name: 'attachments',
      type: 'upload',
      admin: {
        description: 'Up to 5 files: PNG, JPEG, WebP, GIF, PDF or plain text, 4 MB each.',
      },
      hasMany: true,
      maxRows: 5,
      relationTo: 'attachments',
    },
    {
      name: 'author',
      type: 'relationship',
      admin: {
        description: 'Set automatically to the person who wrote the comment.',
        position: 'sidebar',
        readOnly: true,
      },
      index: true,
      relationTo: 'users',
    },
  ],
}
