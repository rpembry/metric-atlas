import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { additions, duplicates, stageReference } from '../mcp/additions.js'
import { units } from '../src/units.js'

const sheet = {
  id: 'sheet',
  name: 'Paper',
  category: 'Everyday',
  source: { title: 'Fixture', url: null },
  measures: [{ label: 'Length', value: 297, unit: 'mm' }],
}
const pool = additions.find((item) => item.id === 'olympic-pool')

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'atlas-additions-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const dir = join(root, 'src')
  mkdirSync(dir)
  const file = join(dir, 'catalog.json')
  const before = '[\n  ' + JSON.stringify(sheet) + '\n]\n'
  writeFileSync(file, before)
  return { root, dir, file, before, read: () => readFileSync(file, 'utf8') }
}

test('reviewed suggestions carry primary sources and dimensions in the same units as the Atlas', () => {
  for (const item of additions) {
    assert.match(item.id, /^[a-z0-9-]+$/)
    assert.deepEqual(duplicates(item, additions), [item.id])
    assert.equal(new URL(item.source.url).protocol, 'https:')
    assert.ok(item.source.title && item.note && item.description)
    for (const m of item.measures) {
      assert.ok(m.label && Object.hasOwn(units, m.unit) && m.value > 0)
    }
    if (item.dims) {
      const dimensions = item.measures
        .filter((m) => units[m.unit][0] === 'Length')
        .map((m) => m.value * units[m.unit][1])
      assert.deepEqual(item.dims, dimensions)
      assert.equal(item.shape, 'box')
    }
  }
  const [a, b, c] = pool.dims.map((n) => n / 1000)
  assert.equal(a * b, pool.measures.find((m) => m.unit === 'm²').value)
  assert.equal(a * b * c, pool.measures.find((m) => m.unit === 'm³').value)
})

test('candidate review catches aliases, variants and rotated models but allows an unrelated equal length', () => {
  const entries = [
    { id: 'one', name: 'Swimming venue', aliases: ['Olympic Pool'] },
    { id: 'two', name: 'London competition-pool, extended' },
    { id: 'three', name: 'Alternate model', dims: [25000, 50000, 3000] },
    { id: 'four', name: 'Tape measure', measures: [pool.measures[0]] },
  ]
  assert.deepEqual(duplicates(pool, entries), ['one', 'two', 'three'])
})

test('staging requires separate authorization, a known public ID and a successful live lookup', (t) => {
  const { root, read, before } = fixture(t)
  for (const denied of [undefined, false, 1, 'yes']) {
    assert.equal(stageReference(pool.id, [sheet], denied, root).status, 'authorization_required')
  }
  assert.equal(stageReference('private-project', [sheet], true, root).status, 'unknown_reference')
  assert.equal(stageReference(pool.id, [], true, root).status, 'lookup_failed')
  assert.equal(stageReference(pool.id, null, true, root).status, 'lookup_failed')
  assert.equal(read(), before)
})

test('staging checks both catalogs, preserves unrelated text and adds only the reviewed object once', (t) => {
  const { root, dir, read, before } = fixture(t)
  assert.deepEqual(stageReference(pool.id, [sheet, pool], true, root), {
    status: 'duplicate',
    ids: [pool.id],
  })
  assert.equal(read(), before)
  const result = stageReference(pool.id, [sheet], true, root)
  assert.equal(result.status, 'staged')
  assert.match(result.nextSteps, /rerun compare_measurement/)
  const after = read()
  assert.ok(after.startsWith(before.slice(0, -3)))
  assert.deepEqual(JSON.parse(after), [sheet, pool])
  assert.equal(stageReference(pool.id, [sheet], true, root).status, 'duplicate')
  assert.equal(read(), after)
  assert.deepEqual(readdirSync(dir), ['catalog.json'])
})

test('staging leaves malformed files and concurrent updates untouched', (t) => {
  const { root, file, read, before } = fixture(t)
  writeFileSync(file, '{')
  assert.equal(stageReference(pool.id, [sheet], true, root).status, 'staging_failed')
  assert.equal(read(), '{')
  writeFileSync(file, before)
  writeFileSync(file + '.atlas-pending', 'already pending')
  assert.equal(stageReference(pool.id, [sheet], true, root).status, 'staging_failed')
  assert.equal(readFileSync(file + '.atlas-pending', 'utf8'), 'already pending')
  assert.equal(read(), before)
})
