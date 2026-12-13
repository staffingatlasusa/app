import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="text-center max-w-sm">
        <p className="text-2xl font-black text-navy-deep mb-2">Staffing<span className="text-amber">Atlas</span></p>
        <h1 className="text-lg font-semibold text-slate-800 mb-2">Page not found</h1>
        <p className="text-sm text-slate-500 mb-6">That page doesn&apos;t exist or you don&apos;t have access to it.</p>
        <Link href="/" className="inline-block bg-navy text-white text-sm font-semibold px-5 py-2.5 rounded-lg hover:opacity-90">Go to your dashboard</Link>
      </div>
    </div>
  )
}
