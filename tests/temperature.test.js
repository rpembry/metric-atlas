import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { distance, fmt, grade, nearest, parseMeasure, readings } from '../src/units.js'
import { presets, presetSource } from '../src/presets.js'
import { measure } from '../src/ui.js'

const catalog = JSON.parse(readFileSync(new URL('../src/catalog.json', import.meta.url), 'utf8'))
const byId = new Map(catalog.map((entry) => [entry.id, entry]))
const celsius = (value) => ({ value, unit: '°C' })

test('Celsius aliases accept signed decimals and remain distinct from angles', () => {
  for (const suffix of ['C', 'c', '°C', '° c', '℃', 'deg C', 'degree Celsius', 'degrees C', 'celsius']) {
    assert.deepEqual(parseMeasure(' −18.5 ' + suffix + ' '), celsius(-18.5), suffix)
  }
  assert.deepEqual(parseMeasure('+20C'), celsius(20))
  assert.deepEqual(parseMeasure('0°C'), celsius(0))
  assert.deepEqual(parseMeasure('20°'), { value: 20, unit: '°' })
  assert.equal(fmt(celsius(20)), '20 °C')
  assert.equal(nearest(byId.get('room-temperature'), parseMeasure('20 degrees')), undefined)
  assert.equal(nearest(byId.get('right-angle'), celsius(90)), undefined)
})

test('single Celsius readings grade by absolute error, including zero and negative values', () => {
  for (const [id, value] of [
    ['freezer', -18],
    ['ice-water', 0],
    ['fridge', 4],
    ['room-temperature', 20],
    ['kettle', 100],
    ['baking-oven', 177],
  ]) {
    const [point] = readings(byId.get(id))
    assert.equal(point.value, value)
    for (const difference of [-2.01, -2, 0, 2, 2.01]) {
      const { ok, feedback } = grade(point, value + difference)
      assert.equal(ok, Math.abs(difference) <= 2)
      assert.match(feedback, /°C/)
      assert.doesNotMatch(feedback, /%|NaN|Infinity/)
    }
  }
})

test('inclusive ranges grade and rank by distance to the nearer endpoint', () => {
  const item = byId.get('bambu-pla-basic')
  const before = structuredClone(item)
  const nozzle = readings(item).find((m) => m.label === 'Nozzle')
  for (const [value, gap] of [
    [189.5, 0.5],
    [190, 0],
    [210, 0],
    [230, 0],
    [231, 1],
  ]) {
    assert.equal(distance(nozzle, value), gap)
    assert.equal(grade(nozzle, value).ok, gap === 0)
    assert.deepEqual(nearest(item, celsius(value)), { ...nozzle, delta: gap })
  }
  assert.equal(nearest(item, celsius(28)).label, 'Chamber')
  assert.equal(nearest(byId.get('bambu-abs'), celsius(77)).label, 'Bed')
  assert.equal(nearest(byId.get('freezer'), celsius(-20)).delta, 2)
  assert.deepEqual(item, before)
})

test('a zero upper endpoint is preserved and customary help converts both endpoints', () => {
  const range = { ...celsius(-10), high: 0 }
  assert.equal(fmt(range), '-10–0 °C')
  assert.equal(grade(range, 0).ok, true)
  assert.equal(grade(range, 0.1).ok, false)
  assert.match(measure(range), /14–32 °F/)
  assert.match(measure({ ...celsius(190), high: 230 }), /374–446 °F/)
})

test('published temperature ranges have adjacent, ordered Celsius endpoints', () => {
  for (const entry of catalog.filter((item) => item.category === 'Temperature')) {
    const grouped = readings(entry)
    assert.ok(
      grouped.some((m) => m.unit === '°C'),
      entry.id,
    )
    for (const m of grouped) {
      assert.doesNotMatch(m.label, /^(Nozzle|Bed|Chamber) (low|high)$/, entry.id)
      if (m.high === undefined) continue
      assert.equal(m.unit, '°C', entry.id)
      assert.ok(m.high > m.value, entry.id)
      const low = entry.measures.findIndex((raw) => raw.label === m.label + ' low')
      assert.equal(entry.measures[low + 1].unit, '°C', entry.id)
      assert.equal(entry.measures[low + 1].value, m.high, entry.id)
    }
  }
})

test('material sheets retain their published ranges independently of printer presets', () => {
  // Nozzle, bed and chamber, in °C. The Flashforge guide omits a chamber range.
  const sheets = {
    'bambu-pla-basic': [
      [190, 230],
      [35, 45],
      [25, 45],
    ],
    'bambu-petg-hf': [
      [230, 260],
      [65, 75],
      [35, 50],
    ],
    'bambu-abs': [
      [240, 270],
      [80, 100],
      [45, 60],
    ],
    'bambu-asa': [
      [240, 270],
      [80, 100],
      [45, 60],
    ],
    'bambu-tpu-95a-hf': [
      [220, 240],
      [30, 35],
      [25, 45],
    ],
    'bambu-pc': [
      [260, 280],
      [90, 110],
      [45, 60],
    ],
    'bambu-pla-silk-plus': [
      [210, 240],
      [35, 45],
      [25, 45],
    ],
    'flashforge-pla': [
      [190, 220],
      [25, 60],
    ],
  }
  for (const [id, ranges] of Object.entries(sheets)) {
    const grouped = readings(byId.get(id))
    for (const [i, label] of ['Nozzle', 'Bed', 'Chamber'].entries()) {
      const m = grouped.find((reading) => reading.label === label)
      assert.deepEqual(m && [m.value, m.high], ranges[i], id + ' ' + label)
    }
  }
})

test('layer settings and chamber examples match the linked OrcaSlicer profile', () => {
  for (const [id, printer, name, channel] of [
    ['pla-nozzle', 'p1s', 'Generic PLA', 'nozzle'],
    ['pei-bed', 'creator-5-pro', 'Flashforge PLA Basic', 'bed'],
    ['abs-chamber', 'creator-5-pro', 'Flashforge ABS Basic', 'chamber'],
  ]) {
    const profile = presets[printer].find((row) => row.name === name)
    const example = byId.get(id)
    assert.equal(example.source.url, profile.url)
    assert.deepEqual(
      readings(example).map((m) => m.value),
      [profile[channel]].flat(),
    )
    assert.ok(example.measures.every((m) => m.unit === '°C'))
  }
})

test('printer presets have pinned sources and respect their own hardware limits', () => {
  assert.match(
    presetSource,
    /^https:\/\/github\.com\/OrcaSlicer\/OrcaSlicer\/tree\/[0-9a-f]{40}\/resources\/profiles$/,
  )
  const base = presetSource.replace('/tree/', '/blob/') + '/'
  const ceilings = {
    p1s: { 'Nozzle maximum': 300, 'Bed maximum': 100 },
    'creator-5-pro': { 'Nozzle maximum': 320, 'Bed maximum': 120, 'Chamber maximum': 65 },
  }
  for (const [id, profiles] of Object.entries(presets)) {
    const printer = byId.get(id)
    assert.equal(printer.shape, 'printer')
    const maxima = Object.fromEntries(
      printer.measures.filter((m) => m.unit === '°C').map((m) => [m.label, m.value]),
    )
    for (const [label, limit] of Object.entries(ceilings[id] ?? {})) assert.equal(maxima[label], limit, id)
    const names = new Set()
    for (const row of profiles) {
      assert.ok(row.name.trim() && !names.has(row.name), id + ' ' + row.name)
      names.add(row.name)
      assert.ok(row.url.startsWith(base) && row.url.endsWith('.json'), row.url)
      for (const [key, label] of [
        ['nozzle', 'Nozzle'],
        ['bed', 'Bed'],
        ['chamber', 'Chamber'],
      ]) {
        if (key === 'chamber' && !Object.hasOwn(row, key)) continue
        const values = key === 'chamber' ? [row[key]] : row[key]
        assert.equal(values.length, key === 'chamber' ? 1 : 2)
        for (const setting of values) {
          assert.ok(
            Number.isFinite(setting) && setting > 0 && setting <= maxima[label + ' maximum'],
            id + ' ' + row.name + ' ' + label,
          )
        }
      }
    }
    for (const material of ['PLA', 'PETG', 'ABS', 'ASA', 'TPU']) {
      assert.ok(
        profiles.some((row) => row.name.includes(material)),
        id + ' ' + material,
      )
    }
  }
})

test('the temperature sprite maps each of its sixteen positions to the intended reference', () => {
  const sheet = readFileSync(new URL('../public/temperature.webp', import.meta.url))
  assert.equal(sheet.toString('ascii', 8, 12), 'WEBP')
  const order = [
    'freezer',
    'fridge',
    'room-temperature',
    'ice-water',
    'baking-oven',
    'pla-nozzle',
    'pei-bed',
    'abs-chamber',
    'bambu-pla-basic',
    'bambu-petg-hf',
    'bambu-abs',
    'bambu-asa',
    'bambu-tpu-95a-hf',
    'bambu-pc',
    'bambu-pla-silk-plus',
    'flashforge-pla',
  ]
  const tiled = catalog.filter((entry) => Object.hasOwn(entry, 'heatTile'))
  for (const { id, heatTile } of tiled) {
    assert.ok(Number.isInteger(heatTile) && heatTile >= 0 && heatTile < order.length, id)
  }
  assert.deepEqual(
    tiled.sort((a, b) => a.heatTile - b.heatTile).map((entry) => entry.id),
    order,
  )
  for (const [tile, id] of order.entries()) assert.equal(byId.get(id).heatTile, tile, id)
})
