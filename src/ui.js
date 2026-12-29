import { dial } from './dial.js'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Box,
  Boxes,
  GraduationCap,
  Search,
  Plus,
  Ruler,
  UserRound,
  Eye,
  X,
  Expand,
  Columns2,
  Scan,
  RotateCcw,
  Download,
  Copy,
  Check,
  ExternalLink,
  SlidersHorizontal,
  ScanLine,
  Shuffle,
  Pencil,
  Trash2,
  Move3d,
  Aperture,
  BookOpen,
  CircleHelp,
  Upload,
  Layers,
  PanelTop,
  Dices,
  SquarePen,
  Footprints,
  Hand,
  MoveHorizontal,
  Thermometer,
  Link2,
} from 'lucide'
import { fmt, imperial } from './units.js'
const paths = {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Box,
  Boxes,
  GraduationCap,
  Search,
  Plus,
  Ruler,
  UserRound,
  Eye,
  X,
  Expand,
  Columns2,
  Scan,
  RotateCcw,
  Download,
  Copy,
  Check,
  ExternalLink,
  SlidersHorizontal,
  ScanLine,
  Shuffle,
  Pencil,
  Trash2,
  Move3d,
  Aperture,
  BookOpen,
  CircleHelp,
  Upload,
  Layers,
  PanelTop,
  Dices,
  SquarePen,
  Footprints,
  Hand,
  MoveHorizontal,
  Thermometer,
  Link2,
}
export const $ = (s) => document.querySelector(s)
export const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
export const ico = (k, size = 18) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">${paths[
    k
  ]
    .map(
      ([t, a]) =>
        `<${t} ${Object.entries(a)
          .map(([p, v]) => `${p}="${v}"`)
          .join(' ')}/>`,
    )
    .join('')}</svg>`
export const repo = 'https://github.com/rpembry/metric-atlas'
export const button = (action, text, icon, cls = 'btn') =>
  `<button type="button" data-act="${esc(action)}" class="${cls}">${icon ? ico(icon) : ''}${text}</button>`
export const tool = (action, label, icon) =>
  `<button type="button" data-act="${esc(action)}" class="tool" aria-label="${esc(label)}" title="${esc(label)}">${ico(icon)}</button>`
export const reveal = () =>
  `<button class="btn reveal" aria-pressed="false" type="button" data-act="imperial">${ico('Eye')}<span>Peek imperial</span></button>`
export const measure = (m) => {
  const familiar =
    m.high == null ? imperial(m) : imperial(m).replace(' °F', '') + '–' + imperial({ ...m, value: m.high })
  return `<span class="metric">${esc(fmt(m))}</span><span class="imp">≈ ${esc(familiar)}</span>`
}
export const pics =
  'basketball credit-card aa-battery tennis-ball mug pcb apple baseball water-bottle pencil dice usb-c paper soda-can brick filament p1s creator-5-pro penny water-cube kettle wrench hanging-mass bicycle atmosphere moon resistor copper-trace pin-header hair marathon aluminum-cube light-pulse clock-ticks camera-shutter display-frame thunder kitchen-timer soccer-match day'.split(
    ' ',
  )
export function photo(item) {
  if (item.image && /^[a-z0-9-]+\.webp$/.test(item.image))
    return `<img class="shot" src="/${item.image}" alt="${esc(item.name)} illustration">`
  if (
    item.category === 'Mine' &&
    !item.photo &&
    item.measures[0].unit === '°' &&
    item.measures[0].value >= 0 &&
    item.measures[0].value <= 360
  )
    return dial(item.measures[0].value)
  if (item.category === 'Angles') return dial(item.measures[0].value)
  if (Number.isInteger(item.heatTile)) {
    const tile = item.heatTile
    return `<span role="img" aria-label="${esc(item.name)} illustration" class="shot sprite" style="background-image:url(/temperature.webp);background-position:${((tile % 4) * 100) / 3}% ${(Math.floor(tile / 4) * 100) / 3}%"></span>`
  }
  const i = pics.indexOf(item.id)
  if (i >= 32)
    return `<span role="img" aria-label="${esc(item.name)} illustration" class="shot sprite" style="background-image:url(/time.webp);background-size:400% 200%;background-position:${((i % 4) * 100) / 3}% ${i >= 36 ? 100 : 0}%"></span>`
  if (i < 0)
    return item.photo?.startsWith('data:image/jpeg;base64,')
      ? `<img class="shot" alt="" src="${esc(item.photo)}">`
      : `<span class="shot generated">${ico(item.personal ? (/foot|heel/i.test(item.id) ? 'Footprints' : 'Hand') : 'Box', 68)}</span>`
  return `<span role="img" aria-label="${esc(item.name)} illustration" class="shot sprite" style="background-image:url(/studio${i >= 16 ? '2' : ''}.webp);background-position:${((i % 4) * 100) / 3}% ${(Math.floor((i % 16) / 4) * 100) / 3}%"></span>`
}
export function modal(title, content, wide = false) {
  const d = $('dialog')
  d.className = wide ? 'wide' : ''
  d.innerHTML = `<div class="modalhead"><h2 id="dialogtitle">${esc(title)}</h2>${tool('close', 'Close', 'X')}</div>${content}`
  if (!d.open) d.showModal()
  d.scrollTop = 0
}
let timer
export function toast(t) {
  const dest = $('dialog[open]') || document.body
  const notice =
    $('#notice') || Object.assign(document.createElement('div'), { id: 'notice', role: 'status' })
  dest.append(notice)
  notice.textContent = t
  clearTimeout(timer)
  timer = setTimeout(() => {
    notice.textContent = ''
  }, 3400)
}
export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('atlas.' + key)) ?? fallback
  } catch {
    return fallback
  }
}
export function write(key, value) {
  try {
    localStorage.setItem('atlas.' + key, JSON.stringify(value))
    return true
  } catch {
    toast('Storage unavailable or full. Free some browser space and try again.')
    return false
  }
}
export function download(file, data) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = file
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
export const options = (list, id) =>
  list.map(([k, v]) => `<option value="${esc(k)}" ${id === k ? 'selected' : ''}>${esc(v)}</option>`).join('')
export async function copy(s) {
  try {
    await navigator.clipboard.writeText(s)
    toast('Copied to clipboard')
  } catch {
    window.prompt('Copy this text', s)
  }
}
