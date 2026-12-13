'use client'

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'Arial, sans-serif', display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', margin: 0, background: '#F7F8FA' }}>
        <div style={{ textAlign: 'center', maxWidth: 360, padding: 16 }}>
          <h1 style={{ fontSize: 18, color: '#1A1A2A' }}>Something went wrong</h1>
          <p style={{ fontSize: 14, color: '#64748B' }}>Please reload the page. If it keeps happening, contact hello@staffingatlas.com.</p>
          <button onClick={reset} style={{ background: '#1B3A6B', color: '#fff', border: 0, borderRadius: 8, padding: '10px 20px', fontWeight: 600, cursor: 'pointer' }}>Try again</button>
        </div>
      </body>
    </html>
  )
}
