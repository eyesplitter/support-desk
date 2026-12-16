/**
 * The only place that reads process.env.
 *
 * Required settings fail at startup with an explicit message. Nothing here falls
 * back to a "works on my machine" default in production: no embedded database,
 * no local-disk uploads.
 */

const isProduction = process.env.NODE_ENV === 'production'

function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing required environment variable ${name}. See .env.example.`)
  }
  return value
}

export type ObjectStorageConfig = {
  accessKeyId: string
  bucket: string
  endpoint: string
  secretAccessKey: string
}

function readObjectStorage(): ObjectStorageConfig | null {
  const names = ['S3_BUCKET', 'S3_ENDPOINT', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'] as const
  const missing = names.filter((name) => !process.env[name])

  if (missing.length === 0) {
    return {
      accessKeyId: required('S3_ACCESS_KEY_ID'),
      bucket: required('S3_BUCKET'),
      endpoint: required('S3_ENDPOINT'),
      secretAccessKey: required('S3_SECRET_ACCESS_KEY'),
    }
  }

  // A half-filled config is a mistake in every environment.
  if (isProduction || missing.length < names.length) {
    throw new Error(
      `Object storage is not fully configured, missing: ${missing.join(', ')}. ` +
        'Uploads are never written to local disk in production.',
    )
  }

  console.warn('[env] S3_* is not set: uploads go to ./media. This is allowed in development only.')
  return null
}

/** Origins allowed to send cookie-authenticated requests (Payload's CSRF allowlist). */
function readAllowedOrigins(): string[] {
  const origins = [
    process.env.SERVER_URL,
    // Set by Vercel: the production domain and the per-deployment URL.
    process.env.VERCEL_PROJECT_PRODUCTION_URL &&
      `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
    process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
  ].filter((origin): origin is string => Boolean(origin))

  if (origins.length > 0) return origins
  if (isProduction) {
    throw new Error(
      'Set SERVER_URL to the public origin of the app, e.g. https://desk.example.com.',
    )
  }
  return ['http://localhost:3000']
}

export const env = {
  allowedOrigins: readAllowedOrigins(),
  /** Optional: without it the field assistant answers "unavailable", the admin keeps working. */
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || null,
  databaseUrl: required('DATABASE_URL'),
  isProduction,
  objectStorage: readObjectStorage(),
  payloadSecret: required('PAYLOAD_SECRET'),
}
