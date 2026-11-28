import { useState } from 'react'
import App from './App'
import Food from './Food'
import Statistics from './StatisticsPage'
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
        <span className="brand-logo" aria-hidden="true">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 12h4l2.5-6 5 12 2.5-6h4" />
          </svg>
        </span>
        <span className="brand-name">Pain Tracker</span>
        <span className="brand-description">Osobní deník</span>
      </header>
      <div className="module-switch">
        <div className="module-switch-track" role="group" aria-label="Hlavní části aplikace">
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
