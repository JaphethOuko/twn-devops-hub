import { useState } from 'react'
import { Icon } from '../icons'
import { ConfirmMinutesDialog, needsConfirm } from './ConfirmMinutes'
import { S, useStore, queue, nextUp, currentModule, paceRatio, reviewsToday, dayKey, lessonUrl, startSession, setLabDone, setItemState, itemXp, pacing, setSetting, phaseStats, xpBetween, weekStart, addDays, streak } from '../store'
import { qByModule, shortTitle, mmss, hm, secOf, sectionById, MODULES, plural, kindLabel, phaseLong, type Item } from '../data'
import { LABS } from '../labs'
import { Bar, Ext, Tile, toast, MoreMenu, copyText } from '../ui'

export function usePlan() {
  useStore()
  const q = queue()
  const today = dayKey()
  const revToday = reviewsToday().length
  const nu = nextUp()
  const mod = currentModule()
  const { ratio } = paceRatio()
  const doneToday = Object.values(S.progress).some((p) => p.state === 'done' && dayKey(p.at) === today)
  const quizToday = S.quizRuns.some((r) => dayKey(r.at) === today)
  const lab = S.labs[mod.id]
  const qs = qByModule.get(mod.id) || []
  const steps = [
    { key: 'review', done: q.length === 0, mins: Math.max(1, Math.round(q.length * 0.7)) },
    { key: 'video', done: doneToday || !nu, mins: nu?.lengthSec ? Math.round((nu.lengthSec * ratio) / 60) : 10 },
    { key: 'quiz', done: quizToday, mins: Math.max(3, qs.length) },
    { key: 'lab', done: !!lab, mins: LABS[mod.id]?.minutes || 20 },
  ]
  return { q, revToday, nu, mod, ratio, steps, qs, lab, doneCount: steps.filter((s) => s.done).length, totalMin: steps.filter((s) => !s.done).reduce((a, s) => a + s.mins, 0) }
}

export function PlanPanel({ big }: { big?: boolean }) {
  const p = usePlan()
  const [confirm, setConfirm] = useState<Item | null>(null)
  const lab = LABS[p.mod.id]
  const modName = shortTitle(p.mod.title)
  return (
    <section className="panel" aria-labelledby="plan-h">
      <div className="row between wrap gap8">
        <div className="row gap8 wrap"><Icon n="cal" s={18} className="pri" /><h2 id="plan-h" className="h2">Today's plan</h2><span className="muted">{p.totalMin ? `About ${p.totalMin} min left` : 'All done for today'} · 4 steps</span></div>
        <span className="muted">{p.doneCount} of 4 done</span>
      </div>
      <Bar pct={(p.doneCount / 4) * 100} tone="g" label="Today's plan progress" />
      <ol className="plan">
        <li className={p.steps[0].done ? 'done' : ''}>
          <span className={'tick' + (p.steps[0].done ? ' on' : '')} aria-hidden="true">{p.steps[0].done && <Icon n="check" s={14} />}</span>
          <span className="ptile"><Icon n="layers" /></span>
          <div className="grow"><b className="pt">Review queue</b><div className="muted sm">{p.q.length ? `${plural(p.q.length, 'card')} due · about ${p.steps[0].mins} min` : p.revToday ? `${plural(p.revToday, 'card')} reviewed today` : 'Nothing due right now'}</div></div>
          {p.steps[0].done ? <span className="pill ok"><Icon n="check" s={12} />Done</span> : <a className="btn sm" href="#/review">Start review</a>}
        </li>
        <li className={p.steps[1].done ? 'done' : ''}>
          <span className={'tick' + (p.steps[1].done ? ' on' : '')} aria-hidden="true">{p.steps[1].done && <Icon n="check" s={14} />}</span>
          <span className="ptile"><Icon n="play" /></span>
          <div className="grow">
            {p.nu ? <><a className="pt link-plain" href={`#/module/${p.nu.sectionId}?item=${p.nu.id}`}>{p.nu.title}</a><div className="muted sm">{kindLabel(p.nu.kind)}{p.nu.lengthSec ? ` ${mmss(p.nu.lengthSec)} · about ${p.steps[1].mins} min at your ${p.ratio.toFixed(1)}× pace` : ''} · {shortTitle(secOf(p.nu).title)}</div></> : <><b className="pt">Course complete</b><div className="muted sm">Every item is done or skipped.</div></>}
          </div>
          {p.nu && !p.steps[1].done && <span className="row gap8 plan-acts">
            <Ext className="btn p" href={lessonUrl(p.nu.id)} onClick={() => startSession(p.nu!.id)} label={'Open in Teachable: ' + p.nu.title}><Icon n="ext" />Open in Teachable</Ext>
            <button className="btn sm" onClick={() => { if (needsConfirm()) setConfirm(p.nu!); else { setItemState(p.nu!.id, 'done'); toast(`+${itemXp(p.nu!)} XP · marked done`) } }}><Icon n="check" />Done</button>
            <MoreMenu label={'More actions for ' + p.nu.title} items={[
              { label: 'Copy title', icon: 'copy', onSelect: async () => { const ok = await copyText(p.nu!.title); toast(ok ? 'Title copied · find it in the Teachable sidebar' : 'Copy failed') } },
              { label: 'Skip', icon: 'skip', onSelect: () => { setItemState(p.nu!.id, 'skipped'); toast('Skipped') } },
              { label: 'Review later', icon: 'review', onSelect: () => { setItemState(p.nu!.id, 'review'); toast('Flagged to rewatch') } },
            ]} />
          </span>}
          {p.steps[1].done && p.nu && <span className="pill ok"><Icon n="check" s={12} />Done</span>}
        </li>
        <li className={p.steps[2].done ? 'done' : ''}>
          <span className={'tick' + (p.steps[2].done ? ' on' : '')} aria-hidden="true">{p.steps[2].done && <Icon n="check" s={14} />}</span>
          <span className="ptile"><Icon n="quiz" /></span>
          <div className="grow"><b className="pt">Level Review: {modName}</b><div className="muted sm">{plural(p.qs.length, 'question')} · about {p.steps[2].mins} min</div></div>
          {p.steps[2].done ? <span className="pill ok"><Icon n="check" s={12} />Done</span> : <a className="btn sm" href={'#/quiz/' + p.mod.id}>Start quiz</a>}
        </li>
        <li className={p.steps[3].done ? 'done' : ''}>
          <span className={'tick' + (p.steps[3].done ? ' on' : '')} aria-hidden="true">{p.steps[3].done && <Icon n="check" s={14} />}</span>
          <span className="ptile"><Icon n="flask" /></span>
          <div className="grow"><b className="pt">KodeKloud lab: {lab?.links[0].label}</b><div className="muted sm">About {p.steps[3].mins} min · mark done when finished{big && lab?.links.length > 1 ? ` · ${lab.links.length - 1} more link${lab.links.length > 2 ? 's' : ''} on the Labs page` : ''}</div></div>
          {p.steps[3].done ? <button className="pill ok as-btn" onClick={() => setLabDone(p.mod.id, false)} aria-label="Done: lab finished, tap to undo"><Icon n="check" s={12} />Done</button> : <span className="row gap8 wrap end">
            <Ext className="btn sm" href={lab.links[0].url} label={'Open lab: ' + lab.links[0].label}><Icon n="ext" />Open lab</Ext>
            {big && <button className="btn sm" onClick={() => { setLabDone(p.mod.id, true); toast('+25 XP · lab done') }}><Icon n="check" />Mark done</button>}
          </span>}
        </li>
      </ol>
      <ConfirmMinutesDialog item={confirm} onClose={() => setConfirm(null)} />
    </section>
  )
}

export function PacingPanel() {
  useStore()
  const h = S.settings.hoursPerWeek
  const pc = pacing(h)
  const ph = phaseStats()
  const names = ['', 'Phase 1 · Pre-Requisites', 'Phase 2 · Fundamentals', 'Phase 3 · Core', 'Phase 4 · Advanced']
  const fin = pc.rem ? pc.fin.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Done'
  return (
    <section className="panel pacing" aria-labelledby="pace-h">
      <div className="pace-l">
        <div className="row gap8"><Icon n="target" s={18} className="pri" /><h2 id="pace-h" className="h2">Pacing plan</h2></div>
        <div className="big-date" aria-live="polite">{fin}</div>
        <div className="muted">Finish date at {h} h a week · {Math.ceil(pc.weeks)} {Math.ceil(pc.weeks) === 1 ? 'week' : 'weeks'}</div>
        <div className="seg" role="group" aria-label="Hours per week">
          {[6, 8, 10].map((x) => <button key={x} className={'btn' + (x === h ? ' p' : '')} aria-pressed={x === h} onClick={() => setSetting('hoursPerWeek', x)}>{x} h{x === h ? ' / week' : ''}</button>)}
        </div>
        <div className="muted sm">{hm(pc.rem)} video left × {pc.ratio.toFixed(1)}× {pc.measured ? 'your measured pace' : 'planning default (your real pace replaces it after 3 timed lessons)'}</div>
      </div>
      <div className="pace-r">
        {[1, 2, 3, 4].map((p) => { const s = ph[p]; const pct = s.n ? Math.round((100 * s.done) / s.n) : 0; return (
          <div key={p} className="pbar">
            <div className="row between sm"><span>{names[p]}</span><span className="muted">{pct}% · {s.n} items</span></div>
            <Bar pct={pct} tone={pct === 100 ? 'g' : 'b'} label={names[p] + ' progress'} />
          </div>) })}
      </div>
    </section>
  )
}

export function PhaseStrip() {
  useStore()
  const cur = currentModule()
  const mods = MODULES.filter((m) => m.phase === cur.phase)
  const nextPhase = MODULES.find((m) => m.phase > cur.phase)
  return (
    <section className="panel" aria-labelledby="strip-h">
      <div className="row gap8 wrap"><h2 id="strip-h" className="h2">{phaseLong(cur.phase)}</h2><span className="muted">{plural(mods.length, 'module')}{nextPhase ? ` · then ${phaseLong(nextPhase.phase).split(' · ')[0]}` : ''}</span></div>
      <div className="strip">
        {mods.map((m) => { const s = secStatsLite(m.id); const st = s.pct === 100 ? 'done' : m.id === cur.id ? 'active' : s.pct > 0 ? 'started' : 'todo'; return (
          <a key={m.id} className={'strip-node ' + st} href={'#/module/' + m.id}>
            <Tile id={m.id} size={72} state={st} />
            <b>{m.title}</b>
            <span className={'sm ' + (st === 'done' ? 'okt' : st === 'active' ? 'prit' : 'muted')}>{st === 'done' ? 'Done' : s.pct > 0 ? s.pct + '%' : st === 'active' ? 'Up next' : 'Not started'}</span>
          </a>) })}
      </div>
    </section>
  )
}
import { secStats } from '../store'
const secStatsLite = (id: string) => secStats(sectionById.get(id)!)

export function XpWeek() {
  useStore()
  const ws = weekStart().getTime()
  const week = xpBetween(ws, ws + 7 * 86400000)
  const t0 = new Date(); t0.setHours(0, 0, 0, 0)
  const today = xpBetween(t0.getTime(), t0.getTime() + 86400000)
  const best = bestPastWeek()
  const goal = Math.max(best.xp, 100)
  return (
    <section className="panel" aria-labelledby="xp-h">
      <div className="row gap8"><Icon n="zap" s={18} className="pri" /><h2 id="xp-h" className="h2">{week} XP this week</h2></div>
      <Bar pct={(week / goal) * 100} tone="b" label="Weekly XP" />
      <div className="row between sm muted"><span>+{today} today</span><span>{best.xp ? (week > best.xp ? 'New personal best!' : `${best.xp - week + 1} XP to beat your best`) : 'Goal: 100 XP in your first week'}</span></div>
    </section>
  )
}
export function weeksXp(n = 12) {
  const ws = weekStart()
  return Array.from({ length: n }, (_, i) => { const s = addDays(ws, -7 * i); return { start: s, xp: xpBetween(s.getTime(), addDays(s, 7).getTime()) } })
}
function bestPastWeek() { const w = weeksXp(52).slice(1).filter((x) => x.xp > 0); return w.reduce((a, b) => (b.xp > a.xp ? b : a), { start: new Date(), xp: 0 }) }
const fmtD = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

export function League() {
  useStore()
  const w = weeksXp(52)
  const past = w.slice(1).filter((x) => x.xp > 0)
  const rows = [{ ...w[0], you: true }, ...past.map((x) => ({ ...x, you: false }))].sort((a, b) => b.xp - a.xp || (a.you ? -1 : 1))
  const rank = rows.findIndex((r) => r.you) + 1
  const shown = rows.slice(0, 5)
  if (!shown.some((r) => r.you)) shown[4] = rows[rank - 1]
  return (
    <section className="panel" aria-labelledby="lg-h">
      <div className="row between"><div className="row gap8"><Icon n="trophy" s={18} className="pri" /><h2 id="lg-h" className="h2">Weekly league</h2></div><span className="muted sm">Rank {rank} of {rows.length}</span></div>
      <div className="muted sm">You vs your own past weeks. Resets Monday.</div>
      <ol className="league">
        {shown.map((r, i) => (
          <li key={r.start.getTime()} className={r.you ? 'you' : ''}>
            <span className="n">{rows.indexOf(r) + 1}</span>
            <span className="grow">{r.you ? 'You · this week' : `Week of ${fmtD(r.start)}–${fmtD(addDays(r.start, 6))}`}{i === 0 && !r.you && r.xp > 0 ? ' · best' : ''}</span>
            <b>{r.xp} XP</b>
          </li>))}
      </ol>
      {past.length === 0 && <div className="muted sm">Your past weeks show up here from next Monday.</div>}
    </section>
  )
}

export function StreakPanel() {
  useStore()
  const st = streak()
  const ws = weekStart()
  const start = addDays(ws, -21)
  const today = dayKey()
  const cells = Array.from({ length: 28 }, (_, i) => { const d = addDays(start, i); const k = dayKey(d); return { k, d, on: st.active.has(k), fz: st.freezes.has(k), future: k > today, today: k === today } })
  return (
    <section className="panel" aria-labelledby="st-h">
      <div className="row between"><div className="row gap8"><Icon n="flame" s={18} className="okc" /><h2 id="st-h" className="h2">{st.n}-day streak</h2></div><span className="muted sm">{st.freezeLeft ? '1 freeze left' : 'Freeze used this week'}</span></div>
      <div className="heat" role="img" aria-label={`Last 4 weeks: ${cells.filter((c) => c.on).length} study days. Today is ${new Date().toLocaleDateString('en-US', { weekday: 'long' })}.`}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={'h' + i} className="hd">{d}</span>)}
        {cells.map((c) => <i key={c.k} title={c.d.toDateString() + (c.today ? ' · today' : '') + (c.on ? ' · study day' : c.fz ? ' · freeze used' : '')} className={(c.on ? 'on' : '') + (c.fz ? ' fz' : '') + (c.future ? ' fut' : '') + (c.today ? ' td' : '')}>{c.today ? 'Today' : c.fz ? <Icon n="snow" s={12} /> : null}</i>)}
      </div>
      <div className="row gap16 sm muted"><span className="row gap6"><i className="lg on" />Study day</span><span className="row gap6"><Icon n="snow" s={12} className="prit" />Freeze used</span><span className="row gap6"><i className="lg td" />Today</span></div>
      <div className="muted sm">A day counts when you finish 1 item, clear the review queue, or log 15+ minutes.</div>
    </section>
  )
}
export { sectionById }
