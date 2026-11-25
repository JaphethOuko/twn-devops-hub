import { TopBar, Ext, Tile, toast } from '../ui'
import { Icon } from '../icons'
import { S, useStore, setLabDone, currentModule } from '../store'
import { MODULES, phaseName } from '../data'
import { LABS } from '../labs'

export function LabsPage() {
  useStore()
  const done = MODULES.filter((m) => S.labs[m.id]).length
  const cur = currentModule()
  return (
    <>
      <TopBar title="Labs" sub={`KodeKloud hands-on labs · ${done} of ${MODULES.length} done`} />
      <p className="muted intro">Each module links out to KodeKloud, where you sign in with your own plan. Nothing from KodeKloud is copied here. Mark a lab done when you finish it (+25 XP).</p>
      <div className="labs">
        {MODULES.map((m) => { const l = LABS[m.id]; const d = !!S.labs[m.id]; return (
          <section key={m.id} className={'panel lab' + (m.id === cur.id ? ' cur' : '') + (d ? ' isdone' : '')} aria-labelledby={'lab-' + m.id}>
            <div className="row gap12">
              <Tile id={m.id} size={48} state={d ? 'done' : m.id === cur.id ? 'active' : ''} />
              <div className="grow"><a id={'lab-' + m.id} className="b link-plain" href={'#/module/' + m.id}>{m.title}</a><div className="muted sm">{phaseName(m.phase)} · {l.match}</div></div>
            </div>
            <ul className="lablinks">
              {l.links.map((x) => <li key={x.url}><Ext className="btn sm block left" href={x.url} label={x.label + ' (opens KodeKloud in a new tab)'}><Icon n={x.kind === 'course' ? 'file' : x.kind === 'path' ? 'map' : 'flask'} />{x.label}<Icon n="ext" s={12} className="push" /></Ext></li>)}
            </ul>
            <label className="check"><input type="checkbox" checked={d} onChange={(e) => { setLabDone(m.id, e.target.checked); if (e.target.checked) toast('+25 XP · lab done') }} />{d ? `Done ${new Date(S.labs[m.id].at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : 'Mark lab done'}</label>
          </section>) })}
      </div>
    </>
  )
}
