import { $, ico, modal, read, write } from './ui.js'
import { num } from './units.js'
import './actual.css'

// Physical pixel density is unknown until a user matches a known length.
// Screen coordinates help detect a second display with the same resolution.
const screenKey = () =>
  [
    screen.width,
    screen.height,
    screen.availLeft,
    screen.availTop,
    window.devicePixelRatio,
    window.visualViewport?.scale ?? 1,
  ].join('/')
const pinched = () => Math.abs((window.visualViewport?.scale ?? 1) - 1) > 0.001

function watchDisplay(root, invalidate, dispose) {
  const initial = screenKey()
  const media = matchMedia('(resolution: ' + devicePixelRatio + 'dppx)')
  const controller = new AbortController()
  const { signal } = controller
  function check() {
    if (root.isConnected && screenKey() !== initial) {
      stop()
      invalidate()
    }
  }
  function stop() {
    controller.abort()
    observer.disconnect()
    dispose()
  }
  const dialog = root.closest('dialog')
  const observer = new MutationObserver(() => {
    if (!root.isConnected || !dialog.open) stop()
  })
  observer.observe(dialog, { childList: true, attributes: true, attributeFilter: ['open'] })
  window.addEventListener('resize', check, { signal })
  window.addEventListener('focus', check, { signal })
  window.visualViewport?.addEventListener('resize', check, { signal })
  media.addEventListener('change', check, { signal })
  screen.addEventListener?.('change', check, { signal })
  return stop
}

function calibrate(item, old, changed = false) {
  const zoom = pinched()
  modal(
    'Calibrate this screen',
    `
    <section class="cal">
      ${changed ? '<p role="status" class="cal-warning">Screen or zoom changed. Check your scale again.</p>' : ''}
      ${zoom ? '<p class="cal-warning">Return to normal pinch zoom to match a physical object.</p>' : ''}
      <label>Match with
        <select aria-label="Calibration reference">
          <option value="85.6">Card · long edge (85.60 mm)</option>
          <option value="53.98">Card · short edge (53.98 mm)</option>
          <option value="100">Ruler · 100 mm</option>
          <option value="50">Ruler · 50 mm</option>
          <option value="20">Ruler · 20 mm</option>
          <option value="10">Ruler · 10 mm</option>
        </select>
      </label>
      <p id="cal-help"></p>
      <div class="cal-guide" aria-hidden="true">
        <div class="cal-edge"><i></i><i></i></div>
      </div>
      <div class="cal-slider">
        <button type="button" class="tool" data-adjust="-1" aria-label="Shorten by one pixel">−</button>
        <input type="range" min="1" step="1" aria-label="Displayed length" aria-describedby="cal-help">
        <button type="button" class="tool" data-adjust="1" aria-label="Lengthen by one pixel">+</button>
      </div>
      <p class="muted">If the edge won’t fit, use a shorter reference. Use the arrow keys for fine adjustments. This setting stays in your browser.</p>
      <button type="button" class="btn primary" data-cal="save" ${zoom ? 'disabled' : ''}>${ico('Check')}The edges match</button>
    </section>`,
    true,
  )
  const root = $('dialog .cal')
  const select = root.querySelector('select')
  const slider = root.querySelector('input')
  const guide = root.querySelector('.cal-guide')
  const line = root.querySelector('.cal-edge')
  const max = () => Math.max(1, guide.clientWidth - 36)
  let ppm = old?.ppm > 0 && Number.isFinite(old.ppm) ? old.ppm : 96 / 25.4
  if (max() < ppm * 85.6) select.value = '53.98'
  function adjust() {
    line.style.width = slider.value + 'px'
    ppm = +slider.value / +select.value
    slider.setAttribute('aria-valuetext', slider.value + ' screen pixels')
  }
  function resizeGuide() {
    const length = +select.value
    root.querySelector('#cal-help').textContent =
      length === 85.6 || length === 53.98
        ? 'Hold a standard payment card gently against the screen. Match the ' +
          (length === 85.6 ? 'long' : 'short') +
          ' edge to the space between the two lines.'
        : 'Lay a ruler along the line. Align zero with the left mark and ' +
          length +
          ' mm with the right mark.'
    slider.max = max()
    slider.value = Math.round(ppm * length)
    adjust()
  }
  resizeGuide()
  const observer = new ResizeObserver(resizeGuide)
  observer.observe(guide)
  const stop = watchDisplay(
    root,
    () => calibrate(item, old, true),
    () => observer.disconnect(),
  )
  slider.oninput = adjust
  select.onchange = resizeGuide
  root.querySelectorAll('[data-adjust]').forEach((btn) => {
    btn.onclick = () => {
      slider.value = +slider.value + +btn.dataset.adjust
      adjust()
    }
  })
  root.querySelector('[data-cal="save"]').onclick = () => {
    if (pinched()) return
    stop()
    const settings = { ppm, key: screenKey() }
    const saved = write('calibration', settings)
    display(item, settings, saved)
  }
}

const axes = ['Width', 'Depth', 'Height']
const planes = { Top: [0, 1], Front: [0, 2], Side: [1, 2] }
const ink = '#185c4c'

function ticks(ctx, start, extent, px, length, vertical, ruler) {
  ctx.save()
  if (vertical) ctx.transform(0, 1, 1, 0, 0, 0)
  const band = vertical ? 46 : 31
  const space = 16
  ctx.fillStyle = '#edf2ef'
  ctx.fillRect(0, 0, extent, band)
  ctx.font = '11px system-ui'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const step = Math.max(1, Math.ceil(0.95 / px))
  const textWidth = ctx.measureText(Math.ceil(length).toLocaleString('en-US')).width
  const rotateLabel = vertical && textWidth > 34
  const half = vertical && !rotateLabel ? 6 : textWidth / 2
  const labelEvery = 10 * Math.max(1, Math.ceil((2 * half + 12) / (10 * px)))
  const first = Math.max(0, Math.ceil(-start / px / step) * step)
  // Iterate over visible pixels, even if the total distance is much larger
  // than the browser's maximum scrollable dimensions.
  for (let i = 0; i <= Math.ceil(extent / px / step); i++) {
    const mm = first + i * step
    if (mm > length) break
    const at = start + mm * px
    if (at > extent) break
    const labeled = mm % labelEvery === 0
    const height = labeled ? space : mm % 5 === 0 ? 10 : 5
    ctx.fillStyle = ink
    ctx.fillRect(at - 0.5, band - height, 1, height)
    if (labeled && at > (vertical ? 31 : 46) + half && at < extent - half) {
      ctx.save()
      ctx.translate(at, vertical ? 16 : 8)
      if (rotateLabel) ctx.scale(-1, 1)
      else if (vertical) ctx.transform(0, 1, 1, 0, 0, 0)
      ctx.fillText(mm.toLocaleString('en-US'), 0, 0)
      ctx.restore()
    }
    if (mm % 10 === 0 && !ruler && at > (vertical ? 31 : 46)) {
      ctx.fillStyle = '#185c4c18'
      ctx.fillRect(at - 0.5, band, 1, Math.max(ctx.canvas.width, ctx.canvas.height))
    }
  }
  ctx.restore()
}

// A fixed canvas paints just the visible part of the drawing. The spacer
// supplies native scrollbars without allocating a bitmap per object pixel.
function plot(root, item, ppm) {
  const viewport = root.querySelector('.cal-viewport')
  const paper = viewport.firstElementChild
  const canvas = paper.firstElementChild
  const ctx = canvas.getContext('2d')
  const select = root.querySelector('select')
  let boxW, boxH, width, height, circle
  const ruler = !item
  function draw() {
    const w = viewport.clientWidth,
      h = viewport.clientHeight
    if (!w || !h) return
    const ratio = window.devicePixelRatio || 1
    const paperX = Math.max(0, boxW + 78 - w),
      paperY = Math.max(0, boxH + 63 - h)
    const offset = (value, range, total) => (range ? (value * total) / range : 0)
    const x =
      46 + Math.max(16, (w - 46 - boxW) / 2) - offset(viewport.scrollLeft, viewport.scrollWidth - w, paperX)
    const y =
      31 + Math.max(16, (h - 31 - boxH) / 2) - offset(viewport.scrollTop, viewport.scrollHeight - h, paperY)
    const bw = Math.round(w * ratio),
      bh = Math.round(h * ratio)
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw
      canvas.height = bh
      canvas.style.width = w + 'px'
      canvas.style.height = h + 'px'
    }
    ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0)
    ctx.clearRect(0, 0, w, h)
    ctx.beginPath()
    if (circle) ctx.ellipse(x + boxW / 2, y + boxH / 2, boxW / 2, boxH / 2, 0, 0, 2 * Math.PI)
    else if (item?.id === 'credit-card' && select.value === 'Top') ctx.roundRect(x, y, boxW, boxH, 3.18 * ppm)
    else ctx.rect(x, y, boxW, boxH)
    ctx.fillStyle = ruler ? '#f5edce' : item.color || ink
    ctx.globalAlpha = ruler ? 1 : 0.2
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.strokeStyle = ink
    ctx.lineWidth = 1 / ratio
    ctx.stroke()
    if (ruler) {
      ctx.save()
      ctx.translate(x, y)
      if (select.value === 'Vertical') ctx.transform(0, 1, 1, 0, 0, 0)
      ctx.fillStyle = '#293934'
      ctx.font = 'bold 12px system-ui'
      ctx.textAlign = 'center'
      const labelSpan = 10 * Math.max(1, Math.ceil(3.4 / ppm))
      for (let mm = 0; mm <= 300; mm++) {
        const len = mm % 10 === 0 ? 6 : mm % 5 === 0 ? 4 : 2.5
        ctx.fillRect(mm * ppm - 0.5, 0, 1, len * ppm)
        if (mm % labelSpan === 0) {
          ctx.save()
          ctx.translate(mm * ppm, 6 * ppm + 12)
          if (select.value === 'Vertical') ctx.transform(0, 1, 1, 0, 0, 0)
          ctx.fillText(String(mm), 0, 0)
          ctx.restore()
        }
      }
      ctx.restore()
    }
    ticks(ctx, y, h, ppm, height, true, ruler)
    ticks(ctx, x, w, ppm, width, false, ruler)
    ctx.fillStyle = '#d7e5df'
    ctx.fillRect(0, 0, 46, 31)
    ctx.fillStyle = ink
    ctx.font = 'bold 12px system-ui'
    ctx.fillText('mm', 10, 19)
  }
  function refresh() {
    if (!viewport.isConnected) return
    const [a, b] = planes[select.value] || [0, 1]
    const dims = item?.dims || (select.value === 'Vertical' ? [20, 300] : [300, 20])
    width = dims[a]
    height = dims[b]
    circle = item?.shape === 'sphere' || (item?.shape === 'cylinder' && b === 1)
    boxW = width * ppm
    boxH = height * ppm
    // Stay inside CSS layout limits even for long distances. Only scrollbar
    // travel is compressed. Each visible millimetre keeps its calibrated size.
    paper.style.width = Math.min(1e6, Math.ceil(boxW + 78)) + 'px'
    paper.style.height = Math.min(1e6, Math.ceil(boxH + 63)) + 'px'
    const description =
      axes[a] + ' ' + num(width) + ' mm × ' + axes[b].toLowerCase() + ' ' + num(height) + ' mm'
    root.querySelector('output').textContent = description
    canvas.setAttribute(
      'aria-label',
      description + '. ' + (circle ? 'Circular' : 'Rectangular') + ' outline.',
    )
    root.querySelector('.cal-fine').hidden = Math.min(boxW, boxH) * devicePixelRatio >= 1
    draw()
  }
  select.onchange = () => {
    viewport.scrollLeft = viewport.scrollTop = 0
    refresh()
  }
  viewport.onscroll = draw
  const observer = new ResizeObserver(refresh)
  observer.observe(viewport)
  refresh()
  return () => observer.disconnect()
}

function display(item, settings, saved = true) {
  const views = item ? Object.keys(planes) : ['Horizontal', 'Vertical']
  modal(
    item ? 'Actual size · ' + item.name : 'Actual size · Metric ruler',
    `
    <section class="cal">
      <div class="cal-row">
        <label>View <select>${views.map((v) => '<option>' + v + '</option>').join('')}</select></label>
        <output aria-live="polite"></output>
      </div>
      <div class="cal-viewport" role="region" tabindex="0" aria-label="Calibrated drawing" aria-describedby="cal-pan">
        <div><canvas role="img"></canvas></div>
      </div>
      <p class="cal-warning cal-fine" hidden>One dimension is smaller than a display pixel. Use the numbers for precision.</p>
      <p class="muted" id="cal-pan">${item ? 'The outline shows overall dimensions. ' : ''}Scroll the drawing or use arrow keys. After moving screens, check the line below with a ruler.</p>
      <div class="cal-row">
        <div class="cal-check"><span style="width:${10 * settings.ppm}px"></span>10 mm</div>
        <button class="btn" type="button" data-cal="reset">${ico('RotateCcw')}Recalibrate</button>
      </div>
      ${saved ? '' : '<p class="cal-warning">Storage unavailable. This calibration lasts until you close the view.</p>'}
    </section>`,
    true,
  )
  const root = $('dialog .cal')
  if (item?.dims[2] > item?.dims[1]) root.querySelector('select').value = 'Front'
  const dispose = plot(root, item, settings.ppm)
  const stop = watchDisplay(root, () => calibrate(item, settings, true), dispose)
  root.querySelector('[data-cal="reset"]').onclick = () => {
    stop()
    calibrate(item, settings)
  }
}

export function actual(item) {
  const target = item?.dims?.length === 3 && item.dims.every((n) => n > 0 && Number.isFinite(n)) ? item : null
  const settings = read('calibration', null)
  if (settings?.key === screenKey() && !pinched() && Number.isFinite(settings.ppm) && settings.ppm > 0) {
    display(target, settings)
  } else {
    calibrate(target, settings, !!settings)
  }
}
