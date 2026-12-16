import type { Access, CollectionConfig } from 'payload'

import {
  adminOnly,
  adminOnlyField,
  authenticated,
  hiddenFromAgents,
  isAdmin,
  ROLES,
} from '../access/roles'
import { env } from '../env'

const adminOrSelf: Access = ({ req }) => {
  if (!req.user) return false
  if (isAdmin(req.user)) return true
  return { id: { equals: req.user.id } }
}

/**
 * Staff accounts. Support agents are users with the `agent` role rather than a
 * separate model: an agent is exactly "someone who can log in and be assigned
 * tickets", so a second table would only duplicate identity.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    defaultColumns: ['name', 'email', 'role', 'updatedAt'],
    group: 'Administration',
    hidden: hiddenFromAgents,
    listSearchableFields: ['name', 'email'],
    useAsTitle: 'name',
  },
  auth: {
    cookies: { sameSite: 'Lax', secure: env.isProduction },
    lockTime: 10 * 60 * 1000,
    maxLoginAttempts: 5,
    tokenExpiration: 8 * 60 * 60,
  },
  access: {
    // Every account is staff, so every account may open the admin panel.
    admin: ({ req }) => Boolean(req.user),
    create: adminOnly,
    delete: adminOnly,
    // Agents need to read users to see and pick assignees.
    read: authenticated,
    unlock: adminOnly,
    update: adminOrSelf,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      maxLength: 120,
      required: true,
    },
    {
      name: 'role',
      type: 'select',
      // Field-level guard: agents can edit their own profile but not promote themselves.
      access: { create: adminOnlyField, update: adminOnlyField },
      admin: {
        description:
          'Admin: full access, including users, customers and tags. Agent: works tickets and comments; customers are read-only.',
      },
      defaultValue: 'agent',
      options: ROLES.map((role) => ({ label: role === 'admin' ? 'Admin' : 'Agent', value: role })),
      required: true,
    },
  ],
}
