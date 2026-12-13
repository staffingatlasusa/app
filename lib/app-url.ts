/** Base URL for links in emails and Stripe redirects. Set NEXT_PUBLIC_APP_URL per environment. */
export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.staffingatlas.online').replace(/\/+$/, '')
