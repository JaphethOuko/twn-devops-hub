import { TopBar, Bar } from '../ui'
import { useStore, S, phaseStats, totals, totalXp, streak, paceRatio } from '../store'
import { hm, sectionById, itemById, MODULES, plural } from '../data'
import { weeksXp } from './widgets'

export function StatsPage() {
  useStore()
  const t = totals(); const ph = phaseStats(); const st = streak(); const pr = paceRatio()
  const names = ['', 'Phase 1 · Pre-Requisites', 'Phase 2 · Fundamentals', 'Phase 3 · Core', 'Phase 4 · Advanced']
  const weeks = weeksXp(8).reverse()
  const maxW = Math.max(50, ...weeks.map((w) => w.xp))
  const spent = S.sessions.reduce((a, s) => a + s.minutes, 0)
  const per = new Map<string, number>(); for (const s of S.sessions) per.set(s.itemId, (per.get(s.itemId) || 0) + s.minutes)
  const modRows = MODULES.map((m) => {
    let min = 0, len = 0
    for (const id of m.itemIds) { const x = per.get(id); if (x) { min += x; len += itemById.get(id)!.lengthSec || 0 } }
    return { m, min, len }
  }).filter((r) => r.min > 0)
  const quizAnswers = S.quizRuns.reduce((a, r) => a + r.total, 0)
  const quizOk = S.quizRuns.reduce((a, r) => a + r.correct, 0)
  return (
    <>
      <TopBar title="Stats" sub="Totals from this device" />
      <div className="kpis">
        <div className="panel kpi"><span className="lbl">Path</span><b>{t.pct}%</b><span className="muted sm">{t.done} done · {t.skipped} skipped</span></div>
        <div className="panel kpi"><span className="lbl">Total XP</span><b>{totalXp().toLocaleString()}</b><span className="muted sm">all time</span></div>
        <div className="panel kpi"><span className="lbl">Streak</span><b>{st.n} {st.n === 1 ? 'day' : 'days'}</b><span className="muted sm">{st.active.size} study days total</span></div>
        <div className="panel kpi"><span className="lbl">Time logged</span><b>{hm(spent * 60)}</b><span className="muted sm">{pr.measured ? `${pr.ratio.toFixed(1)}× video length` : 'pace: 2.0× default'}</span></div>
      </div>
      <div className="grid-2">
        <section className="panel">
          <h2 className="h2">By phase</h2>
          <table className="tbl"><thead><tr><th>Phase</th><th>Items</th><th>Video watched</th><th className="hide-xs">Progress</th></tr></thead><tbody>
            {[1, 2, 3, 4].map((p) => { const s = ph[p]; const pct = s.n ? Math.round((100 * s.done) / s.n) : 0; return (
              <tr key={p}><td>{names[p]}</td><td>{s.done}/{s.n}</td><td>{hm(s.doneSec)} / {hm(s.sec)}</td><td className="hide-xs" style={{ minWidth: 90 }}><Bar pct={pct} tone={pct === 100 ? 'g' : 'b'} label={names[p]} /></td></tr>) })}
          </tbody></table>
        </section>
        <section className="panel">
          <h2 className="h2">XP per week</h2>
          <div className="xpchart" role="img" aria-label={'XP for the last 8 weeks: ' + weeks.map((w) => w.xp).join(', ')}>
            {weeks.map((w, i) => <div key={i} className="xcol"><span className="xs muted">{w.xp || ''}</span><i style={{ height: Math.max(2, (w.xp / maxW) * 120) + 'px' }} className={i === weeks.length - 1 ? 'cur' : ''} /><span className="xs muted">{w.start.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' })}</span></div>)}
          </div>
        </section>
        <section className="panel">
          <h2 className="h2">Time spent vs video length</h2>
          {modRows.length ? <table className="tbl"><thead><tr><th>Module</th><th>Logged</th><th>Ratio</th></tr></thead><tbody>
            {modRows.map((r) => <tr key={r.m.id}><td>{r.m.title}</td><td>{r.min} min</td><td>{r.len ? (r.min * 60 / r.len).toFixed(1) + '×' : '—'}</td></tr>)}
          </tbody></table> : <p className="muted">No time logged yet. Opening a lesson from the hub starts a timer, and you confirm the minutes when you mark it done.</p>}
        </section>
        <section className="panel">
          <h2 className="h2">Practice</h2>
          <ul className="kv">
            <li><span>Quiz answers</span><b>{quizAnswers ? `${quizOk}/${quizAnswers} correct (${Math.round((100 * quizOk) / quizAnswers)}%)` : 'none yet'}</b></li>
            <li><span>Level Reviews taken</span><b>{S.quizRuns.length}</b></li>
            <li><span>Cards reviewed</span><b>{S.reviews.length}</b></li>
            <li><span>Cards in rotation</span><b>{Object.keys(S.srs).length}</b></li>
            <li><span>KodeKloud labs done</span><b>{Object.keys(S.labs).length} of {MODULES.length}</b></li>
            <li><span>Flagged to rewatch</span><b>{plural(t.review, 'item')}</b></li>
          </ul>
        </section>
      </div>
    </>
  )
}
export { sectionById }
