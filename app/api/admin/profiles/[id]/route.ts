import { NextResponse } from 'next/server'
import { APP_URL } from '@/lib/app-url'
import { createAdminClient } from '@/lib/supabase/server'
import { getAdminSession } from '@/lib/admin/auth'
import { writeAuditLog } from '@/lib/admin/audit'
import { sendRawEmail } from '@/lib/admin/email'
import { escapeHtml } from '@/lib/html'

const APP = APP_URL

/**
 * POST /api/admin/profiles/:id  { action: 'approve' | 'reject', note?: string }
 * Approves or rejects a marketplace contractor profile. Approved profiles appear
 * on staffingatlas.com/talent via /api/contractors/public.
 */
export async function POST(request: Request, { params }: { params: { id: string } }) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { action, note } = await request.json().catch(() => ({}))
  if (action !== 'approve' && action !== 'reject') {
    return NextResponse.json({ error: 'action must be approve or reject' }, { status: 400 })
  }
  const status = action === 'approve' ? 'approved' : 'rejected'

  const db = createAdminClient()
  const { data: profile, error } = await db.from('contractor_profiles')
    .update({ status }).eq('id', params.id)
    .select('id, name, email').maybeSingle()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404 })

  await writeAuditLog({
    adminId: session.id,
    action: `profile_${action}`,
    entityType: 'contractor_profile',
    entityId: params.id,
    details: note ? { note: String(note).slice(0, 500) } : undefined,
  })

  if (profile.email) {
    const first = escapeHtml(String(profile.name ?? '').split(/\s+/)[0] || 'there')
    const approved = status === 'approved'
    await sendRawEmail({
      to: profile.email,
      subject: approved ? 'Your StaffingAtlas profile is live' : 'Update on your StaffingAtlas profile',
      html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px">
        <div style="font-size:22px;font-weight:900;color:#0D1F3C;margin-bottom:24px">Staffing<span style="color:#F4A020">Atlas</span></div>
        <p style="color:#374151;font-size:14px;line-height:1.7">Hi ${first},</p>
        <p style="color:#374151;font-size:14px;line-height:1.7">${approved
          ? 'Your profile has been approved and is now visible to companies browsing staffingatlas.com/talent. Keep your rate, skills and portfolio up to date to get hired faster.'
          : 'We reviewed your profile and it isn\'t ready to go live yet.'}</p>
        ${!approved && note ? `<p style="color:#374151;font-size:14px;line-height:1.7"><strong>Reviewer note:</strong> ${escapeHtml(String(note).slice(0, 500))}</p>` : ''}
        <a href="${APP}/portal/profile" style="display:inline-block;background:#1B3A6B;color:#fff;font-weight:700;font-size:14px;padding:12px 24px;border-radius:8px;text-decoration:none">${approved ? 'View your profile' : 'Update your profile'}</a>
      </div>`,
    }).catch(err => console.error('[admin/profiles] email failed', err))
  }

  return NextResponse.json({ ok: true, status })
}
