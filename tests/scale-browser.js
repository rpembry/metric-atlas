// Usage: node tests/scale-browser.js [base URL]. Set BROWSER_CHANNEL=chrome for an existing Chrome.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined })
const base = process.argv[2] || 'http://127.0.0.1:5173/'
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1350, height: 960 } })
  page.setDefaultTimeout(6000)
  page.on('pageerror', (error) => errors.push(error.message))
  // Capture only text produced by this page. Never access the host clipboard.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          window.copied = text
        },
      },
    })
  })
  const at = (selector) => page.locator(selector)
  const open = async (query) => {
    // Exercise direct entry, including the initial route, rather than relying on prior navigation.
    await page.goto('about:blank')
    await page.goto(base + '#scale?' + query)
    await at('h1').waitFor()
    await page.evaluate(() => document.fonts.ready)
  }
  const checkWidth = async () =>
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
  const rect = (selector) => at(selector).evaluate((el) => el.getBoundingClientRect().toJSON())
  const near = (actual, expected) =>
    assert.ok(Math.abs(actual - expected) < 0.0005, `Expected ${expected}, got ${actual}`)

  const reach = 'ref=paper&axis=length&view=reach&pose=extended&v=300'
  await open(reach + '&project=synthetic-unshared-name')
  assert.match(await at('.explain').innerText(), /pivot.*tool/is)
  assert.match(await at('.scale-difference').innerText(), /3 mm/)
  assert.match(await at('.scale-info .ref').getAttribute('href'), /^https:\/\//)
  await at('#scale-copy').click()
  assert.equal(await page.evaluate(() => window.copied), 'https://metric.synaptogenesis.dev/#scale?' + reach)
  for (const width of [1350, 390, 320]) {
    await page.setViewportSize({ width, height: 850 })
    await checkWidth()
    const subject = await rect('.scale-subject .scale-length')
    const reference = await rect('.scale-object .scale-length')
    assert.ok(reference.width > 0)
    near(subject.x, reference.x)
    near(subject.width / reference.width, 300 / 297)
    const pivot = await rect('.scale-spans circle:first-of-type')
    const tool = await rect('.scale-spans circle:last-of-type')
    near(pivot.x + pivot.width / 2, subject.left)
    near(tool.x + tool.width / 2, subject.right)
  }

  await open('ref=basketball&axis=box3&view=case&v=389,389,458')
  assert.match(await at('h1').innerText(), /case/i)
  assert.match(await at('.scale-info').innerText(), /147 mm/)
  assert.match(await at('.scale-info').innerText(), /216 mm/)
  await at('[data-plane="1"]').click()
  assert.match(await at('.scale-legend.scale-subject').innerText(), /458 mm/)
  await open('ref=basketball&axis=box3&view=build&v=256,256,256')
  assert.match(await at('h1').innerText(), /build/i)
  assert.match(await at('.scale-info').innerText(), /nominal/i)
  assert.equal(await at('.scale-difference').filter({ hasText: '14 mm' }).count(), 3)
  near((await rect('.scale-frames circle')).width / (await rect('rect.scale-subject')).width, 242 / 256)
  await checkWidth()

  // A non-cubic reference rotated a quarter turn makes an axis swap visible.
  await open('ref=galaxy-s26-ultra&axis=box3r&view=case&v=389,389,458')
  const dims = [163.6, 78.1, 7.9]
  const subject = [389, 389, 458]
  for (const width of [320, 390, 768, 1024, 1366]) {
    await page.setViewportSize({ width, height: 850 })
    for (const [plane, x, y] of [
      [0, 0, 1],
      [1, 0, 2],
      [2, 1, 2],
    ]) {
      await at(`[data-plane="${plane}"]`).click()
      await checkWidth()
      const a = await rect('rect.scale-subject')
      const b = await rect('rect.scale-object')
      assert.ok(a.width > 0 && a.height > 0)
      near(a.x, b.x)
      near(a.bottom, b.bottom)
      near(a.width / subject[x], b.width / dims[x])
      near(a.height / subject[y], b.height / dims[y])
      near(a.width / subject[x], a.height / subject[y])
    }
    await at('.reveal').click()
    await checkWidth()
  }

  await open('ref=basketball&axis=mass&unit=g&view=quantity&v=540')
  assert.match(await at('.scale-difference').innerText(), /60 g less/)
  assert.match(await at('.scale-difference').innerText(), /0\.9×/)
  await open('ref=freezer&axis=freezer-setting&view=quantity&unit=%C2%B0C&v=5')
  assert.match(await at('.scale-difference').innerText(), /23 °C/)
  assert.doesNotMatch(await at('main').innerText(), /°F/)
  await at('.reveal').click()
  assert.match(await at('.scale-difference').innerText(), /41\.4 °F/)
  await open('ref=personal-footLength&profile=randall&axis=foot-length&view=length&kind=width&v=282')
  assert.match(await at('.scale-info .ref').getAttribute('href'), /\/profiles\/randall\.json$/)

  await open('ref=pencil&axis=length&view=reach')
  const privateLink = page.url()
  assert.equal(await at('#scale-copy').count(), 0)
  await at('#scale-form input').fill('-5')
  await at('#scale-form button').click()
  assert.match(await at('#scale-error').textContent(), /valid/)
  await at('#scale-form input').fill('220')
  await at('#scale-form button').click()
  assert.equal(await at('#scale-copy').count(), 0)
  assert.equal(page.url(), privateLink)
  assert.match(await at('.scale-difference').innerText(), /40 mm/)
  await at('#scale-edit').click()
  assert.equal(await at('#scale-form input').inputValue(), '220')
  await at('#scale-form button').click()
  await at('#scale-save').click()
  assert.equal(await at('#local-extras input[type=number]').inputValue(), '220')
  await at('dialog .modalhead button').click()
  assert.equal(page.url(), privateLink)
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0)
  await page.reload()
  assert.equal(await at('#scale-form input').inputValue(), '')
  await open('ref=missing&axis=length&view=reach')
  assert.match(await at('h1').innerText(), /unavailable/)
  assert.deepEqual(errors, [])
  console.log(
    'Passed shared scales, rotated axes, printer views, mass, temperature, profile and private links',
  )
} finally {
  await browser.close()
}
