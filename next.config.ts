import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // El índice de reactivación lee los CSV de data/reactivacion/ en runtime.
  outputFileTracingIncludes: {
    '/api/plan': ['./data/reactivacion/**'],
    '/reactivacion': ['./data/reactivacion/**'],
  },
}

export default nextConfig
