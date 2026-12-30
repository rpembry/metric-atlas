import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { imperial, profileFields, units, validProfile } from '../src/units.js'

const json = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const catalog = json('../src/catalog.json')
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
function item(id) {
  const entry = catalog.find((entry) => entry.id === id)
  assert.ok(entry, 'Missing reference ' + id)
  return entry
}
function value(entry, label, unit) {
  const measure = entry.measures.find((m) => m.label === label)
  assert.ok(measure, entry.id + ' needs ' + label)
  assert.equal(measure.unit, unit)
  return measure.value
}

test('catalog entries have unique links, supported measurements and source notes', () => {
  const ids = new Set()
  const families = new Set()
  for (const entry of catalog) {
    const { id, measures, source } = entry
    assert.match(id, slug)
    assert.ok(!ids.has(id), 'Duplicate id ' + id)
    ids.add(id)
    for (const field of ['name', 'category', 'description', 'note']) {
      assert.ok(entry[field]?.trim(), id + ' needs ' + field)
    }
    assert.ok(source.title.trim(), id)
    if (source.url !== null) assert.equal(new URL(source.url).protocol, 'https:', id)
    assert.ok(measures.length, id)
    for (const m of measures) {
      assert.ok(m.label.trim(), id)
      assert.ok(Object.hasOwn(units, m.unit), id + ' has an unknown unit ' + m.unit)
      assert.ok(Number.isFinite(m.value), id)
      assert.doesNotMatch(imperial(m), /NaN|∞|undefined/)
      families.add(units[m.unit][0])
    }
  }
  for (const family of [
    'Time',
    'Length',
    'Area',
    'Volume',
    'Mass',
    'Temperature',
    'Speed',
    'Pressure',
    'Force',
    'Torque',
    'Density',
    'Energy',
    'Power',
    'Voltage',
    'Current',
    'Resistance',
  ]) {
    assert.ok(families.has(family), 'Missing ' + family)
  }
})

test('3D entries declare valid dimensions and shape constraints', () => {
  for (const { id, dims, shape } of catalog) {
    if (!dims && !shape) continue
    assert.ok(['box', 'board', 'sphere', 'cylinder', 'printer'].includes(shape), id)
    assert.equal(dims.length, 3, id)
    assert.ok(
      dims.every((v) => Number.isFinite(v) && v > 0),
      id,
    )
    if (shape === 'sphere' || shape === 'cylinder') assert.equal(dims[0], dims[1], id)
    if (shape === 'sphere') assert.equal(dims[1], dims[2], id)
  }
})

test('both printers use their nominal build space, distinct from machine dimensions', () => {
  for (const id of ['p1s', 'creator-5-pro']) {
    const entry = item(id)
    assert.equal(entry.shape, 'printer')
    assert.deepEqual(entry.dims, [256, 256, 256])
    const [width, depth, height] = entry.dims
    for (const [i, axis] of ['width', 'depth', 'height'].entries()) {
      assert.equal(value(entry, 'Build ' + axis, 'mm'), entry.dims[i])
      assert.ok(value(entry, 'Machine ' + axis, 'mm') > entry.dims[i])
    }
    assert.equal(value(entry, 'Bed area', 'cm²'), (width * depth) / 100)
    assert.equal(value(entry, 'Build volume', 'L'), +((width * depth * height) / 1e6).toFixed(2))
  }
})

test('basketball and PCB dimensions agree with the implied volumes', () => {
  const ball = item('basketball')
  const diameter = value(ball, 'Circumference', 'mm') / Math.PI
  assert.equal(Math.round(diameter), ball.dims[0])
  assert.equal(value(ball, 'Outer volume', 'L'), +((Math.PI * diameter ** 3) / 6e6).toFixed(2))
  assert.equal(value(ball, 'Surface area', 'cm²'), Math.round((Math.PI * diameter ** 2) / 100))
  const board = item('pcb')
  const [w, d, h] = board.dims
  assert.equal(value(board, 'Face area', 'cm²'), (w * d) / 100)
  assert.equal(value(board, 'Solid volume', 'cm³'), (w * d * h) / 1000)
})

test('header pitch, body dimensions and resistor bands match the modeled components', () => {
  const header = item('pin-header')
  const pitch = value(header, 'Pin pitch', 'mm')
  assert.equal(header.dims[0], 6 * pitch)
  assert.equal(value(header, 'First to last center', 'mm'), 5 * pitch)
  const resistor = item('resistor')
  assert.equal(resistor.shape, 'cylinder')
  assert.equal(resistor.dims[0], value(resistor, 'Body diameter', 'mm'))
  assert.equal(resistor.dims[2], value(resistor, 'Body length', 'mm'))
  const ohms = value(resistor, 'Resistance', 'Ω')
  assert.equal(ohms, 27)
  const amps = value(resistor, 'Current', 'mA') / 1000
  const volts = value(resistor, 'Voltage', 'V')
  assert.equal(volts, amps * ohms)
  assert.equal(value(resistor, 'Power', 'W'), amps * volts)
})

test('time references start with a positive duration and preserve representative ratios', () => {
  const durations = catalog.filter((entry) => entry.category === 'Time')
  const seconds = (m) => m.value * units[m.unit][1]
  for (const entry of durations) {
    const first = entry.measures[0]
    assert.equal(units[first.unit][0], 'Time', entry.id)
    assert.ok(seconds(first) > 0, entry.id)
  }
  assert.ok(durations.includes(item('display-frame')))
  assert.ok(Math.abs(60 * seconds(item('display-frame').measures[0]) - 1) < 0.0001)
  assert.equal(seconds(item('light-pulse').measures[0]), 1e-9)
  assert.equal(seconds(item('clock-ticks').measures[0]), 1e-6)
  for (const m of item('day').measures) assert.equal(seconds(m), 86400)
})

test('public profiles are named JSON files with strictly scoped measurements', () => {
  const files = readdirSync(new URL('../profiles/', import.meta.url))
  assert.ok(files.includes('randall.json'))
  for (const file of files) {
    assert.ok(file.endsWith('.json'), file)
    assert.match(file.slice(0, -5), slug)
    const profile = json('../profiles/' + file)
    assert.ok(validProfile(profile), file)
    assert.ok(Object.keys(profile.measurements).length, file)
  }
  for (const [, unit] of Object.values(profileFields)) assert.ok(Object.hasOwn(units, unit))
})

test('profiles reject unrelated fields, blank names and invalid lengths', () => {
  const sample = { name: 'Demo', measurements: { handSpan: 190 } }
  assert.ok(validProfile(sample))
  for (const invalid of [
    null,
    [],
    {},
    { ...sample, name: ' ' },
    { ...sample, other: 'text' },
    { ...sample, measurements: [] },
    { ...sample, measurements: { unknown: 1 } },
    ...[null, '180', 0, -1, Infinity, NaN].map((height) => ({ ...sample, measurements: { height } })),
  ])
    assert.ok(!validProfile(invalid))
})

test('Galaxy S26 Ultra body measurements refer to the unadorned rectangular envelope', () => {
  const phone = item('galaxy-s26-ultra')
  assert.deepEqual(phone.dims, [78.1, 163.6, 7.9])
  assert.equal(value(phone, 'Mass', 'g'), 214)
  assert.equal(
    value(phone, 'Body bounding box', 'cm³'),
    +(phone.dims.reduce((n, d) => n * d, 1) / 1000).toFixed(2),
  )
  for (const entry of catalog.filter((i) => i.image)) {
    assert.match(entry.image, /^[a-z0-9-]+\.webp$/)
    assert.equal(
      readFileSync(new URL('../public/' + entry.image, import.meta.url)).toString('ascii', 8, 12),
      'WEBP',
    )
  }
})

test('the P1S case uses the manufacturer dimensions, separate from the build cube', () => {
  const volume = item('p1s')
  const body = item('p1s-body')
  assert.equal(body.shape, 'box')
  assert.deepEqual(body.dims, ['width', 'depth', 'height'].map((axis) => value(volume, 'Machine ' + axis, 'mm')))
  assert.deepEqual(body.source, volume.source)
  assert.equal(readFileSync(new URL('../public/' + body.image, import.meta.url)).toString('ascii', 8, 12), 'WEBP')
})

test('US office paper displays its long edge horizontally and its thickness as an example', () => {
  for (const [id, inches] of [['us-letter', 11], ['us-legal', 14]]) {
    const paper = item(id)
    const [long, short, thick] = paper.dims
    assert.equal(long, +(inches * 25.4).toFixed(1))
    assert.equal(short, +(8.5 * 25.4).toFixed(1))
    assert.equal(value(paper, 'Long edge', 'mm'), long)
    assert.equal(value(paper, 'Short edge', 'mm'), short)
    assert.equal(value(paper, 'Face area', 'cm²'), +(long * short / 100).toFixed(2))
    assert.equal(value(paper, 'Example thickness', 'µm'), thick * 1000)
    assert.equal(readFileSync(new URL('../public/' + paper.image, import.meta.url)).toString('ascii', 8, 12), 'WEBP')
  }
})
