import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mail, Lock, User as UserIcon, Keyboard } from 'lucide-react'
import SceneStage from '../scenes'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { ErrorNote, OkNote, Field } from '../components/ui'

function Shell({ title, subtitle, children, footer }) {
  return (
    <div className="relative min-h-full overflow-hidden bg-ink-900">
      <SceneStage env="beach" motion="full" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink-900/70 via-ink-900/20 to-ink-900/50" />
      <div className="relative z-10 grid min-h-screen place-items-center p-4">
        <motion.div initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.5, ease: 'easeOut' }}
          className="glass w-full max-w-md !bg-ink-900/75 p-7 shadow-glow">
          <div className="mb-5 flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-sun-400 to-sakura-400 text-ink-900"><Keyboard size={26} /></span>
            <div><div className="font-display text-3xl font-extrabold leading-none">Type-Smart</div><div className="text-sm text-sun-300">Type. Play. Level up.</div></div>
          </div>
          <h1 className="font-display text-2xl font-bold">{title}</h1>
          {subtitle && <p className="mb-4 text-white/60">{subtitle}</p>}
          <div className="mt-4 space-y-4">{children}</div>
          {footer && <div className="mt-5 text-center text-sm text-white/60">{footer}</div>}
        </motion.div>
      </div>
    </div>
  )
}

const iconInput = (Icon, props) => (
  <div className="relative"><Icon size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" /><input className="input !pl-10" {...props} /></div>
)

export function Login() {
  const { login } = useAuth(); const nav = useNavigate()
  const [f, setF] = useState({ email: '', password: '', remember: true })
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { await login(f.email, f.password, f.remember); nav('/dashboard') }
    catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <Shell title="Welcome back" subtitle="Log in to continue your training." footer={<>New here? <Link className="font-bold text-sky-300 hover:underline" to="/register">Create account</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorNote>{err}</ErrorNote>
        <Field label="Email address">{iconInput(Mail, { type: 'email', required: true, autoComplete: 'email', value: f.email, onChange: e => setF({ ...f, email: e.target.value }), placeholder: 'you@example.com' })}</Field>
        <Field label="Password">{iconInput(Lock, { type: 'password', required: true, autoComplete: 'current-password', value: f.password, onChange: e => setF({ ...f, password: e.target.value }), placeholder: '••••••••' })}</Field>
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-sky-400" checked={f.remember} onChange={e => setF({ ...f, remember: e.target.checked })} />Remember me</label>
          <Link to="/forgot" className="text-sky-300 hover:underline">Forgot password?</Link>
        </div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
    </Shell>
  )
}

export function Register() {
  const nav = useNavigate()
  const [f, setF] = useState({ username: '', email: '', password: '', confirm_password: '' })
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(null)
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { setDone(await api('/auth/register', { method: 'POST', body: f })) }
    catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  if (done) return (
    <Shell
      title={done.auto_verified ? 'Account created' : 'Check your inbox'}
      subtitle="Your account is ready."
      footer={<Link className="font-bold text-sky-300 hover:underline" to="/login">Go to login</Link>}
    >
      <OkNote>{done.message}</OkNote>
      {done.auto_verified && (
        <button className="btn-primary w-full" onClick={() => nav('/login')}>Go to login</button>
      )}
      {done.dev_verify_token && (
        <div className="rounded-xl border border-sun-400/40 bg-sun-500/10 p-3 text-sm">
          <div className="mb-1 font-bold text-sun-300">Dev mode (no email server configured)</div>
          Email delivery isn't set up, so verify here instead:
          <button className="btn-primary mt-2 w-full" onClick={() => nav('/verify?token=' + done.dev_verify_token)}>Verify my email</button>
        </div>)}
    </Shell>
  )
  const set = k => e => setF({ ...f, [k]: e.target.value })
  return (
    <Shell title="Create your account" subtitle="Join the academy — it's free." footer={<>Already a student? <Link className="font-bold text-sky-300 hover:underline" to="/login">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-3.5">
        <ErrorNote>{err}</ErrorNote>
        <Field label="Username">{iconInput(UserIcon, { required: true, minLength: 3, maxLength: 24, autoComplete: 'username', value: f.username, onChange: set('username'), placeholder: 'sakura_typist' })}</Field>
        <Field label="Email address">{iconInput(Mail, { type: 'email', required: true, autoComplete: 'email', value: f.email, onChange: set('email') })}</Field>
        <Field label="Password">{iconInput(Lock, { type: 'password', required: true, minLength: 8, autoComplete: 'new-password', value: f.password, onChange: set('password'), placeholder: '8+ characters, letter and number' })}</Field>
        <Field label="Confirm password">{iconInput(Lock, { type: 'password', required: true, autoComplete: 'new-password', value: f.confirm_password, onChange: set('confirm_password') })}</Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </form>
    </Shell>
  )
}

export function Verify() {
  const [sp] = useSearchParams(); const token = sp.get('token')
  const [state, setState] = useState({ msg: 'Verifying your email…', ok: null })
  useEffect(() => {
    if (!token) { setState({ msg: 'This verification link is missing its token.', ok: false }); return }
    api('/auth/verify', { method: 'POST', params: { token } }).then(r => setState({ msg: r.message, ok: true })).catch(e => setState({ msg: e.message, ok: false }))
  }, [token])
  return (
    <Shell title="Email verification" footer={<Link className="font-bold text-sky-300 hover:underline" to="/login">Go to login</Link>}>
      {state.ok === false ? <ErrorNote>{state.msg}</ErrorNote> : state.ok ? <OkNote>{state.msg}</OkNote> : <p className="text-white/70">{state.msg}</p>}
    </Shell>
  )
}

export function Forgot() {
  const [email, setEmail] = useState(''); const [res, setRes] = useState(null); const [err, setErr] = useState('')
  const nav = useNavigate()
  const submit = async (e) => { e.preventDefault(); setErr(''); try { setRes(await api('/auth/forgot', { method: 'POST', body: { email } })) } catch (x) { setErr(x.message) } }
  return (
    <Shell title="Forgot password" subtitle="We'll send you a reset link." footer={<Link className="font-bold text-sky-300 hover:underline" to="/login">Back to login</Link>}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorNote>{err}</ErrorNote><OkNote>{res?.message}</OkNote>
        {res?.dev_reset_token && <button type="button" className="btn-ghost w-full" onClick={() => nav('/reset?token=' + res.dev_reset_token)}>Dev mode: open reset page</button>}
        <Field label="Email address">{iconInput(Mail, { type: 'email', required: true, value: email, onChange: e => setEmail(e.target.value) })}</Field>
        <button className="btn-primary w-full">Send reset link</button>
      </form>
    </Shell>
  )
}

export function Reset() {
  const [sp] = useSearchParams(); const nav = useNavigate()
  const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [ok, setOk] = useState('')
  const submit = async (e) => {
    e.preventDefault(); setErr('')
    try { const r = await api('/auth/reset', { method: 'POST', body: { token: sp.get('token') || '', password: pw } }); setOk(r.message); setTimeout(() => nav('/login'), 1500) }
    catch (x) { setErr(x.message) }
  }
  return (
    <Shell title="Choose a new password">
      <form onSubmit={submit} className="space-y-4">
        <ErrorNote>{err}</ErrorNote><OkNote>{ok}</OkNote>
        <Field label="New password">{iconInput(Lock, { type: 'password', required: true, minLength: 8, value: pw, onChange: e => setPw(e.target.value), autoComplete: 'new-password' })}</Field>
        <button className="btn-primary w-full">Update password</button>
      </form>
    </Shell>
  )
}
