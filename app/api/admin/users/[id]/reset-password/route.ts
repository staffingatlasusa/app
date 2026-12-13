import { NextResponse } from 'next/server'
import { APP_URL } from '@/lib/app-url'
import { createAdminClient } from '@/lib/supabase/server'
import { getAdminSession } from '@/lib/admin/auth'
import { writeAuditLog } from '@/lib/admin/audit'
import { sendRawEmail } from '@/lib/admin/email'

const APP = APP_URL

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { password } = await request.json()
  const db = createAdminClient()

  if (password) {
    // Force-set password (superadmin only)
    if (session.role !== 'superadmin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const { error } = await db.auth.admin.updateUserById(params.id, { password })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    await writeAuditLog({ adminId: session.id, action: 'user_password_force_reset', entityType: 'user', entityId: params.id })
    return NextResponse.json({ ok: true, method: 'forced' })
  } else {
    // Send reset email
    const { data: user } = await db.auth.admin.getUserById(params.id)
    if (!user.user?.email) return NextResponse.json({ error: 'User has no email' }, { status: 400 })
    // generateLink only builds the link — we have to email it ourselves.
    const { data: link, error } = await db.auth.admin.generateLink({ type: 'recovery', email: user.user.email })
    if (error || !link?.properties?.hashed_token) {
      return NextResponse.json({ error: error?.message ?? 'Could not create reset link' }, { status: 500 })
    }
    const resetUrl = `${APP}/api/auth/confirm?token_hash=${encodeURIComponent(link.properties.hashed_token)}&type=recovery&next=/reset-password`
    try {
      await sendRawEmail({
        to: user.user.email,
        subject: 'Reset your StaffingAtlas password',
        html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px">
          <div style="font-size:22px;font-weight:900;color:#0D1F3C;margin-bottom:24px">Staffing<span style="color:#F4A020">Atlas</span></div>
          <p style="color:#374151;font-size:14px;line-height:1.7">Our support team sent you a password reset link. It expires in 1 hour. If you didn't ask for this, you can ignore this email.</p>
          <a href="${resetUrl}" style="display:inline-block;background:#1B3A6B;color:#fff;font-weight:700;font-size:14px;padding:12px 24px;border-radius:8px;text-decoration:none">Set a new password</a>
        </div>`,
      })
    } catch (err) {
      console.error('[admin/reset-password] email failed', err)
      return NextResponse.json({ error: 'Reset link created but the email failed to send' }, { status: 502 })
    }
    await writeAuditLog({ adminId: session.id, action: 'user_password_reset_email', entityType: 'user', entityId: params.id })
    return NextResponse.json({ ok: true, method: 'email' })
  }
}
