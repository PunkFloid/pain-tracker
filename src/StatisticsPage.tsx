import { useState } from 'react'
import FollowUp from './FollowUp'
import FoodSuggestions from './FoodSuggestions'
import IngredientRules from './IngredientRules'
import ReviewMigration from './ReviewMigration'
import FoodContext from './FoodContext'
import IngredientEvidence from './IngredientEvidence'
import AiFoodAssistant from './AiFoodAssistant'
import './compact.css'
export default function StatisticsPage() {
  const [revision, setRevision] = useState(0)
  const refresh = () => setRevision(n => n + 1)
  return (
    <div className="ingredient-workspace">
      <header className="workspace-heading">
        <p className="eyebrow">FOOD TRACKER</p>
        <h1>Suroviny</h1>
        <p>Výskyty surovin, tvoje hodnocení a související záznamy.</p>
      </header>
      <div className="workspace-links" role="group" aria-label="Přejít na část Surovin">
        <a href="#ingredient-overview">Přehled</a>
        <a href="#ingredient-suggestions">Návrhy</a>
        <a href="#food-composition">Složení a AI</a>
        <a href="#ingredient-origins">Původní jídla</a>
      </div>
      <IngredientEvidence revision={revision} onChanged={refresh} />
      <ReviewMigration revision={revision} onChanged={refresh} />
      <section id="ingredient-overview" aria-labelledby="ingredient-overview-title">
        <div className="workspace-section-heading">
          <h2 id="ingredient-overview-title">Přehled a hodnocení</h2>
          <p>Vyber skupinu. Klepnutím na surovinu otevřeš podrobnosti a svoje hodnocení.</p>
        </div>
        <FollowUp kind="ingredient" revision={revision} />
      </section>
      <section id="ingredient-suggestions" aria-labelledby="ingredient-suggestions-title">
        <div className="workspace-section-heading">
          <h2 id="ingredient-suggestions-title">Návrhy ke kontrole</h2>
          <p>Návrhy posuzuj samostatně; nejsou potvrzením příčiny bolesti.</p>
        </div>
        <FoodSuggestions kind="ingredient" revision={revision} onApplied={refresh} />
      </section>
      <section
        id="food-composition"
        className="workspace-tools"
        aria-labelledby="ingredient-tools-title"
      >
        <div className="workspace-section-heading">
          <h2 id="ingredient-tools-title">Složení jídel a AI</h2>
          <p>
            Uprav rozklad jídel nebo si vyžádej AI návrh. Původní a odvozené údaje zůstávají
            rozlišené.
          </p>
        </div>
        <IngredientRules onChanged={refresh} />
        <AiFoodAssistant revision={revision} onChanged={refresh} />
      </section>
      <section id="ingredient-origins" aria-labelledby="ingredient-origins-title">
        <div className="workspace-section-heading">
          <h2 id="ingredient-origins-title">Původní jídla a zdroje</h2>
          <p>Dohledání původních položek a souvisejících záznamů.</p>
        </div>
        <FoodContext revision={revision} />
      </section>
    </div>
  )
}
