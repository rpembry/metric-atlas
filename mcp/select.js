import { additions, duplicates } from './additions.js'
import { resolveSubject, words, contains, names } from './subject.js'
import {
  atlas,
  catalogURL,
  family,
  physicalSpans,
  envelope,
  measureKey,
  decodeComparison,
  updateComparison,
  describe,
  publicMeasurements,
  toUnit,
} from '../src/comparison.js'

// Identity is an exclusion, never a preference. A new model or a different
// variant of the same subject is usually no help in imagining its scale.
const siblings = [
  /\b(printers?|3d printer|print bed|build volume|build space|bambu lab|p1s|creator 5 pro|ender 3)\b/,
  /\b(paper|letter sheet|legal sheet|a[0-6]|notebook sheet)\b/,
  /\b(phones?|smartphones?|iphone\w*|galaxy|pixel phone|handsets?)\b/,
  /\b(pcb|pcbs|circuit boards?|dev boards?|printed circuit)\b/,
  /\b(arms?|manipulator|robotic gripper)\b/,
  /\b(cards?|bankcard|bankcards)\b/,
  /\b(basketballs?|tennis balls?|baseballs?|soccer balls?|footballs?|balls?)\b/,
  /\b(bottle|flask)\b/,
  /\b(mug|cup)\b/,
  /\b(batter(?:y|ies)|aa cell)\b/,
  /\b(pencils?|pens?)\b/,
  /\b(filament|spools?|pla|petg|asa|abs|tpu)\b/,
  /\b(cars?|vehicles?|hatchback|sedan)\b/,
  /\b(tables?|desk)\b/,
  /\b(swimming pool|pool length|lap pool)\b/,
  /\b(foot length|foot width|feet|foot|heel)\b/,
]
const specialist =
  /\b(printer|p1s|creator 5 pro|circuit board|resistor|microcontroller|pin header|copper trace|stepper|filament|nozzle|pei|chamber|bambu|flashforge|aluminum cube|kilogram weight)\b/
const domains = [
  [/\b(engineer|maker|electronics|electrical|soldering|technician)\w*\b/, /Electronics|Workshop/],
  [/\b(athlete|sports?|player|swimmer|coach)\w*\b/, /Sports/],
  [/\b(mechanic|machinist|craft|workshop)\w*\b/, /Workshop/],
]
function relevance(i, s, input) {
  const terms = names(i),
    name = words(i.name + ' ' + i.id)
  if (
    i.id === s.known?.id ||
    terms.some((n) => contains(s.identity, n)) ||
    siblings.some((re) => re.test(s.identity) && re.test(name))
  )
    return null
  const explicit = (input.familiar_items || []).some((f) => {
    const item = words(f)
    return terms.some((t) => t === item || (item.length > 2 && contains(t, item)))
  })
  const audience = words(input.audience)
  const domain = domains.some(([re, group]) => re.test(audience) && group.test(i.category))
  const technical = specialist.test(name) || i.shape === 'printer'
  if (technical && !explicit && !domain && ['Length', 'Volume', 'Mass', 'Area'].includes(s.type)) return null
  const familiar = i.personal || /^(Everyday|Sports|Nature)$/.test(i.category)
  const score =
    (explicit ? 0.9 : 0) +
    (domain ? 0.32 : 0) +
    (familiar ? 0.29 : 0.13) -
    (technical ? 0.36 : 0) -
    (i.source.url ? 0 : 0.1)
  return {
    score,
    reason: explicit
      ? 'The audience knows this reference'
      : i.personal
        ? 'This is a recorded personal measurement'
        : domain
          ? 'This is familiar to the specified audience'
          : familiar
            ? 'This is a recognizable everyday reference'
            : 'The Atlas documents this measurement',
  }
}

function* candidates(i, s) {
  const n = s.values.length
  if (n > 1) {
    for (const turn of [false, true]) {
      const m = envelope(i, n, turn)
      if (!m) continue
      yield {
        key: 'box' + n + (turn ? 'r' : ''),
        values: m.values,
        bonus: (turn ? -0.015 : 0) + (i.shape === 'box' ? 0.2 : 0),
      }
    }
    return
  }
  if (s.view === 'length' || s.view === 'reach') {
    for (const m of physicalSpans(i)) {
      const label = words(m.label)
      const thin = /thickness/.test(label)
      if (thin && s.kind !== 'thickness') continue
      if (
        s.view === 'reach' &&
        /width|diameter|height|short edge/.test(label) &&
        Math.max(...(i.dims || [0])) > 1.4 * toUnit(m, 'mm')
      )
        continue
      let bonus = contains(label, s.kind) ? 0.21 : 0
      if (s.view === 'reach' && !i.personal && /length|edge/.test(label)) bonus += 0.08
      if (s.kind === 'thickness' && !thin) bonus -= 0.48
      if (s.pose === 'upright' && /height/.test(label)) bonus += 0.35
      if (s.pose === 'flat' && /height/.test(label) && i.shape === 'cylinder') bonus -= 0.2
      yield { key: measureKey(m), values: [toUnit(m, 'mm')], bonus }
    }
    return
  }
  for (const m of i.measures) {
    if (family(m.unit) !== s.type) continue
    const label = words(m.label)
    if (s.type === 'Length' && !/distance/.test(label)) continue
    // A capacity, outer volume, face area and surface area describe different things.
    if (s.type === 'Volume') {
      if (/capacity|hold|fill|liquid|fluid/.test(s.meaning) && !/capacity|water|volume of water/.test(label))
        continue
      if (/outer|displacement|solid/.test(s.meaning) && /capacity/.test(label)) continue
    }
    if (s.type === 'Area' && /footprint|face/.test(s.meaning) && /surface area|cross section/.test(label))
      continue
    if (s.type === 'Temperature') {
      const channel = s.meaning.match(/\b(nozzle|bed|chamber)\b/)?.[1]
      if (channel && /nozzle|bed|chamber/.test(label) && !contains(label, channel)) continue
      if (/maximum|low|high/.test(label) && !/limit|maximum|range/.test(s.meaning)) continue
    }
    yield { key: measureKey(m), values: [toUnit(m, s.unit)], bonus: 0 }
  }
}
function rank(items, s, input) {
  const best = []
  for (const i of items) {
    const familiarity = relevance(i, s, input)
    if (!familiarity) continue
    for (const candidate of candidates(i, s)) {
      const gaps = candidate.values.map((v, k) => {
        const a = s.values[k]
        if (s.type === 'Temperature') return Math.log1p(Math.abs(v - a) / 15)
        if (a === v) return 0
        if (!a || !v || a / v < 0) return Infinity
        return Math.abs(Math.log(a / v))
      })
      const worst = Math.max(...gaps)
      // Reject comparisons that are several orders of magnitude apart, or
      // where a good width hides an unusable height, before scoring context.
      const limit = s.type === 'Temperature' ? Math.log1p(80 / 15) : Math.log(s.type === 'Length' ? 3.5 : 5)
      if (worst > limit) continue
      const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length
      const score = familiarity.score + candidate.bonus - 0.65 * mean - 0.55 * worst
      best.push({ item: i, ...candidate, score, reason: familiarity.reason })
    }
  }
  return best.sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id))[0]
}

function gap(catalog, s, input) {
  const reviewed = additions.filter((i) => !duplicates(i, catalog).length)
  const option = rank(reviewed, s, input)
  const result = {
    status: 'no_match',
    catalog: catalogURL,
    checked: catalog.length,
    reason: 'The live catalog has no suitable independent reference for the requested quantity and scale.',
  }
  if (!option)
    return {
      ...result,
      nextSteps:
        'No verified suggestion fits this scale. Research a familiar everyday reference for this quantity, check names and dimensions for duplicates and confirm a primary source before proposing it.',
    }
  const { id, name, measures, source, note, dims } = option.item
  return {
    ...result,
    suggestion: { id, name, measures, source, note, dims, duplicates: duplicates(option.item, catalog) },
    nextSteps:
      'With explicit approval for this reference, call stage_reference with its ID. After review and publication, rerun compare_measurement with the original input.',
  }
}

export function compare(input, data, profile) {
  const { catalog, profiles } = data
  const s = resolveSubject(input, catalog)
  if (s.status) return s
  const personal = profile && input.personal !== false
  if (personal && !Object.hasOwn(profiles, profile))
    return {
      status: 'lookup_failed',
      reason: 'The configured public profile is unavailable. Check its slug or disable personal references.',
    }
  const pool = personal ? [...catalog, ...publicMeasurements({ [profile]: profiles[profile] })] : catalog
  const winner = rank(pool, s, input)
  if (!winner) return gap(catalog, s, input)
  const { item, key } = winner
  const params = new URLSearchParams({ ref: item.id, axis: key, view: s.view, unit: s.unit })
  if (item.profile) params.set('profile', item.profile)
  if (s.kind) params.set('kind', s.kind)
  if (s.pose) params.set('pose', s.pose)
  if (s.values.length === 1 && (s.type === 'Length' || s.type === 'Volume') && (s.caseRole || s.buildRole))
    params.set('role', s.buildRole ? 'build' : 'case')
  if (!s.hide) params.set('v', s.values.join(','))
  const decoded = decodeComparison(pool, params)
  if (!decoded) throw new Error('Comparison cannot be decoded by the Atlas')
  const result = updateComparison(decoded, s.values)
  const { id, name, source } = item
  const reference = { id, name, source, ...(item.profile ? { profile: item.profile } : {}) }
  if (!source.url) reference.source = { ...source, url: atlas + '#item/' + id }
  const why =
    s.view === 'reach'
      ? 'its straight span can be lined up with the pivot and tool'
      : s.values.length > 1
        ? 'its bounding dimensions are comparable on all requested axes'
        : s.type === 'Length'
          ? 'its physical span is close to the requested length'
          : 'it provides a comparable ' + s.type.toLowerCase() + ' reading'
  return {
    ...result,
    status: 'match',
    reference,
    catalog: catalogURL,
    reason: winner.reason + ' and ' + why + '.',
    comparison: describe(result),
    private: s.hide,
    ...(s.known ? { subjectSource: s.known.source } : {}),
    ...(s.hide
      ? {
          linkInstructions:
            'The shareable link omits the subject values. Enter them locally to see the comparison.',
        }
      : {}),
  }
}
