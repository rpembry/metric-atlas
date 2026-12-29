import { $, esc, ico, modal, options, read, write, button } from './ui.js'
import { units } from './units.js'

const shapes = [
  ['box', 'Box'],
  ['board', 'Circuit board'],
  ['sphere', 'Sphere'],
  ['cylinder', 'Cylinder'],
  ['', 'No shape'],
]
const axes = {
  box: ['Width', 'Depth', 'Height'],
  board: ['Width', 'Depth', 'Thickness'],
  sphere: ['Diameter'],
  cylinder: ['Diameter', null, 'Height'],
}
const keys = ['width', 'depth', 'height']
const measure = (label, value, unit) => ({ label, value, unit })

function geometry(shape, [w, d, h]) {
  if (shape === 'sphere' || shape === 'cylinder') d = w
  if (shape === 'sphere') h = w
  const dims = [w, d, h]
  const measures = axes[shape].flatMap((label, i) => (label ? [measure(label, dims[i], 'mm')] : []))
  const disk = Math.PI * (w / 2) ** 2
  let area = 2 * (w * d + w * h + d * h)
  let volume = w * d * h
  if (shape === 'sphere') {
    area = 4 * disk
    volume = (area * w) / 6
  } else if (shape === 'cylinder') {
    measures.push(measure('Base area', disk / 100, 'cm²'))
    area = 2 * disk + Math.PI * w * h
    volume = disk * h
  } else {
    measures.push(measure('Face area', (w * d) / 100, 'cm²'))
  }
  measures.push(measure('Surface area', area / 100, 'cm²'), measure('Outer volume', volume / 1000, 'cm³'))
  return { dims, shape, measures }
}

async function thumbnail(file) {
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const ratio = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.84)
  } finally {
    bitmap.close()
  }
}

export function add(existing = {}, done) {
  const editing = existing?.id?.startsWith('local-')
  const item = existing || {}
  const shape = Object.hasOwn(axes, item.shape) ? item.shape : editing && !item.dims ? '' : 'box'
  const mass = item.measures?.find((m) => !m.custom && m.label === 'Mass' && units[m.unit]?.[0] === 'Mass')
  const number = 'type="number" step="any" inputmode="decimal"'
  modal(
    editing ? 'Edit reference' : 'Add a reference',
    `
    <form id="add-reference">
      <p class="muted small">Saved only in this browser. Your photo and measurements stay on this device.</p>
      <label>Name<input name="name" required autofocus value="${esc(item.name)}" placeholder="My circuit board"></label>
      <div class="fields">
        <label>Shape<select id="local-shape" name="shape">${options(shapes, shape)}</select></label>
        <label>Mass (g)<input name="mass" ${number} min="0" placeholder="Optional" value="${mass ? mass.value * units[mass.unit][1] : ''}"></label>
      </div>
      <div id="local-dims" class="fields">${keys
        .map(
          (key, i) => `
        <label><span></span><input name="${key}" ${number} min="0" value="${esc(item.dims?.[i])}"></label>`,
        )
        .join('')}</div>
      <p id="local-hint" class="muted small">Enter all dimensions to compare in 3D and calculate area and volume, or leave them blank.</p>
      <div id="local-extras"></div>
      <button class="btn" type="button" id="local-more">${ico('Plus')}Add measurement</button>
      <p><label>Notes<textarea rows="2" name="description" placeholder="What makes it memorable?">${esc(item.description)}</textarea></label></p>
      <label>Source link (optional)<input name="url" type="url" placeholder="https://" value="${esc(item.source?.url)}"></label>
      <p><label>Photo (optional)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></label></p>
      <div id="local-preview" class="actions" hidden>
        <img width="84" alt="Reference preview">
        <button class="btn" type="button" id="local-clear">Remove photo</button>
      </div>
      <p role="alert" id="local-error"></p>
      <div class="actions"><button class="btn primary" type="submit">Save locally</button>${button('close', 'Cancel')}</div>
    </form>`,
  )
  const form = $('#add-reference')
  const fields = form.elements
  const error = (message, control) => {
    $('#local-error').textContent = message
    control?.focus()
  }
  const updateShape = () => {
    const labels = axes[fields.shape.value]
    $('#local-hint').hidden = !labels
    keys.forEach((key, i) => {
      const input = fields[key]
      input.disabled = input.parentElement.hidden = !labels?.[i]
      input.parentElement.querySelector('span').textContent = labels?.[i] ? labels[i] + ' (mm)' : ''
    })
  }
  fields.shape.onchange = updateShape
  updateShape()

  function addRow(m) {
    const row = document.createElement('div')
    row.className = 'inset'
    row.innerHTML = `<div class="fields">
      <label>Measurement<input required placeholder="Capacity" value="${esc(m?.label)}"></label>
      <label>Value<input required ${number} value="${esc(m?.value)}"></label>
      <label>Unit<select>${options(
        Object.keys(units).map((u) => [u, u + ' · ' + units[u][0]]),
        m?.unit,
      )}</select></label>
      <div class="actions"><button type="button" class="btn">${ico('Trash2')}Remove</button></div>
    </div>`
    row.querySelector('button').onclick = () => {
      row.remove()
      $('#local-more').focus()
    }
    $('#local-extras').append(row)
    if (!m) row.querySelector('input').focus()
  }
  $('#local-more').onclick = () => addRow()
  // Recompute geometric quantities on edit, while retaining independent observations.
  const calculated = shape && item.dims ? geometry(shape, item.dims).measures : []
  item.measures
    ?.filter((m) => m.custom || (m !== mass && !calculated.some((g) => g.label === m.label)))
    .forEach(addRow)

  const preview = $('#local-preview')
  const save = form.querySelector('[type=submit]')
  let photo
  function showPhoto(src) {
    photo = src
    preview.hidden = !src
    if (src) preview.querySelector('img').src = src
    else preview.querySelector('img').removeAttribute('src')
  }
  if (item.photo?.startsWith('data:image/jpeg;base64,')) showPhoto(item.photo)
  $('#local-clear').onclick = () => {
    fields.photo.value = ''
    showPhoto()
    fields.photo.focus()
  }
  fields.photo.onchange = async () => {
    const file = fields.photo.files[0]
    if (!file) return
    save.disabled = fields.photo.disabled = $('#local-clear').disabled = true
    error('')
    try {
      showPhoto(await thumbnail(file))
    } catch {
      fields.photo.value = ''
      if (form.isConnected) error('Could not read that photo. Try a JPEG, PNG or WebP image.')
    } finally {
      save.disabled = fields.photo.disabled = preview.querySelector('button').disabled = false
    }
  }

  form.onsubmit = (event) => {
    event.preventDefault()
    if (save.disabled) return
    const name = fields.name.value.trim()
    if (!name) return error('Enter a name.', fields.name)
    const link = fields.url.value.trim()
    if (link && !/^https:\/\//i.test(link)) return error('Use an HTTPS link.', fields.url)
    const source = link ? new URL(link) : null
    const out = {
      id: editing ? item.id : 'local-' + crypto.randomUUID(),
      name,
      category: 'Mine',
      description: fields.description.value.trim(),
      color: item.color || '#168579',
      source: { title: source?.hostname || 'Saved locally', url: source?.href || null },
      note: 'User-supplied measurements.',
      measures: [],
      ...(photo ? { photo } : {}),
    }
    const active = keys.map((k) => fields[k]).filter((input) => !input.disabled)
    if (active.some((input) => input.value)) {
      const invalid = active.find((input) => !(input.valueAsNumber > 0))
      if (invalid) return error('Enter each dimension above zero, or leave all dimensions blank.', invalid)
      Object.assign(
        out,
        geometry(
          fields.shape.value,
          keys.map((k) => fields[k].valueAsNumber),
        ),
      )
      if (out.measures.some((m) => !Number.isFinite(m.value) || m.value <= 0))
        return error('These dimensions are outside the calculation range.', active[0])
      out.note = 'Calculated areas and outer volume use the ideal shape. A hollow object may hold less.'
    }
    if (fields.mass.value) {
      if (!(fields.mass.valueAsNumber > 0)) return error('Mass must be above zero.', fields.mass)
      out.measures.push(measure('Mass', fields.mass.valueAsNumber, 'g'))
    }
    for (const row of $('#local-extras').children) {
      const [label, value] = row.querySelectorAll('input')
      if (!label.value.trim()) return error('Name the measurement.', label)
      out.measures.push({
        ...measure(label.value.trim(), value.valueAsNumber, row.querySelector('select').value),
        custom: true,
      })
    }
    if (!out.measures.length)
      return error('Enter dimensions, a mass or another measurement.', $('#local-more'))
    const items = read('items', [])
    const index = items.findIndex((x) => x.id === out.id)
    if (index < 0) items.push(out)
    else items[index] = out
    if (!write('items', items)) return
    $('dialog').close()
    done(out)
  }
}
