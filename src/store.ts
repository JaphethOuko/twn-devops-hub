import { useSyncExternalStore } from 'react'
import { createEmptyCard, fsrs, Rating, type Card, type Grade } from 'ts-fsrs'
import { db, TABLES, type ProgressRow, type SessionRow, type SrsRow, type ReviewRow, type XpRow, type QuizRunRow, type LabRow, type DayRow } from './db'
import { ORDER, MODULES, itemById, sectionById, cardsByModule, cardById, qById, COURSE_URL, TEACHABLE_HOST, pacePhase, type Item, type Section } from './data'

export const THEME_KEY = 'twn-hub-theme'
export type Settings = {
  hoursPerWeek: number
  lastBackup: number | null
  lectureMap: Record<string, string>
  activeSession: { itemId: string; start: number } | null
  newPerDay: number
  createdAt: number
}
const DEFAULT_SETTINGS = (): Settings => ({ hoursPerWeek: 8, lastBackup: null, lectureMap: {}, activeSession: null, newPerDay: 10, createdAt: Date.now() })

export type State = {
  ready: boolean
  progress: Record<string, ProgressRow>
  sessions: SessionRow[]
  srs: Record<string, SrsRow>
  reviews: ReviewRow[]
  xp: Record<string, XpRow>
  quizRuns: QuizRunRow[]
  labs: Record<string, LabRow>
  days: Record<string, DayRow>
  settings: Settings
  theme: 'light' | 'dark'
}
export const S: State = { ready: false, progress: {}, sessions: [], srs: {}, reviews: [], xp: {}, quizRuns: [], labs: {}, days: {}, settings: DEFAULT_SETTINGS(), theme: 'light' }

let version = 0
const listeners = new Set<() => void>()
export function emit() { version++; listeners.forEach((l) => l()) }
export function useStore() {
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => version)
  return S
}

const F = fsrs({ enable_fuzz: false })
const reviveCard = (c: any): Card => ({ ...c, due: new Date(c.due), last_review: c.last_review ? new Date(c.last_review) : undefined })

// ---------- dates ----------
export const dayKey = (t: number | Date = Date.now()) => {
  const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export function weekStart(t: number | Date = Date.now()) {
  const d = new Date(t); d.setHours(0, 0, 0, 0); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return d
}
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }

// ---------- load ----------
export async function initStore() {
  const [progress, sessions, cards, reviews, settings, xp, quizRuns, labs, days] = await Promise.all([
    db.progress.toArray(), db.sessions.toArray(), db.cards.toArray(), db.reviews.toArray(), db.settings.toArray(), db.xp.toArray(), db.quizRuns.toArray(), db.labs.toArray(), db.days.toArray(),
  ])
  S.progress = Object.fromEntries(progress.map((r) => [r.itemId, r]))
  S.sessions = sessions
  S.srs = Object.fromEntries(cards.map((r) => [r.key, { ...r, fsrs: reviveCard(r.fsrs) }]))
  S.reviews = reviews
  S.xp = Object.fromEntries(xp.map((r) => [r.key, r]))
  S.quizRuns = quizRuns
  S.labs = Object.fromEntries(labs.map((r) => [r.moduleId, r]))
  S.days = Object.fromEntries(days.map((r) => [r.date, r]))
  const st = DEFAULT_SETTINGS()
  const sm = Object.fromEntries(settings.map((r) => [r.key, r.value]))
  S.settings = { ...st, ...sm }
  if (!sm.createdAt) await db.settings.put({ key: 'createdAt', value: st.createdAt })
  S.theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
  S.ready = true
  emit()
}

export async function setSetting<K extends keyof Settings>(k: K, v: Settings[K]) {
  S.settings = { ...S.settings, [k]: v }
  emit()
  await db.settings.put({ key: k, value: v })
}

export function setTheme(t: 'light' | 'dark') {
  S.theme = t
  const root = document.documentElement
  root.classList.add('theme-switching')
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')))
  document.documentElement.dataset.theme = t
  document.documentElement.style.colorScheme = t
  try { localStorage.setItem(THEME_KEY, t) } catch { /* private mode */ }
  db.settings.put({ key: 'theme', value: t })
  emit()
}

// ---------- links ----------
export function lessonUrl(itemId: string) {
  const u = S.settings.lectureMap[itemId]
  if (u && safeTeachable(u)) return u
  return COURSE_URL
}
export const isMapped = (itemId: string) => !!S.settings.lectureMap[itemId]
export function safeTeachable(u: string) {
  try { const x = new URL(u); return x.protocol === 'https:' && x.hostname === TEACHABLE_HOST } catch { return false }
}

// ---------- xp ----------
async function addXp(key: string, amount: number, reason: string) {
  if (S.xp[key]) return
  const row = { key, at: Date.now(), amount, reason }
  S.xp = { ...S.xp, [key]: row }
  await db.xp.put(row)
}
async function removeXp(key: string) {
  if (!S.xp[key]) return
  const { [key]: _, ...rest } = S.xp; S.xp = rest
  await db.xp.delete(key)
}
export const itemXp = (it: Item) => 10 + Math.floor((it.lengthSec || 0) / 60)
export const totalXp = () => Object.values(S.xp).reduce((a, r) => a + r.amount, 0)
export function xpBetween(a: number, b: number) { let s = 0; for (const r of Object.values(S.xp)) if (r.at >= a && r.at < b) s += r.amount; return s }

// ---------- progress ----------
export const stateOf = (id: string): 'todo' | 'done' | 'skipped' | 'review' => S.progress[id]?.state || 'todo'
export async function setItemState(id: string, state: 'done' | 'skipped' | 'review' | 'todo', minutes?: number | null) {
  const it = itemById.get(id)!
  if (state === 'todo') {
    const { [id]: _, ...rest } = S.progress; S.progress = rest
    emit()
    await db.progress.delete(id)
  } else {
    const row: ProgressRow = { itemId: id, state, at: Date.now(), minutes: minutes ?? S.progress[id]?.minutes ?? null }
    S.progress = { ...S.progress, [id]: row }
    emit()
    await db.progress.put(row)
  }
  if (state === 'done') await addXp('item:' + id, itemXp(it), 'Finished ' + it.title)
  else await removeXp('item:' + id)
  emit()
}

export function nextUp(): Item | null {
  for (const it of ORDER) { const s = stateOf(it.id); if (s === 'todo' || s === 'review') return it }
  return null
}
export function currentModule(): Section {
  const n = nextUp()
  if (!n) return MODULES[MODULES.length - 1]
  const sec = sectionById.get(n.sectionId)!
  if (sec.type === 'module') return sec
  const after = MODULES.find((m) => m.order > sec.order)
  return after || MODULES[MODULES.length - 1]
}
export function secStats(sec: Section) {
  let done = 0, review = 0, skipped = 0, sec_ = 0, doneSec = 0
  for (const id of sec.itemIds) {
    const s = stateOf(id); const it = itemById.get(id)!
    sec_ += it.lengthSec || 0
    if (s === 'done') { done++; doneSec += it.lengthSec || 0 }
    if (s === 'review') review++
    if (s === 'skipped') { skipped++; doneSec += it.lengthSec || 0 }
  }
  const n = sec.itemIds.length
  return { n, done, review, skipped, left: n - done - skipped, pct: n ? Math.round((100 * (done + skipped)) / n) : 0, sec: sec_, doneSec, minPct: sec_ ? Math.round((100 * doneSec) / sec_) : 0 }
}
export function totals() {
  let done = 0, review = 0, skipped = 0, remSec = 0
  for (const it of ORDER) {
    const s = stateOf(it.id)
    if (s === 'done') done++
    else if (s === 'skipped') skipped++
    else { if (s === 'review') review++; remSec += it.lengthSec || 0 }
  }
  const n = ORDER.length
  return { n, done, review, skipped, left: n - done - skipped - review, pct: Math.round((100 * (done + skipped)) / n), remSec }
}
export function phaseStats() {
  const out: Record<number, { n: number; done: number; sec: number; doneSec: number }> = { 1: { n: 0, done: 0, sec: 0, doneSec: 0 }, 2: { n: 0, done: 0, sec: 0, doneSec: 0 }, 3: { n: 0, done: 0, sec: 0, doneSec: 0 }, 4: { n: 0, done: 0, sec: 0, doneSec: 0 } }
  for (const it of ORDER) {
    const p = pacePhase(sectionById.get(it.sectionId)!.phase); const s = stateOf(it.id)
    out[p].n++; out[p].sec += it.lengthSec || 0
    if (s === 'done' || s === 'skipped') { out[p].done++; out[p].doneSec += it.lengthSec || 0 }
  }
  return out
}

// ---------- sessions (time vs video length) ----------
export async function startSession(itemId: string) {
  const a = S.settings.activeSession
  if (a && a.itemId === itemId) return
  if (a) await stopSession(true)
  await setSetting('activeSession', { itemId, start: Date.now() })
}
export const sessionMinutes = () => { const a = S.settings.activeSession; return a ? Math.max(1, Math.round((Date.now() - a.start) / 60000)) : 0 }
export async function stopSession(save: boolean, minutes?: number) {
  const a = S.settings.activeSession
  if (!a) return
  if (save) {
    const m = minutes ?? sessionMinutes()
    if (m > 0) { const row: SessionRow = { itemId: a.itemId, start: a.start, end: Date.now(), minutes: m }; row.id = await db.sessions.add(row); S.sessions = [...S.sessions, row] }
  }
  await setSetting('activeSession', null)
}
export async function logMinutes(itemId: string, minutes: number) {
  if (!(minutes > 0)) return
  const now = Date.now()
  const row: SessionRow = { itemId, start: now - minutes * 60000, end: now, minutes }
  row.id = await db.sessions.add(row); S.sessions = [...S.sessions, row]; emit()
}
/** JJ's real time-vs-video ratio once there are 3+ logged sessions on timed items; otherwise the planning default 2.0×. */
export function paceRatio(): { ratio: number; measured: boolean } {
  const per = new Map<string, number>()
  for (const s of S.sessions) per.set(s.itemId, (per.get(s.itemId) || 0) + s.minutes)
  let watch = 0, len = 0, k = 0
  for (const [id, m] of per) { const it = itemById.get(id); if (it?.lengthSec) { watch += m * 60; len += it.lengthSec; k++ } }
  if (k >= 3 && len > 0) return { ratio: Math.min(6, Math.max(0.5, watch / len)), measured: true }
  return { ratio: 2, measured: false }
}
export function itemRatio(itemId: string) {
  const it = itemById.get(itemId); if (!it?.lengthSec) return null
  const m = S.sessions.filter((s) => s.itemId === itemId).reduce((a, s) => a + s.minutes, 0)
  return m ? (m * 60) / it.lengthSec : null
}
export function pacing(hours: number) {
  const { ratio, measured } = paceRatio()
  const rem = totals().remSec
  const needSec = rem * ratio
  const weeks = needSec / (hours * 3600)
  const fin = new Date(Date.now() + weeks * 7 * 86400000)
  return { ratio, measured, rem, weeks, fin }
}

// ---------- streak ----------
export function activeDays(): Set<string> {
  const set = new Set<string>()
  for (const p of Object.values(S.progress)) if (p.state === 'done') set.add(dayKey(p.at))
  for (const d of Object.values(S.days)) if (d.queueDone) set.add(d.date)
  const mins = new Map<string, number>()
  for (const s of S.sessions) { const k = dayKey(s.end); mins.set(k, (mins.get(k) || 0) + s.minutes) }
  for (const [k, m] of mins) if (m >= 15) set.add(k)
  return set
}
/** Streak with 1 freeze per Mon–Sun week. Returns streak length, the freeze days used, and whether this week's freeze is still free. */
export function streak() {
  const act = activeDays()
  const freezes = new Set<string>()
  const usedWeek = new Set<string>()
  let n = 0
  let d = new Date(); d.setHours(12, 0, 0, 0)
  if (!act.has(dayKey(d))) d = addDays(d, -1) // today not done yet doesn't break it
  const pending: string[] = []
  for (let i = 0; i < 800; i++) {
    const k = dayKey(d)
    if (act.has(k)) { n++; pending.forEach((p) => freezes.add(p)); pending.length = 0 }
    else {
      const wk = dayKey(weekStart(d))
      if (!usedWeek.has(wk)) { usedWeek.add(wk); pending.push(k) }
      else break
    }
    d = addDays(d, -1)
  }
  // a freeze only counts if an active day sits before it (pending ones at the far end are dropped)
  const thisWeek = dayKey(weekStart())
  const freezeLeft = ![...freezes].some((f) => dayKey(weekStart(new Date(f + 'T12:00:00'))) === thisWeek)
  return { n, freezes, freezeLeft, active: act }
}

// ---------- review queue (FSRS) ----------
export type QueueCard = { key: string; ref: string; kind: 'card' | 'quiz'; moduleId: string; isNew: boolean; front: string; back: string; lessonItemId?: string; fsrs: Card }
function eligibleModules(): Set<string> {
  const set = new Set<string>([currentModule().id])
  for (const p of Object.values(S.progress)) if (p.state === 'done') { const sec = sectionById.get(itemById.get(p.itemId)!.sectionId)!; if (sec.type === 'module') set.add(sec.id) }
  return set
}
export const reviewsToday = () => { const t = dayKey(); return S.reviews.filter((r) => dayKey(r.at) === t) }
export function queue(now = new Date()): QueueCard[] {
  const out: QueueCard[] = []
  for (const r of Object.values(S.srs)) {
    if (r.fsrs.due > now) continue
    const qc = toQueue(r.key, r.kind, r.ref, r.moduleId, r.fsrs, false)
    if (qc) out.push(qc)
  }
  const today = dayKey()
  const introducedToday = Object.values(S.srs).filter((r) => r.kind === 'card' && dayKey(r.addedAt) === today).length
  let room = Math.max(0, S.settings.newPerDay - introducedToday)
  if (room > 0) {
    const elig = eligibleModules()
    for (const m of MODULES) {
      if (!elig.has(m.id)) continue
      for (const c of cardsByModule.get(m.id) || []) {
        if (room <= 0) break
        const key = 'c:' + c.id
        if (S.srs[key]) continue
        const qc = toQueue(key, 'card', c.id, m.id, createEmptyCard(now), true)
        if (qc) { out.push(qc); room-- }
      }
    }
  }
  const mo = new Map(MODULES.map((m, i) => [m.id, i]))
  out.sort((a, b) => (mo.get(a.moduleId)! - mo.get(b.moduleId)!) || (+a.isNew - +b.isNew) || a.key.localeCompare(b.key))
  return out
}
function toQueue(key: string, kind: 'card' | 'quiz', ref: string, moduleId: string, card: Card, isNew: boolean): QueueCard | null {
  if (kind === 'card') {
    const c = cardById.get(ref); if (!c) return null
    return { key, ref, kind, moduleId, isNew, front: c.front, back: c.back, lessonItemId: c.lessonItemId, fsrs: card }
  }
  const q = qById.get(ref); if (!q) return null
  return { key, ref, kind, moduleId, isNew, front: q.question, back: `${q.choices[q.answerIndex]}\n\n${q.explanation}`, lessonItemId: q.lessonItemId, fsrs: card }
}
export function previewIntervals(card: Card, now = new Date()) {
  const p = F.repeat(card, now)
  return ([Rating.Again, Rating.Hard, Rating.Good, Rating.Easy] as Grade[]).map((g) => (p as any)[g].card.due.getTime() - now.getTime())
}
export function fmtInterval(ms: number) {
  const m = Math.round(ms / 60000)
  if (m < 60) return `in ${Math.max(1, m)} min`
  const h = Math.round(m / 60); if (h < 24) return `in ${h} h`
  const d = Math.round(h / 24); if (d < 31) return `in ${d} ${d === 1 ? 'day' : 'days'}`
  const mo = Math.round(d / 30); return `in ${mo} mo`
}
export async function rateCard(qc: QueueCard, grade: Grade, answer: string) {
  const now = new Date()
  const res = F.next(qc.fsrs, now, grade)
  const prev = S.srs[qc.key]
  const row: SrsRow = { key: qc.key, ref: qc.ref, kind: qc.kind, moduleId: qc.moduleId, fsrs: res.card, addedAt: prev?.addedAt ?? Date.now() }
  S.srs = { ...S.srs, [qc.key]: row }
  await db.cards.put({ ...row, fsrs: { ...res.card } })
  const rv: ReviewRow = { key: qc.key, rating: grade, at: Date.now(), answer: answer.slice(0, 2000), moduleId: qc.moduleId }
  rv.id = await db.reviews.add(rv); S.reviews = [...S.reviews, rv]
  await addXp('card:' + rv.id, 2, 'Review card')
  if (queue().length === 0) { const d = { date: dayKey(), queueDone: true }; S.days = { ...S.days, [d.date]: d }; await db.days.put(d) }
  emit()
}
export async function addQuizMiss(qid: string, moduleId: string) {
  const key = 'q:' + qid
  const card = createEmptyCard(new Date())
  const row: SrsRow = { key, ref: qid, kind: 'quiz', moduleId, fsrs: card, addedAt: Date.now() }
  S.srs = { ...S.srs, [key]: row }
  await db.cards.put(row)
  emit()
}
export const inReview = (qid: string) => !!S.srs['q:' + qid] && S.srs['q:' + qid].fsrs.due <= new Date()

// ---------- quiz ----------
export async function quizCorrect(qid: string) { await addXp(`quiz:${qid}:${dayKey()}`, 10, 'Quiz answer'); emit() }
export async function saveQuizRun(run: QuizRunRow) { run.id = await db.quizRuns.add(run); S.quizRuns = [...S.quizRuns, run]; emit() }

// ---------- labs ----------
export async function setLabDone(moduleId: string, done: boolean) {
  if (done) { const r = { moduleId, at: Date.now() }; S.labs = { ...S.labs, [moduleId]: r }; emit(); await db.labs.put(r); await addXp('lab:' + moduleId, 25, 'KodeKloud lab') }
  else { const { [moduleId]: _, ...rest } = S.labs; S.labs = rest; emit(); await db.labs.delete(moduleId); await removeXp('lab:' + moduleId) }
  emit()
}

// ---------- backup ----------
export async function exportJson() {
  const data: Record<string, any> = {}
  for (const t of TABLES) data[t] = await (db as any)[t].toArray()
  const now = Date.now()
  const out = { app: 'twn-devops-hub', schema: 1, exportedAt: new Date(now).toISOString(), theme: S.theme, tables: data }
  const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `devops-hub-backup-${dayKey(now)}.json`
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  await setSetting('lastBackup', now)
}
export async function importJson(text: string) {
  const d = JSON.parse(text)
  if (d?.app !== 'twn-devops-hub' || d?.schema !== 1 || typeof d.tables !== 'object') throw new Error('This file is not a DevOps Hub backup (schema 1).')
  await db.transaction('rw', TABLES.map((t) => (db as any)[t]), async () => {
    for (const t of TABLES) { await (db as any)[t].clear(); const rows = d.tables[t]; if (Array.isArray(rows) && rows.length) await (db as any)[t].bulkPut(rows) }
  })
  const theme = d.theme === 'dark' ? 'dark' : 'light'
  setTheme(theme)
  await initStore()
}
export async function resetAll() {
  await db.transaction('rw', TABLES.map((t) => (db as any)[t]), async () => { for (const t of TABLES) await (db as any)[t].clear() })
  try { localStorage.removeItem(THEME_KEY) } catch { /* ignore */ }
  setTheme('light')
  await initStore()
}
export function backupDue() {
  const last = S.settings.lastBackup
  const anyProgress = Object.keys(S.progress).length + S.reviews.length + Object.keys(S.labs).length > 0
  if (!anyProgress) return false
  const ref = last ?? S.settings.createdAt
  return Date.now() - ref > 7 * 86400000
}
export function ago(t: number | null) {
  if (!t) return 'never'
  const d = Math.floor((Date.now() - t) / 86400000)
  if (d <= 0) { const h = Math.floor((Date.now() - t) / 3600000); return h <= 0 ? 'just now' : `${h} h ago` }
  return d === 1 ? 'yesterday' : `${d} days ago`
}

// ---------- lecture map import ----------
const norm = (t: string) => t.toLowerCase().replace(/\(\d+:\d+(?::\d+)?\)/g, '').replace(/start\s*$/i, '').replace(/[^a-z0-9]+/g, ' ').trim()
export function matchLectures(rows: { section?: string; title: string; href: string }[]) {
  const ok = rows.filter((r) => r && typeof r.href === 'string' && safeTeachable(r.href) && /\/lectures\/\d+/.test(r.href))
  const map: Record<string, string> = {}
  const used = new Set<number>()
  // 1) section + order
  const bySec = new Map<string, number[]>()
  ok.forEach((r, i) => { const k = norm(r.section || ''); if (!k) return; if (!bySec.has(k)) bySec.set(k, []); bySec.get(k)!.push(i) })
  for (const sec of sectionById.values()) {
    const idx = bySec.get(norm(sec.title))
    if (idx && idx.length === sec.itemIds.length) sec.itemIds.forEach((id, j) => { map[id] = ok[idx[j]].href.split('?')[0]; used.add(idx[j]) })
  }
  // 2) title fallback
  for (const it of ORDER) {
    if (map[it.id]) continue
    const n = norm(it.title)
    const i = ok.findIndex((r, k) => !used.has(k) && norm(r.title) === n)
    if (i >= 0) { map[it.id] = ok[i].href.split('?')[0]; used.add(i) }
  }
  return { map, valid: ok.length, matched: Object.keys(map).length }
}
