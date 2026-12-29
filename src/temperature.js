import './temperature.css'
import { $, button, ico, photo, reveal, measure, esc } from './ui.js'
import { num, readings, distance, imperial } from './units.js'
import { presets, presetSource } from './presets.js'

const views = {
  nozzle: {
    title: 'Nozzle',
    example: 'pla-nozzle',
    start: 220,
    domain: [170, 320],
    hint: 'The nozzle heats the filament as it flows through the hot end.',
  },
  bed: {
    title: 'Bed',
    example: 'pei-bed',
    start: 60,
    domain: [0, 120],
    hint: 'The bed warms the surface under the first layer.',
  },
  chamber: {
    title: 'Chamber',
    example: 'abs-chamber',
    start: 60,
    domain: [0, 70],
    hint: 'The chamber surrounds the part with warm air. Only published ranges are shown.',
  },
  everyday: {
    title: 'Everyday',
    start: 20,
    domain: [-20, 200],
    hint: 'These familiar temperatures span almost 200 °C. Water boils near 100 °C at sea level.',
  },
}
const temp = (value) => ({ value, unit: '°C' })
const degrees = (n) => num(n) + ' °C'
const automatic = (c) => (c >= 185 ? 'nozzle' : c > 24 && c <= 120 && c !== 100 ? 'bed' : 'everyday')
const within = (c, [min, max]) => c >= min && c <= max

export function temperatureLink(item) {
  const first = readings(item)[0]
  const c = first.value
  const view = Object.keys(views).find((key) => first.label.toLowerCase().startsWith(key)) || automatic(c)
  return '#temperature?' + new URLSearchParams({ c, view })
}

function presetTable(item) {
  const heading = ['Nozzle', 'Bed', 'Chamber']
  const point = (v, key) =>
    `<button type="button" data-plot="${key}" data-degree="${v}" title="Compare ${key} at ${v} °C">${measure(temp(v))}</button>`
  const pair = (values, key) => values.map((v) => point(v, key)).join(' → ')
  return `<section class="heat-printer">
    <a class="machine" href="#item/${item.id}">${photo(item)}<h3>${item.name} ${ico('ArrowUpRight', 16)}</h3></a>
    <div class="heat-limits">${heading
      .map((label) => {
        const m = item.measures.find((m) => m.label === label + ' maximum')
        return `<div><small>${label} ${m ? 'max' : ''}</small><strong>${m ? measure(m) : 'Passive'}</strong></div>`
      })
      .join('')}</div>
    <table><caption>OrcaSlicer · First layer → later layers</caption>
      <thead><tr><th>Profile</th><th>Nozzle</th><th>Bed</th><th>Chamber</th></tr></thead>
      <tbody>${presets[item.id]
        .map(
          (p) => `<tr>
        <th scope="row"><a href="${p.url}" target="_blank" rel="noreferrer">${esc(p.name)} ${ico('ArrowUpRight', 13)}</a></th>
        <td data-label="Nozzle">${pair(p.nozzle, 'nozzle')}</td>
        <td data-label="Bed">${pair(p.bed, 'bed')}</td>
        <td data-label="Chamber">${p.chamber ? point(p.chamber, 'chamber') : '—'}</td>
      </tr>`,
        )
        .join('')}</tbody>
    </table>
  </section>`
}

function closestSetting(view, c) {
  let best
  for (const [printer, profiles] of Object.entries(presets)) {
    for (const profile of profiles) {
      if (profile[view] == null) continue
      const [first, later] = [profile[view]].flat()
      const values = first === later || later == null ? [first] : [first, later]
      values.forEach((value, i) => {
        const gap = Math.abs(value - c)
        if (best && gap >= best.gap) return
        const machine = printer === 'p1s' ? 'P1S' : 'Creator 5 Pro'
        const layer = values.length === 1 ? '' : i ? ' · later layers' : ' · first layer'
        best = { gap, label: `${machine} · ${profile.name.replace(/^Flashforge /, '')}${layer}`, value }
      })
    }
  }
  return best
}

export function temperature(catalog, params, save) {
  const find = (id) => catalog.find((i) => i.id === id)
  const daily = ['freezer', 'ice-water', 'fridge', 'room-temperature', 'kettle', 'baking-oven'].map(find)
  const supplied = params.get('c')?.trim()
  const initial = supplied && Number.isFinite(+supplied) ? +supplied : null
  let view = Object.hasOwn(views, params.get('view')) ? params.get('view') : automatic(initial ?? 220)
  let c = initial ?? views[view].start
  const fields = Object.entries(views)
  const printers = Object.keys(presets).map(find)
  const byView = Object.fromEntries(
    fields.map(([key, { title }]) => [
      key,
      (key === 'everyday' ? daily : catalog.filter((i) => i.category === 'Temperature'))
        .map((i) => ({
          i,
          m:
            key === 'everyday' ? i.measures[0] : readings(i).find((m) => m.label === title && m.high != null),
        }))
        .filter((row) => row.m)
        .sort((a, b) => a.m.value - b.m.value || (a.m.high ?? 0) - (b.m.high ?? 0)),
    ]),
  )
  $('#app').innerHTML = `<div class="thermal pin">
    <div class="pagehead"><h1>Temperature</h1>
    <div class="actions">${reveal()}<a class="btn" href="#practice?category=Temperature">${ico('GraduationCap')} Practice</a>${button('link', 'Copy link', 'Link2')}</div></div>
    <div class="heat-main">
      <section class="heat-control">
        <div class="kicker">${ico('Thermometer')} Celsius scale</div>
        <div class="heat-focus">
          <div><h2 id="heat-value"></h2><div id="heat-kelvin"></div><span id="heat-f" class="imp"></span></div>
          <a id="heat-art"></a>
        </div>
        <input type="range" min="-20" max="320" step="1" id="heat-slider" aria-label="Temperature in degrees Celsius">
        <div class="heat-ends"><span>−20 °C</span><span>320 °C</span></div>
        <p id="heat-delta" role="status"></p>
        <button type="button" id="near-profile"></button>
        <form id="heat-form"><label>Enter °C<input type="number" id="heat-input" step="any" min="-273.15" required></label>
        <button class="btn primary">Compare</button><button type="button" class="btn" id="save-heat">${ico('Plus', 16)} Save locally</button></form>
        <div class="heat-stops">${['ice-water', 'room-temperature', 'kettle', 'baking-oven']
          .map((id) => {
            const i = find(id)
            return `<button type="button" data-plot="everyday" data-degree="${i.measures[0].value}">${photo(i)}${measure(i.measures[0])}</button>`
          })
          .join('')}</div>
      </section>
      <section class="heat-panel">
        <div class="heat-tabs" role="group" aria-label="Temperature references">${fields.map(([key, v]) => `<button data-view="${key}" type="button">${v.title}</button>`).join('')}</div>
        <p id="heat-hint"></p>
        <div id="heat-axis"></div>
        <div id="heat-chart"></div>
        <p id="heat-summary"></p>
      </section>
    </div>
    <section class="heat-hardware">
      <h2 tabindex="-1">Printer limits &amp; presets</h2>
      <p>Maximums show how hot each printer can get. The <a href="${presetSource}" target="_blank" rel="noreferrer">OrcaSlicer profiles ${ico('ArrowUpRight', 14)}</a> below use a 0.4 mm nozzle and textured PEI plate. Tap a setting to compare it. A dash means the profile has no active chamber setting.</p>
      <div class="heat-pair">${printers.map(presetTable).join('')}</div>
      <p>The <a href="https://wiki.bambulab.com/en/p1/manual/faq" target="_blank" rel="noreferrer">P1S chamber</a> warms passively. Before printing, check the exact filament, plate and printer profile. Select a filament above to find its data sheet.</p>
    </section>
  </div>`

  const slider = $('#heat-slider'),
    field = $('#heat-input')
  let lastView, lastImage
  function show(value, persist = true) {
    c = value
    const { title, example, domain, hint } = views[view]
    const [lo, hi] = domain
    const percent = (n) => (100 * (n - lo)) / (hi - lo) + '%'
    const dailyView = view === 'everyday'
    const rows = byView[view]
    if (lastView !== view) {
      for (const b of document.querySelectorAll('[data-view]'))
        b.setAttribute('aria-pressed', b.dataset.view === view)
      $('#heat-hint').textContent = hint
      $('#heat-axis').innerHTML =
        `<span>${dailyView ? 'Reference' : 'Filament'}</span><div><span>${degrees(lo)}</span><span>${degrees(hi)}</span></div><span>${dailyView ? 'Point' : 'Range'}</span>`
      $('#heat-chart').innerHTML = rows
        .map(
          ({ i, m }) => `<a href="#item/${i.id}" class="heat-row">
        <span>${photo(i)}<span>${esc(i.name)}</span></span>
        <span class="heat-track" aria-hidden="true"><i style="left:${percent(m.value)};width:${m.high == null ? '0' : (100 * (m.high - m.value)) / (hi - lo) + '%'}"></i></span>
        <strong>${measure(m)}</strong></a>`,
        )
        .join('')
      lastView = view
    }
    const inChart = within(c, domain)
    const chart = $('#heat-chart')
    chart.classList.toggle('outside', !inChart)
    if (inChart) chart.style.setProperty('--mark', percent(c))
    rows.forEach(({ m }, k) => chart.children[k].classList.toggle('match', distance(m, c) === 0))
    const nearest = rows.reduce((best, row) => (distance(row.m, c) < distance(best.m, c) ? row : best))
    const hits = rows.filter(({ m }) => distance(m, c) === 0).length
    const near = distance(nearest.m, c)
    let summary = dailyView
      ? `Closest reference · ${nearest.i.name}`
      : hits
        ? `${degrees(c)} falls within ${hits} of ${rows.length} published ${view} ranges.`
        : `${degrees(near)} ${c < nearest.m.value ? 'below' : 'above'} the nearest ${view} range (${nearest.i.name}).`
    if (!dailyView) {
      for (const printer of printers) {
        const limit = printer.measures.find((m) => m.label === title + ' maximum')
        if (limit && c > limit.value)
          summary += ` Above the ${printer.name} ${view} limit of ${degrees(limit.value)}.`
      }
      if (view === 'bed' && c <= 100) summary += ' The PC range extends beyond the P1S bed limit.'
      if (view === 'chamber') summary += ' The P1S has no active chamber heater.'
    }
    $('#heat-summary').textContent = summary
    slider.value = c
    slider.setAttribute('aria-valuetext', degrees(slider.valueAsNumber))
    field.value = c
    $('#heat-value').textContent = degrees(c)
    $('#heat-f').textContent = '≈ ' + imperial(temp(c))
    $('#heat-kelvin').textContent = num(c + 273.15) + ' K'
    $('.heat-control').dataset.hue = c < 10 ? 'cold' : c < 100 ? 'mild' : 'hot'
    const art = dailyView ? nearest.i : find(example)
    if (art !== lastImage) {
      $('#heat-art').innerHTML = photo(art)
      $('#heat-art').href = '#item/' + art.id
      lastImage = art
    }
    const anchor = c >= 150 ? 'baking-oven' : c >= 50 ? 'kettle' : c >= 10 ? 'room-temperature' : 'ice-water'
    const diff = c - find(anchor).measures[0].value
    const label = {
      'baking-oven': 'a moderate oven',
      kettle: 'boiling water at sea level',
      'room-temperature': 'room temperature',
      'ice-water': 'ice water',
    }[anchor]
    $('#heat-delta').textContent =
      (diff
        ? `${degrees(Math.abs(diff))} ${diff > 0 ? 'above' : 'below'} ${label}.`
        : `This matches ${label}.`) +
      (!within(c, [-20, 320]) ? ' This value is outside the slider scale.' : '')
    const setting = closestSetting(view, c)
    $('#near-profile').textContent = setting
      ? `${setting.gap ? 'Nearest preset' : 'Matching preset'} · ${setting.label} · ${degrees(setting.value)} ↓`
      : 'See 3D printer limits and presets ↓'
    if (persist) history.replaceState(null, '', '#temperature?' + new URLSearchParams({ c, view }))
  }
  $('#near-profile').onclick = () => {
    const heading = $('.heat-hardware h2')
    heading.focus({ preventScroll: true })
    heading.scrollIntoView({ block: 'start' })
  }
  slider.oninput = () => show(slider.valueAsNumber)
  $('#heat-form').onsubmit = (e) => {
    e.preventDefault()
    show(field.valueAsNumber)
  }
  $('#save-heat').onclick = () => {
    if (!field.reportValidity()) return
    show(field.valueAsNumber)
    save({
      name: '',
      measures: [
        {
          label: view === 'everyday' ? 'Temperature' : views[view].title + ' temperature',
          unit: '°C',
          value: c,
          custom: true,
        },
      ],
    })
  }
  $('.thermal').addEventListener('click', (e) => {
    const b = e.target.closest('[data-view],[data-plot]')
    if (!b) return
    view = b.dataset.view || b.dataset.plot
    if (b.dataset.plot) {
      show(+b.dataset.degree)
      if (b.closest('.heat-printer')) {
        $('.heat-main').scrollIntoView({ block: 'start' })
        slider.focus({ preventScroll: true })
      }
    } else show(within(c, views[view].domain) ? c : views[view].start)
  })
  show(c < -273.15 ? views[view].start : c, false)
}
