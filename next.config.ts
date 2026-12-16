import type { NextConfig } from 'next'

import { withPayload } from '@payloadcms/next/withPayload'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))

const securityHeaders = [
  // Uploaded files are served from this origin: never let the browser guess their type.
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // The admin must not be embedded in other sites (clickjacking).
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
]

const nextConfig: NextConfig = {
  // Do not write an AGENTS.md into the repo on `next dev`.
  agentRules: false,
  headers: async () => [{ headers: securityHeaders, source: '/:path*' }],
  // The app is the admin panel; there is no public site.
  redirects: async () => [{ destination: '/admin', permanent: false, source: '/' }],
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
