import type { Access, ClientUser, FieldAccess, PayloadRequest } from 'payload'

/**
 * Two roles:
 * - admin: full access, manages users, customers and tags.
 * - agent: works tickets and comments; everything else is read-only or hidden.
 */
export const ROLES = ['admin', 'agent'] as const
export type Role = (typeof ROLES)[number]

export const isAdmin = (user: PayloadRequest['user']): boolean => user?.role === 'admin'

export const authenticated: Access = ({ req }) => Boolean(req.user)

export const adminOnly: Access = ({ req }) => isAdmin(req.user)

export const adminOnlyField: FieldAccess = ({ req }) => isAdmin(req.user)

/** For `admin.hidden`: removes a collection from the nav and admin routes for non-admins. */
export const hiddenFromAgents = ({ user }: { user: ClientUser }): boolean => user?.role !== 'admin'
