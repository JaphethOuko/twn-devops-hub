import { useEffect, useRef, useState } from 'react'
import { Rating, type Grade } from 'ts-fsrs'
import { TopBar, Rich, Ext, query, go, toast } from '../ui'
import { Icon, modIcon } from '../icons'
import { S, useStore, queue, previewIntervals, fmtInterval, rateCard, lessonUrl, reviewsToday } from '../store'
import { sectionById, itemById, mmss, shortTitle, plural } from '../data'

const GRADES: [Grade, string, string][] = [[Rating.Again, 'Again', 'again'], [Rating.Hard, 'Hard', 'hard'], [Rating.Good, 'Good', 'good'], [Rating.Easy, 'Easy', 'easy']]

export function ReviewPage() {
  useStore()
  const filter = query().get('m')
  const all = queue()
  const q = filter ? all.filter((c) => c.moduleId === filter) : all
  const card = q[0]
  const [revealed, setRevealed] = useState(false)
  const [answer, setAnswer] = useState('')
  const [done, setDone] = useState(0)
  const ta = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { setRevealed(false); setAnswer('') }, [card?.key])
  const ivs = card ? previewIntervals(card.fsrs) : []
  const rate = async (g: Grade) => {
    if (!card || !revealed) return
    await rateCard(card, g, answer)
    setDone((d) => d + 1)
    toast('+2 XP · next ' + fmtInterval(ivs[g - 1]))
  }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!card) return
      const t = e.target as HTMLElement
      if (t?.tagName === 'TEXTAREA' && !(t as HTMLTextAreaElement).readOnly) { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); setRevealed(true); ta.current?.blur() } return }
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (!revealed && e.key === ' ') { if (t?.tagName === 'BUTTON') return; e.preventDefault(); setRevealed(true) }
      else if (revealed && e.key.length === 1 && '1234'.includes(e.key)) { e.preventDefault(); rate(Number(e.key) as Grade) }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  })
  const groups = new Map<string, number>()
  for (const c of all) groups.set(c.moduleId, (groups.get(c.moduleId) || 0) + 1)
  const sec = card ? sectionById.get(card.moduleId)! : filter ? sectionById.get(filter) : undefined
  const total = done + q.length
  const lesson = card?.lessonItemId ? itemById.get(card.lessonItemId) : undefined
  const nextDue = Object.values(S.srs).map((r) => r.fsrs.due.getTime()).filter((t) => t > Date.now()).sort((a, b) => a - b)[0]

  return (
    <>
      <TopBar title={sec ? sec.title : 'Review'} crumbs={sec ? <><a href="#/review">Review</a> /</> : undefined} sub={!sec ? 'Spaced repetition, a few minutes a day' : undefined} />
      <div className="grid-quiz">
        <div className="col">
          {card ? <>
            <div className="row gap12 cardprog">
              <span className="lbl nowrap">Card {Math.min(done + 1, total)} of {total}</span>
              <div className="segs thin grow" aria-hidden="true">{Array.from({ length: Math.min(total, 30) }, (_, i) => <i key={i} className={i < done ? 'ok' : i === done ? 'cur' : ''} />)}</div>
              <span className="pill hide-xs">2 XP per card</span>
            </div>
            <section className="panel flash" aria-labelledby="fq">
              <div className="lbl">{card.kind === 'quiz' ? 'Missed quiz question' : 'Question'}{card.isNew ? ' · new card' : ''}</div>
              <h2 id="fq" className="qtext"><Rich t={card.front} /></h2>
              <label className="lbl" htmlFor="ans">Your answer first</label>
              <textarea id="ans" ref={ta} className="ans" value={answer} readOnly={revealed} onChange={(e) => setAnswer(e.target.value)} placeholder="Explain it back in your own words, then reveal." rows={3} />
              {!revealed ? (
                <div className="hidden-ans"><span className="muted sm">Answer hidden</span><button className="btn p" onClick={() => setRevealed(true)}>Reveal answer <kbd>Space</kbd></button></div>
              ) : (
                <div className="shown-ans" role="region" aria-label="Answer">
                  <div className="lbl">Answer</div>
                  <div className="back">{card.back.split('\n\n').map((p, i) => <p key={i}><Rich t={p} /></p>)}</div>
                  {lesson && <div className="muted sm">Lesson: {lesson.title}{lesson.lengthSec ? ` (${mmss(lesson.lengthSec)})` : ''} · <Ext href={lessonUrl(lesson.id)}>Rewatch<Icon n="ext" s={12} /></Ext></div>}
                </div>
              )}
              <div className="muted sm">Card written by the hub</div>
            </section>
            <div className="muted sm center">{revealed ? 'How well did you know it? (keys 1–4)' : 'Rate after you reveal the answer'}</div>
            <div className="rates" role="group" aria-label="Rate this card">
              {GRADES.map(([g, label, cls], i) => (
                <button key={g} className={'rate ' + cls} disabled={!revealed} onClick={() => rate(g)}>
                  <span><b>{label}</b> <kbd>{i + 1}</kbd></span><span className="sm muted">{fmtInterval(ivs[i])}</span>
                </button>
              ))}
            </div>
          </> : (
            <section className="panel empty">
              <Icon n="check" s={28} className="okc" />
              <h2 className="h2">{filter ? 'Nothing due in this module' : 'All caught up'}</h2>
              <p className="muted">{reviewsToday().length ? `${plural(reviewsToday().length, 'card')} reviewed today.` : 'No cards are due right now.'}{nextDue ? ` Next card is due ${fmtInterval(nextDue - Date.now())}.` : ' New cards unlock as you finish lessons.'}</p>
              <div className="row gap8 center wrap">{filter && <button className="btn" onClick={() => go('review')}>All modules</button>}<a className="btn p" href="#/">Back to Home</a></div>
            </section>
          )}
        </div>
        <aside className="col side-col">
          <section className="panel">
            <h2 className="h2">Due today</h2>
            <div className="muted sm">{plural(all.length, 'card')} · about {Math.max(1, Math.round(all.length * 0.7))} min</div>
            <ul className="due">
              {[...groups].map(([m, n]) => { const s = sectionById.get(m)!; return (
                <li key={m}><button className={'linkrow' + (filter === m ? ' on' : '')} onClick={() => go(filter === m ? 'review' : 'review?m=' + m)} aria-pressed={filter === m}><Icon n={modIcon(m)} s={14} /><span className="grow">{s.title}</span><span className="cnt">{n}</span></button></li>) })}
              {groups.size === 0 && <li className="muted sm">Nothing due.</li>}
            </ul>
          </section>
          {q.length > 1 && <section className="panel">
            <h2 className="h2">Next in this deck</h2>
            <ul className="nextdeck">{q.slice(1, 4).map((c) => <li key={c.key}><div className="sm clamp2"><Rich t={c.front} /></div><div className="muted xs">{shortTitle(sectionById.get(c.moduleId)!.title)}</div></li>)}</ul>
          </section>}
          <p className="muted sm">Spaced repetition (FSRS) picks the next date from your rating.</p>
        </aside>
      </div>
    </>
  )
}
