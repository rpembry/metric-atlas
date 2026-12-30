// The web view and MCP server use the same measurements, axis order and arithmetic.
// Only the public ID, verified measure key, fixed enums and shareable numbers cross the link.
import { units, profileFields, num } from './units.js'

export const atlas = 'https://metric.synaptogenesis.dev/'
export const catalogURL = atlas + 'atlas-v1.json'
export const axes = ['Width', 'Depth', 'Height']
export const poses = ['extended', 'upright', 'flat', 'folded']
export function publicMeasurements(profiles) {
  return Object.entries(profiles).flatMap(([slug, profile]) =>
    Object.entries(profile.measurements).map(([key, value]) => {
      const [label, unit] = profileFields[key]
      return {
        id: 'personal-' + key,
        profile: slug,
        personal: true,
        category: 'Personal',
        name: profile.name + '’s ' + label.toLowerCase(),
        measures: [{ label, value, unit }],
        note:
          slug === 'randall' && /^(foot|heel)/.test(key)
            ? 'Approximate measurement from a right-foot tracing. The printed grid scale was not independently verified.'
            : 'Self-reported measurement from a public profile.',
        source: {
          title: 'Public profile · ' + profile.name,
          url: 'https://github.com/rpembry/metric-atlas/blob/main/profiles/' + slug + '.json',
        },
      }
    }),
  )
}

export const round = (n) => Number(n.toPrecision(11))
export const measureKey = (m) =>
  m.label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
export const family = (unit) => units[unit]?.[0]
export const toUnit = (m, unit) => round((m.value * units[m.unit][1]) / units[unit][1])
const asMM = (m) => toUnit(m, 'mm')

// A silhouette's artist-supplied size is not evidence for a physical axis.
// Only model edges that correspond to documented spans may be selected.
export function physicalSpans(item) {
  return item.measures.filter(
    (m) =>
      family(m.unit) === 'Length' &&
      m.value > 0 &&
      (item.personal ||
        (item.dims &&
          !/sample|pitch|circumference|diagonal|lever arm|trace|travel|distance|first to last/i.test(
            m.label,
          ) &&
          item.dims.some((n) => Math.abs(n - asMM(m)) < 1e-6))),
  )
}

export function envelope(item, count, turned = false) {
  if (!item.dims || item.personal) return null
  const spans = physicalSpans(item)
  const order = (turned ? [1, 0, 2] : [0, 1, 2]).slice(0, count)
  const mapped = order.map((k) => {
    const candidates = spans.filter((m) => Math.abs(asMM(m) - item.dims[k]) < 1e-6)
    return candidates.find((m) => m.label.toLowerCase().endsWith(axes[k].toLowerCase())) || candidates[0]
  })
  if (mapped.some((m) => !m)) return null
  return { values: mapped.map(asMM), labels: mapped.map((m) => m.label), unit: 'mm', turned }
}

function alignment(subject, m, ref) {
  const [label] = m.labels
  const pose = subject.pose ? ' (' + subject.pose + ')' : ''
  const edge =
    label === 'Length' && ref.shape === 'box' && m.values[0] === Math.max(...ref.dims)
      ? 'long edge'
      : label.toLowerCase()
  switch (subject.view) {
    case 'reach':
      return `Line up the start of the ${edge} of ${ref.name} with the pivot. Follow the straight line to the tool tip${pose}. Leave the base out.`
    case 'length':
      return `Align one end of the ${label.toLowerCase()} with the start of the subject’s ${subject.labels[0].toLowerCase()}${pose}. Compare the far ends.`
    case 'quantity':
      return `Compare the same quantity in ${m.unit} against the reference’s ${label.toLowerCase()}.`
    default:
      return (
        (m.turned ? 'Rotate the reference a quarter turn on the bench. ' : '') +
        `Align the front-left corners and bottom faces of both bounding boxes${pose}. ` +
        (new Set(m.labels).size === 1
          ? `Use the ${label.toLowerCase()} along each axis.`
          : `Compare ${m.labels.map((l) => l.toLowerCase()).join(', then ')} in order.`)
      )
  }
}
export function updateComparison(result, values) {
  const { measurement: m, subject } = result
  if (
    values.length &&
    (values.length !== subject.labels.length ||
      values.some(
        (n) =>
          !Number.isFinite(n) ||
          (subject.view !== 'quantity' && n <= 0) ||
          (subject.unit === '°C' && n < -273.15),
      ))
  )
    return null
  const ratios = values.map((n, k) => (m.unit === '°C' || m.values[k] === 0 ? null : round(n / m.values[k])))
  const differences = values.map((n, k) => round(n - m.values[k]))
  return { ...result, subject: { ...subject, values }, differences, ratios }
}
const lengthLabels = [
  'length',
  'width',
  'height',
  'depth',
  'thickness',
  'diameter',
  'clearance',
  'span',
  'distance',
]
const multi = ['footprint', 'case', 'build', 'dimensions']
export function decodeComparison(catalog, params) {
  const ref = catalog.find((i) => i.id === params.get('ref') && (i.profile ?? null) === params.get('profile'))
  if (!ref) return null
  const view = params.get('view'),
    key = params.get('axis'),
    pose = params.get('pose')
  if (pose && !poses.includes(pose)) return null
  const unit = params.get('unit') || 'mm'
  if (!Object.hasOwn(units, unit)) return null
  let measurement, labels
  if (multi.includes(view)) {
    const match = /^box([23])(r?)$/.exec(key)
    if (!match || unit !== 'mm') return null
    measurement = envelope(ref, +match[1], !!match[2])
    if (!measurement) return null
    labels = axes.slice(0, measurement.values.length)
    if (view === 'case' || view === 'build')
      labels = labels.map((l) => (view === 'case' ? 'Case ' : 'Build ') + l.toLowerCase())
  } else {
    const m = ref.measures.find((m) => measureKey(m) === key)
    if (!m || family(m.unit) !== family(unit)) return null
    if (view === 'reach' || view === 'length') {
      if (unit !== 'mm' || !physicalSpans(ref).includes(m)) return null
      const label = params.get('kind') || 'length'
      if (!lengthLabels.includes(label)) return null
      labels = [view === 'reach' ? 'Reach' : label[0].toUpperCase() + label.slice(1)]
    } else if (view === 'quantity') labels = [family(unit)]
    else return null
    measurement = { values: [toUnit(m, unit)], unit, labels: [m.label] }
  }
  const role = params.get('role')
  if (role && !['case', 'build'].includes(role)) return null
  if (role && labels.length === 1)
    labels[0] = (role === 'case' ? 'Case ' : 'Build ') + labels[0].toLowerCase()
  const subject = { values: [], labels, unit, view, pose }
  const query = new URLSearchParams({ ref: ref.id, axis: key, view })
  if (ref.profile) query.set('profile', ref.profile)
  if (view === 'length') query.set('kind', labels[0].toLowerCase())
  if (unit !== 'mm') query.set('unit', unit)
  if (pose) query.set('pose', pose)
  if (role) query.set('role', role)
  const values = params.has('v')
    ? params
        .get('v')
        .split(',')
        .map((s) => (s.trim() ? Number(s) : NaN))
    : []
  if (params.has('v')) {
    query.set('v', values.join(','))
  }
  const notice = [
    view === 'build' || role === 'build'
      ? 'Nominal build envelope. Exclusions, supports and slicer settings can reduce usable space.'
      : '',
    view === 'case' || role === 'case'
      ? 'Case dimensions exclude operating clearance for cables, doors and accessories.'
      : '',
    ref.personal
      ? ref.note
      : !ref.source.url || measurement.labels.some((l) => /example/i.test(l))
        ? 'Illustrative Atlas example. Actual objects vary.'
        : '',
    ref.shape === 'printer'
      ? 'This reference shows nominal build space, separate from the printer case.'
      : '',
    ref.shape === 'sphere' && labels.length > 1
      ? 'The square outline bounds the sphere. Its contact area is smaller.'
      : '',
  ]
    .filter(Boolean)
    .join(' ')
  return updateComparison(
    {
      reference: ref,
      subject,
      measurement,
      notice,
      alignment: alignment(subject, measurement, ref),
      link: atlas + '#scale?' + query,
    },
    values,
  )
}

export function describe(result) {
  const { subject, measurement: m, differences, ratios } = result
  return differences
    .map((d, k) => {
      const ratio = ratios[k]
      return `${subject.labels[k]} ${num(subject.values[k])} ${m.unit} vs ${m.labels[k].toLowerCase()} ${num(m.values[k])} ${m.unit} · ${d ? num(Math.abs(d)) + ' ' + m.unit + (d > 0 ? ' more' : ' less') : 'equal'}${ratio == null ? '' : ' (' + num(ratio) + '×)'}`
    })
    .join('. ')
}
