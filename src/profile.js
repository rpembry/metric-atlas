import { profileFields, validProfile, fmt } from './units.js'
import { $, esc, modal, options, read, write, repo, ico, download, button, toast, copy } from './ui.js'
export const profiles = Object.fromEntries(
  Object.entries(import.meta.glob('../profiles/*.json', { eager: true, import: 'default' })).map(
    ([key, val]) => [key.split('/').at(-1).slice(0, -5), val],
  ),
)
const local = () => read('mine', {})
const selected = () =>
  Object.hasOwn(profiles, read('profile', 'randall')) ? read('profile', 'randall') : 'randall'
const note =
  'Approximate right-foot measurements from a pen tracing for a sandal design. The printed grid provided scale, which was not independently verified. Length runs from heel to longest toe. Width is the widest cross-section. Heel width was taken 50 mm forward of the heel.'
export function baselines() {
  const mine = local(),
    id = selected(),
    profile = profiles[id]
  const own = Object.keys(mine).length > 0
  return Object.entries(own ? mine : profile.measurements).map(([key, value]) => {
    const [label, unit] = profileFields[key],
      mm = value * (unit === 'cm' ? 10 : 1)
    return {
      id: 'personal-' + key,
      personal: true,
      name: (own ? 'My ' : profile.name + '’s ') + label.toLowerCase(),
      category: 'Personal',
      description: own
        ? 'A personal measurement saved in this browser.'
        : id === 'randall' && ['footLength', 'footWidth', 'heelWidth'].includes(key)
          ? note
          : 'A measurement shared by ' + profile.name + '.',
      measures: [{ label, value, unit }],
      note:
        unit === 'kg'
          ? 'Personal mass reference.'
          : 'The comparison uses a ruler of this length. The thickness and width of the ruler are illustrative.',
      ...(unit === 'kg'
        ? {}
        : { dims: [mm, Math.min(mm * 0.06, 12), Math.min(mm * 0.01, 2)], shape: 'box', color: '#d67839' }),
      source: {
        title: own ? 'Saved locally' : 'Public profile · ' + profile.name,
        url: own ? null : repo + '/blob/main/profiles/' + id + '.json',
      },
    }
  })
}
export function showProfile(refresh) {
  const mine = local(),
    id = selected(),
    profile = profiles[id]
  modal(
    'My measurements',
    `<p class="muted">Choose a public profile or supply your own measurements. Local values replace the public set on this browser only.</p>
  <div class="inset">
    <label>Public profile<select id="profilelist">${options(
      Object.entries(profiles).map(([key, p]) => [key, p.name]),
      id,
    )}</select></label>
    <div class="profilevalues">${
      Object.entries(profile.measurements)
        .map(
          ([k, value]) =>
            `<div>${profileFields[k][0]} <b>${fmt({ value, unit: profileFields[k][1] })}</b></div>`,
        )
        .join('') || 'No measurements yet.'
    }</div>
    ${id === 'randall' ? `<p class="muted small">${note}</p><p class="small">Equipment &nbsp; <a href="#item/galaxy-s26-ultra">Galaxy S26 Ultra</a> · <a href="#item/p1s">Bambu Lab P1S</a> · <a href="#item/creator-5-pro">Creator 5 Pro</a></p>` : ''}
    <button class="btn" id="usepublic">Use this profile</button>
  </div>
  <form id="mine"><h3>Use my measurements</h3><p class="muted small">Fill in any fields you know. Your browser keeps them in localStorage until you clear them or switch to a public profile.</p>
    <div class="fields">${Object.entries(profileFields)
      .map(
        ([key, [label, unit]]) =>
          `<label>${label} (${unit})<input name="${key}" type="number" inputmode="decimal" min="0" step="any" placeholder="—" value="${esc(mine[key])}"></label>`,
      )
      .join('')}</div>
    <div class="actions"><button class="btn primary">Save locally</button><button type="button" id="shareprofile" class="btn">${ico('Upload')}Contribute a profile</button></div>
  </form>
  <section id="review" hidden><h3>Public profile preview</h3>
    <p>You can use a pseudonym. Submit only your own measurements. This will be publicly visible with your GitHub identity and may remain in Git history and copies even after removal.</p>
    <label>Public name<input id="alias" placeholder="Choose a display name" autocomplete="off"></label>
    <pre id="preview"></pre>
    <p class="small">Download the file or copy the JSON. In GitHub, paste it into the new file, propose the change from a fork or branch and open a pull request. After review and merge, the profile becomes selectable here.</p>
    <div class="actions"><button class="btn" id="export">${ico('Download')}JSON</button><button class="btn" id="copy">${ico('Copy')}Copy</button><a id="pr" class="btn primary" target="_blank" rel="noreferrer">Create file on GitHub ${ico('ArrowUpRight')}</a></div>
  </section>`,
  )
  $('#profilelist').onchange = (e) => {
    if (write('profile', e.target.value)) {
      refresh()
      showProfile(refresh)
    }
  }
  $('#usepublic').onclick = () => {
    if (Object.keys(mine).length && !confirm('Clear your local measurements and use this public profile?'))
      return
    if (write('mine', {})) {
      refresh()
      $('dialog').close()
      toast('Using ' + profile.name + '’s measurements')
    }
  }
  const fields = () =>
    Object.fromEntries([...new FormData($('#mine'))].filter(([, v]) => v !== '').map(([key, v]) => [key, +v]))
  const check = () => {
    if (!$('#mine').reportValidity()) return false
    if (!Object.keys(fields()).length || !validProfile({ name: 'local', measurements: fields() })) {
      toast('Enter at least one measurement. All values must be positive.')
      return false
    }
    return true
  }
  $('#mine').onsubmit = (e) => {
    e.preventDefault()
    if (check() && write('mine', fields())) {
      refresh()
      $('dialog').close()
      toast('Saved on this browser')
    }
  }
  const draft = () => ({ name: $('#alias').value.trim(), measurements: fields() })
  const file = () =>
    (draft()
      .name.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'profile') + '.json'
  function preview() {
    $('#preview').textContent = JSON.stringify(draft(), null, 2)
    const used = Object.hasOwn(profiles, file().slice(0, -5))
    const ok = validProfile(draft()) && !used && Object.keys(fields()).length > 0
    $('#export').disabled = $('#copy').disabled = !ok
    if (ok) $('#pr').href = repo + '/new/main?filename=profiles/' + encodeURIComponent(file())
    else $('#pr').removeAttribute('href')
    $('#pr').textContent = used ? 'Choose a different name' : 'Create file on GitHub ↗'
  }
  $('#alias').oninput = preview
  $('#mine').oninput = () => ($('#review').hidden = true)
  $('#shareprofile').onclick = () => {
    if (check()) {
      $('#review').hidden = false
      preview()
      $('#alias').focus()
      $('#review').scrollIntoView({ block: 'start' })
    }
  }
  $('#export').onclick = () => download(file(), draft())
  $('#copy').onclick = () => copy($('#preview').textContent)
}
