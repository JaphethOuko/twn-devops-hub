import { useEffect, useMemo, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar, Rich, Ext, Tile, ThemeToggle, go } from '../ui'
import { Icon } from '../icons'
import { S, useStore, quizCorrect, addQuizMiss, saveQuizRun, lessonUrl } from '../store'
import { sectionById, qByModule, MODULES, itemById, mmss, shortTitle, plural } from '../data'

export function QuizList() {
  useStore()
  return (
    <>
      <TopBar title="Quizzes" sub="A Level Review for each of the 19 modules" />
      <div className="cards-grid">
        {MODULES.map((m) => {
          const qs = qByModule.get(m.id) || []
          const runs = S.quizRuns.filter((r) => r.moduleId === m.id)
          const best = runs.reduce((a, r) => Math.max(a, r.correct), -1)
          const last = runs[runs.length - 1]
          return (
            <a key={m.id} className="panel qcard" href={'#/quiz/' + m.id}>
              <Tile id={m.id} size={56} state={best === qs.length && qs.length ? 'done' : ''} />
              <div className="grow"><b>{m.title}</b><div className="muted sm">{plural(qs.length, 'question')}{best >= 0 ? ` · best ${best}/${qs.length}` : ' · not taken yet'}{last ? ` · last ${new Date(last.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : ''}</div></div>
              <Icon n="chev" />
            </a>
          )
        })}
      </div>
      <p className="muted sm note">Questions are written by the hub from lesson titles. Nothing is copied from the course.</p>
    </>
  )
}

export function QuizPage({ id }: { id: string }) {
  useStore()
  const sec = sectionById.get(id)
  const qs = useMemo(() => qByModule.get(id) || [], [id])
  const [idx, setIdx] = useState(0)
  const [picks, setPicks] = useState<(number | null)[]>(() => qs.map(() => null))
  const [finished, setFinished] = useState(false)
  const [xp, setXp] = useState(0)
  const restart = () => { setIdx(0); setPicks(qs.map(() => null)); setFinished(false); setXp(0) }
  const q = qs[idx]
  const pick = picks[idx]
  const answered = pick !== null && pick !== undefined
  const ok = answered && pick === q?.answerIndex

  const choose = (i: number) => {
    if (answered || !q) return
    const np = [...picks]; np[idx] = i; setPicks(np)
    if (i === q.answerIndex) { quizCorrect(q.id); setXp((x) => x + 10) }
    else addQuizMiss(q.id, id)
  }
  const next = async () => {
    if (idx < qs.length - 1) { setIdx(idx + 1); return }
    const correct = picks.filter((p, i) => p === qs[i].answerIndex).length
    await saveQuizRun({ moduleId: id, at: Date.now(), correct, total: qs.length, answers: qs.map((qq, i) => ({ qid: qq.id, pick: picks[i] ?? -1, ok: picks[i] === qq.answerIndex })) })
    setFinished(true)
    if (correct >= Math.ceil(qs.length * 0.8) && !matchMedia('(prefers-reduced-motion: reduce)').matches) confetti({ particleCount: 90, spread: 70, origin: { y: 0.7 }, colors: ['#22C55E', '#2563EB', '#F59E0B'] })
  }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (finished || !q) return
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (!answered) {
        const n = '1234'.indexOf(e.key) >= 0 ? Number(e.key) - 1 : 'abcd'.indexOf(e.key.toLowerCase())
        if (e.key.length === 1 && n >= 0 && n < q.choices.length) { e.preventDefault(); choose(n) }
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (t && (t.tagName === 'BUTTON' || t.tagName === 'A')) return
        e.preventDefault(); next()
      }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  })

  if (!sec) return <><TopBar title="Not found" /><div className="panel">No such module. <a href="#/quizzes">All quizzes</a></div></>
  if (!qs.length) return <><TopBar title={'Level Review: ' + shortTitle(sec.title)} crumbs={<><a href="#/quizzes">Quizzes</a> / {sec.title} /</>} /><div className="panel">No questions for this module yet.</div></>
  const topic = q?.topic || shortTitle(sec.title)
  const lesson = q?.lessonItemId ? itemById.get(q.lessonItemId) : undefined
  const correctN = picks.filter((p, i) => p !== null && p === qs[i].answerIndex).length

  if (finished) {
    const missed = qs.filter((qq, i) => picks[i] !== qq.answerIndex)
    return (
      <>
        <TopBar title={'Level Review: ' + shortTitle(sec.title)} crumbs={<><a href="#/quizzes">Quizzes</a> / {sec.title} /</>} />
        <section className="panel finish">
          <Tile id={id} size={88} state={correctN === qs.length ? 'done' : 'active'} />
          <div className="lbl">Level Review complete</div>
          <h2 className="display">{correctN} of {qs.length} correct</h2>
          <p className="muted">+{xp} XP{missed.length ? ` · ${plural(missed.length, 'missed question')} added to your review queue` : ' · a perfect run'}</p>
          <div className="row gap8 wrap center">
            <button className="btn" onClick={restart}><Icon n="review" />Retake</button>
            {missed.length > 0 && <a className="btn" href="#/review"><Icon n="layers" />Review missed</a>}
            <a className="btn p" href={'#/module/' + id}>Back to module<Icon n="chev" /></a>
          </div>
        </section>
      </>
    )
  }

  return (
    <div className="quiz-page">
      <div className="qm-head">
        <button className="btn icon ghost" onClick={() => go('quizzes')} aria-label="Close quiz"><Icon n="x" s={20} /></button>
        <span className="lbl">Question {idx + 1} of {qs.length}</span>
        <span className="grow" />
        <span className="chip xp"><Icon n="zap" />+{xp} XP</span>
        <ThemeToggle />
      </div>
      <div className="qm-hide"><TopBar title={'Level Review: ' + shortTitle(sec.title)} crumbs={<><a href="#/quizzes">Quizzes</a> / <a href={'#/module/' + id}>{sec.title}</a> /</>} /></div>
      <div className="grid-quiz">
        <section className={'panel quiz' + (answered ? ' answered' : '')} aria-labelledby="qq">
          <div className="qhead">
            <span className="lbl qm-hide">Question {idx + 1} of {qs.length}</span>
            <span className="pill">{topic}</span>
            <div className="segs" role="img" aria-label={`Question ${idx + 1} of ${qs.length}`}>
              {qs.map((qq, i) => <i key={qq.id} className={picks[i] === null || picks[i] === undefined ? (i === idx ? 'cur' : '') : picks[i] === qq.answerIndex ? 'ok' : 'bad'} />)}
            </div>
          </div>
          <div className="qbody">
            <h2 id="qq" className="qtext"><Rich t={q.question} /></h2>
            <div className="choices" role="group" aria-label="Choose your answer">
              {q.choices.map((c, i) => {
                const isC = answered && i === q.answerIndex; const isW = answered && i === pick && !ok
                return (
                  <button key={i} className={'choice' + (isC ? ' correct' : '') + (isW ? ' wrong' : '')} onClick={() => choose(i)} disabled={answered && !isC && !isW} aria-disabled={answered}>
                    <span className="key">{'ABCD'[i]}</span><span className="grow"><Rich t={c} /></span>
                    {isC && <span className="tag okt"><Icon n="check" s={14} />{pick === i ? '' : 'Correct answer'}</span>}
                    {isW && <span className="tag badt"><Icon n="x" s={14} />Your answer</span>}
                  </button>
                )
              })}
            </div>
            {!answered && <div className="hint muted sm">Pick an answer (keys 1–4).</div>}
          </div>
          {answered && (
            <div className={'tray ' + (ok ? 'ok' : 'bad')} role="status" aria-live="polite">
              <div className="grow">
                <div className="tray-h"><Icon n={ok ? 'check' : 'x'} s={18} />{ok ? 'Correct · +10 XP' : 'Not quite'}</div>
                <p><Rich t={q.explanation} /></p>
                {lesson && <div className="sm tray-l">Lesson: {lesson.title}{lesson.lengthSec ? ` (${mmss(lesson.lengthSec)})` : ''} · <Ext href={lessonUrl(lesson.id)}>Rewatch<Icon n="ext" s={12} /></Ext></div>}
                {!ok && <div className="sm tray-st"><Icon n="check" s={14} />Added to your review queue</div>}
              </div>
              <div className="tray-a">
                <button className="btn p" onClick={next} autoFocus>{idx < qs.length - 1 ? 'Continue' : 'See results'}</button>
              </div>
            </div>
          )}
        </section>
        <aside className="col side-col">
          <section className="panel">
            <h2 className="h2">This review</h2>
            <div className="muted sm">{topic} · {plural(qs.length, 'question')}</div>
            <ol className="qlist">
              {qs.map((qq, i) => { const p = picks[i]; const st = p === null || p === undefined ? 'na' : p === qq.answerIndex ? 'ok' : 'bad'; return (
                <li key={qq.id}><span className={'qdot ' + st}>{st === 'ok' ? <Icon n="check" s={12} /> : st === 'bad' ? <Icon n="x" s={12} /> : i + 1}</span>Q{i + 1}{st === 'ok' ? ' · Correct' : st === 'bad' ? ' · Missed · in review queue' : ''}<span className="grow" />{st === 'na' && <span className="muted sm">Not answered</span>}</li>) })}
            </ol>
          </section>
          <section className="panel"><div className="row gap8"><Icon n="zap" className="pri" /><h2 className="h2">+{xp} XP so far</h2></div><div className="muted sm">10 XP per correct answer. Missed questions go to your review queue.</div></section>
          <p className="muted sm">Questions are written by the hub from lesson titles. Nothing is copied from the course.</p>
        </aside>
      </div>
    </div>
  )
}
