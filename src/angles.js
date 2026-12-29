import { num, parseMeasure, units } from './units.js'
import { $, button, esc, options } from './ui.js'

import { dial, angleMarks } from './dial.js'

export function angles(items, params, save) {
  const refs = items.filter((item) => item.category === 'Angles')
  const start = refs.find((i) => i.id === params.get('a'))
  const reference = refs.find((i) => i.id === params.get('b')) || refs.find((i) => i.id === 'right-angle')
  const custom = parseMeasure(params.get('angle') || '')
  const degrees = custom && units[custom.unit][0] === 'Angle' ? custom.value * units[custom.unit][1] : null
  let angle = degrees !== null && degrees >= 0 && degrees <= 360 ? degrees : (start?.measures[0].value ?? 45)
  $('#app').innerHTML = `<div class="pagehead"><h1>Explore angles</h1>
     <div class="actions"><a class="btn" href="#compare">Compare in 3D</a>${button('link', 'Copy link', 'Link2')}</div></div>
   <div class="detail"><div>
    <div class="picture" id="angleart">${dial(angle, reference.measures[0].value)}</div>
    <p class="muted small">Drag the orange arm or move the slider. The dashed green line marks the reference. Angles increase counterclockwise.</p>
    <input aria-label="Angle in degrees" id="sweep" type="range" min="0" max="360" step="0.001">
   </div>
   <section class="facts">
    <h2 id="degrees"></h2>
    <form id="angleform">
      <label>Angle from 0° to 360°<input id="anglevalue" required placeholder="45° or 0.125 turn"></label>
      <label>Compare with<select id="angle-ref">${options(
        refs.map((i) => [i.id, i.name + ' · ' + i.measures[0].value + '°']),
        reference.id,
      )}</select></label>
      <div class="actions"><button class="btn primary">Show angle</button><button type="button" class="btn" id="use-angle">Match reference</button>
      <button type="button" class="btn" id="save-angle">Save angle</button></div>
    </form>
    <p id="relative"></p><div class="measurelist" id="conversions"></div>
    <a class="ref" id="reference"></a>
   </section></div>`
  const svg = $('#angleart svg')
  const input = $('#anglevalue')
  const ref = () => refs.find((i) => i.id === $('#angle-ref').value)
  function update(value, persist = true) {
    angle = +value.toFixed(9)
    const comparison = ref(),
      b = comparison.measures[0].value
    $('.rays').innerHTML = angleMarks(angle, b)
    $('#sweep').value = angle
    $('#sweep').setAttribute('aria-valuetext', num(angle) + ' degrees')
    $('#degrees').textContent = num(angle) + '°'
    input.value = angle + '°'
    input.setCustomValidity('')
    const diff = angle - b
    $('#relative').textContent = diff
      ? `${num(Math.abs(diff))}° ${diff > 0 ? 'more' : 'less'} than ${comparison.name}. ${comparison.description}`
      : `That matches ${comparison.name}. ${comparison.description}`
    $('#reference').href = '#item/' + comparison.id
    $('#reference').textContent = 'Explore ' + comparison.name + ' ↗'
    const rows = [
      ['Radians', 'rad'],
      ['Turns', 'turn'],
      ['Gradians', 'gon'],
      ['Arcminutes', '′'],
      ['Arcseconds', '″'],
    ]
    $('#conversions').innerHTML = rows
      .map(([label, u]) => `<div>${esc(label)}<b>${num(angle / units[u][1])} ${u}</b></div>`)
      .join('')
    if (persist) history.replaceState(null, '', '#angles?angle=' + angle + 'deg&b=' + comparison.id)
  }
  $('#angle-ref').onchange = () => update(angle)
  $('#sweep').oninput = (e) => update(+e.target.value, false)
  $('#sweep').onchange = () => update(angle)
  $('#sweep').onkeydown = (e) => {
    if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault()
      update(
        Math.min(
          360,
          Math.max(0, angle + (['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : -1) * (e.shiftKey ? 15 : 1)),
        ),
      )
    }
  }
  function move(e) {
    const rect = svg.getBoundingClientRect()
    const x = e.clientX - rect.left - rect.width / 2,
      y = rect.top + rect.height / 2 - e.clientY
    if (Math.hypot(x, y) < 4) return
    const raw = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
    update(+(raw === 0 && angle > 270 ? 360 : raw).toFixed(1), false)
  }
  svg.onpointerdown = (e) => {
    svg.setPointerCapture(e.pointerId)
    move(e)
  }
  svg.onpointermove = (e) => {
    if (svg.hasPointerCapture(e.pointerId)) move(e)
  }
  svg.onlostpointercapture = () => update(angle)
  input.oninput = () => input.setCustomValidity('')
  $('#angleform').onsubmit = (e) => {
    e.preventDefault()
    const m = parseMeasure(input.value) || parseMeasure(input.value.trim() + '°')
    const v = m && units[m.unit][0] === 'Angle' ? m.value * units[m.unit][1] : NaN
    if (!Number.isFinite(v) || v < 0 || v > 360) {
      input.setCustomValidity('Use one turn or less, such as 90°, 1 rad, 100 gon or 0.25 turn.')
      input.reportValidity()
      return
    }
    update(v)
  }
  $('#use-angle').onclick = () => update(ref().measures[0].value)
  $('#save-angle').onclick = () =>
    save({ name: '', measures: [{ label: 'Angle', unit: '°', value: angle, custom: true }] })
  update(angle, false)
}
