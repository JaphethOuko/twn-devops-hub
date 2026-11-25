export type Kind = 'video' | 'handout' | 'schedule' | 'project' | 'demo' | 'admin'
export type Item = { id: string; sectionId: string; order: number; title: string; lengthSec: number | null; kind: Kind }
export type Section = { id: string; order: number; title: string; type: 'module' | 'marker'; phase: number; itemIds: string[] }
export type Phase = { id: number; title: string }
export type Curriculum = { schema: number; courseUrl: string; totals: { items: number; timed: number; seconds: number }; phases: Phase[]; sections: Section[]; items: Item[] }
export type Question = { id: string; moduleId: string; origin: 'hub'; placeholder?: boolean; reviewNote?: string; topic?: string; question: string; choices: string[]; answerIndex: number; explanation: string; lessonItemId?: string }
export type CardDef = { id: string; moduleId: string; origin: 'hub'; placeholder?: boolean; reviewNote?: string; front: string; back: string; lessonItemId?: string }

export const COURSE_URL = 'https://techworld-with-nana.teachable.com/courses/enrolled/1108792'
export const TEACHABLE_HOST = 'techworld-with-nana.teachable.com'

export let C: Curriculum
export let QUESTIONS: Question[] = []
export let CARDS: CardDef[] = []
export const itemById = new Map<string, Item>()
export const sectionById = new Map<string, Section>()
export const ORDER: Item[] = []
export let MODULES: Section[] = []
export const qByModule = new Map<string, Question[]>()
export const cardsByModule = new Map<string, CardDef[]>()
export const cardById = new Map<string, CardDef>()
export const qById = new Map<string, Question>()

async function j(path: string) {
  const r = await fetch(path, { cache: 'no-cache' })
  if (!r.ok) throw new Error(path + ' ' + r.status)
  return r.json()
}

/** Content files use Atlas's schema (schema_version 1): { items: [{ id, module_id, module_order, module_title, type:'mcq',
 *  question, options:[{id,text,correct}], explanation, related_lesson, origin:'hub', review_note }] } and the same for
 *  flashcards ({ front, back, kind, ... }). Modules match by exact module_title, then by module_order. */
function sectionFor(row: any): Section | undefined {
  const byTitle = MODULES.find((m) => m.title === row.module_title)
  if (byTitle) return byTitle
  if (typeof row.module_order === 'number') return MODULES[row.module_order]
  return undefined
}
function lessonFor(sec: Section, title: string | undefined): string | undefined {
  if (!title) return undefined
  const n = (t: string) => t.trim().toLowerCase()
  const inMod = sec.itemIds.find((id) => n(itemById.get(id)!.title) === n(title))
  if (inMod) return inMod
  return ORDER.find((it) => n(it.title) === n(title))?.id
}

export async function loadData() {
  const [cur, quiz, cards] = await Promise.all([j('data/curriculum.json'), j('data/quizzes.json'), j('data/flashcards.json')])
  C = cur
  for (const s of C.sections) sectionById.set(s.id, s)
  for (const it of C.items) itemById.set(it.id, it)
  for (const s of C.sections) for (const id of s.itemIds) ORDER.push(itemById.get(id)!)
  MODULES = C.sections.filter((s) => s.type === 'module')
  for (const r of quiz.items || []) {
    const sec = sectionFor(r)
    const opts = Array.isArray(r.options) ? r.options : []
    const ai = opts.findIndex((o: any) => o && o.correct === true)
    if (!sec || !r.question || opts.length < 2 || ai < 0) continue
    QUESTIONS.push({ id: String(r.id), moduleId: sec.id, origin: 'hub', placeholder: !!r.placeholder, reviewNote: r.review_note, topic: r.topic, question: r.question,
      choices: opts.map((o: any) => String(o.text)), answerIndex: ai, explanation: r.explanation || '', lessonItemId: lessonFor(sec, r.related_lesson) })
  }
  for (const r of cards.items || []) {
    const sec = sectionFor(r)
    if (!sec || !r.front || !r.back) continue
    CARDS.push({ id: String(r.id), moduleId: sec.id, origin: 'hub', placeholder: !!r.placeholder, reviewNote: r.review_note, front: r.front, back: r.back, lessonItemId: lessonFor(sec, r.related_lesson) })
  }
  for (const q of QUESTIONS) { qById.set(q.id, q); if (!qByModule.has(q.moduleId)) qByModule.set(q.moduleId, []); qByModule.get(q.moduleId)!.push(q) }
  for (const c of CARDS) { cardById.set(c.id, c); if (!cardsByModule.has(c.moduleId)) cardsByModule.set(c.moduleId, []); cardsByModule.get(c.moduleId)!.push(c) }
}

export const shortTitle = (t: string) => t.replace(/^\d+ - /, '')
export const modNo = (s: Section) => (s.id === 'mdb' ? 'Bonus' : s.id.startsWith('m') ? s.id.slice(1) : '')
export function phaseName(p: number) {
  return ['Start', 'Phase 1 · Pre-Requisites', 'Phase 2 · Fundamentals', 'Phase 3 · Core', 'Phase 4 · Advanced', 'Wrap-up'][p] || ''
}
export function phaseLong(p: number) {
  return ['Getting started', 'Phase 1 · DevOps Pre-Requisites', 'Phase 2 · DevOps Fundamentals', 'Phase 3 · DevOps Core', 'Phase 4 · DevOps Advanced', 'Wrap-up'][p] || ''
}
/** Pacing phases fold Start into Phase 1 and Wrap-up into Phase 4 (as in the mockup). */
export const pacePhase = (p: number) => (p === 0 ? 1 : p === 5 ? 4 : p)
export const secOf = (it: Item) => sectionById.get(it.sectionId)!
export function mmss(s: number | null | undefined) {
  if (!s) return '—'
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`
}
export function hm(s: number) {
  const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60)
  if (!h) return `${m}m`
  return `${h}h ${String(m).padStart(2, '0')}m`
}
export function hms(s: number) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60
  return `${h}h ${String(m).padStart(2, '0')}m ${String(x).padStart(2, '0')}s`
}
export const kindLabel = (k: Kind) => ({ video: 'Video', handout: 'Handout', schedule: 'Schedule', project: 'Project', demo: 'Demo', admin: 'Admin' })[k]
export const plural = (n: number, w: string, pl?: string) => `${n} ${n === 1 ? w : pl || w + 's'}`
