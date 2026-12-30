import '@fontsource-variable/dm-sans'
import '@fontsource-variable/manrope'
import './style.css'
import { angles } from './angles.js'
import { temperature, temperatureLink } from './temperature.js'
import catalog from './catalog.json'
import {
  $,
  esc,
  ico,
  repo,
  button,
  tool,
  measure,
  reveal,
  photo,
  modal,
  toast,
  read,
  write,
  download,
  options,
  copy,
} from './ui.js'
import { num, units, fmt, imperial, parseMeasure, nearest, parseSize, readings, grade } from './units.js'
import { baselines, showProfile, profiles } from './profile.js'
import { publicMeasurements } from './comparison.js'
import { scale } from './scale.js'
import { actual } from './actual.js'
import { add } from './add.js'

const app = $('#app'),
  dialog = $('dialog')
const featured = ['basketball', 'pcb', 'tennis-ball', 'water-cube', 'p1s', 'apple']
let slide = 0,
  category = 'All',
  text = '',
  group = '',
  scene = null,
  project = null
let items,
  active,
  route,
  params,
  previous,
  session = { right: 0, total: 0 }
const find = (id) => items.find((i) => i.id === id)
const link = (href, title, icon, css = 'btn') =>
  `<a href="${esc(href)}" class="${css}">${icon ? ico(icon) : ''}${title}</a>`
const compareLink = (id, withId) =>
  '#compare?' +
  new URLSearchParams({
    a: id,
    ...(id === 'p1s-body' ? { mode: 'beside' } : {}),
    b:
      withId ||
      {
        'p1s-body': 'p1s',
        'us-letter': 'us-legal',
        'us-legal': 'us-letter',
        basketball: 'p1s',
        'galaxy-s26-ultra': 'pcb',
        p1s: 'basketball',
        'creator-5-pro': 'basketball',
        'credit-card': 'pcb',
        'tennis-ball': 'baseball',
        baseball: 'tennis-ball',
        'water-cube': 'aluminum-cube',
      }[id] ||
      'credit-card',
  })
function compareButton(item) {
  const first = item.measures[0]
  const primary = 'btn primary'
  if (item.category === 'Mine' && first.unit === '°' && first.value >= 0 && first.value <= 360)
    return link('#angles?angle=' + first.value + 'deg', 'Explore angles', 'Aperture', primary)
  if (item.category === 'Angles') return link('#angles?a=' + item.id, 'Explore angles', 'Aperture', primary)
  if (item.category === 'Time') return link('#time?a=' + item.id, 'Compare time', 'ScanLine', primary)
  if (item.dims) return link(compareLink(item.id), 'Compare in 3D', 'Box', primary)
  if (first.unit === '°C') return link(temperatureLink(item), 'Compare temperatures', 'Thermometer', primary)
  return button('near:' + item.id, 'Find similar', 'Search', primary)
}
const allFields = [
  'All',
  'Everyday',
  'Sports',
  'Electronics',
  'Workshop',
  'Nature',
  'Science',
  'Time',
  'Angles',
  'Temperature',
  'Personal',
  'Mine',
]
function header() {
  $('#bar').innerHTML = `<div class="wrap head">
    <a class="brand" href="#library"><img alt="" src="/mark.svg">Metric Atlas</a>
    <nav>${[
      ['library', 'Library', 'BookOpen'],
      ['compare', 'Compare', 'Boxes'],
      ['practice', 'Practice', 'GraduationCap'],
    ]
      .map(([id, label, icon]) =>
        link(
          '#' + id,
          label,
          icon,
          route === id ||
            (id === 'compare' && ['angles', 'time', 'temperature', 'scale'].includes(route)) ||
            (id === 'library' && route === 'item')
            ? 'current'
            : 'navlink',
        ),
      )
      .join('')}</nav>
    <div class="utils">${button('ruler', '<span>Calibrate</span>', 'Ruler', 'navlink')}${button('profile', '<span>My measurements</span>', 'UserRound', 'btn')}</div></div>`
  $('.utils [data-act=ruler]').setAttribute('aria-label', 'Calibrate screen')
  $('.utils [data-act=profile]').setAttribute('aria-label', 'My measurements')
}
$('footer').innerHTML =
  `<div class="wrap"><span>Metric Atlas · Illustrations show appearance. Use Compare for scale.</span><div>${button('cheat', 'Imperial cheat sheet', 'Eye', 'text')} ${link(repo + '/blob/main/RUNBOOK.md', 'Add to the atlas', 'BookOpen', '')} ${link(repo, 'GitHub', 'ArrowUpRight', '')}</div></div>`

function library() {
  app.innerHTML = `<section id="feature" aria-label="Featured objects"></section>
  <section id="collection"><div class="sectionhead"><h2>Object library <span id="count"></span></h2>
    <div class="librarytools">
    <label class="search">${ico('Search')}<input type="search" id="query" aria-label="Search objects or measurements" placeholder="Search objects or try 250 g" value="${esc(text)}"><kbd>/</kbd></label>
    ${button('add', 'Add reference', 'Plus', 'btn primary')}</div></div>
    <div class="filters"><div class="filtertabs">${allFields.map((c) => `<button aria-pressed="${category === c}" data-act="filter:${c}">${c}</button>`).join('')}</div>
    <label class="group">${ico('SlidersHorizontal', 16)} <select id="group" aria-label="Measurement type">${options([['', 'All measures'], ...[...new Set(Object.values(units).map((u) => u[0]))].map((g) => [g, g])], group)}</select></label></div>
    <p id="resultsinfo" class="muted" aria-live="polite" hidden></p><div id="explore"></div><div class="cards" id="cards"></div>
  </section>`
  $('#query').oninput = (e) => {
    text = e.target.value
    cards()
  }
  $('#group').onchange = (e) => {
    group = e.target.value
    cards()
  }
  feature()
  cards()
}
function feature() {
  const obj = find(featured[slide])
  const shown =
    obj.id === 'basketball' ? [obj.measures[1], obj.measures[0], obj.measures[2]] : obj.measures.slice(0, 3)
  $('#feature').innerHTML = `<div class="hero pin">
    <div class="featuretext">
      <div class="kicker"><i></i> In focus <span>/</span> ${obj.category}</div>
      <h1><a href="#item/${obj.id}">${obj.name}</a></h1>
      <p>${obj.description}</p>
      <div class="stats">${shown.map((m) => `<div><small>${m.label}</small><strong>${measure(m)}</strong></div>`).join('')}</div>
      <div class="actions">${compareButton(obj)}${reveal()}</div>
    </div>
    <a href="#item/${obj.id}" class="heroart" aria-label="Explore ${obj.name}">
      <div class="object">${photo(obj)}<div class="dimension"><span>${num(obj.dims[0])} mm</span></div></div>
    </a>
    <div class="slides">${tool('prev', 'Previous reference', 'ChevronLeft')}<span>0${slide + 1} / 0${featured.length}</span>${tool('next', 'Next reference', 'ChevronRight')}</div>
  </div>`
}
function cards() {
  const query = text.toLowerCase().trim()
  const target = parseMeasure(text),
    size = parseSize(query)
  let rows = items
    .filter((i) => category === 'All' || category === i.category)
    .map((i) => {
      let data = readings(i)
      if (group) data = data.filter((m) => units[m.unit][0] === group)
      const match = target ? nearest(i, target) : data[0]
      if (!match || !data.length || (group && units[match.unit][0] !== group)) return null
      if (
        !target &&
        query &&
        !(
          i.name +
          ' ' +
          i.id +
          ' ' +
          (i.aliases || []).join(' ') +
          ' ' +
          i.category +
          ' ' +
          i.measures.map((m) => m.label + ' ' + m.unit).join(' ')
        )
          .toLowerCase()
          .includes(query)
      )
        return null
      return {
        i,
        match: !target && query ? data.find((m) => m.label.toLowerCase().includes(query)) || match : match,
      }
    })
    .filter(Boolean)
  if (target) rows.sort((a, b) => a.match.delta - b.match.delta)
  $('#count').textContent = rows.length
  $('#resultsinfo').hidden = !target
  const family = target ? units[target.unit][0] : group || category
  $('#resultsinfo').textContent = target
    ? 'Closest to ' +
      fmt(target) +
      ' first' +
      (family === 'Temperature'
        ? ' · includes matching ranges'
        : family === 'Length'
          ? ' · includes model dimensions'
          : '')
    : ''
  $('#explore').innerHTML =
    family === 'Angle' || family === 'Angles'
      ? link(
          '#angles' + (target ? '?angle=' + encodeURIComponent(target.value + target.unit) : ''),
          'Explore angles',
          'Aperture',
        )
      : family === 'Time'
        ? link(
            '#time' + (target ? '?t=' + encodeURIComponent(target.value + target.unit) : ''),
            'Compare time',
            'ScanLine',
          )
        : family === 'Temperature' || (query && rows.some(({ i }) => i.category === 'Temperature'))
          ? `<div class="actions">${link('#temperature' + (target ? '?c=' + target.value : ['chamber', 'bed', 'nozzle'].includes(query) ? '?view=' + query : ''), 'Compare temperatures', 'Thermometer', 'btn primary')}${link('#practice?category=Temperature', 'Practice temperatures', 'GraduationCap')}</div>`
          : ''
  $('#cards').innerHTML =
    rows
      .map(
        ({ i, match }) => `<article class="card">
    <a href="#item/${esc(i.id)}">
      <div class="preview">${photo(i)}</div>
      <div class="cardinfo"><small>${esc(i.category)}</small><h3>${esc(i.name)}</h3>
      <div class="datum">${esc(match.label)} <b>${esc(fmt(match))}</b></div></div>
    </a>
    ${i.dims ? `<a class="tool quick" href="${esc(compareLink(i.id))}" title="Compare ${esc(i.name)}" aria-label="Compare ${esc(i.name)}">${ico('Box', 17)}</a>` : ''}
  </article>`,
      )
      .join('') ||
    `<div class="empty"><h3>${size ? 'Compare these dimensions' : category === 'Mine' ? 'Your own reference shelf' : 'No matching objects'}</h3>
    <p>${size ? 'Open an outline next to a credit card. Dimensions are in millimetres.' : 'Try another filter, search for a value like 80 mm, or add your own object.'}</p>
    <div class="actions">${size ? link('#compare?size=' + size.join('x') + '&b=credit-card', 'Compare', 'Boxes', 'btn primary') : button('add', 'Add reference', 'Plus', 'btn primary')}${button('clear', 'Clear filters', 'RotateCcw')}</div></div>`
}
function detail(o) {
  active = o
  const { source } = o
  const custom = o.id.startsWith('local-')
  app.innerHTML = `${link('#library', 'Object library', 'ArrowLeft', 'back')}
  <div class="detail pin">
    <div class="picture">${photo(o)}</div>
    <div class="facts"><div class="kicker">${esc(o.category)}</div><h1>${esc(o.name)}</h1>
      <p>${esc(o.description)}</p>
      <div class="actions">${compareButton(o)}${o.dims ? button('actual', 'Actual size', 'Expand') : ''}${o.shape === 'printer' || o.id === 'filament' ? link('#temperature', 'Print temperatures', 'Thermometer') : ''}${reveal()}</div>
      <div class="measurelist">${o.measures.map((m, index) => `<button data-act="near:${o.id}:${index}" title="Find similar measurements"><span>${esc(m.label)}</span><b>${measure(m)}</b>${ico('Search', 15)}</button>`).join('')}</div>
      <p class="muted small">${esc(o.note)}</p>
      ${source?.url?.startsWith('https://') ? `<a class="ref" href="${esc(source.url)}" rel="noopener noreferrer" target="_blank">${esc(source.title)} ${ico('ExternalLink', 14)}</a>` : `<small>${esc(source?.title || 'Local reference')}</small>`}
      ${custom ? `<div class="actions">${button('edit', 'Edit', 'Pencil')}${button('export', 'Export JSON', 'Download')}${button('delete', 'Remove', 'Trash2')}</div>` : ''}
      ${o.personal ? button('profile', 'My measurements', 'UserRound') : ''}
    </div>
  </div>`
}
function practice() {
  const categories = ['All', ...new Set(catalog.map((item) => item.category))]
  const requested = params.get('category')
  const selected = categories.includes(requested) ? requested : 'All'
  const subset = catalog.filter((item) => selected === 'All' || item.category === selected)
  const choices = subset.length === 1 ? subset : subset.filter((i) => i !== previous)
  const obj = choices[Math.floor(Math.random() * choices.length)]
  previous = obj
  const candidates = readings(obj)
  const m =
    obj.category === 'Temperature' ? candidates[Math.floor(Math.random() * candidates.length)] : candidates[0]
  const prompt =
    m.high != null
      ? `Guess a ${m.label.toLowerCase()} temperature inside the manufacturer’s range in °C.`
      : `Estimate the ${m.label.toLowerCase().replace(' · ', ' for the ')} in ${m.unit}. Aim for a guess within ${m.unit === '°C' ? '2 °C' : '15%'} of this reference.`
  app.innerHTML = `<div class="pagehead"><h1>Practice</h1><div class="actions"><select id="topic" aria-label="Practice category" style="width:auto">${options(
    categories.map((c) => [c, c === 'All' ? 'All categories' : c]),
    selected,
  )}</select><span class="pill" id="score">${session.right} of ${session.total} correct</span></div></div>
    <div class="detail quiz">
    <div class="picture">${photo(obj)}</div><div class="facts">
    <div class="kicker">Estimate · ${obj.category}</div><h2>${obj.name}</h2>
    <p>${esc(prompt)}</p>
    <form id="guess"><label class="estimate"><input required type="number" step="any" id="guessinput" aria-label="Estimate in ${m.unit}" placeholder="Your estimate"><b>${m.unit}</b></label>
    <div class="actions"><button class="btn primary">Check estimate</button>${button('skip', 'Skip', 'Shuffle')}</div></form>
    <div id="answer" aria-live="polite"></div></div></div>`
  $('#topic').onchange = (e) => {
    session = { right: 0, total: 0 }
    location.hash =
      e.target.value === 'All' ? '#practice' : '#practice?category=' + encodeURIComponent(e.target.value)
  }
  $('#guess').onsubmit = (e) => {
    e.preventDefault()
    const { ok, feedback } = grade(m, $('#guessinput').valueAsNumber)
    session.total++
    if (ok) session.right++
    $('#guess').hidden = true
    $('#score').textContent = `${session.right} of ${session.total} correct`
    $('#answer').innerHTML =
      `<div class="inset"><b>${ok ? 'Correct!' : 'Keep practicing'} · ${feedback}</b><h2>${fmt(m)}</h2>${esc(obj.description)}</div><div class="actions">${button('skip', 'Next estimate', 'ArrowRight', 'btn primary')}${link('#item/' + obj.id, 'Explore', 'BookOpen')}</div>`
    $('#answer button').focus()
  }
}

function projectBox(size) {
  const [x, y, z] = size
  return {
    name: 'Custom dimensions',
    id: 'project',
    shape: 'box',
    color: '#d97239',
    dims: [x, y, z ?? 0.1],
    measures: [
      { label: 'Width', value: x, unit: 'mm' },
      { label: 'Depth', value: y, unit: 'mm' },
      ...(z ? [{ label: 'Height', value: z, unit: 'mm' }] : []),
    ],
    note: z
      ? 'Rectangular bounding box.'
      : 'Two-dimensional footprint. The preview uses 0.1 mm for visibility.',
  }
}
function geometryStats(a, b) {
  const first = a.shape === 'printer' ? b : a,
    second = a === first ? b : a
  const [x, y, z] = first.dims,
    [w, d, h] = second.dims
  const percent = Number(((x / w) * 100).toPrecision(3))
  const small = first.id === 'project' && first.measures.length === 2
  const width = `<b>${esc(first.name)}</b> spans <b>${percent}%</b> of the width of ${esc(second.name)}${second.shape === 'printer' ? '’s build space' : ''}.`
  if (first.id === 'desktop-arm' && ['us-letter', 'us-legal'].includes(second.id)) {
    const delta = first.measures[0].value - w
    return 'From shoulder to tool, this example reaches <b>' + num(Math.abs(delta)) +
      ' mm ' + (delta > 0 ? 'past' : 'short of') + '</b> the long edge of ' + esc(second.name) +
      '. Choose Top view to see the flat sheet. The shoulder is inset from the left of the base.'
  }
  if (first.id === 'desktop-arm' && second.id === 'p1s-body') {
    return (
      'The extended example is <b>' + num(x - w) + ' mm wider</b> than the printer and <b>' +
      num(h - z) + ' mm shorter</b>. Its reach runs from the shoulder to the tool. The full width includes the base.'
    )
  }
  if (first.id === 'p1s-body' && second.id === 'p1s') {
    return 'The tinted cube shows the <b>' + num(w) + ' mm</b> build space. The outer case is <b>' +
      num(x) + ' mm wide</b> and <b>' + num(z) + ' mm tall</b>. Use side by side to see both.'
  }
  if (first.id === 'desktop-arm' && second.shape === 'printer') {
    const reach = first.measures[0].value
    const delta = reach - w
    const gap = delta === 0 ? 'the same as' : num(Math.abs(delta)) + (delta > 0 ? ' mm longer than' : ' mm shorter than')
    return (
      'The example arm reaches <b>' + num(reach) + ' mm</b> from shoulder to tool, ' +
      gap + ' one edge of the ' + esc(second.name) + ' build volume. ' +
      'Including the base and tool, this pose spans <b>' + num(x) + ' mm</b>.'
    )
  }
  if (second.shape === 'printer') {
    const diff = [w - x, d - y, h - z].slice(0, small ? 2 : 3)
    const volume =
      first.shape === 'sphere'
        ? (Math.PI * x * x * x) / 6
        : first.shape === 'cylinder'
          ? (Math.PI * x * x * z) / 4
          : x * y * z
    return (
      width +
      ' ' +
      (diff.some((t) => t < 0)
        ? 'The model exceeds the nominal build space in this orientation.'
        : `If centered, gaps on each side are ${diff.map(numHalf).join(' × ')} mm (${small ? 'X, Y' : 'X, Y, Z'}).`) +
      (small
        ? ''
        : ` The ${first.shape === 'sphere' ? 'sphere' : first.shape === 'cylinder' ? 'cylinder' : 'bounding box'} occupies ${Number(((100 * volume) / (w * d * h)).toPrecision(3))}% of the nominal volume.`) +
      ' Check slicer clearances, supports and brims before printing.'
    )
  }
  const delta = x - w
  return width + ' ' + (!delta ? 'Their widths match.' : `The difference is ${num(Math.abs(delta))} mm.`)
}
const numHalf = (n) => num(n / 2)
async function compare() {
  const size = parseSize(params.get('size'))
  project = size ? projectBox(size) : null
  const references = items.filter((i) => i.dims)
  const choices = [...references]
  // An opt-in teaching model belongs on the object side only, outside the reference library.
  const example = !project && params.get('a') === 'desktop-arm'
  if (example) choices.unshift({
    id: 'desktop-arm', name: 'Example arm · extended', color: '#137d77', shape: 'box',
    dims: [400, 160, 350], measures: [{ label: 'Straight reach', value: 300, unit: 'mm' }],
  })
  if (project) choices.unshift(project)
  const a = project || choices.find((o) => o.id === params.get('a')) || find('basketball')
  const b = references.find((o) => o.id === params.get('b')) || find(example ? 'p1s-body' : project ? 'credit-card' : 'p1s')
  const mode =
    params.get('mode') === 'beside'
      ? 'beside'
      : params.get('mode') === 'overlay'
        ? 'overlay'
        : [a, b].some((i) => i.shape === 'printer')
          ? 'overlay'
          : 'beside'
  active = a
  const choice = (
    o,
    k,
  ) => `<div><label><small>${k === 'a' ? 'Object' : 'Reference'}</small><select id="${k}">${options(
    (k === 'a' ? choices : references).map((i) => [i.id, i.name]),
    o.id,
  )}</select></label>
     <div class="dimrow"><span>${o.dims
       .slice(0, o.id === 'project' ? size.length : 3)
       .map(num)
       .join(' × ')} mm</span>
     ${o.id === 'desktop-arm' ? '<small>Two 150 mm links · 300 mm straight reach</small>' : o.id === 'project' ? button('saveproject', 'Save', 'Plus', 'text') : link('#item/' + o.id, 'Details', 'ArrowUpRight', 'text')}</div></div>`
  app.innerHTML = `<div class="pagehead"><h1>Compare in 3D</h1><div class="actions">
    ${link('#angles', 'Angles', 'Aperture')}${link('#time', 'Compare time', 'ScanLine')}${link('#temperature', 'Temperature', 'Thermometer')}${button('actual', 'Actual size', 'Expand')}
    ${[a, b].some((i) => i.personal || i.category === 'Mine') ? '' : button('link', 'Copy link', 'Link2')}</div></div>
    <section class="comparepanel"><div class="choices">${choice(a, 'a')}${choice(b, 'b')}</div>
    <div class="stage">
      <div id="scene"></div>
      <div class="stagebar"><div class="switch">
       ${button('beside', 'Side by side', 'Columns2', mode === 'beside' ? 'on' : '')}${button('overlay', 'Overlay', 'Layers', mode === 'overlay' ? 'on' : '')}</div>
       <div>${tool('top', 'Top view', 'PanelTop')}${tool('reset', 'Reset view', 'RotateCcw')}</div></div>
      <div id="orbit">Loading geometry…</div>
    </div>
    <div class="explain">${ico('MoveHorizontal', 24)} <p>${geometryStats(a, b)}</p></div></section>
    <form id="sizes" class="inset"><label>Try project dimensions in millimetres<input id="size" placeholder="80 × 50 × 1.6" value="${size ? size.join(' × ') : ''}" required></label>
      <button class="btn primary">${ico('Box')}Compare dimensions</button>${button('add', 'Add reference', 'Plus')}</form>
      <p class="muted small">Enter width × depth × optional height. Models use simplified shapes. Personal measurements appear as strips of the selected length.</p>`
  function url(next) {
    const q = new URLSearchParams()
    if ($('#a').value === 'project') q.set('size', size.join('x'))
    else q.set('a', $('#a').value)
    q.set('b', $('#b').value)
    if (next) q.set('mode', next)
    return '#compare?' + q
  }
  $('#a').onchange = $('#b').onchange = () => (location.hash = url())
  for (const m of ['overlay', 'beside']) $(`[data-act="${m}"]`).onclick = () => (location.hash = url(m))
  $('#sizes').onsubmit = (e) => {
    e.preventDefault()
    const v = parseSize($('#size').value)
    if (!v) {
      toast('Use positive dimensions like 80 × 50 × 1.6')
      return
    }
    location.hash = '#compare?size=' + v.join('x') + '&b=' + $('#b').value
  }
  const host = $('#scene')
  const { mountScene } = await import('./scene.js')
  if (!host.isConnected) return
  scene = mountScene(host, [a, b], mode)
  if ([a, b].some((item) => ['us-letter', 'us-legal'].includes(item.id))) scene.top()
  $('#orbit').textContent = scene.webgl
    ? 'Drag to rotate · Scroll to zoom'
    : '2D outlines · WebGL unavailable'
}
function timeCompare() {
  const times = items.filter((i) => i.category === 'Time')
  const t = times.find((i) => i.id === params.get('a')) || times[0]
  const v = parseMeasure(params.get('t') || '')
  const measureA = v && v.value > 0 && units[v.unit][0] === 'Time' ? v : t.measures[0]
  const second = times.find((i) => i.id === params.get('b')) || find('display-frame')
  const seconds = (m) => m.value * units[m.unit][1]
  const ratio = seconds(measureA) / seconds(second.measures[0])
  const readable = (n) => num(Number(n.toPrecision(4)))
  app.innerHTML = `<div class="pagehead"><h1>Compare time</h1>${link('#compare', 'Compare in 3D', 'Box')}</div>
    <div class="detail"><div class="picture">${photo(second)}</div><div class="facts">
    <form id="duration"><label>Duration<input id="inputtime" required value="${measureA.value} ${measureA.unit}"></label>
    <label>Reference<select id="ref">${options(
      times.map((i) => [i.id, i.name]),
      second.id,
    )}</select></label><div class="actions"><button class="btn primary">Compare</button>${link('#item/' + second.id, 'Explore', 'BookOpen')}</div></form>
    <p><b>${fmt(measureA)}</b> is about ${readable(ratio)} × the duration of ${esc(second.name)} (${fmt(second.measures[0])}). ${ratio < 1 ? 'About ' + readable(1 / ratio) + ' of these intervals fit in one reference interval.' : ''}</p>
    <div class="measurelist">${Object.entries(units)
      .filter(([, u]) => u[0] === 'Time')
      .map(([unit, [, factor]]) => `<div>${unit}<b>${num(seconds(measureA) / factor)} ${unit}</b></div>`)
      .join('')}</div></div></div>`
  $('#duration').onsubmit = (e) => {
    e.preventDefault()
    const q = parseMeasure($('#inputtime').value)
    if (!q || units[q.unit][0] !== 'Time' || q.value <= 0) {
      toast('Enter a positive duration such as 10 µs or 250 ms')
      return
    }
    location.hash = '#time?' + new URLSearchParams({ t: q.value + q.unit, b: $('#ref').value })
  }
}
function show() {
  scene?.dispose()
  scene = null
  active = null
  const [path, query] = location.hash.slice(1).split('?')
  const [page, id] = path.split('/')
  params = new URLSearchParams(query)
  items = [...catalog, ...baselines(), ...read('items', [])]
  route = page || 'library'
  header()
  if (route === 'item' && find(id)) detail(find(id))
  else if (route === 'compare') compare()
  else if (route === 'practice') practice()
  else if (route === 'time') timeCompare()
  else if (route === 'temperature') temperature(catalog, params, editor)
  else if (route === 'scale') scale([...catalog, ...publicMeasurements(profiles)], params, editor)
  else if (route === 'angles') angles(items, params, editor)
  else {
    if (route === 'item') {
      location.hash = '#library'
      return
    }
    if (params.has('q')) {
      text = params.get('q')
      category = 'All'
      group = ''
    }
    library()
  }
  document.title =
    (route === 'library'
      ? 'Object library'
      : route === 'compare'
        ? '3D comparison'
        : active?.name || $('main h1')?.textContent || 'Library') + ' · Metric Atlas'
}
let scrollBack = 0
window.addEventListener('hashchange', (e) => {
  const stay = route === 'compare' && location.hash.startsWith('#compare')
  if (route === 'library') scrollBack = scrollY
  dialog.close()
  show()
  if (!stay) scrollTo(0, route === 'library' && !params.has('q') ? scrollBack : 0)
  if (params.has('q')) $('#collection')?.scrollIntoView()
})
function editor(item) {
  add(item, (saved) => {
    if (location.hash === '#item/' + saved.id) show()
    else location.hash = '#item/' + saved.id
  })
}
function onAction(action, btn) {
  const [key, arg, index] = action.split(':')
  switch (key) {
    case 'prev':
    case 'next':
      slide = (slide + featured.length + (key === 'next' ? 1 : -1)) % featured.length
      feature()
      $(`[data-act="${key}"]`).focus({ preventScroll: true })
      break
    case 'filter':
      category = arg
      for (const b of document.querySelectorAll('.filtertabs button'))
        b.setAttribute('aria-pressed', b === btn)
      cards()
      break
    case 'clear':
      text = group = ''
      category = 'All'
      history.replaceState(null, '', '#library')
      library()
      break
    case 'ruler':
      actual()
      break
    case 'cheat':
      cheatSheet()
      break
    case 'profile':
      showProfile(show)
      break
    case 'actual':
      actual(active)
      break
    case 'add':
      editor()
      break
    case 'edit':
      editor(active)
      break
    case 'saveproject':
      editor({ ...project, dims: project.dims.slice(0, project.measures.length), name: '', id: undefined })
      break
    case 'export': {
      const { photo, id, ...data } = active
      download('reference.json', { ...data, id: 'choose-a-public-id', category: 'Everyday' })
      break
    }
    case 'delete':
      if (
        confirm('Remove this reference from this browser?') &&
        write(
          'items',
          read('items', []).filter((i) => i.id !== active.id),
        )
      )
        location.hash = '#library'
      break
    case 'link':
      copy(location.href)
      break
    case 'close':
      dialog.close()
      break
    case 'near':
      group = ''
      category = 'All'
      location.hash =
        '#library?q=' + encodeURIComponent(fmt(find(arg).measures[index || 0]).replaceAll(',', ''))
      break
    case 'top':
      scene?.top()
      break
    case 'reset':
      scene?.reset()
      break
    case 'skip':
      practice()
      $('#guessinput').focus()
      break
    case 'imperial': {
      const visible = btn.closest('.pin').classList.toggle('peek')
      btn.setAttribute('aria-pressed', visible)
      btn.querySelector('span').textContent = visible ? 'Back to metric' : 'Peek imperial'
      break
    }
  }
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act]')
  if (btn) onAction(btn.dataset.act, btn)
  if (e.target.closest('dialog a[href^="#"]')) dialog.close()
})
document.addEventListener('keydown', (e) => {
  if (dialog.open) return
  if (e.key === '/' && $('#query') && !e.target.matches('input,textarea,select')) {
    e.preventDefault()
    $('#query').focus()
  }
  if (e.key === 'Escape' && $('.peek')) $('.peek .reveal').click()
})
show()
if (params.has('q')) $('#collection')?.scrollIntoView()

// The shortcut stays separate from the object measurements so a conversion
// never becomes a persistent preference or appears in a practice question.
function cheatSheet() {
  const examples = [
    '1 mm',
    '1 cm',
    '1 m',
    '1 km',
    '1 m²',
    '100 g',
    '1 kg',
    '250 mL',
    '1 L',
    '20 °C',
    '60 °C',
    '220 °C',
    '100 km/h',
    '100 kPa',
    '1 N·m',
  ]
  modal(
    'Imperial cheat sheet',
    `<p class="muted">Approximate US customary equivalents. The US gallon and fluid ounce differ from UK imperial measures.</p>
    <label>Try a metric value<input type="text" id="cheatinput" placeholder="e.g. 45 mm or 2.5 kg"></label>
    <output id="converted" aria-live="polite"></output>
    <div class="measurelist">${examples.map((s) => `<div>${s}<b>≈ ${imperial(parseMeasure(s))}</b></div>`).join('')}</div>
    <a class="ref" href="https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8" target="_blank" rel="noreferrer">NIST conversion factors ${ico('ExternalLink', 15)}</a>`,
  )
  $('#cheatinput').oninput = (e) => {
    const m = parseMeasure(e.target.value)
    $('#converted').textContent = m
      ? fmt(m) + ' ≈ ' + imperial(m)
      : e.target.value
        ? 'Enter a number and a unit such as 250 mL.'
        : ''
  }
}
