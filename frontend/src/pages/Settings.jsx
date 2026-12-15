import { useState } from 'react'
import { Settings as Cog, Lock as LockIcon } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { sfx } from '../lib/sound'
import { Card, PageHeader, Toggle, Field, ErrorNote, OkNote } from '../components/ui'
import Avatar, { AVATAR_STYLES } from '../components/Avatar'

const THEMES = { twilight: 'Twilight', sakura: 'Sakura', forest: 'Forest', sunset: 'Sunset', aurora: 'Aurora' }

export default function Settings() {
  const { me, refresh } = useAuth(); const st = me.settings
  const [msg, setMsg] = useState({ ok: '', err: '' }); const [name, setName] = useState(me.username); const [pw, setPw] = useState({ current_password: '', new_password: '' })
  const flash = (ok, err = '') => { setMsg({ ok, err }); setTimeout(() => setMsg({ ok: '', err: '' }), 4000) }
  const patch = async (b) => { try { await api('/me/settings', { method: 'PATCH', body: b }); await refresh() } catch (e) { flash('', e.message) } }
  const run = async (fn, ok) => { try { await fn(); await refresh(); flash(ok) } catch (e) { flash('', e.message) } }
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader icon={Cog} title="Settings" />
      <ErrorNote>{msg.err}</ErrorNote><OkNote>{msg.ok}</OkNote>
      <Card><h2 className="mb-2 font-display text-lg font-bold">Sound & animation</h2>
        <Toggle label="Game & UI sound effects" checked={st.sound_on} onChange={v => patch({ sound_on: v })} />
        <Toggle label="Keyboard click sound while typing" checked={st.keyboard_sound} onChange={v => { patch({ keyboard_sound: v }); if (v) setTimeout(sfx.click, 100) }} />
        <div className="mt-3"><div className="mb-1 text-sm font-semibold text-white/70">Animations</div>
          <div className="flex gap-2">{[['full', 'Full'], ['reduced', 'Reduced'], ['off', 'Off']].map(([v, l]) => <button key={v} onClick={() => patch({ animations: v })} className={`btn !py-1.5 text-sm ${st.animations === v ? 'bg-sky-400 text-ink-900' : 'bg-white/10'}`}>{l}</button>)}</div>
          <p className="mt-1 text-xs text-white/50">Your device's "reduce motion" setting is always respected.</p></div></Card>
      <Card><h2 className="mb-3 font-display text-lg font-bold">Avatar</h2>
        <div className="flex flex-wrap gap-3">{Object.keys(AVATAR_STYLES).map(a => { const unlocked = me.unlocked_avatars.includes(a); return (
          <button key={a} disabled={!unlocked} onClick={() => patch({ avatar: a })} className={`relative rounded-2xl p-1.5 ${me.avatar === a ? 'ring-2 ring-sun-400' : ''} ${unlocked ? '' : 'opacity-40'}`} aria-label={`${a} avatar`}>
            <Avatar name={a} size={72} />{!unlocked && <span className="absolute inset-0 grid place-items-center text-xs font-bold"><span className="rounded bg-black/70 px-1.5 py-0.5"><LockIcon size={11} className="mr-0.5 inline" />Lv {me.avatar_requirements[a]}</span></span>}<div className="mt-1 text-center text-xs capitalize">{a}</div></button>) })}</div></Card>
      <Card><h2 className="mb-3 font-display text-lg font-bold">Theme</h2>
        <div className="flex flex-wrap gap-2">{Object.entries(THEMES).map(([k, l]) => { const un = me.unlocked_themes.includes(k); return <button key={k} disabled={!un} onClick={() => patch({ theme: k })} className={`btn !py-1.5 text-sm ${st.theme === k ? 'bg-sky-400 text-ink-900' : 'bg-white/10'} ${un ? '' : 'opacity-40'}`}>{l}{!un && ` · Lv ${me.theme_requirements[k]}`}</button> })}</div></Card>
      <Card><h2 className="mb-3 font-display text-lg font-bold">Username</h2>
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); run(() => api('/me/username', { method: 'POST', body: { username: name } }), 'Username updated') }}>
          <input className="input" value={name} onChange={e => setName(e.target.value)} minLength={3} maxLength={24} /><button className="btn-primary shrink-0">Save</button></form></Card>
      <Card><h2 className="mb-3 font-display text-lg font-bold">Change password</h2>
        <form className="space-y-3" onSubmit={e => { e.preventDefault(); run(async () => { await api('/me/password', { method: 'POST', body: pw }); setPw({ current_password: '', new_password: '' }) }, 'Password changed') }}>
          <Field label="Current password"><input type="password" className="input" required value={pw.current_password} onChange={e => setPw({ ...pw, current_password: e.target.value })} autoComplete="current-password" /></Field>
          <Field label="New password"><input type="password" className="input" required minLength={8} value={pw.new_password} onChange={e => setPw({ ...pw, new_password: e.target.value })} autoComplete="new-password" /></Field>
          <button className="btn-primary">Update password</button></form></Card>
    </div>
  )
}
