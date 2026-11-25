import { Shell, useRoute } from './ui'
import { Home, Today } from './pages/Home'
import { PathPage } from './pages/Path'
import { ModulePage } from './pages/Module'
import { QuizList, QuizPage } from './pages/Quiz'
import { ReviewPage } from './pages/Review'
import { LabsPage } from './pages/Labs'
import { StatsPage } from './pages/Stats'
import { SettingsPage } from './pages/Settings'
import { useStore } from './store'

const TITLES: Record<string, string> = { '': 'Home', path: 'Path', module: 'Module', today: "Today's plan", review: 'Review', quizzes: 'Quizzes', quiz: 'Level Review', labs: 'Labs', stats: 'Stats', settings: 'Backup & settings' }

export default function App() {
  const s = useStore()
  const [r, a] = useRoute()
  const page = r || ''
  document.title = (TITLES[page] || 'DevOps Hub') + ' · DevOps Hub'
  if (!s.ready) return <div className="loading" role="status">Loading…</div>
  let el
  switch (page) {
    case '': el = <Home />; break
    case 'path': el = <PathPage />; break
    case 'module': el = <ModulePage id={a} key={a} />; break
    case 'today': el = <Today />; break
    case 'review': el = <ReviewPage />; break
    case 'quizzes': el = <QuizList />; break
    case 'quiz': el = <QuizPage id={a} key={a} />; break
    case 'labs': el = <LabsPage />; break
    case 'stats': el = <StatsPage />; break
    case 'settings': el = <SettingsPage />; break
    default: el = <Home />
  }
  return <Shell bare={page === 'quiz'}>{el}</Shell>
}
