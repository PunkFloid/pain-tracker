import { useEffect, useState } from 'react'
import { loadFollowUp } from './follow-up-store'
import type { FoodItem } from './food-parser.mjs'
import { ingredientKey, readIngredientRules, writeIngredientRule } from './ingredient-rules.mjs'
import { resolveIngredients } from './ingredient-resolution.mjs'
import type { IngredientRules as Rules } from './ingredient-rules.mjs'
export default function IngredientRules({ onChanged }: { onChanged: () => void }) {
  const [items, setItems] = useState<FoodItem[]>([]),
    [rules, setRules] = useState<Rules>({ version: 1, items: {} }),
    [name, setName] = useState(''),
    [text, setText] = useState(''),
    [search, setSearch] = useState(''),
    [error, setError] = useState(''),
    [ready, setReady] = useState(false)
  useEffect(() => {
    let alive = true
    loadFollowUp()
      .then(d => {
        if (!alive) return
        const map = new Map<string, FoodItem>()
        for (const s of d.slots)
          for (const i of s.items) {
            const key = ingredientKey(i.name)
            if (!map.has(key) || i.ingredients.length) map.set(key, i)
          }
        setRules(readIngredientRules())
        setItems([...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'cs')))
        setReady(true)
      })
      .catch(e => {
        if (alive) setError(String(e))
      })
    return () => {
      alive = false
    }
  }, [])
  const chosen = items.find(i => i.name === name),
    resolved = chosen ? resolveIngredients(chosen, rules) : null
  function choose(value: string) {
    setName(value)
    const item = items.find(i => i.name === value)
    setText(
      item
        ? resolveIngredients(item, rules)
            .ingredients.map(i => i.name)
            .join('\n')
        : '',
    )
  }
  function save(mode: 'auto' | 'manual' | 'off') {
    try {
      const next = writeIngredientRule(name, mode, text.split('\n'))
      setRules(next)
      if (chosen)
        setText(
          resolveIngredients(chosen, next)
            .ingredients.map(i => i.name)
            .join('\n'),
        )
      setError('')
      onChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }
  const query = search.toLocaleLowerCase('cs-CZ')
  return (
    <section className="app food compact-view" style={{ paddingBottom: 0 }}>
      <div className="card">
        <details>
          <summary>Složení jídel</summary>
          <input
            className="compact-input"
            type="search"
            aria-label="Hledat jídlo pro úpravu složení"
            placeholder="Hledat jídlo"
            disabled={!ready}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <label>
            Jídlo
            <select disabled={!ready} value={name} onChange={e => choose(e.target.value)}>
              <option value="">Vyber jídlo</option>
              {items
                .filter(i => i.name === name || i.name.toLocaleLowerCase('cs-CZ').includes(query))
                .map(i => (
                  <option key={i.name} value={i.name}>
                    {i.name}
                  </option>
                ))}
            </select>
          </label>
          {chosen && (
            <>
              <p>
                {resolved?.source === 'pdf'
                  ? 'Složení uvedené v PDF — můžeš ho ručně opravit.'
                  : resolved?.source === 'manual'
                    ? 'Vlastní složení — má přednost před PDF i automatikou.'
                    : resolved?.source === 'off'
                      ? 'Rozklad vypnutý — původní import zůstává zachovaný.'
                      : 'Automaticky odvozené složení — nemusí odpovídat konkrétní receptuře.'}
              </p>
              <p className="muted">
                {resolved?.completeness === 'unknown'
                  ? 'Složení není určené.'
                  : 'Seznam surovin není označený jako úplný.'}
              </p>
              <label>
                Suroviny — každá na nový řádek
                <textarea
                  style={{ boxSizing: 'border-box', width: '100%', fontSize: 16 }}
                  rows={5}
                  maxLength={16000}
                  value={text}
                  onChange={e => setText(e.target.value)}
                />
              </label>
              <p className="muted">
                Ruční pravidlo platí pro starší i nové výskyty tohoto názvu. Původní import se
                nepřepisuje.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button onClick={() => save('manual')}>Uložit složení</button>
                <button onClick={() => save('off')}>Vypnout rozklad</button>
                <button onClick={() => save('auto')}>Obnovit PDF / automatiku</button>
              </div>
            </>
          )}
        </details>
        {error && (
          <p className="alert" role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  )
}
