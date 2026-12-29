// Scale to the base for the family. Derived customary quantities use US definitions.
export const units = {
  '°': ['Angle', 1],
  rad: ['Angle', 180 / Math.PI],
  turn: ['Angle', 360],
  gon: ['Angle', 0.9],
  '′': ['Angle', 1 / 60],
  '″': ['Angle', 1 / 3600],
  ns: ['Time', 1e-9],
  µs: ['Time', 1e-6],
  ms: ['Time', 0.001],
  s: ['Time', 1],
  min: ['Time', 60],
  h: ['Time', 3600],
  d: ['Time', 86400],
  mm: ['Length', 1],
  cm: ['Length', 10],
  m: ['Length', 1000],
  km: ['Length', 1e6],
  µm: ['Length', 0.001],
  nm: ['Length', 1e-6],
  'mm²': ['Area', 0.01],
  'cm²': ['Area', 1],
  'm²': ['Area', 10000],
  'cm³': ['Volume', 1],
  mL: ['Volume', 1],
  L: ['Volume', 1000],
  'm³': ['Volume', 1e6],
  g: ['Mass', 1],
  kg: ['Mass', 1000],
  mg: ['Mass', 0.001],
  '°C': ['Temperature', 1],
  'km/h': ['Speed', 1],
  'm/s': ['Speed', 3.6],
  kPa: ['Pressure', 1],
  Pa: ['Pressure', 0.001],
  N: ['Force', 1],
  'N·m': ['Torque', 1],
  'g/cm³': ['Density', 1],
  'kg/m³': ['Density', 0.001],
  J: ['Energy', 1],
  kJ: ['Energy', 1000],
  Wh: ['Energy', 3600],
  W: ['Power', 1],
  V: ['Voltage', 1],
  mA: ['Current', 0.001],
  A: ['Current', 1],
  Ω: ['Resistance', 1],
}
export function num(n) {
  if (n && Math.abs(n) < 0.0001) return n.toExponential(2)
  return n.toLocaleString('en-US', { maximumSignificantDigits: 5 })
}
export function imperial({ value, unit }) {
  const [type, scale] = units[unit],
    n = value * scale,
    a = Math.abs(n)
  const q = (v, u) => v.toLocaleString('en-US', { maximumSignificantDigits: 4 }) + ' ' + u
  switch (type) {
    case 'Length':
      return a >= 160934.4
        ? q(n / 1609344, 'mi')
        : a >= 1000
          ? q(n / 304.8, 'ft')
          : a < 0.1
            ? q(n / 0.0254, 'mil')
            : q(n / 25.4, 'in')
    case 'Area':
      return a >= 929 ? q(n / 929.0304, 'ft²') : q(n / 6.4516, 'in²')
    case 'Volume':
      return unit === 'cm³'
        ? q(n / 16.387064, 'in³')
        : unit === 'm³'
          ? q(n / 28316.846592, 'ft³')
          : a >= 3785
            ? q(n / 3785.411784, 'US gal')
            : q(n / 29.5735295625, 'US fl oz')
    case 'Mass':
      return a >= 453.59237 ? q(n / 453.59237, 'lb') : q(n / 28.349523125, 'oz')
    case 'Temperature':
      return q(n * 1.8 + 32, '°F')
    case 'Speed':
      return q(n / 1.609344, 'mph')
    case 'Pressure':
      return q(n / 6.894757293, 'psi')
    case 'Force':
      return q(n / 4.448221615, 'lbf')
    case 'Torque':
      return q(n / 1.355817948, 'lbf·ft')
    case 'Density':
      return q(n * 62.4279606, 'lb/ft³')
    case 'Energy':
      return q(n / 1055.055853, 'BTU')
    case 'Power':
      return q(n / 745.699872, 'hp')
    default:
      return q(value, unit) + ' · same unit'
  }
}
export const fmt = ({ value, high, unit }) =>
  num(value) + (high == null ? '' : '–' + num(high)) + (['°', '′', '″'].includes(unit) ? '' : ' ') + unit
export function parseMeasure(text) {
  const match = text
    .trim()
    .replace(/^−/, '-')
    .match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*(.+)$/)
  if (!match) return null
  const raw = match[2]
    .replace(/^(?:(?:deg(?:rees?)?|°)\s*)?c(?:elsius)?$|^℃$/i, '°C')
    .replace(/^(deg|degrees?)$/i, '°')
    .replace(/^radians?$/i, 'rad')
    .replace(/^(turns?|rev)$/i, 'turn')
    .replace(/^(grad|gradians?)$/i, 'gon')
    .replace(/^(arcmin|arcminutes?|')$/i, '′')
    .replace(/^(arcsec|arcseconds?|")$/i, '″')
    .replace('μ', 'µ')
    .replace(/^u([ms])$/i, 'µ$1')
    .replace('^', '')
    .replace('2', '²')
    .replace('3', '³')
  const unit = Object.keys(units).find((k) => k.toLowerCase() === raw.toLowerCase())
  return unit && Number.isFinite(+match[1]) ? { value: +match[1], unit } : null
}
// A sheet's adjacent low and high endpoints represent one inclusive range.
// Keep individual measurements available on the detail page for reverse search.
export function readings(item) {
  if (item.category !== 'Temperature') return item.measures
  const result = []
  for (let i = 0; i < item.measures.length; i++) {
    const m = item.measures[i]
    const channel = /^(Nozzle|Bed|Chamber) low$/.exec(m.label)?.[1]
    const next = item.measures[i + 1]
    if (channel && next?.label === channel + ' high') {
      result.push({ ...m, label: channel, high: next.value })
      i++
    } else result.push(m)
  }
  return result
}
export function distance(m, value) {
  return Math.max(m.value - value, value - (m.high ?? m.value), 0)
}
export function grade(m, guess) {
  const gap = distance(m, guess)
  if (m.unit === '°C') {
    const band = m.high != null
    return {
      ok: gap <= (band ? 0 : 2),
      feedback:
        band && !gap ? 'Inside the published range' : num(gap) + (band ? ' °C outside the range' : ' °C off'),
    }
  }
  const error = gap / Math.abs(m.value)
  return { ok: error <= 0.15, feedback: num(error * 100) + '% off' }
}
export function nearest(item, target) {
  const [group, scale] = units[target.unit]
  const list = readings(item).slice()
  item.dims?.forEach((value, i) => list.push({ label: ['Width', 'Depth', 'Height'][i], unit: 'mm', value }))
  return list
    .filter((m) => units[m.unit][0] === group)
    .map((m) => ({
      ...m,
      delta:
        group === 'Temperature'
          ? distance(m, target.value)
          : Math.abs(m.value * units[m.unit][1] - target.value * scale),
    }))
    .sort((a, b) => a.delta - b.delta)[0]
}
export function parseSize(s) {
  const fields = s?.trim().split(/\s*[x×]\s*/i)
  if (
    !fields ||
    ![2, 3].includes(fields.length) ||
    fields.some((x) => !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(x) || !Number.isFinite(+x) || +x <= 0)
  )
    return null
  return fields.map(Number)
}
export const profileFields = {
  height: ['Height', 'cm'],
  handSpan: ['Hand span', 'mm'],
  palmWidth: ['Palm width', 'mm'],
  handLength: ['Hand length', 'mm'],
  stride: ['Stride length', 'cm'],
  footLength: ['Foot length', 'mm'],
  footWidth: ['Foot width', 'mm'],
  heelWidth: ['Heel width (50 mm forward)', 'mm'],
  weight: ['Body mass', 'kg'],
}
export function validProfile(profile) {
  return (
    profile &&
    Object.keys(profile).every((k) => ['name', 'measurements'].includes(k)) &&
    typeof profile.name === 'string' &&
    !!profile.name.trim() &&
    profile.measurements &&
    typeof profile.measurements === 'object' &&
    !Array.isArray(profile.measurements) &&
    Object.entries(profile.measurements).every(
      ([k, v]) => Object.hasOwn(profileFields, k) && Number.isFinite(v) && v > 0,
    )
  )
}
