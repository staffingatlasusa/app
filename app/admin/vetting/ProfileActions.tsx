'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function ProfileActions({ profileId }: { profileId: string }) {
  const [loading, setLoading] = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()

  async function send(action: 'approve' | 'reject') {
    setLoading(true)
    setError('')
    const res = await fetch(`/api/admin/profiles/${profileId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, note: action === 'reject' ? note : undefined }),
    })
    setLoading(false)
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      setError(body.error ?? 'Failed')
      return
    }
    setRejecting(false)
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-2 shrink-0 w-full sm:w-56">
      {!rejecting ? (
        <div className="flex gap-2">
          <button onClick={() => send('approve')} disabled={loading}
            className="flex-1 px-3 py-1.5 bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/20 rounded-lg text-xs font-medium hover:bg-[#22C55E]/20 transition-colors disabled:opacity-40">
            Approve
          </button>
          <button onClick={() => setRejecting(true)} disabled={loading}
            className="flex-1 px-3 py-1.5 bg-[#EF4444]/10 text-[#EF4444] border border-[#EF4444]/20 rounded-lg text-xs font-medium hover:bg-[#EF4444]/20 transition-colors disabled:opacity-40">
            Reject
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <textarea value={note} onChange={e => setNote(e.target.value)} rows={2}
            placeholder="What should they fix? (sent to them)"
            className="w-full bg-[#0F1117] border border-[#2A2D3E] rounded-lg px-2 py-1.5 text-xs text-[#F0F2FF]" />
          <div className="flex gap-2">
            <button onClick={() => send('reject')} disabled={loading}
              className="flex-1 px-3 py-1.5 bg-[#EF4444]/10 text-[#EF4444] border border-[#EF4444]/20 rounded-lg text-xs font-medium disabled:opacity-40">
              Confirm reject
            </button>
            <button onClick={() => setRejecting(false)} disabled={loading}
              className="px-3 py-1.5 text-[#8B8FA8] border border-[#2A2D3E] rounded-lg text-xs">
              Cancel
            </button>
          </div>
        </div>
      )}
      {error && <p className="text-xs text-[#EF4444]">{error}</p>}
    </div>
  )
}
