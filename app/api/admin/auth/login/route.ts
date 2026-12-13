import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { createAdminClient } from '@/lib/supabase/server'
import { signAdminToken } from '@/lib/admin/auth'
import { writeAuditLog } from '@/lib/admin/audit'

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json()
    if (!email || !password) return NextResponse.json({ error: 'Email and password required' }, { status: 400 })

    const db = createAdminClient()
    const { data: admin } = await db
      .from('admin_users')
      .select('id, email, name, role, password_hash, is_active')
      .eq('email', email.toLowerCase())
      .single()

    if (!admin || !admin.is_active) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    // Lockout: 5 failed attempts in 15 minutes blocks this account for the rest of the window
    const ip = request.headers.get('x-forwarded-for') ?? 'unknown'
    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString()
    const { count: failures } = await db.from('admin_audit_log')
      .select('id', { count: 'exact', head: true })
      .eq('admin_user_id', admin.id).eq('action', 'admin_login_failed').gte('created_at', since)
    if ((failures ?? 0) >= 5) {
      return NextResponse.json({ error: 'Too many attempts — try again in 15 minutes' }, { status: 429 })
    }

    const valid = await bcrypt.compare(password, admin.password_hash)
    if (!valid) {
      await writeAuditLog({ adminId: admin.id, action: 'admin_login_failed', ipAddress: ip })
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    await db.from('admin_users').update({ last_login: new Date().toISOString() }).eq('id', admin.id)

    const token = await signAdminToken({
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    })

    await writeAuditLog({ adminId: admin.id, action: 'admin_login', ipAddress: ip })

    const response = NextResponse.json({ ok: true })
    response.cookies.set('admin_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 8,
      path: '/',
    })
    return response
  } catch (err) {
    console.error('[admin/login]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
