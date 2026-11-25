import { useRef, useState } from 'react'
import { TopBar, Dialog, toast, copyText } from '../ui'
import { Icon } from '../icons'
import { S, useStore, setTheme, exportJson, importJson, resetAll, ago, setSetting, matchLectures, safeTeachable } from '../store'
import { ORDER, sectionById, C } from '../data'

const SNIPPET = `(()=>{const o=[];document.querySelectorAll('a[href*="/lectures/"]').forEach(a=>{const s=a.closest('.course-section,[class*="section"]');const h=s&&s.querySelector('.section-title,[class*="section-title"],h2,h3');const n=a.querySelector('.lecture-name')||a;o.push({section:h?h.textContent.trim().replace(/\\s+/g,' '):'',title:n.textContent.trim().replace(/\\s+/g,' '),href:a.href.split('?')[0]})});copy(JSON.stringify(o));console.log(o.length+' lecture links copied (titles + links only)')})()`

export function SettingsPage() {
  useStore()
  const file = useRef<HTMLInputElement>(null)
  const mapFile = useRef<HTMLInputElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [resetText, setResetText] = useState('')
  const [showFix, setShowFix] = useState(false)
  const mapped = Object.keys(S.settings.lectureMap).length
  const unmapped = ORDER.filter((it) => !S.settings.lectureMap[it.id])

  const doImport = async (f: File) => {
    try { await importJson(await f.text()); toast('Backup restored') } catch (e: any) { toast(e?.message || 'Import failed') }
  }
  const doMap = async (f: File) => {
    try {
      const rows = JSON.parse(await f.text())
      const arr = Array.isArray(rows) ? rows : rows.lectures
      if (!Array.isArray(arr)) throw new Error('Expected a list of { section, title, href }')
      const r = matchLectures(arr)
      await setSetting('lectureMap', r.map)
      toast(`${r.matched} of ${C.totals.items} lessons linked`)
    } catch (e: any) { toast(e?.message || 'Could not read that file') }
  }
  return (
    <>
      <TopBar title="Backup & settings" chips={false} />
      <div className="grid-2">
        <div className="col">
          <section className="panel stack" aria-labelledby="th-h">
            <h2 id="th-h" className="h2">Theme</h2>
            <div className="seg" role="group" aria-label="Theme">
              <button className={'btn' + (S.theme === 'light' ? ' p' : '')} aria-pressed={S.theme === 'light'} onClick={() => setTheme('light')}><Icon n="sun" />Light</button>
              <button className={'btn' + (S.theme === 'dark' ? ' p' : '')} aria-pressed={S.theme === 'dark'} onClick={() => setTheme('dark')}><Icon n="moon" />Dark</button>
            </div>
            <p className="muted sm">Saved on this device and included in backups. The moon/sun button at the top of every screen switches it too.</p>
          </section>
          <section className="panel stack" aria-labelledby="bk-h">
            <h2 id="bk-h" className="h2">Backup</h2>
            <p className="muted">Your progress lives only in this browser (IndexedDB). Export a JSON backup now and then; import it to restore everything, including your theme.</p>
            <div className="row gap8 wrap">
              <button className="btn p" onClick={() => { exportJson(); toast('Backup downloaded') }}><Icon n="download" />Export progress</button>
              <button className="btn" onClick={() => file.current?.click()}><Icon n="upload" />Import backup</button>
              <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) doImport(f); e.target.value = '' }} aria-label="Choose a backup file" />
            </div>
            <p className="muted sm">Last backup: {ago(S.settings.lastBackup)}. You'll get a reminder after 7 days without one.</p>
          </section>
          <section className="panel stack" aria-labelledby="ln-h">
            <h2 id="ln-h" className="h2">Lesson links</h2>
            <p className="muted">{mapped ? `${mapped} of ${C.totals.items} lessons open straight to their Teachable page.` : 'Lessons open the Teachable course page for now; use Copy title to find each one in the sidebar.'} To link every lesson: while signed in to Teachable on your own computer, open the course curriculum page, paste this snippet into the browser console, save the copied text as a .json file, and import it here. It copies only lesson titles and links.</p>
            <div className="row gap8 wrap">
              <button className="btn" onClick={async () => toast((await copyText(SNIPPET)) ? 'Snippet copied' : 'Copy failed')}><Icon n="copy" />Copy snippet</button>
              <button className="btn" onClick={() => mapFile.current?.click()}><Icon n="upload" />Import lesson links</button>
              <input ref={mapFile} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) doMap(f); e.target.value = '' }} aria-label="Choose a lesson-links file" />
              {mapped > 0 && <button className="btn" onClick={() => setShowFix(!showFix)} aria-expanded={showFix}><Icon n="link" />Fix links ({unmapped.length})</button>}
            </div>
            {showFix && <ul className="fix">
              {unmapped.length === 0 && <li className="muted">Every lesson is linked.</li>}
              {unmapped.slice(0, 80).map((it) => <li key={it.id}><span className="sm"><b>{it.title}</b> <span className="muted">· {sectionById.get(it.sectionId)!.title}</span></span>
                <input className="inp" placeholder="https://techworld-with-nana.teachable.com/…/lectures/…" aria-label={'Teachable link for ' + it.title} onBlur={(e) => { const v = e.target.value.trim(); if (!v) return; if (!safeTeachable(v)) { toast('Only techworld-with-nana.teachable.com links'); return } setSetting('lectureMap', { ...S.settings.lectureMap, [it.id]: v }) }} /></li>)}
            </ul>}
          </section>
        </div>
        <div className="col">
          <section className="panel stack" aria-labelledby="pv-h">
            <h2 id="pv-h" className="h2">Privacy</h2>
            <ul className="kv">
              <li><span>Progress, XP, cards</span><b>This browser only</b></li>
              <li><span>Links out</span><b>Teachable and KodeKloud</b></li>
              <li><span>Course content copied</span><b>None (titles + lengths only)</b></li>
            </ul>
          </section>
          <section className="panel stack danger-zone" aria-labelledby="rs-h">
            <h2 id="rs-h" className="h2">Start over</h2>
            <p className="muted">Clears all progress, XP, cards and settings on this device. Export a backup first if you might want it back.</p>
            <div><button className="btn danger" onClick={() => { setResetText(''); setConfirmReset(true) }}><Icon n="x" />Reset all progress</button></div>
          </section>
        </div>
      </div>
      <Dialog open={confirmReset} title="Reset all progress?" onClose={() => setConfirmReset(false)}>
        <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (resetText !== 'RESET') return; await resetAll(); setConfirmReset(false); toast('Everything was reset') }}>
          <p className="muted">This can't be undone. Type RESET to confirm.</p>
          <input className="inp" value={resetText} onChange={(e) => setResetText(e.target.value)} aria-label="Type RESET to confirm" autoFocus />
          <div className="row gap8 end"><button type="button" className="btn" onClick={() => setConfirmReset(false)}>Cancel</button><button className="btn danger" type="submit" disabled={resetText !== 'RESET'}>Reset</button></div>
        </form>
      </Dialog>
    </>
  )
}
