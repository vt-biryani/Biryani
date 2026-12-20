import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import App from './App'
import SupabaseWorkspace from './SupabaseWorkspace'
import { supabase, supabaseConfigured } from './lib/supabase'

export default function AuthGate() {
  const [session, setSession] = useState<Session | null>(null)
  const [checking, setChecking] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase!.auth.getSession().then(({ data, error }) => {
      if (error) setError(error.message)
      setSession(data.session)
      setChecking(false)
    }).catch((error: unknown) => {
      setError(error instanceof Error ? error.message : 'Could not connect to Supabase.')
      setChecking(false)
    })
    const { data: listener } = supabase!.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setChecking(false)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { error: signInError } = await supabase!.auth.signInWithPassword({ email: email.trim(), password })
      if (signInError) setError(signInError.message)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Login failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    await supabase!.auth.signOut()
  }

  if (!supabaseConfigured || !supabase) return <main className="auth-screen"><section className="auth-card"><div className="auth-brand-mark">MRK</div><div className="auth-eyebrow">STAFF WORKSPACE</div><h1>Login setup pending</h1><p className="auth-subtitle">Vercel mein VITE_SUPABASE_URL aur VITE_SUPABASE_PUBLISHABLE_KEY set karke redeploy karein.</p></section></main>
  if (checking) return <div className="auth-loading">Opening MRK Biryani POS…</div>
  if (session) return <SupabaseWorkspace><App onSignOut={signOut} /></SupabaseWorkspace>

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <div className="auth-brand-mark">MRK</div>
        <div className="auth-eyebrow">MRK BIRYANI · STAFF LOGIN</div>
        <h1>Welcome back</h1>
        <p className="auth-subtitle">Apne staff email aur password se POS mein sign in karein.</p>
        <form onSubmit={signIn}>
          <label htmlFor="staff-email">Email address</label>
          <div className="auth-input"><Mail size={17} /><input id="staff-email" type="email" autoComplete="username" placeholder="staff@mrkbiryani.com" value={email} onChange={event => setEmail(event.target.value)} required /></div>
          <label htmlFor="staff-password">Password</label>
          <div className="auth-input"><LockKeyhole size={17} /><input id="staff-password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={event => setPassword(event.target.value)} required /></div>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in to POS'}</button>
        </form>
        <div className="auth-footnote"><ShieldCheck size={15} /> Staff accounts are managed by your administrator.</div>
      </section>
      <div className="auth-footer">MRK Biryani · Point of sale</div>
    </main>
  )
}
