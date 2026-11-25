import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Icon, modIcon } from './icons'
import { S, useStore, setTheme, totals, streak, totalXp, queue, exportJson, ago, backupDue, sessionMinutes, stopSession } from './store'
import { itemById } from './data'

// ---------- router ----------
const sub = (l: () => void) => { window.addEventListener('hashchange', l); return () => window.removeEventListener('hashchange', l) }
export function useRoute(): string[] {
  const h = useSyncExternalStore(sub, () => location.hash)
  return h.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean)
}
export const go = (p: string) => { location.hash = '#/' + p.replace(/^\//, '') }

// ---------- toast ----------
let toastMsg = ''; let toastV = 0; const tl = new Set<() => void>()
export function toast(m: string) { toastMsg = m; toastV++; tl.forEach((l) => l()); const v = toastV; setTimeout(() => { if (v === toastV) { toastMsg = ''; toastV++; tl.forEach((l) => l()) } }, 2600) }
function Toast() {
  useSyncExternalStore((l) => { tl.add(l); return () => tl.delete(l) }, () => toastV)
  return <div className={'toast' + (toastMsg ? ' on' : '')} role="status" aria-live="polite">{toastMsg}</div>
}

// ---------- rich text: `code` spans ----------
export function Rich({ t }: { t: string }) {
  const parts = t.split(/(`[^`]+`)/g)
  return <>{parts.map((p, i) => (p.startsWith('`') && p.endsWith('`') && p.length > 2 ? <code key={i}>{p.slice(1, -1)}</code> : <span key={i}>{p}</span>))}</>
}

export function Ext({ href, children, className, onClick, label }: { href: string; children: ReactNode; className?: string; onClick?: () => void; label?: string }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className} onClick={onClick} aria-label={label}>{children}</a>
}

export function Tile({ id, size = 64, state }: { id: string; size?: number; state?: string }) {
  return <div className={'tile ' + (state || '')} style={{ width: size, height: size }} aria-hidden="true"><Icon n={modIcon(id)} s={Math.round(size * 0.42)} /></div>
}

export function Bar({ pct, tone, label }: { pct: number; tone?: 'g' | 'b' | 'w'; label: string }) {
  return <div className={'bar ' + (tone || '')} role="progressbar" aria-label={label} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: Math.max(0, Math.min(100, pct)) + '%' }} /></div>
}

export function Dialog({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label={title}>
        <div className="row between"><h2 className="h2">{title}</h2><button className="btn icon ghost" onClick={onClose} aria-label="Close"><Icon n="x" /></button></div>
        {children}
      </div>
    </div>
  )
}

export type MoreItem = { label: string; icon: string; onSelect: () => void }
export function MoreMenu({ items, label }: { items: MoreItem[]; label: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent | TouchEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); ref.current?.querySelector<HTMLButtonElement>('.more-btn')?.focus() } }
    document.addEventListener('mousedown', off); document.addEventListener('touchstart', off); window.addEventListener('keydown', k)
    ref.current?.querySelector<HTMLButtonElement>('[role=menuitem]')?.focus()
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('touchstart', off); window.removeEventListener('keydown', k) }
  }, [open])
  return (
    <div className="more" ref={ref}>
      <button className="btn sm icon more-btn" aria-haspopup="menu" aria-expanded={open} aria-label={label} title="More" onClick={() => setOpen((o) => !o)}><Icon n="more" /></button>
      {open && <div className="menu" role="menu" aria-label={label}>
        {items.map((it) => <button key={it.label} role="menuitem" className="menu-item" onClick={() => { setOpen(false); it.onSelect() }}><Icon n={it.icon} s={16} />{it.label}</button>)}
      </div>}
    </div>
  )
}

export function ThemeToggle() {
  useStore()
  const dark = S.theme === 'dark'
  return (
    <button className="btn icon theme-toggle" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} title={dark ? 'Light theme' : 'Dark theme'}>
      <Icon n={dark ? 'sun' : 'moon'} />
    </button>
  )
}

function SessionChip() {
  useStore()
  const [, tick] = useState(0)
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 15000); return () => clearInterval(t) }, [])
  const a = S.settings.activeSession
  if (!a) return null
  const it = itemById.get(a.itemId)
  return (
    <span className="chip session" title={it ? 'Timing: ' + it.title : ''}>
      <Icon n="timer" /> <span className="hide-sm nowrap">{sessionMinutes()} min</span>
      <button className="linkbtn sess-t" onClick={() => go('module/' + it?.sectionId + '?item=' + a.itemId)} title={it ? it.title : ''} aria-label={it ? it.title + ' (go to the lesson being timed)' : 'Go to the lesson being timed'}>{it ? it.title : ''}</button>
      <button className="linkbtn stop" onClick={() => { stopSession(true); toast('Session saved') }} aria-label="Stop the timer and save the minutes">Stop</button>
    </span>
  )
}

export function TopBar({ title, sub, crumbs, chips = true, lean }: { title: ReactNode; sub?: ReactNode; crumbs?: ReactNode; chips?: boolean; lean?: boolean }) {
  useStore()
  const t = totals(); const st = streak()
  return (
    <header className={'top' + (crumbs ? ' top-detail' : '')}>
      <div className={'top-l' + (crumbs ? ' detail' : '')}>
        {crumbs && <div className="crumbs">{crumbs}</div>}
        <h1>{title}</h1>
        {sub && <span className="sub">{sub}</span>}
      </div>
      <div className="top-r">
        <SessionChip />
        {chips && <span className="chip hide-sm" title="Progress">{t.pct}% · {t.done + t.skipped}/{t.n}</span>}
        {chips && !lean && <span className="chip fire" title="Study streak"><Icon n="flame" />{st.n}-day streak</span>}
        {chips && !lean && <span className="chip xp hide-xs" title="Total XP"><Icon n="zap" />{totalXp().toLocaleString()} XP</span>}
        <ThemeToggle />
      </div>
    </header>
  )
}

const NAV: [string, string, string][] = [['', 'home', 'Home'], ['path', 'map', 'Path'], ['today', 'cal', "Today's plan"], ['review', 'layers', 'Review'], ['quizzes', 'quiz', 'Quizzes'], ['labs', 'flask', 'Labs'], ['stats', 'stats', 'Stats']]

function Side({ onNav }: { onNav?: () => void }) {
  useStore()
  const r = useRoute()
  const cur = r[0] || ''
  const active = (k: string) => k === cur || (k === 'path' && cur === 'module') || (k === 'quizzes' && cur === 'quiz')
  const due = queue().length
  return (
    <nav className="side" aria-label="Main">
      <a className="brand" href="#/" onClick={onNav}><span className="logo">TW</span><span><b>DevOps Hub</b><span>Saved in your browser</span></span></a>
      {NAV.map(([k, ic, label]) => (
        <a key={k} href={'#/' + k} className={'nav' + (active(k) ? ' on' : '')} aria-current={active(k) ? 'page' : undefined} onClick={onNav}>
          <Icon n={ic} />{label}{k === 'review' && due > 0 && <span className="cnt" aria-label={due + ' cards due'}>{due}</span>}
        </a>
      ))}
      <a href="#/settings" className={'nav' + (cur === 'settings' ? ' on' : '')} aria-current={cur === 'settings' ? 'page' : undefined} onClick={onNav}><Icon n="settings" />Backup &amp; settings</a>
      <div className="foot">
        <button className="nav foot-btn" onClick={() => { exportJson(); toast('Backup downloaded') }}><Icon n="download" />Export progress</button>
        <div className={'foot-note' + (backupDue() ? ' warn' : '')}>Last backup {ago(S.settings.lastBackup)}</div>
      </div>
    </nav>
  )
}

export function Shell({ children, bare }: { children: ReactNode; bare?: boolean }) {
  const [open, setOpen] = useState(false)
  const r = useRoute()
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [r.join('/')])
  useStore()
  return (
    <div className={'app' + (bare ? ' bare' : '')}>
      <a href="#main" className="skip">Skip to content</a>
      <div className="mbar">
        <button className="btn icon ghost" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}><Icon n="menu" s={20} /></button>
        <a className="brand sm" href="#/"><span className="logo">TW</span><b>DevOps Hub</b></a>
        <ThemeToggle />
      </div>
      <div className={'side-wrap' + (open ? ' open' : '')}>
        <Side onNav={() => setOpen(false)} />
        {open && <button className="scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
      </div>
      <main id="main" className="main" tabIndex={-1}>
        {backupDue() && <div className="banner" role="note"><Icon n="download" />It's been over a week since your last backup.<button className="btn sm" onClick={() => { exportJson(); toast('Backup downloaded') }}>Export now</button></div>}
        {children}
      </main>
      <Toast />
    </div>
  )
}

export async function copyText(t: string) {
  try { await navigator.clipboard.writeText(t); return true } catch {
    const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select()
    let ok = false; try { ok = document.execCommand('copy') } catch { ok = false } ta.remove(); return ok
  }
}
export const query = () => new URLSearchParams(location.hash.split('?')[1] || '')
