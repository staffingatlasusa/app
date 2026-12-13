import { createAdminClient } from '@/lib/supabase/server'
import VettingActions from './VettingActions'
import ProfileActions from './ProfileActions'

type ProfileRow = {
  id: string; name: string | null; email: string | null; role: string | null; country: string | null
  hourly_rate: number | null; skills: string[] | null; bio: string | null
  linkedin_url: string | null; portfolio_url: string | null; github_url: string | null
  cv_path: string | null; created_at: string
}

type VettingRow = {
  id: string; status: string; submitted_at: string; reviewer_notes: string | null
  contractors: { id: string; name: string; role: string; email: string } | null
  transactions: { status: string; amount: number } | null
}

export default async function AdminVettingPage() {
  const db = createAdminClient()
  const { data: apps } = await db
    .from('vetted_applications')
    .select('id, status, submitted_at, reviewer_notes, contractors(id,name,role,email), transactions(status,amount)')
    .order('submitted_at', { ascending: true })

  // Marketplace profiles waiting to go live on staffingatlas.com/talent
  const { data: profileRows } = await db
    .from('contractor_profiles')
    .select('id, name, email, role, country, hourly_rate, skills, bio, linkedin_url, portfolio_url, github_url, cv_path, created_at')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
  const pendingProfiles = (profileRows ?? []) as ProfileRow[]
  const { count: liveProfiles } = await db
    .from('contractor_profiles').select('id', { count: 'exact', head: true }).eq('status', 'approved')

  const pending = (apps ?? []).filter((a: VettingRow) => a.status === 'pending')
  const approved = (apps ?? []).filter((a: VettingRow) => a.status === 'approved').length
  const rejected = (apps ?? []).filter((a: VettingRow) => a.status === 'rejected').length

  return (
    <div className="p-4 sm:p-8 text-[#F0F2FF]">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Vetting Queue</h1>
        <p className="text-sm text-[#8B8FA8] mt-0.5">Approve marketplace profiles and vetted-pool applications</p>
      </div>

      <div className="mb-10">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-lg font-semibold">Marketplace profiles</h2>
          <p className="text-xs text-[#8B8FA8]">{pendingProfiles.length} waiting · {liveProfiles ?? 0} live on /talent</p>
        </div>
        <div className="space-y-3">
          {pendingProfiles.map(p => {
            const links = [
              p.linkedin_url && { label: 'LinkedIn', href: p.linkedin_url },
              p.portfolio_url && { label: 'Portfolio', href: p.portfolio_url },
              p.github_url && { label: 'GitHub', href: p.github_url },
            ].filter(Boolean) as { label: string; href: string }[]
            return (
              <div key={p.id} className="bg-[#1A1D27] border border-[#2A2D3E] rounded-xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold">{p.name || 'Unnamed'} <span className="text-sm font-normal text-[#8B8FA8]">· {p.role || 'No role'}</span></p>
                  <p className="text-sm text-[#8B8FA8]">
                    {p.country || 'No country'} · {p.hourly_rate != null ? `${p.hourly_rate}/hr` : 'No rate'} · {p.email}
                  </p>
                  {p.skills && p.skills.length > 0 && (
                    <p className="text-xs text-[#8B8FA8] mt-1">Skills: {p.skills.join(', ')}</p>
                  )}
                  {p.bio && <p className="text-sm mt-2 line-clamp-3">{p.bio}</p>}
                  <p className="text-xs mt-2 flex flex-wrap gap-3">
                    {links.map(l => (
                      <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="text-[#60A5FA] hover:underline">{l.label}</a>
                    ))}
                    {p.cv_path && <span className="text-[#8B8FA8]">CV uploaded</span>}
                    {!p.bio && <span className="text-[#F59E0B]">No bio</span>}
                    {(!p.skills || p.skills.length === 0) && <span className="text-[#F59E0B]">No skills</span>}
                  </p>
                </div>
                <ProfileActions profileId={p.id} />
              </div>
            )
          })}
          {pendingProfiles.length === 0 && (
            <div className="bg-[#1A1D27] border border-[#2A2D3E] rounded-xl p-8 text-center text-[#8B8FA8] text-sm">
              No profiles waiting for review
            </div>
          )}
        </div>
      </div>

      <h2 className="text-lg font-semibold mb-3">Vetted-pool applications</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Pending', value: pending.length, color: 'text-[#F59E0B]' },
          { label: 'Approved (total)', value: approved, color: 'text-[#22C55E]' },
          { label: 'Rejected (total)', value: rejected, color: 'text-[#EF4444]' },
          { label: 'Total Applications', value: apps?.length ?? 0, color: 'text-[#F0F2FF]' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-[#1A1D27] border border-[#2A2D3E] rounded-xl p-5">
            <p className="text-xs text-[#8B8FA8] mb-1">{label}</p>
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        {(pending as VettingRow[]).map(app => {
          const days = Math.floor((Date.now() - new Date(app.submitted_at).getTime()) / 86400000)
          return (
            <div key={app.id} className="bg-[#1A1D27] border border-[#2A2D3E] rounded-xl p-5 flex items-center justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <p className="font-semibold">{app.contractors?.name ?? 'Unknown'}</p>
                  <span className="px-2 py-0.5 bg-[#F59E0B]/10 text-[#F59E0B] rounded-full text-xs">Pending</span>
                </div>
                <p className="text-sm text-[#8B8FA8]">{app.contractors?.role} · {app.contractors?.email}</p>
                <p className="text-xs text-[#8B8FA8] mt-1">Submitted {days} day{days !== 1 ? 's' : ''} ago · Fee: {app.transactions?.status === 'paid' ? <span className="text-[#22C55E]">Paid</span> : <span className="text-[#F59E0B]">Unpaid</span>}</p>
              </div>
              <VettingActions applicationId={app.id} contractorEmail={app.contractors?.email ?? ''} />
            </div>
          )
        })}
        {pending.length === 0 && (
          <div className="bg-[#1A1D27] border border-[#2A2D3E] rounded-xl p-12 text-center text-[#8B8FA8]">
            No pending applications
          </div>
        )}
      </div>
    </div>
  )
}
