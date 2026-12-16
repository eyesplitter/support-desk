import type { CollectionConfig } from 'payload'

import path from 'path'
import { fileURLToPath } from 'url'

import { adminOnly, authenticated } from '../access/roles'

const dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * Vercel caps a request body at 4.5 MB and every upload goes through the server
 * so that its type and size are checked there, hence the 4 MB limit.
 * Enforced globally in payload.config.ts (`upload.limits`).
 */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024

/**
 * Payload checks the real file type from the file's bytes, not the extension or
 * the client-sent header. SVG and HTML are left out on purpose: they can carry
 * scripts and files are served from the app's own origin.
 */
const ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
]

/**
 * Files attached to comments. Stored in object storage (see payload.config.ts);
 * downloads go through Payload, so the bucket stays private and `read` applies.
 */
export const Attachments: CollectionConfig = {
  slug: 'attachments',
  admin: {
    defaultColumns: ['filename', 'mimeType', 'filesize', 'createdAt'],
    group: 'Support',
  },
  access: {
    create: authenticated,
    delete: adminOnly,
    read: authenticated,
    update: adminOnly,
  },
  fields: [],
  upload: {
    mimeTypes: ALLOWED_MIME_TYPES,
    // Used only by the development fallback; production writes to object storage.
    staticDir: path.resolve(dirname, '../../media'),
  },
}
