import { useEffect, useState } from 'react'
import { TopBar, Bar, Ext, Tile, toast, copyText, query, go, MoreMenu } from '../ui'
import { Icon } from '../icons'
import { S, useStore, stateOf, secStats, nextUp, lessonUrl, startSession, setItemState, sessionMinutes, itemXp, setLabDone, itemRatio, isMapped } from '../store'
import { sectionById, itemById, MODULES, mmss, hm, kindLabel, phaseLong, modNo, qByModule, plural, type Item } from '../data'
import { LABS } from '../labs'
import { ConfirmMinutesDialog } from './ConfirmMinutes'

const ST_ICON: Record<string, [string, string]> = { done: ['check', 'Done'], review: ['review', 'To review'], skipped: ['skip', 'Skipped'], next: ['play', 'Next up'], todo: ['', 'Not started'] }

export function ModulePage({ id }: { id: string }) {
  useStore()
  const sec = sectionById.get(id)
  const [open, setOpen] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<{ item: Item; minutes: number } | null>(null)
  useEffect(() => {
    const want = query().get('item')
    const nu = nextUp()
    setOpen(want || (nu && nu.sectionId === id ? nu.id : null))
    if (want) setTimeout(() => document.getElementById('it-' + want)?.scrollIntoView({ block: 'center' }), 50)
  }, [id])
  if (!sec) return <><TopBar title="Not found" /><div className="panel">That module doesn't exist. <a href="#/path">Back to the path</a></div></>
  const st = secStats(sec)
  const nu = nextUp()
  const nextInMod = sec.itemIds.map((i) => itemById.get(i)!).find((it) => stateOf(it.id) === 'todo' || stateOf(it.id) === 'review') || itemById.get(sec.itemIds[0])!
  const lab = LABS[id]
  const isMod = sec.type === 'module'
  const prevMod = isMod ? MODULES[MODULES.indexOf(sec) - 1] : undefined
  const gate = isMod && prevMod && LABS[prevMod.id] && !S.labs[prevMod.id] && st.done + st.skipped === 0 && secStats(prevMod).pct > 0
  const watched = sec.itemIds.reduce((a, i) => a + S.sessions.filter((s) => s.itemId === i).reduce((x, s) => x + s.minutes, 0), 0)
  const ratioSec = sec.itemIds.reduce((a, i) => (S.sessions.some((s) => s.itemId === i) ? a + (itemById.get(i)!.lengthSec || 0) : a), 0)

  const advance = (it: Item) => {
    const idx = sec.itemIds.indexOf(it.id)
    const nxt = sec.itemIds.slice(idx + 1).find((i) => stateOf(i) === 'todo' || stateOf(i) === 'review')
    setOpen(nxt || null)
  }
  const markDone = (it: Item) => {
    const a = S.settings.activeSession
    if (a && a.itemId === it.id) { setConfirm({ item: it, minutes: sessionMinutes() }); return }
    setItemState(it.id, 'done'); toast(`+${itemXp(it)} XP · ${it.title.slice(0, 40)}`)
    advance(it)
  }
  // Fix 1 (r2): Open also copies the title so JJ can paste it in Teachable's search
  const openLesson = async (it: Item) => { startSession(it.id); const ok = await copyText(it.title); toast(ok ? "Title copied, paste it in Teachable's search" : 'Opened in Teachable') }
  const all = [...sectionById.values()].sort((a, b) => a.order - b.order); const si = all.indexOf(sec)
  return (
    <>
      <TopBar title={sec.title} crumbs={<><a href="#/path">Path</a> / {phaseLong(sec.phase)} /</>} />
      {gate && prevMod && (
        <div className="banner soft" role="note"><Icon n="flask" />Before you start: the KodeKloud lab for {prevMod.title} isn't marked done yet. It's a nudge, not a lock.
          <Ext className="btn sm" href={LABS[prevMod.id].links[0].url}><Icon n="ext" />Open lab</Ext>
          <button className="btn sm" onClick={() => setLabDone(prevMod.id, true)}>Mark done</button>
        </div>
      )}
      <div className="grid-mod">
        <aside className="panel modcard">
          <Tile id={id} size={88} state={st.pct === 100 ? 'done' : nu?.sectionId === id ? 'active' : ''} />
          <div className="lbl">{isMod ? `Module ${modNo(sec)} · ${phaseLong(sec.phase).split(' · ')[0]}` : phaseLong(sec.phase)}</div>
          <h2 className="h1">{sec.title}</h2>
          <div className="row gap16 muted sm"><span className="row gap6"><Icon n="file" s={14} />{plural(st.n, 'item')}</span><span className="row gap6"><Icon n="clock" s={14} />{st.sec ? hm(st.sec) : '—'}</span></div>
          <div className="row between"><b>{st.pct}% complete</b><span className="muted sm">{st.done + st.skipped} of {st.n}</span></div>
          <Bar pct={st.pct} tone="b" label="Module progress" />
          <div className="row gap12 sm muted wrap"><span className="row gap6"><i className="lg on" />{st.done} done</span><span className="row gap6"><i className="lg rv" />{st.review} to review</span><span className="row gap6"><i className="lg sk" />{st.skipped} skipped</span></div>
          <Ext className="btn block cont" href={lessonUrl(nextInMod.id)} onClick={() => openLesson(nextInMod)} label={'Continue: ' + nextInMod.title + ' (opens Teachable)'}><Icon n="ext" /><span className="cont-t">Continue: {nextInMod.title}</span></Ext>
          {watched > 0 && <div className="muted sm">Time spent: {watched} min{ratioSec ? ` · ${((watched * 60) / ratioSec).toFixed(1)}× video length` : ''}</div>}
          {lab && <>
            <hr />
            <div className="lbl">Hands-on lab · KodeKloud</div>
            <Ext className="btn block" href={lab.links[0].url} label={'Open KodeKloud lab: ' + lab.links[0].label}><Icon n="flask" />Open KodeKloud lab</Ext>
            <div className="muted sm">{lab.links.map((l) => l.label).join(', ')}. Opens in a new tab with your own login.</div>
            <label className="check"><input type="checkbox" checked={!!S.labs[id]} onChange={(e) => { setLabDone(id, e.target.checked); if (e.target.checked) toast('+25 XP · lab done') }} />Lab done (+25 XP)</label>
          </>}
          {isMod && (qByModule.get(id)?.length || 0) > 0 && <a className="btn block" href={'#/quiz/' + id}><Icon n="quiz" />Level Review quiz</a>}
        </aside>
        <section className="panel items" aria-label="Lessons">
          <ol className="ilist">
            {sec.itemIds.map((iid) => {
              const it = itemById.get(iid)!; const s = stateOf(iid); const vis = nu?.id === iid ? 'next' : s
              const isOpen = open === iid; const r = itemRatio(iid)
              return (
                <li key={iid} id={'it-' + iid} className={'irow ' + vis + (isOpen ? ' open' : '')}>
                  <button className="irow-main" onClick={() => setOpen(isOpen ? null : iid)} aria-expanded={isOpen} aria-controls={'acts-' + iid}>
                    <span className={'sic ' + vis} aria-hidden="true">{ST_ICON[vis][0] && <Icon n={ST_ICON[vis][0]} s={12} />}</span>
                    <span className="it grow">{it.title}<span className="sr">, {ST_ICON[vis][1]}</span></span>
                    <span className={'pill k-' + it.kind}>{kindLabel(it.kind)}</span>
                    <span className="len">{mmss(it.lengthSec)}</span>
                    <Icon n="chev" s={16} className={'rchev' + (isOpen ? ' up' : '')} />
                  </button>
                  {isOpen && (
                    <div className="acts" id={'acts-' + iid}>
                      <Ext className="btn p" href={lessonUrl(iid)} onClick={() => openLesson(it)} label={'Open in Teachable: ' + it.title + ' (copies the title)'}><Icon n="ext" />Open in Teachable</Ext>
                      <button className="btn" onClick={async () => { const ok = await copyText(it.title); toast(ok ? 'Title copied' : 'Copy failed') }}><Icon n="copy" />Copy title</button>
                      {s !== 'done' ? <button className="btn" onClick={() => markDone(it)}><Icon n="check" />Done</button> : <button className="btn" onClick={() => setItemState(iid, 'todo')}><Icon n="back" />Undo done</button>}
                      <MoreMenu label={'More actions for ' + it.title} items={[
                        s !== 'skipped' ? { label: 'Skip', icon: 'skip', onSelect: () => { setItemState(iid, 'skipped'); advance(it) } } : { label: 'Unskip', icon: 'back', onSelect: () => setItemState(iid, 'todo') },
                        s !== 'review' ? { label: 'Review later', icon: 'review', onSelect: () => { setItemState(iid, 'review'); toast('Flagged to rewatch') } } : { label: 'Clear review', icon: 'x', onSelect: () => setItemState(iid, 'todo') },
                      ]} />
                      {(!isMapped(iid) || r) && <span className="muted sm acts-note">{!isMapped(iid) ? "Opens the course page and copies the title; paste it in Teachable's search." : ''}{r ? ` You took ${r.toFixed(1)}× its length.` : ''}</span>}
                    </div>
                  )}
                </li>
              )
            })}
          </ol>
        </section>
      </div>
      <ConfirmMinutesDialog item={confirm?.item ?? null} onClose={() => setConfirm(null)} onDone={advance} />
      <div className="row gap8 wrap modnav">
        {si > 0 ? <button className="btn" onClick={() => go('module/' + all[si - 1].id)}><Icon n="back" />{all[si - 1].title}</button> : <span />}
        {si < all.length - 1 && <button className="btn" onClick={() => go('module/' + all[si + 1].id)}>{all[si + 1].title}<Icon n="chev" /></button>}
      </div>
    </>
  )
}
