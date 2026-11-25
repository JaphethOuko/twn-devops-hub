import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App'
import { loadData } from './data'
import { initStore } from './store'

const root = createRoot(document.getElementById('root')!)
loadData().then(initStore).then(() => root.render(<StrictMode><App /></StrictMode>)).catch((e) => {
  root.render(<div className="loading" role="alert">Couldn't load the hub data ({String(e?.message || e)}). Reload to try again.</div>)
})
