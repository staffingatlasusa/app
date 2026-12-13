import type { MetadataRoute } from 'next'

// The app is private; staffingatlas.com is the public, indexable site.
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', disallow: '/' }] }
}
