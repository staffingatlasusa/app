'use client'

import { useEffect } from 'react'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error) }, [error])
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <h1 className="text-lg font-semibold text-slate-800 mb-2">Something went wrong</h1>
        <p className="text-sm text-slate-500 mb-6">Please try again. If it keeps happening, contact hello@staffingatlas.com{error.digest ? ` and quote ${error.digest}` : ''}.</p>
        <button onClick={reset} className="bg-navy text-white text-sm font-semibold px-5 py-2.5 rounded-lg hover:opacity-90">Try again</button>
      </div>
    </div>
  )
}
