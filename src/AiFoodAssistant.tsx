import { useEffect, useRef, useState } from 'react'
import { useAiAccess } from './use-ai-access'
import { loadFollowUp } from './follow-up-store'
import type { FoodItem } from './food-parser.mjs'
import {
  ingredientKey,
  automaticIngredients,
  readIngredientRules,
  writeIngredientRule,
} from './ingredient-rules.mjs'
import { createAiIngredientRequest, aiIngredientRequestKey } from './ai-ingredients.mjs'
import type { AiIngredientProposal } from './ai-ingredients.mjs'
import { requestAiIngredientProposal } from './ai-ingredient-client.mjs'
export default function AiFoodAssistant({
  revision,
  onChanged,
}: {
  revision: number
  onChanged: () => void
}) {
  const { token, remember, storageError, changeToken, changeRemember, forget } = useAiAccess()
  const [forceRefresh, setForceRefresh] = useState(false)
  const [items, setItems] = useState<{ key: string; item: FoodItem }[]>([]),
    [selected, setSelected] = useState(''),
    [consent, setConsent] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [info, setInfo] = useState(''),
    [result, setResult] = useState<{ food: string; proposal: AiIngredientProposal } | null>(null),
    [text, setText] = useState('')
  const controller = useRef<AbortController | null>(null),
    mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      controller.current?.abort()
    }
  }, [])
  useEffect(() => {
    let alive = true
    loadFollowUp()
      .then(data => {
        if (!alive) return
        const rules = readIngredientRules(),
          found = new Map<string, FoodItem>()
        for (const slot of data.slots)
          for (const item of slot.items) {
            const rule = rules.items[ingredientKey(item.name)]
            if (
              rule?.mode === 'manual' ||
              rule?.mode === 'off' ||
              item.ingredients.length ||
              automaticIngredients(item.name).length
            )
              continue
            const key = aiIngredientRequestKey(createAiIngredientRequest(item))
            if (!found.has(key)) found.set(key, item)
          }
        setItems(
          [...found]
            .map(([key, item]) => ({ key, item }))
            .sort((a, b) => a.item.name.localeCompare(b.item.name, 'cs')),
        )
      })
      .catch(e => {
        if (alive) setError(String(e))
      })
    return () => {
      alive = false
    }
  }, [revision])
  async function run() {
    const chosen = items.find(i => i.key === selected)
    if (!chosen || !consent || controller.current) return
    const current = new AbortController()
    controller.current = current
    setBusy(true)
    setError('')
    setInfo('')
    setResult(null)
    try {
      const response = await requestAiIngredientProposal(chosen.item, token, {
        signal: current.signal,
        forceRefresh,
      })
      if (!mounted.current) return
      setResult({ food: chosen.item.name, proposal: response.proposal })
      setText(response.proposal.ingredients.map(i => i.name).join('\n'))
      setInfo(
        response.fromCache
          ? 'Použit uložený návrh — bez síťového volání.'
          : 'Nový AI návrh byl ověřen po stránce formátu a uložen. Nejde o ověření receptury ani záruku správného jazyka.',
      )
      setForceRefresh(false)
      onChanged()
    } catch (e) {
      if (mounted.current)
        setError(
          (e instanceof Error ? e.message : String(e)) +
            (forceRefresh ? ' Případný původní uložený návrh nebyl odstraněn.' : ''),
        )
    } finally {
      controller.current = null
      if (mounted.current) setBusy(false)
    }
  }
  function confirm() {
    if (!result) return
    try {
      writeIngredientRule(result.food, 'manual', text.split('\n'))
      setInfo('Tvoje potvrzené složení je uložené a má přednost před AI.')
      setResult(null)
      setError('')
      onChanged()
    } catch (e) {
      setError(String(e))
    }
  }
  return (
    <section className="app food compact-view" style={{ paddingBottom: 0 }}>
      <div className="card">
        <details>
          <summary>Doplnit složení pomocí Groq Free</summary>
          <p>
            Vyber nerozpoznané jídlo. Nic se neodesílá automaticky při otevření aplikace. Při
            vyčerpání kvóty se požadavek neopakuje a nepřepíná na placenou službu.
          </p>
          <label>
            Přístupový token serveru — APP_AUTH_TOKEN
            <input
              className="compact-input"
              type="password"
              autoComplete="off"
              spellCheck={false}
              disabled={busy}
              value={token}
              onChange={e => changeToken(e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={remember}
              disabled={busy}
              onChange={e => changeRemember(e.target.checked)}
            />{' '}
            Zapamatovat přístup na tomto zařízení
          </label>
          <p className="muted">
            Není to klíč Groq. Bez zapamatování zůstává token jen v paměti tohoto formuláře. Se
            zapamatováním zůstane v úložišti prohlížeče i po zavření aplikace. Používej jen na
            vlastním zařízení. Uložení není šifrovaný trezor: ke tokenu mohou přistupovat skripty
            této webové domény. Vymazáním dat webu se přístup zapomene.
          </p>
          <button disabled={busy} onClick={forget}>
            Zapomenout přístup
          </button>
          {storageError && <p role="alert">{storageError}</p>}
          <label>
            Jídlo
            <select
              value={selected}
              disabled={busy}
              onChange={e => {
                setSelected(e.target.value)
                setForceRefresh(false)
                setResult(null)
                setInfo('')
                setError('')
              }}
            >
              <option value="">Vyber jídlo ({items.length})</option>
              {items.map(i => (
                <option key={i.key} value={i.key}>
                  {i.item.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={forceRefresh}
              disabled={busy}
              onChange={e => setForceRefresh(e.target.checked)}
            />{' '}
            Vygenerovat nový návrh místo uloženého
          </label>
          <p className="muted">
            Nové generování po stisknutí tlačítka odešle jeden požadavek do Groq a čerpá bezplatnou
            kvótu. Uložený AI návrh nahradí až úspěšná nová odpověď; při chybě zůstane původní
            zachovaný. Ruční složení se nemění.
          </p>
          <label>
            <input
              type="checkbox"
              checked={consent}
              disabled={busy}
              onChange={e => setConsent(e.target.checked)}
            />{' '}
            Souhlasím s odesláním názvu vybraného jídla a známých surovin přes můj Cloudflare server
            do Groq. Bolesti, léky ani zbytek deníku se neposílají.
          </label>
          <button
            disabled={busy || !selected || !consent}
            onClick={() => {
              void run()
            }}
          >
            {busy ? 'Zpracovávám…' : forceRefresh ? 'Vygenerovat nový návrh' : 'Navrhnout složení'}
          </button>
          {busy && <button onClick={() => controller.current?.abort()}>Zrušit čekání</button>}
          <p className="muted">
            Zrušení čekání nemusí zastavit zpracování, které už začalo na serveru.
          </p>
          {error && <p role="alert">{error}</p>}
          {info && <p role="status">{info}</p>}
          {result && (
            <>
              <h3>{result.food}</h3>
              <p>
                {result.proposal.needsReview
                  ? 'Návrh vyžaduje prověření a nepoužije se automaticky.'
                  : 'Návrh může být použit jako odhad při zapnutém zahrnutí odvozených surovin.'}
              </p>
              <label>
                Zkontroluj složení — každá surovina na nový řádek
                <textarea
                  rows={5}
                  maxLength={16000}
                  value={text}
                  onChange={e => setText(e.target.value)}
                />
              </label>
              <p>
                Potvrzuj jako vlastní složení pouze tehdy, pokud recepturu znáš a uvedené přísady
                odpovídají. Jinak ponech návrh jako odhad nebo k prověření.
              </p>
              <button onClick={confirm}>Potvrdit jako vlastní složení</button>
            </>
          )}
        </details>
      </div>
    </section>
  )
}
