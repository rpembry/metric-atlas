import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fmt, imperial, nearest, parseMeasure, parseSize, units } from '../src/units.js'

test('measurement parsing supports SI notation and plain keyboard spellings', () => {
  for (const unit of Object.keys(units)) {
    assert.deepEqual(parseMeasure('12.5 ' + unit), { value: 12.5, unit })
  }
  for (const [query, value, unit] of [
    [' 350g ', 350, 'g'],
    ['.2 mm', 0.2, 'mm'],
    ['35um', 35, 'µm'],
    ['10 μs', 10, 'µs'],
    ['10us', 10, 'µs'],
    ['1 cm^2', 1, 'cm²'],
    ['3 m3', 3, 'm³'],
    ['-40 °C', -40, '°C'],
    ['0°C', 0, '°C'],
  ])
    assert.deepEqual(parseMeasure(query), { value, unit }, query)

  for (const bad of ['', '3', 'km', 'NaN kg', '1 x 2', '1.2.3m', '9'.repeat(400) + 'g']) {
    assert.equal(parseMeasure(bad), null)
  }
})

test('project dimensions preserve axes, reject malformed or nonpositive spans', () => {
  assert.deepEqual(parseSize('80 x 50'), [80, 50])
  assert.deepEqual(parseSize(' 80×50 × 1.6 '), [80, 50, 1.6])
  assert.deepEqual(parseSize('.25X20X.035'), [0.25, 20, 0.035])
  for (const bad of [
    null,
    '',
    '3',
    '1x',
    '0x1',
    '80x-5',
    '1x2x3x4',
    '80xx12',
    '1x2 mm',
    '9'.repeat(400) + 'x1',
  ]) {
    assert.equal(parseSize(bad), null)
  }
})

test('nearest compares only compatible quantities using consistent base units', () => {
  const item = {
    dims: [80, 50, 1.6],
    measures: [
      { label: 'Mass', value: 80, unit: 'g' },
      { label: 'Height', value: 9, unit: 'cm' },
      { label: 'Volume', value: 0.5, unit: 'L' },
    ],
  }
  const before = structuredClone(item)
  assert.deepEqual(nearest(item, parseMeasure('8.1 cm')), { label: 'Width', value: 80, unit: 'mm', delta: 1 })
  assert.equal(nearest(item, parseMeasure('91 mm')).label, 'Height')
  assert.equal(nearest(item, parseMeasure('1600 µm')).delta, 0)
  assert.equal(nearest(item, parseMeasure('0.08 kg')).delta, 0)
  assert.equal(nearest(item, parseMeasure('490 cm³')).delta, 10)
  assert.equal(nearest(item, parseMeasure('1 W')), undefined)
  assert.deepEqual(item, before)
})

test('metric display stays separate from the optional US customary equivalents', () => {
  for (const [value, unit, result] of [
    [25.4, 'mm', '1 in'],
    [25.4, 'µm', '1 mil'],
    [1.609344, 'km', '1 mi'],
    [6.4516, 'cm²', '1 in²'],
    [16.387064, 'cm³', '1 in³'],
    [29.5735295625, 'mL', '1 US fl oz'],
    [3.785411784, 'L', '1 US gal'],
    [453.59237, 'g', '1 lb'],
    [28.349523125, 'g', '1 oz'],
    [-40, '°C', '-40 °F'],
    [0, '°C', '32 °F'],
    [100, '°C', '212 °F'],
    [0.44704, 'm/s', '1 mph'],
    [101.325, 'kPa', '14.7 psi'],
    [4.448221615, 'N', '1 lbf'],
    [1.355817948, 'N·m', '1 lbf·ft'],
    [1000, 'kg/m³', '62.43 lb/ft³'],
    [1055.055853, 'J', '1 BTU'],
    [745.699872, 'W', '1 hp'],
  ]) {
    const measure = { value, unit }
    assert.equal(imperial(measure), result)
    assert.ok(fmt(measure).endsWith(' ' + unit))
  }
})

test('time comparisons span nanoseconds to days and never treat minutes as metres', () => {
  const second = { measures: [{ value: 1, unit: 's' }] }
  for (const q of ['1000000000 ns', '1000000 us', '1000 ms', '1 s']) {
    assert.ok(nearest(second, parseMeasure(q)).delta < 1e-12, q)
  }
  const day = { measures: [{ value: 1, unit: 'd' }] }
  for (const q of ['24 h', '1440 min', '86400 s']) {
    assert.equal(nearest(day, parseMeasure(q)).delta, 0)
  }
  assert.equal(nearest(day, parseMeasure('1440 m')), undefined)
})

test('angle searches use degrees and preserve minute and second symbols', () => {
  const corner = { measures: [{ label: 'Angle', value: 90, unit: '°' }] }
  for (const s of [
    '90°',
    '90 degrees',
    '90deg',
    '0.25 turn',
    '100 gon',
    '5400 arcmin',
    '324000″',
    Math.PI / 2 + ' rad',
  ]) {
    const target = parseMeasure(s)
    assert.ok(nearest(corner, target).delta < 1e-9, s)
  }
  assert.equal(fmt({ unit: '°', value: 45 }), '45°')
  assert.equal(nearest(corner, parseMeasure('90 min')), undefined)
})
