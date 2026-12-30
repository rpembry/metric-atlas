import './scale.css'
import { decodeComparison, updateComparison } from './comparison.js'
import { $, copy, esc, ico, measure, photo, reveal } from './ui.js'
import { num } from './units.js'

const headings = {
  reach: 'Pivot-to-tool reach',
  length: 'Compare lengths',
  footprint: 'Compare footprints',
  case: 'Case on the bench',
  build: 'Build space',
  dimensions: 'Compare dimensions',
  quantity: 'Compare measurements',
}
const projections = [
  ['Top', 0, 1],
  ['Front', 0, 2],
  ['Side', 1, 2],
]

function legend(label, item, indices, kind) {
  return `<div class="scale-legend ${kind}">
    <div><strong>${esc(label)}</strong><small>${indices.map((i) => esc(item.labels[i])).join(' × ')}</small></div>
    <b>${indices.map((i) => measure({ value: item.values[i], unit: item.unit })).join(' × ')}</b>
  </div>`
}

// One shared coordinate system, including zero even when both values are negative.
// All end markers are centered exactly on their quantity. Only strokes have fixed pixel sizes.
function spans({ subject, measurement, reference }) {
  const reach = subject.view === 'reach'
  const [a] = subject.values
  const [b] = measurement.values
  const lo = Math.min(0, a, b)
  const span = Math.max(0, a, b) - lo || 1
  const x = (n) => ((n - lo) / span) * 100 + '%'
  const start = x(0)
  const end = x(a)
  const other = x(b)
  const bar = (to, y, kind) => `<g class="${kind}">
    <line class="scale-length" x1="${start}" x2="${to}" y1="${y}" y2="${y}" stroke="currentColor" stroke-width="10"/>
    ${[start, to].map((point) => `<line x1="${point}" x2="${point}" y1="${y - 11}" y2="${y + 11}" stroke="currentColor" stroke-width="2"/>`).join('')}
  </g>`
  // A ruler with round metric subdivisions, anchored at zero.
  const target = span / 5
  const scale = 10 ** Math.floor(Math.log10(target))
  const step = [1, 2, 5, 10].find((n) => n * scale >= target) * scale
  const ticks = []
  for (let i = -25; i <= 25; i++) {
    const v = (step * i) / 5
    if (v >= lo && v <= lo + span)
      ticks.push(`<line x1="${x(v)}" x2="${x(v)}" y1="83" y2="${i % 5 ? 87 : 92}"/>`)
  }
  return `${legend('Your measurement', subject, [0], 'scale-subject')}
    <svg class="scale-spans" role="img" aria-label="${reach ? 'Pivot to tool and reference edge' : 'Subject and reference'} measured from the same zero">
      <g stroke="#95afa6" stroke-width="1"><line x1="0" x2="100%" y1="83" y2="83"/>${ticks.join('')}</g>
      <g stroke="#70887d" stroke-width="1.2" stroke-dasharray="4 4">
        ${[...new Set([start, end, other])].map((p) => `<line x1="${p}" x2="${p}" y1="32" y2="141"/>`).join('')}
      </g>
      ${bar(end, 42, 'scale-subject')}
      ${
        reach
          ? `<g class="scale-subject" fill="currentColor">
        <circle cx="${start}" cy="42" r="12" stroke="currentColor" stroke-width="3" fill="white"/>
        <circle cx="${start}" cy="42" r="4"/>
        <circle cx="${end}" cy="42" r="6" stroke="white" stroke-width="2"/>
        ${a / span > 0.36 ? `<text x="${start}" y="15">Pivot</text><text text-anchor="end" x="${end}" y="15">Tool</text>` : '<text y="15">Pivot to tool</text>'}
      </g>`
          : ''
      }
      ${bar(other, 130, 'scale-object')}
      <text x="${start}" y="164" text-anchor="middle" fill="#53675c">${subject.unit === '°C' ? '0 °C' : '0'}</text>
    </svg>
    ${legend(reference.name, measurement, [0], 'scale-object')}`
}

// SVG user units are millimetres. Both frames share the front-left corner
// and the same undistorted projection, even when a reference has been rotated.
function outlines({ subject, measurement, reference }, projection) {
  const [title, x, y] = projections[projection]
  const w = Math.max(subject.values[x], measurement.values[x])
  const h = Math.max(subject.values[y], measurement.values[y])
  const round = reference.shape === 'sphere' || (reference.shape === 'cylinder' && !projection)
  const radius = measurement.values[x] / 2
  const frame = (item, kind) =>
    `<rect class="${kind}" x="0" y="${h - item.values[y]}" width="${item.values[x]}" height="${item.values[y]}" stroke="currentColor" stroke-width="3" fill="currentColor" fill-opacity="0.09" vector-effect="non-scaling-stroke"/>`
  return `${legend('Your measurement', subject, [x, y], 'scale-subject')}
    <svg class="scale-frames" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title} view of both bounding rectangles aligned at the lower left">
      ${frame(measurement, 'scale-object')}
      ${round ? `<circle class="scale-object" cx="${radius}" cy="${h - radius}" r="${radius}" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity="0.14" vector-effect="non-scaling-stroke"/>` : ''}
      ${frame(subject, 'scale-subject')}
    </svg>
    ${legend(reference.name, measurement, [x, y], 'scale-object')}`
}

function differences({ subject, measurement, differences, ratios }) {
  const unit = subject.unit
  return differences
    .map((delta, i) => {
      // A change of 1 °C is a change of 1.8 °F. Offsets only apply to the readings themselves.
      const value = Math.abs(delta)
      const gap =
        unit === '°C'
          ? `<span class="metric">${num(value)} °C</span><span class="imp">≈ ${num(value * 1.8)} °F</span>`
          : measure({ value, unit })
      const ratio = ratios?.[i]
      const sameLabel = subject.labels[i] === measurement.labels[i]
      return `<div class="scale-difference">
      <div>${esc(subject.labels[i])}${sameLabel ? '' : ` <span>vs</span> ${esc(measurement.labels[i])}`}</div>
      <strong>${delta === 0 ? 'Equal' : `${gap} ${delta > 0 ? 'more' : 'less'}`}</strong>
      ${Number.isFinite(ratio) && unit !== '°C' ? `<span>${num(ratio)}×</span>` : ''}
    </div>`
    })
    .join('')
}

function referenceCard({ reference }) {
  const { name, source, id, personal } = reference
  const title = personal
    ? esc(name)
    : `<a href="#item/${esc(id)}">${esc(name)} ${ico('ArrowUpRight', 17)}</a>`
  return `<div class="scale-card">${photo(reference)}
    <div><div class="kicker">Atlas reference</div><h2>${title}</h2></div></div>
    ${source?.url?.startsWith('https://') ? `<a class="ref" href="${esc(source.url)}" rel="noreferrer" target="_blank">${esc(source.title)} ${ico('ExternalLink', 14)}</a>` : `<p class="muted small">${esc(source?.title)}</p>`}`
}

function inputForm({ subject }) {
  return `<form id="scale-form" autocomplete="off">
    <h2>Enter your measurements</h2>
    <p>The link omits your values. They stay on this page until you leave or reload.</p>
    ${subject.labels.map((label) => `<label>${esc(label)} (${esc(subject.unit)})<input type="number" step="any" required></label>`).join('')}
    <p role="alert" id="scale-error"></p>
    <button type="submit" class="btn primary">Compare</button>
  </form>`
}

export function scale(catalog, params, editor) {
  const initial = decodeComparison(catalog, params)
  if (!initial) {
    $('#app').innerHTML = `<h1>Comparison unavailable</h1>
      <p class="inset">Check the measurements and the reference in this link, or <a href="#library">open the Library</a> to find another reference.</p>`
    return
  }
  const local = initial.subject.values.length === 0
  function render(result) {
    const { subject, alignment, notice } = result
    const n = subject.values.length
    const views =
      n === 3
        ? `<div class="scale-views" role="group" aria-label="Projection">${projections.map(([title], i) => `<button data-plane="${i}" type="button">${title}</button>`).join('')}</div>`
        : ''
    $('#app').innerHTML = `<div class="scale pin">
      <div class="pagehead"><h1>${headings[subject.view] || 'Compare measurements'}</h1>
      <div class="actions">${n ? reveal() : ''}
      ${!local && result.link ? `<button class="btn" id="scale-copy">${ico('Link2')} Copy link</button>` : ''}</div></div>
      <div class="scale-layout">
        ${
          n
            ? `<section class="comparepanel">
          <div class="scale-paper">
            <div class="scale-top"><div class="kicker">${ico('Ruler')} Same scale${subject.pose ? ' · ' + esc(subject.pose) : ''}</div>${views}</div>
            <div id="scale-graphic" aria-live="polite"></div>
          </div>
          <div class="explain">${ico('MoveHorizontal', 24)}<div>
            <p>${esc(alignment)}</p>${n > 1 ? '<p class="muted small">Dashed and solid outlines show the outer bounds along the displayed axes.</p>' : ''}
          </div></div>
        </section>`
            : inputForm(result)
        }
        <aside class="scale-info">
          ${referenceCard(result)}
          ${n ? `<section><h3>How yours compares</h3>${differences(result)}</section>` : ''}
          ${notice ? `<p class="muted small">${esc(notice)}</p>` : ''}
          ${
            n
              ? `<p class="muted small">Your measurement is temporary. The Library and Practice stay unchanged.</p>
          <div class="actions">
            ${local ? '<button class="btn" id="scale-edit">Edit values</button>' : ''}
            <button class="btn" id="scale-save">${ico('Plus')} Save locally</button>
          </div>`
              : ''
          }
        </aside>
      </div></div>`
    if (!n) {
      const form = $('#scale-form')
      form.onsubmit = (e) => {
        e.preventDefault()
        const values = Array.from(form.querySelectorAll('input'), (input) => input.valueAsNumber)
        const next = updateComparison(initial, values)
        if (!next) {
          $('#scale-error').textContent = 'Check that all values are valid for this measurement.'
          return
        }
        render(next)
        $('.scale .reveal').focus()
      }
      return
    }
    const buttons = document.querySelectorAll('[data-plane]')
    function show(plane) {
      $('#scale-graphic').innerHTML = n === 1 ? spans(result) : outlines(result, plane)
      for (const b of buttons) b.setAttribute('aria-pressed', Number(b.dataset.plane) === plane)
    }
    show(0)
    for (const b of buttons) b.onclick = () => show(Number(b.dataset.plane))
    if ($('#scale-copy')) $('#scale-copy').onclick = () => copy(result.link)
    if (local)
      $('#scale-edit').onclick = () => {
        render(initial)
        document
          .querySelectorAll('#scale-form input')
          .forEach((input, i) => (input.value = subject.values[i]))
        $('#scale-form input').focus()
      }
    $('#scale-save').onclick = () =>
      editor({
        name: '',
        measures: subject.values.map((value, i) => ({
          value,
          unit: subject.unit,
          label: subject.labels[i],
          custom: true,
        })),
      })
  }
  render(initial)
}
