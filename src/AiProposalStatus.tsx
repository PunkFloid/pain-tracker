import { useEffect, useState } from 'react'
import { readAiIngredientCache, selectAiIngredientFallback } from './ai-ingredient-cache.mjs'
import { readIngredientRules } from './ingredient-rules.mjs'
export default function AiProposalStatus({ revision }: { revision: number }) {
  const [items, setItems] = useState<
      { key: string; name: string; names: string[]; state: string }[]
    >([]),
    [error, setError] = useState('')
  useEffect(() => {
    let alive = true
    Promise.resolve()
      .then(() => {
        if (!alive) return
        const cache = readAiIngredientCache(),
          rules = readIngredientRules()
        setItems(
          Object.entries(cache.items).map(([key, entry]) => {
            const food = {
              name: entry.request.foodName,
              ingredients: entry.request.knownIngredients.map(name => ({ name, amount: '' })),
              amount: '',
              kcal: 0,
            }
            return {
              key,
              name: entry.request.foodName,
              names: entry.response.ingredients.map(i => i.name),
              state: entry.response.needsReview
                ? 'K prověření — nepoužívá se automaticky'
                : selectAiIngredientFallback(food, rules, cache)
                  ? 'Dostupný odhad pro shodné jídlo bez známého složení'
                  : 'Nepoužívá se — přednost má jiné složení nebo pravidlo',
            }
          }),
        )
        setError('')
      })
      .catch(e => {
        if (alive) setError(String(e))
      })
    return () => {
      alive = false
    }
  }, [revision])
  return (
    <section className="app food compact-view" style={{ paddingBottom: 0 }}>
      <div className="card">
        <details>
          <summary>AI návrhy složení ({items.length})</summary>
          <p>
            Externí AI služba zatím není připojená. Tento přehled pouze čte lokálně uložené návrhy;
            nic neodesílá. Každý AI návrh zůstává odhadem a není potvrzením receptury.
          </p>
          {error && <p role="alert">{error}</p>}
          {items.length ? (
            <ul>
              {items.map(item => (
                <li key={item.key}>
                  <h3>{item.name}</h3>
                  <p>{item.names.join(', ') || 'Bez navržených surovin'}</p>
                  <p className="muted">{item.state}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p>Zatím žádné uložené AI návrhy.</p>
          )}
          <p>Případnou vlastní opravu zadej ve Složení jídel; bude mít přednost před AI.</p>
        </details>
      </div>
    </section>
  )
}
