import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { createServer } from '../mcp/tools.js'
import { validateCatalog } from '../mcp/catalog.js'
import { compare } from '../mcp/select.js'
import { catalogURL, decodeComparison, publicMeasurements } from '../src/comparison.js'

const json = (path) => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'))
const snapshot = validateCatalog({
  version: 1,
  catalog: json('src/catalog.json'),
  profiles: { randall: json('profiles/randall.json') },
})
const reach = {
  subject: 'robot arm',
  meaning: 'pivot-to-tool reach',
  value: 300,
  unit: 'mm',
  pose: 'extended',
}
const run = (args) => compare(args, snapshot, 'randall')
function verify(result) {
  assert.equal(result.status, 'match')
  const url = new URL(result.link)
  assert.equal(url.origin, 'https://metric.synaptogenesis.dev')
  assert.ok(url.hash.startsWith('#scale?'))
  const decoded = decodeComparison(
    [...snapshot.catalog, ...publicMeasurements(snapshot.profiles)],
    new URLSearchParams(url.hash.split('?')[1]),
  )
  assert.equal(decoded.reference.id, result.reference.id)
  for (const key of ['subject', 'measurement', 'alignment', 'differences', 'ratios', 'notice', 'link'])
    assert.deepEqual(decoded[key], result[key])
  return decoded
}
test('reach uses a physical span with a shared pivot, independent of catalog order and model size', () => {
  const result = run(reach)
  verify(result)
  assert.equal(result.subject.view, 'reach')
  assert.equal(result.subject.values[0], 300)
  assert.ok(result.measurement.values[0] >= 250 && result.measurement.values[0] <= 350)
  assert.match(result.alignment, /pivot.*tool/)
  assert.match(result.reference.source.url, /^https:/)
  assert.doesNotMatch(result.measurement.labels[0], /distance|circumference/i)
  assert.equal(result.differences[0], 300 - result.measurement.values[0])
  assert.equal(
    compare(reach, { ...snapshot, catalog: snapshot.catalog.toReversed() }, 'randall').reference.id,
    result.reference.id,
  )
  assert.equal(run({ ...reach, value: 0.3, unit: 'm' }).link, result.link)
  const withoutPaper = { ...snapshot, catalog: snapshot.catalog.filter((i) => !i.name.includes('paper')) }
  assert.equal(compare(reach, withoutPaper).status, 'match')
  const familiar = run({ ...reach, familiar_items: ['water bottle'] })
  assert.equal(familiar.reference.id, 'water-bottle')
  assert.notEqual(familiar.reference.id, result.reference.id)
})
test('subject variants and project-only names cannot become the yardstick', () => {
  for (const [subject, value, exclude] of [
    ['phone', 163.6, 'galaxy-s26-ultra'],
    ['arm', 300, 'desktop-arm'],
    ['A4 paper', 297, 'paper'],
    ['tennis ball', 67, 'tennis-ball'],
  ]) {
    const r = run({ meaning: 'length', subject, value, unit: 'mm', familiar_items: [exclude] })
    verify(r)
    assert.notEqual(r.reference.id, exclude)
    if (subject.includes('paper')) assert.doesNotMatch(r.reference.name, /paper/i)
  }
  const pcb = run({ subject: 'circuit board', meaning: 'footprint', unit: 'mm', dimensions: [80, 50] })
  verify(pcb)
  assert.notEqual(pcb.reference.id, 'pcb')
  assert.equal(pcb.subject.values.length, 2)
})
test('case, bed and nominal print space resolve separate axes for both printers', () => {
  for (const [subject_id, size] of [
    ['p1s', [389, 389, 458]],
    ['creator-5-pro', [441, 411, 460]],
  ]) {
    for (const [meaning, view, values] of [
      ['case on the bench', 'case', size],
      ['external footprint', 'case', size.slice(0, 2)],
      ['usable print space', 'build', [256, 256, 256]],
      ['printable area', 'build', [256, 256]],
    ]) {
      const r = run({ subject_id, meaning, familiar_items: ['P1S', 'Creator 5 Pro'] })
      verify(r)
      assert.deepEqual(r.subject.values, values)
      assert.equal(r.subject.view, view)
      assert.doesNotMatch(r.reference.id, /p1s|creator-5/)
      assert.match(r.notice, view === 'build' ? /nominal/i : /clearance/i)
    }
    assert.equal(run({ subject_id, meaning: 'size' }).status, 'needs_input')
    assert.equal(run({ subject_id, meaning: 'bed temperature' }).status, 'needs_input')
  }
  assert.deepEqual(run({ subject: 'P1S case', meaning: 'width' }).subject.values, [389])
  assert.deepEqual(run({ subject: 'P1S build space', meaning: 'width' }).subject.values, [256])
  const vol = run({ subject_id: 'p1s', meaning: 'build volume' })
  assert.deepEqual(vol.subject.values, [16.78])
  assert.equal(vol.subject.unit, 'L')
  assert.match(vol.notice, /nominal/i)
})
test('pin the authorized public profile independently from any browser-local settings', () => {
  const input = { meaning: 'length', value: 283.5, unit: 'mm', familiar_items: ['foot length'] }
  const r = run(input)
  verify(r)
  assert.equal(r.reference.profile, 'randall')
  assert.match(r.notice, /approximate/i)
  assert.equal(compare(input, snapshot).reference.profile, undefined)
  assert.equal(run({ ...input, personal: false }).reference.profile, undefined)
  assert.equal(compare(input, snapshot, 'missing').status, 'lookup_failed')
})
test('quantity families, signed Celsius, exact ratios and invalid or ambiguous input', () => {
  for (const [meaning, unit, value] of [
    ['mass', 'g', 595],
    ['delay', 'ms', 16],
    ['temperature', '°C', 0],
    ['duration', 'µs', 1],
    ['angle', '°', 90],
    ['speed', 'm/s', 5],
  ]) {
    const r = run({ meaning, unit, value })
    verify(r)
    assert.equal(r.measurement.unit, unit)
    if (unit === '°C') assert.deepEqual(r.ratios, [null])
  }
  for (const args of [
    { meaning: 'mass', unit: 'mL', value: 50 },
    { meaning: 'mass', unit: 'g', value: -1 },
    { meaning: 'nozzle temperature', unit: 'mm', value: 220 },
    { meaning: 'reach', dimensions: [400, 160, 350], unit: 'mm' },
    { meaning: 'reach', value: 300 },
    { meaning: 'width with case', subject_id: 'galaxy-s26-ultra' },
  ]) {
    assert.equal(run(args).status, 'needs_input')
  }
})
test('URLs never include subject names, free text, or private measurements', () => {
  const request = {
    ...reach,
    subject: 'robot ProjectX',
    pose: 'extended ProjectX',
    audience: 'ProjectX',
    value: 301.76,
  }
  assert.doesNotMatch(JSON.stringify(run(request)), /ProjectX/i)
  const privateResult = run({ ...request, private: true })
  assert.equal(privateResult.subject.values[0], 301.76)
  assert.doesNotMatch(privateResult.link, /301|ProjectX|[?&]v=/i)
  assert.equal(run({ ...request, subject: 'private robot' }).private, true)
})

async function client(t, options) {
  const c = new Client({ name: 'atlas-tests', version: '1.0.0' })
  const server = createServer(options)
  const [a, b] = InMemoryTransport.createLinkedPair()
  await Promise.all([server.connect(b), c.connect(a)])
  t.after(async () => {
    await c.close()
    await server.close()
  })
  return c
}
test('real MCP discovery, fresh GET per request, and lookup failures are distinct from gaps', async (t) => {
  const replies = [
    Response.json(snapshot),
    new Response(null, { status: 503 }),
    Response.json({ version: 1, catalog: [], profiles: {} }),
    Response.json({ version: 1, catalog: [null] }),
    new Response('oops'),
    null,
  ]
  let calls = 0
  const c = await client(t, {
    request: async (url, opts) => {
      calls++
      assert.equal(url, catalogURL)
      assert.equal(opts.body, undefined)
      assert.equal(opts.cache, 'no-store')
      const next = replies.shift()
      if (!next) throw new Error('offline')
      return next
    },
  })
  const tools = (await c.listTools()).tools
  assert.equal(tools.find((t) => t.name === 'compare_measurement').annotations.readOnlyHint, true)
  assert.equal(tools.find((t) => t.name === 'stage_reference').annotations.readOnlyHint, false)
  const call = () => c.callTool({ name: 'compare_measurement', arguments: reach })
  verify((await call()).structuredContent)
  for (let i = 0; i < 5; i++) {
    const reply = await call()
    assert.ok(reply.isError)
    assert.equal(reply.structuredContent.status, 'lookup_failed')
    assert.ok(!reply.structuredContent.suggestion)
  }
  assert.equal(calls, 6)
})
test('MCP gap → approved local addition → simulated deployment → live reread, without publishing the subject', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'metric-atlas-'))
  t.after(() => rmSync(root, { force: true, recursive: true }))
  mkdirSync(join(root, 'src'))
  const path = join(root, 'src/catalog.json')
  const original = JSON.stringify(snapshot.catalog)
  writeFileSync(path, original)
  let current = snapshot
  const c = await client(t, { root, request: async () => Response.json(current) })
  const input = { subject: 'synthetic prototype', meaning: 'span', value: 48, unit: 'm' }
  const lookup = async () =>
    (await c.callTool({ name: 'compare_measurement', arguments: input })).structuredContent
  const gap = await lookup()
  // The test remains valid once a suggested reference joins the public catalog.
  if (gap.status === 'match') {
    verify(gap)
    return
  }
  assert.equal(gap.status, 'no_match')
  assert.equal(gap.suggestion.id, 'olympic-pool')
  assert.deepEqual(gap.suggestion.duplicates, [])
  assert.ok(gap.suggestion.source.url.startsWith('https://'))
  const add = async (authorized) =>
    (await c.callTool({ name: 'stage_reference', arguments: { id: gap.suggestion.id, authorized } }))
      .structuredContent
  assert.equal((await add(false)).status, 'authorization_required')
  assert.equal(readFileSync(path, 'utf8'), original)
  assert.equal((await add(true)).status, 'staged')
  const file = readFileSync(path, 'utf8')
  assert.doesNotMatch(file, /synthetic prototype/)
  assert.equal((await lookup()).status, 'no_match')
  assert.equal((await add(true)).status, 'duplicate')
  current = validateCatalog({ ...snapshot, catalog: JSON.parse(file) })
  const rerun = await lookup()
  assert.equal(rerun.reference.id, 'olympic-pool')
  assert.deepEqual(rerun.differences, [-2000])
})
