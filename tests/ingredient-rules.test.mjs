import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  automaticIngredients,
  generalIngredient,
  resolveIngredients,
  ingredientSlots,
  writeIngredientRule,
  readIngredientRules,
} from '../src/ingredient-rules.mjs'
import { foodFollowUp } from '../src/food-follow-up.mjs'
const item = (name, ingredients = []) => ({ name, ingredients, amount: '200 g', kcal: 300 })
const storage = () => {
  const m = new Map()
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }
}
test('quesadilla includes typical flour plus named chicken and cheese', () =>
  assert.deepEqual(
    new Set(automaticIngredients('Quesadilla s kuřecím masem a sýrem')),
    new Set(['Mouka', 'Kuřecí maso', 'Sýr']),
  ))
test('milk and butter explicitly named in mash are retained', () =>
  assert.deepEqual(
    new Set(automaticIngredients('Bramborová kaše s mlékem a máslem')),
    new Set(['Brambory', 'Mléko', 'Máslo']),
  ))
test('generic cheeses unify while raw meat is not cheese', () => {
  assert.equal(generalIngredient('Gouda Miil'), 'Sýr')
  assert.equal(generalIngredient('Mozzarella Formagia'), 'Sýr')
  assert.equal(generalIngredient('kuřecí prsa syrová'), 'Kuřecí maso')
})
test('lactose-free and gluten-free variants remain separate', () => {
  assert.equal(generalIngredient('Smetana lactose free Meggle'), 'Smetana bez laktózy')
  assert.equal(generalIngredient('mouka rýžová'), 'Mouka')
  assert.equal(generalIngredient('rýžová mouka'), 'Bezlepková mouka')
  assert.ok(automaticIngredients('bezlepková quesadilla').includes('Bezlepková mouka'))
})
test('does not invent eggs in cake or quantities in inferred recipes', () => {
  assert.ok(!automaticIngredients('Perník domácí').includes('Vejce'))
  assert.ok(resolveIngredients(item('Perník domácí')).ingredients.every(i => i.amount === ''))
})
test('unknown food stays unresolved', () =>
  assert.deepEqual(automaticIngredients('Hnědá omáčka'), []))
test('PDF ingredients have priority and raw source is unchanged', () => {
  const i = item('Šunkofleky', [{ name: 'vejce slepičí', amount: '1 ks' }]),
    before = JSON.stringify(i)
  const r = resolveIngredients(i, { version: 1, items: { šunkofleky: { mode: 'off', names: [] } } })
  assert.equal(r.source, 'pdf')
  assert.equal(r.ingredients[0].name, 'Vejce')
  assert.equal(r.ingredients[0].amount, '1 ks')
  assert.equal(JSON.stringify(i), before)
})
test('manual, off and reset modes persist without touching source', () => {
  const s = storage()
  writeIngredientRule('Perník domácí', 'manual', ['Mouka', 'Mléko'], s)
  assert.equal(resolveIngredients(item('perník domácí'), readIngredientRules(s)).source, 'manual')
  writeIngredientRule('Perník domácí', 'off', [], s)
  assert.deepEqual(
    resolveIngredients(item('perník domácí'), readIngredientRules(s)).ingredients,
    [],
  )
  writeIngredientRule('Perník domácí', 'auto', [], s)
  assert.equal(
    resolveIngredients(item('perník domácí'), readIngredientRules(s)).source,
    'automatic',
  )
})
test('all historical slots get a nonmutating analytical overlay', () => {
  const slots = [{ day: '2026-10-20', items: [item('banán')] }],
    before = JSON.stringify(slots)
  assert.equal(ingredientSlots(slots)[0].items[0].ingredients[0].name, 'Banán')
  assert.equal(JSON.stringify(slots), before)
})
test('same ingredient across two foods in same meal is one occasion', () => {
  const slots = [
    {
      key: '2026-11-01|Snídaně',
      day: '2026-11-01',
      category: 'Snídaně',
      items: [item('Gouda'), item('Mozzarella')],
      expected: 600,
    },
  ]
  const rows = foodFollowUp(
    slots,
    [],
    [],
    [],
    'ingredient',
    'UTC',
    Date.parse('2026-11-10T12:00:00Z'),
  )
  assert.equal(rows.length, 1)
  assert.equal(rows[0].name, 'Sýr')
  assert.equal(rows[0].occasions, 1)
})
test('explicit absence suppresses inferred eggs or flour', () => {
  assert.ok(!automaticIngredients('palačinky bez vajec').includes('Vejce'))
  assert.ok(!automaticIngredients('koláč bez mouky').includes('Mouka'))
})
