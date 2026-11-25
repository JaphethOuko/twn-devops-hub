import Dexie, { type Table } from 'dexie'
export type ProgressRow = { itemId: string; state: 'done' | 'skipped' | 'review'; at: number; minutes?: number | null }
export type SessionRow = { id?: number; itemId: string; start: number; end: number; minutes: number }
export type SrsRow = { key: string; ref: string; kind: 'card' | 'quiz'; moduleId: string; fsrs: any; addedAt: number }
export type ReviewRow = { id?: number; key: string; rating: number; at: number; answer: string; moduleId: string }
export type XpRow = { key: string; at: number; amount: number; reason: string }
export type QuizRunRow = { id?: number; moduleId: string; at: number; correct: number; total: number; answers: { qid: string; pick: number; ok: boolean }[] }
export type LabRow = { moduleId: string; at: number }
export type DayRow = { date: string; queueDone?: boolean }
export type SettingRow = { key: string; value: any }
export type NoteRow = { id: string; text: string; at: number }

class HubDB extends Dexie {
  progress!: Table<ProgressRow, string>
  sessions!: Table<SessionRow, number>
  cards!: Table<SrsRow, string>
  reviews!: Table<ReviewRow, number>
  notes!: Table<NoteRow, string>
  settings!: Table<SettingRow, string>
  xp!: Table<XpRow, string>
  quizRuns!: Table<QuizRunRow, number>
  labs!: Table<LabRow, string>
  days!: Table<DayRow, string>
  constructor() {
    super('twn-devops-hub')
    this.version(1).stores({
      progress: 'itemId, state, at',
      sessions: '++id, itemId, start',
      cards: 'key, moduleId, kind',
      reviews: '++id, key, at',
      notes: 'id',
      settings: 'key',
      xp: 'key, at',
      quizRuns: '++id, moduleId, at',
      labs: 'moduleId',
      days: 'date',
    })
  }
}
export const db = new HubDB()
export const TABLES = ['progress', 'sessions', 'cards', 'reviews', 'notes', 'settings', 'xp', 'quizRuns', 'labs', 'days'] as const
