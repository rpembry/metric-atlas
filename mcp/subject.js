import { axes, family, toUnit, poses, round } from '../src/comparison.js'
import { parseMeasure } from '../src/units.js'

export const words = (s) =>
  (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
export const contains = (text, phrase) => !!phrase && (' ' + text + ' ').includes(' ' + phrase + ' ')
export const names = (item) => [item.name, item.id, ...(item.aliases || [])].map(words)
const unitAliases = {
  millimeters: 'mm',
  millimetres: 'mm',
  centimeters: 'cm',
  centimetres: 'cm',
  meters: 'm',
  metres: 'm',
  kilograms: 'kg',
  grams: 'g',
  litres: 'L',
  liters: 'L',
  milliliters: 'mL',
  millilitres: 'mL',
  seconds: 's',
  milliseconds: 'ms',
  microseconds: 'µs',
  minutes: 'min',
  hours: 'h',
  newtons: 'N',
}
function unitOf(raw) {
  if (!raw) return null
  const name = raw.trim().toLowerCase()
  return parseMeasure('1 ' + raw.trim())?.unit || unitAliases[name] || unitAliases[name + 's']
}

const issue = (reason) => ({ status: 'needs_input', reason })
const body = /\b(case|enclosure|chassis|bench|outside|exterior|external|machine|overall|housing|body)\b/
const build =
  /\b(build|printable|printing space|print space|print volume|print area|usable space|usable print|print bed|bed area)\b/
const footprint =
  /\b(footprint|bed|print area|printable area|build area|bench space|base area|top view|width (and )?(by )?depth)\b/
const reach =
  /\b(reach|(?:pivot|shoulder) to (?:tool|tip|end effector|tcp)|(?:tool(?: center point| tip)?|tcp|end effector) to (?:pivot|shoulder))\b/
const specific = /\b(width|height|depth|thickness|diameter|clearance|span|distance|length)\b/
const expected = [
  [/\b(temperature|temp|freezing point|boiling point)\b/, 'Temperature'],
  [/\b(speed|velocity)\b/, 'Speed'],
  [/\b(mass|payload mass)\b/, 'Mass'],
  [/\b(angle|rotation|tilt)\b/, 'Angle'],
  [/\b(elapsed time|latency|duration|interval)\b/, 'Time'],
  [/\b(torque)\b/, 'Torque'],
  [/\b(force|thrust)\b/, 'Force'],
  [/\b(pressure)\b/, 'Pressure'],
  [/\b(density)\b/, 'Density'],
  [/\b(power)\b/, 'Power'],
  [/\b(voltage)\b/, 'Voltage'],
  [/\b(current)\b/, 'Current'],
]
function printerValues(item, text, unit, isBuild, isCase) {
  // Machine and build measures come from separate labeled rows in the live catalog.
  const exact = item.measures.find((m) => words(m.label) === text)
  const scalar =
    exact || (/\b(weight|mass)\b/.test(text) ? item.measures.find((m) => m.label === 'Machine mass') : null)
  if (scalar) return { value: scalar.value, unit: scalar.unit }
  if (/\b(temperature|temp|nozzle|speed|power|chamber)\b/.test(text))
    return issue('Supply the specific measurement or request a documented maximum.')
  if (isBuild && isCase) return issue('Choose either the external case or the nominal build envelope.')
  if (/\b(clearance|accessories|with spool|with holders)\b/.test(text))
    return issue(
      'Supply the operating clearances or accessory dimensions separately. They are not the case size.',
    )
  if (!isBuild && !isCase && !footprint.test(text))
    return issue('Specify case dimensions on the bench or nominal build space.')
  const prefix = isBuild ? 'Build' : 'Machine'
  const byLabel = (l) => item.measures.find((m) => m.label === prefix + ' ' + l)
  if (
    isBuild &&
    /\b(volume|capacity|litres|liters)\b/.test(text) &&
    !/\b(dimensions|axes|envelope|size)\b/.test(text) &&
    (!unit || family(unit) === 'Volume')
  ) {
    const m = byLabel('volume')
    if (!m) return issue('The nominal build volume is missing.')
    return { value: m.value, unit: m.unit }
  }
  if (unit && family(unit) !== 'Length')
    return issue('Choose an available printer measure and compatible unit.')
  const values = axes.map((label) => byLabel(label.toLowerCase())?.value)
  if (values.some((v) => v == null)) return issue('The catalog lacks one or more matching printer axes.')
  const requested = text.match(/\b(width|height|depth)\b/g)
  if (requested?.length === 1)
    return { value: values[['width', 'depth', 'height'].indexOf(requested[0])], unit: 'mm' }
  return { dimensions: footprint.test(text) ? values.slice(0, 2) : values, unit: 'mm' }
}

export function resolveSubject(input, catalog) {
  const meaning = words(input.meaning)
  const text = words([input.subject, input.meaning, input.subject_id].join(' '))
  const poseText = words([input.pose, input.orientation].join(' '))
  const pose =
    poses.find((p) => contains(poseText, p)) ||
    (/standing|vertical/.test(poseText) ? 'upright' : /horizontal|lying/.test(poseText) ? 'flat' : null)
  const known = input.subject_id
    ? catalog.find((i) => i.id === input.subject_id)
    : catalog.filter((i) => i.shape === 'printer').find((i) => names(i).some((n) => contains(text, n)))
  if (input.subject_id && !known)
    return issue('Unknown subject ID. Provide its measured value or dimensions instead.')
  const printer = known?.shape === 'printer' || known?.measures.some((m) => m.label === 'Machine width')
  const roleText = printer ? text : meaning
  const buildRole = build.test(roleText) || (printer && /\b(usable|internal|inside|bed)\b/.test(text))
  const caseRole =
    body.test(roleText) || (printer && !buildRole && (footprint.test(text) || known.shape !== 'printer'))
  const identity = words([text, known?.name].join(' '))
  let unit = unitOf(input.unit),
    { value, dimensions } = input
  const hide = !!input.private || /\b(private|sensitive|confidential|proprietary|nda|redacted)\b/.test(text)
  if (input.unit && !unit) return issue('Use an Atlas metric unit, such as mm, g, L, ms, N or °C.')
  if (value != null && dimensions) return issue('Provide one quantity or one ordered set of dimensions.')
  if (value == null && !dimensions) {
    if (!known) return issue('Supply a quantity and unit, ordered dimensions, or a known Atlas subject_id.')
    if (printer) {
      const machine =
        known.shape === 'printer'
          ? known
          : catalog.find((i) => i.shape === 'printer' && contains(words(known.name), words(i.name))) || known
      const data = printerValues(machine, meaning, unit, buildRole, caseRole)
      if (data.status) return data
      ;({ value, dimensions, unit } = data)
    } else {
      const m = known.measures.find((m) => words(m.label) === meaning)
      if (m) {
        value = m.value
        unit = m.unit
      } else if (known.dims && /\b(size|dimensions|footprint|envelope)\b/.test(meaning)) {
        dimensions = known.dims.slice(0, footprint.test(meaning) ? 2 : 3)
        unit = 'mm'
      } else return issue('Specify a documented subject measurement or supply its value and unit.')
    }
  }
  if (!unit) return issue('Supply the measurement unit.')
  const type = family(unit)
  const intended = expected.find(([test]) => test.test(meaning))?.[1]
  if (intended && type !== intended)
    return issue('The meaning calls for ' + intended.toLowerCase() + '. Check the unit.')
  if (value < 0 && ['Length', 'Mass', 'Area', 'Volume', 'Time', 'Density'].includes(type))
    return issue('Supply a nonnegative magnitude.')
  if (!dimensions && /\b(volume|capacity)\b/.test(meaning) && !['Length', 'Volume'].includes(type))
    return issue('Check the unit for volume.')
  const isReach = reach.test(meaning)
  if (buildRole && caseRole && printer)
    return issue('Compare the external case and nominal build space in separate calls.')
  const base = { identity, known, pose, hide, type, meaning, buildRole, caseRole }
  if (dimensions || isReach || /\b(width|thickness|diameter|length|height|depth)\b/.test(meaning)) {
    if (type !== 'Length') return issue('This measurement describes a length. Check the quantity and units.')
  }
  if (type === 'Length') {
    if (
      !dimensions &&
      !isReach &&
      /\b(distance|journey|travel)\b/.test(meaning) &&
      toUnit({ value, unit }, 'mm') >= 100000
    )
      return { ...base, unit, values: [value], view: 'quantity' }
    const values = (dimensions || [value]).map((value) => toUnit({ value, unit }, 'mm'))
    if (values.some((v) => !Number.isFinite(v) || v <= 0))
      return issue('Physical lengths must be finite and positive.')
    if (isReach && values.length > 1)
      return issue(
        'Provide the straight pivot-to-tool distance as one value. An envelope does not establish reach.',
      )
    if (footprint.test(meaning) && values.length > 2 && !/\b(height|envelope|3d)\b/.test(meaning))
      values.length = 2
    const kind = meaning.match(specific)?.[1] || 'length'
    let view = isReach ? 'reach' : 'length'
    if (values.length > 1)
      view = buildRole ? 'build' : caseRole ? 'case' : values.length === 2 ? 'footprint' : 'dimensions'
    return { ...base, kind, unit: 'mm', values, view }
  }
  if (dimensions || !Number.isFinite(value) || (unit === '°C' && value < -273.15))
    return issue('Check the quantity, dimensions and unit.')
  return { ...base, unit, values: [round(value)], view: 'quantity' }
}
