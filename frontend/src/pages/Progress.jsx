import { useEffect, useState } from 'react'
import { LineChart as LineIcon, Gauge, Target, Clock, Award, Gamepad2 } from 'lucide-react'
import { ResponsiveContainer, LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts'
import { api } from '../lib/api'
import { Card, PageHeader, Spinner, ErrorNote, StatTile, fmtTime } from '../components/ui'
import { GAMES } from '../games/registry'

const RANGES = [['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['all', 'All-time']]
const axis = { stroke: 'rgba(255,255,255,.35)', fontSize: 12 }
const tip = { contentStyle: { background: '#16243d', border: '1px solid rgba(255,255,255,.15)', borderRadius: 12 }, labelStyle: { color: '#fff' } }

const Empty = () => <div className="grid h-full place-items-center text-center text-white/50">No sessions in this range yet.<br />Finish a lesson, game or practice to see your graph.</div>
function Chart({ title, children, empty }) { return <Card><h3 className="mb-3 font-display text-lg font-bold">{title}</h3><div className="h-64">{empty ? <Empty /> : children}</div></Card> }

export default function Progress() {
  const [range, setRange] = useState('weekly'); const [d, setD] = useState(null); const [err, setErr] = useState('')
  useEffect(() => { setD(null); api('/stats', { params: { range } }).then(setD).catch(e => setErr(e.message)) }, [range])
  if (err) return <ErrorNote>{err}</ErrorNote>
  const gname = (id) => GAMES.find(g => g.id === id)?.name || id
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader icon={LineIcon} title="Progress tracker" subtitle="Your real results, saved after every session."
        right={<div className="flex gap-1.5">{RANGES.map(([id, l]) => <button key={id} onClick={() => setRange(id)} className={`btn !py-1.5 text-sm ${range === id ? 'bg-sky-400 text-ink-900' : 'bg-white/10'}`}>{l}</button>)}</div>} />
      {!d ? <Spinner /> : (<>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatTile icon={Gauge} label="Average WPM" value={d.totals.avg_wpm} color="#6cc5f0" />
          <StatTile icon={Award} label="Best WPM" value={d.totals.best_wpm} color="#ffbf6b" />
          <StatTile icon={Target} label="Avg accuracy" value={d.totals.avg_accuracy} unit="%" color="#8fd07a" />
          <StatTile icon={Clock} label="Practice time" value={d.totals.practice_minutes} unit="min" color="#ff9fc0" />
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Chart title="Typing speed (WPM)" empty={!d.series.length}>
            <ResponsiveContainer><LineChart data={d.series}><CartesianGrid stroke="rgba(255,255,255,.08)" /><XAxis dataKey="label" {...axis} /><YAxis {...axis} /><Tooltip {...tip} /><Legend />
              <Line type="monotone" dataKey="avg_wpm" name="Average" stroke="#6cc5f0" strokeWidth={3} dot={{ r: 3 }} /><Line type="monotone" dataKey="best_wpm" name="Best" stroke="#ffbf6b" strokeWidth={2} strokeDasharray="5 4" dot={false} /></LineChart></ResponsiveContainer></Chart>
          <Chart title="Accuracy (%)" empty={!d.series.length}>
            <ResponsiveContainer><AreaChart data={d.series}><defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd07a" stopOpacity=".6" /><stop offset="1" stopColor="#8fd07a" stopOpacity="0" /></linearGradient></defs>
              <CartesianGrid stroke="rgba(255,255,255,.08)" /><XAxis dataKey="label" {...axis} /><YAxis domain={[50, 100]} {...axis} /><Tooltip {...tip} /><Area type="monotone" dataKey="avg_accuracy" name="Accuracy" stroke="#8fd07a" strokeWidth={3} fill="url(#ga)" /></AreaChart></ResponsiveContainer></Chart>
          <Chart title="Practice time (minutes)" empty={!d.series.length}>
            <ResponsiveContainer><BarChart data={d.series}><CartesianGrid stroke="rgba(255,255,255,.08)" /><XAxis dataKey="label" {...axis} /><YAxis {...axis} /><Tooltip {...tip} /><Bar dataKey="minutes" name="Minutes" fill="#ff9fc0" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></Chart>
          <Chart title="Lesson completion" empty={false}>
            <ResponsiveContainer><BarChart data={d.lesson_progress.map(s => ({ name: 'S' + s.stage, done: s.completed, left: s.total - s.completed }))}><CartesianGrid stroke="rgba(255,255,255,.08)" /><XAxis dataKey="name" {...axis} /><YAxis allowDecimals={false} {...axis} /><Tooltip {...tip} /><Legend />
              <Bar dataKey="done" name="Completed" stackId="a" fill="#8fd07a" /><Bar dataKey="left" name="Remaining" stackId="a" fill="rgba(255,255,255,.18)" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></Chart>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card><h3 className="mb-3 flex items-center gap-2 font-display text-lg font-bold"><Award className="text-sun-400" size={19} />Best records</h3>
            <dl className="grid grid-cols-2 gap-3 text-sm">{[['Best WPM', d.records.best_wpm], ['Best accuracy', d.records.best_accuracy + '%'], ['Longest session', fmtTime(d.records.longest_session_sec)], ['Best streak', d.records.best_streak + ' days']].map(([l, v]) => <div key={l} className="rounded-xl bg-white/10 p-3"><dt className="text-white/50">{l}</dt><dd className="font-display text-xl font-bold">{v}</dd></div>)}</dl></Card>
          <Card><h3 className="mb-3 flex items-center gap-2 font-display text-lg font-bold"><Gamepad2 className="text-sky-300" size={19} />Game performance</h3>
            {!d.games.length ? <p className="text-white/50">Play a game in the Arena to see stats here.</p> : (
              <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-white/50"><tr><th className="py-1">Game</th><th>Plays</th><th>Wins</th><th>Best</th><th>WPM</th></tr></thead>
                <tbody>{d.games.map(g => <tr key={g.game_id} className="border-t border-white/10"><td className="py-1.5 font-semibold">{gname(g.game_id)}</td><td>{g.plays}</td><td>{g.wins}</td><td>{g.best_score}</td><td>{g.avg_wpm}</td></tr>)}</tbody></table></div>)}</Card>
        </div>
      </>)}
    </div>
  )
}
