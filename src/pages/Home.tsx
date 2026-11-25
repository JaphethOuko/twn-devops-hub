import { TopBar } from '../ui'
import { PlanPanel, PacingPanel, PhaseStrip, XpWeek, League, StreakPanel } from './widgets'
import { useStore, totals } from '../store'
import { Icon } from '../icons'

export function Home() {
  useStore()
  const t = totals()
  const date = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  return (
    <>
      <TopBar title="Home" sub={date} lean />
      {t.done + t.skipped === 0 && (
        <div className="hero panel">
          <div>
            <div className="lbl">Welcome, JJ</div>
            <h2 className="display">Learn DevOps <em>one small step</em> a day.</h2>
            <p className="muted">310 lessons from the TechWorld with Nana bootcamp, in order. Open each one in Teachable, then come back to mark it done, review cards, take a Level Review and do the KodeKloud lab.</p>
          </div>
          <a className="btn pill2" href="#/path"><Icon n="map" />See the full path</a>
        </div>
      )}
      <div className="grid-home">
        <div className="col">
          <PlanPanel />
          <PacingPanel />
          <PhaseStrip />
        </div>
        <div className="col">
          <XpWeek />
          <League />
          <StreakPanel />
        </div>
      </div>
    </>
  )
}

export function Today() {
  return (
    <>
      <TopBar title="Today's plan" sub="About 4 steps a day" />
      <div className="grid-home">
        <div className="col">
          <PlanPanel big />
          <div className="panel muted sm">The plan follows your real state: the review queue first, then the next lesson in order, then this module's Level Review and its KodeKloud lab. It refreshes as you go.</div>
        </div>
        <div className="col"><XpWeek /><StreakPanel /></div>
      </div>
    </>
  )
}
