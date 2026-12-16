import { postgresAdapter } from '@payloadcms/db-postgres'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { assistantEndpoint } from './assistant/endpoint'
import { Attachments, MAX_UPLOAD_BYTES } from './collections/Attachments'
import { Comments } from './collections/Comments'
import { Customers } from './collections/Customers'
import { Tags } from './collections/Tags'
import { Tickets } from './collections/Tickets'
import { Users } from './collections/Users'
import { env } from './env'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export default buildConfig({
  admin: {
    components: {
      // "Field help" button in the header of every admin page.
      actions: ['/components/FieldAssistant#FieldAssistant'],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: ' | Support Desk',
    },
    user: Users.slug,
  },
  collections: [Tickets, Comments, Customers, Attachments, Users, Tags],
  // Cookie-authenticated requests are accepted from these origins only.
  csrf: env.allowedOrigins,
  db: postgresAdapter({
    pool: {
      connectionString: env.databaseUrl,
    },
    // Schema changes go through migration files in every environment,
    // so the local database is built exactly like production.
    push: false,
  }),
  endpoints: [assistantEndpoint],
  // Nothing consumes GraphQL here; the admin uses REST. Less surface to secure.
  graphQL: {
    disable: true,
  },
  plugins: [
    s3Storage({
      // The plugin adds bookkeeping columns to the attachments table. Adding them
      // even without a bucket keeps one schema, and one set of migrations, for
      // local development and production.
      alwaysInsertFields: true,
      bucket: env.objectStorage?.bucket ?? '',
      collections: {
        [Attachments.slug]: true,
      },
      config: env.objectStorage
        ? {
            credentials: {
              accessKeyId: env.objectStorage.accessKeyId,
              secretAccessKey: env.objectStorage.secretAccessKey,
            },
            endpoint: env.objectStorage.endpoint,
            // Cloudflare R2: path-style addressing and the literal region "auto".
            forcePathStyle: true,
            region: 'auto',
          }
        : {},
      // Without a bucket (local development only) files go to ./media instead.
      enabled: Boolean(env.objectStorage),
    }),
  ],
  secret: env.payloadSecret,
  sharp,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  upload: {
    abortOnLimit: true,
    limits: {
      fileSize: MAX_UPLOAD_BYTES,
    },
  },
})
