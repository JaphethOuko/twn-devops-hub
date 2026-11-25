import { TopBar, Bar } from '../ui'
import { Icon } from '../icons'
import { useStore, stateOf, secStats, totals, nextUp } from '../store'
import { C, sectionById, hm, hms, phaseName, type Section } from '../data'
import { LABS } from '../labs'

function Dots({ s }: { s: Section }) {
  const nu = nextUp()
  return <div className="dots" aria-hidden="true">{s.itemIds.map((id) => { const st = stateOf(id); return <i key={id} className={'d ' + (nu?.id === id ? 'next' : st)} /> })}</div>
}

function ModRow({ s }: { s: Section }) {
  const st = secStats(s)
  const nu = nextUp()
  const cur = nu?.sectionId === s.id
  return (
    <a className={'mrow' + (cur ? ' cur' : '')} href={'#/module/' + s.id}>
      <div className="row between gap8"><span className="mt">{s.title}</span><span className="row gap12 nowrap"><span className="muted sm">{st.n} {st.n === 1 ? 'item' : 'items'}</span><b className={'sm ' + (st.pct === 100 ? 'okt' : st.pct ? 'prit' : 'muted')}>{st.pct}%</b></span></div>
      <div className="row between gap8"><Dots s={s} /><span className="row gap8 nowrap sm muted">{st.sec ? hm(st.sec) : '—'}{LABS[s.id] && <span className="labtag"><Icon n="flask" s={12} />Lab</span>}</span></div>
    </a>
  )
}

export function PathPage() {
  useStore()
  const t = totals()
  const groups: { title: string; secs: Section[]; markers: Section[] }[] = []
  for (let p = 0; p <= 5; p++) {
    const all = C.sections.filter((s) => s.phase === p)
    groups.push({ title: p === 0 ? 'Start' : phaseName(p), secs: all.filter((s) => s.type === 'module' || p === 5), markers: p === 5 ? [] : all.filter((s) => s.type === 'marker') })
  }
  const left = groups.slice(0, 3), right = groups.slice(3)
  const col = (gs: typeof groups) => gs.map((g) => (
    <div key={g.title} className="pgroup">
      <div className="row between phead"><span className="lbl">{g.title}</span>{g.markers.length > 0 && <span className="row gap6">{g.markers.map((m) => <a key={m.id} href={'#/module/' + m.id} className="marker-link" aria-label={m.title}><Dots s={m} /></a>)}</span>}</div>
      {g.secs.map((s) => <ModRow key={s.id} s={s} />)}
    </div>))
  return (
    <>
      <TopBar title="Path" sub={`${C.totals.items} items · 19 modules · ${hm(C.totals.seconds)} of video`} />
      <div className="legend" aria-label="Legend"><span><i className="d done" />Done</span><span><i className="d next" />Next up</span><span><i className="d review" />To review</span><span><i className="d skipped" />Skipped</span><span><i className="d todo" />Not started</span></div>
      <div className="grid-2">
        <div className="col">
          <section className="panel">{col(left)}</section>
          <section className="panel">
            <div className="row gap8 wrap"><h2 className="h2">{t.pct}% of the path</h2><span className="muted">One square = one Teachable item</span></div>
            <Bar pct={t.pct} tone="b" label="Path progress" />
            <div className="stats4">
              <div><b className="okt">{t.done}</b><span>Done</span></div>
              <div><b className="wrn">{t.review}</b><span>To review</span></div>
              <div><b>{t.skipped}</b><span>Skipped</span></div>
              <div><b>{t.left}</b><span>Left</span></div>
            </div>
            <div className="muted sm">Total video: {C.totals.timed} of {C.totals.items} items have a length · {hms(C.totals.seconds)}</div>
          </section>
        </div>
        <section className="panel col">{col(right)}</section>
      </div>
    </>
  )
}
export { sectionById }
