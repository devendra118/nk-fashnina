import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/Auth'
import { sb } from '../lib/supabase'
import { useSeo } from '../lib/seo'
import { ph } from '../lib/img'

export default function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const su = mode === 'signup'
  useSeo(su ? 'Create account' : 'Log in'); const { login, signup, loginWithGoogle, user, configured } = useAuth(); const go = useNavigate(); const [sp] = useSearchParams()
  const [f, setF] = useState({ name: '', email: '', password: '' }); const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null); const [busy, setBusy] = useState(false); const [show, setShow] = useState(false)
  // Coming back from Google with the Back button restores this page as it was (button still "busy"): unlock it.
  useEffect(() => { const f = () => setBusy(false); addEventListener('pageshow', f); return () => removeEventListener('pageshow', f) }, [])
  if (user) return <Navigate to={sp.get('next') || '/account'} replace />
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null)
    if (f.password.length < 8) return setMsg({ t: 'Password must be at least 8 characters.' })
    setBusy(true)
    if (!su) { const err = await login(f.email, f.password); if (err) setMsg({ t: err === 'Invalid login credentials' ? 'Email or password is incorrect.' : err }); else go(sp.get('next') || '/account') }
    else { const r = await signup(f.name, f.email, f.password); if (r.error) setMsg({ t: r.error }); else if (r.needsConfirm) setMsg({ t: 'Account created. Check your email to confirm, then log in.', ok: true }) }
    setBusy(false)
  }
  const google = async () => {
    setMsg(null); setBusy(true); const err = await loginWithGoogle(sp.get('next') || '/account')
    if (err) { setBusy(false); setMsg({ t: /provider is not enabled|Unsupported provider/i.test(err) ? 'Google login is not switched on yet. Please use email and password for now.' : err }) }   // on success the browser is already moving to Google
  }
  const reset = async () => { if (!f.email) return setMsg({ t: 'Enter your email above first.' }); const { error } = await sb!.auth.resetPasswordForEmail(f.email, { redirectTo: location.origin + '/login' }); setMsg(error ? { t: error.message } : { t: 'Password reset link sent to your email.', ok: true }) }
  const next = sp.get('next') ? `?next=${encodeURIComponent(sp.get('next')!)}` : ''
  return <div className="auth">
    <div className="art"><div className="blob b1" /><div className="blob b2" /><img className="art-photo" src={ph('auth', su ? 3 : 0)} alt="" />
      <img className="art-logo" src="/logo-white.png" alt="NK fashnina" width="96" height="96" />
      <div className="gc glass" style={{ left: '8%', bottom: '12%' }}>{su ? 'Members get' : 'Welcome back to'}<b>{su ? 'Early access to drops' : 'NK. fashnina'}</b></div></div>
    <form onSubmit={submit} noValidate className="pg">
      <Link to="/" aria-label="Back to NK. fashnina home" className="auth-mark"><span className="logo-mark" role="img" aria-label="NK fashnina logo" /></Link>
      <p className="kicker mt-4">{su ? 'Join the label' : 'My account'}</p>
      <h1 className="mt-2 text-5xl">{su ? 'Create account' : 'Welcome back'}</h1>
      <p className="sub">{su ? 'Track orders and save your wishlist' : 'Log in to see your orders'}</p>
      {!configured && <p className="panel mb-4 text-sm" role="note">Login is not switched on yet: the store database (Supabase) still needs to be connected.</p>}
      <button type="button" disabled={busy || !configured} onClick={google} className="btn-google">
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.5l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
        <span>Continue with Google</span></button>
      <div className="or-line" role="separator"><span>or use email</span></div>
      <div className="space-y-4">
        {su && <label className="lbl">Full name<input required className="field" autoComplete="name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>}
        <label className="lbl">Email<input required type="email" className="field" autoComplete="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></label>
        <label className="lbl">Password<span className="relative block"><input required type={show ? 'text' : 'password'} className="field pr-12" autoComplete={su ? 'new-password' : 'current-password'} minLength={8} value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
          <button type="button" className="ic absolute right-1 top-[8px]" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></span>
          <small className="text-muted">At least 8 characters</small></label>
      </div>
      {msg && <p role="alert" className={`mt-4 text-sm ${msg.ok ? 'text-green-700' : 'err'}`}>{msg.t}</p>}
      <button disabled={busy || !configured} className="btn btn-t mt-6 w-full">{busy ? 'Please wait…' : su ? 'Sign up' : 'Log in'}</button>
      <p className="mt-5 text-sm">{su ? <>Already registered? <Link className="underline" to={'/login' + next}>Log in</Link></>
        : <>New here? <Link className="underline" to={'/signup' + next}>Create an account</Link>{configured && <> · <button type="button" onClick={reset} className="underline">Forgot password?</button></>}</>}</p>
      <p className="mt-3 text-xs text-muted">You can also check out as a guest, no account needed.</p>
    </form>
  </div>
}
