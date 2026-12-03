import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { AlertTriangle, ArrowRight, BrainCircuit, CheckCircle2, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { Button, Card } from '../components/common/UI'
import { useAuth } from '../auth/AuthContext'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

export default function LoginPage() {
  const { session } = useAuth()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  if (session) return <Navigate to="/dashboard" replace />

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setMessage('')
    setError('')
    try {
      if (mode === 'signup') {
        const { data, error: signupError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { name: name.trim() },
            emailRedirectTo: `${window.location.origin}/login`,
          },
        })
        if (signupError) throw signupError
        if (!data.session) setMessage('Please verify your email address using the confirmation link sent to your inbox, then sign in.')
        else setMessage('Account created. Loading your personal study space…')
      } else {
        const { error: loginError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (loginError) throw loginError
      }
    } catch (authError) {
      const authMessage = authError instanceof Error ? authError.message : ''
      setError(/email[_ ]not[_ ]confirmed/i.test(authMessage)
        ? 'Please verify your email address using the confirmation link sent to your inbox, then sign in.'
        : authMessage || 'Authentication failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="auth-page">
    <div className="auth-brand"><div className="brand-mark"><BrainCircuit size={21} /></div><div><strong>MISSION<span>CONTROL</span></strong><small>GATE DA · 2027</small></div></div>
    <Card className="auth-card">
      <div className="auth-heading"><span className="eyebrow">YOUR PERSONAL STUDY SYSTEM</span><h1>{mode === 'login' ? 'Welcome back.' : 'Create your account.'}</h1><p>{mode === 'login' ? 'Sign in to continue your own roadmap and progress.' : 'Your study records will be private to your account.'}</p></div>
      {!isSupabaseConfigured ? <div className="auth-setup-notice"><AlertTriangle size={17} /><div><strong>Cloud sign-in needs setup</strong><p>Add your Supabase project URL and publishable key to <code>.env.local</code>, then run the SQL in <code>supabase/schema.sql</code>. See the README setup steps.</p></div></div> : <form className="auth-form" onSubmit={(event) => void submit(event)}>
        {mode === 'signup' && <label className="field"><span>Your name <small>Optional</small></span><div className="auth-input-wrap"><UserRound size={15} /><input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Scholar" maxLength={60} /></div></label>}
        <label className="field"><span>Email address</span><div className="auth-input-wrap"><Mail size={15} /><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Example only: mintt@gmail.com" required /></div></label>
        <label className="field"><span>Password</span><div className="auth-input-wrap"><LockKeyhole size={15} /><input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Example only: 2213@@##" minLength={8} required /></div></label>
        {error && <div className="auth-message auth-message-error" role="alert">{error}</div>}{message && <div className="auth-message auth-message-success" role="status"><CheckCircle2 size={15} />{message}</div>}
        <Button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}<ArrowRight size={15} /></Button>
      </form>}
      <div className="auth-mode-switch">{mode === 'login' ? <><span>New to Mission Control?</span><button className="auth-text-button" onClick={() => { setMode('signup'); setError(''); setMessage('') }}>Create an account</button></> : <><span>Already have an account?</span><button className="auth-text-button" onClick={() => { setMode('login'); setError(''); setMessage('') }}>Sign in</button></>}</div>
    </Card>
    <p className="auth-privacy"><LockKeyhole size={13} />Your study data is stored under your account and is not visible to other students.</p>
  </main>
}

