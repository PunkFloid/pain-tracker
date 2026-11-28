import { useState } from 'react'
import App from './App'
import Food from './Food'
import Statistics from './StatisticsPage'
import './food.css'
import './redesign.css'
const modules = [
  { id: 'pain', label: 'Bolesti a léky' },
  { id: 'food', label: 'Jídelníček' },
  { id: 'statistics', label: 'Suroviny' },
]
export default function Root() {
  const [tab, setTab] = useState('pain')
  return (
    <div className="pain-tracker-ui">
      <a className="skip-content" href="#workspace">
        Přejít k obsahu
      </a>
      <header className="app-brand">
        <span className="brand-name">Pain Tracker</span>
        <span className="brand-description">Osobní deník</span>
      </header>
      <div className="module-switch" role="group" aria-label="Hlavní části aplikace">
        {modules.map(module => (
          <button
            key={module.id}
            type="button"
            className={tab === module.id ? 'selected' : ''}
            aria-pressed={tab === module.id}
            onClick={() => setTab(module.id)}
          >
            {module.label}
          </button>
        ))}
      </div>
      <div id="workspace" tabIndex={-1}>
        <div hidden={tab !== 'pain'}>
          <App visible={tab === 'pain'} />
        </div>
        <div hidden={tab !== 'food'}>
          <Food />
        </div>
        {tab === 'statistics' && <Statistics />}
      </div>
    </div>
  )
}
