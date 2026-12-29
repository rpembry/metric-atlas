// Usage: node tests/browser.js [base URL]. Set BROWSER_CHANNEL=chrome for an existing Chrome.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || undefined,
  args: ['--enable-unsafe-swiftshader'],
})
const base = process.argv[2] || 'http://127.0.0.1:5173/'
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1350, height: 960 } })
  page.setDefaultTimeout(6000)
  page.on('pageerror', (err) => errors.push(err.message))
  const at = (s) => page.locator(s)
  const action = (s) =>
    at('[data-act="' + s + '"]')
      .first()
      .click()
  const checkWidth = async () =>
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
  await page.goto(base)
  await at('.card').first().waitFor()
  assert.ok((await at('.card').count()) >= 52)
  assert.equal(await at('.stats .imp').first().isVisible(), false)
  await at('.reveal').hover()
  assert.equal(await at('.stats .imp').first().isVisible(), true)
  await page.mouse.move(0, 0)
  assert.equal(await at('.stats .imp').first().isVisible(), false)
  await action('cheat')
  await at('#cheatinput').fill('25.4 mm')
  assert.equal(await at('#converted').innerText(), '25.4 mm ≈ 1 in')
  await action('close')
  await at('#query').fill('Galaxy Ultra S26')
  assert.equal(await at('.card').count(), 1)
  assert.ok(
    await at('.card img').evaluate(async (img) => {
      await img.decode()
      return img.naturalWidth > 0
    }),
  )
  await at('#query').fill('')
  await action('next')
  assert.match(await at('h1').innerText(), /Circuit board/)
  await action('filter:Time')
  assert.ok((await at('.card').count()) >= 8)
  await at('#query').fill('10 us')
  assert.match(await at('.card').first().innerText(), /Microcontroller/)
  await at('.card').first().locator('a').first().click()
  await at('a[href^="#time?"]').click()
  await at('#inputtime').fill('250 ms')
  await at('#duration button').click()
  await at('#inputtime[value="250 ms"]').waitFor()
  assert.match(await at('.facts').innerText(), /250,000 µs/)
  await page.goto(base + '#compare?a=basketball&b=creator-5-pro')
  await at('#scene canvas').first().waitFor()
  await action('top')
  await action('reset')
  assert.match(await at('.explain').innerText(), /44.2%/)
  await action('beside')
  await at('.switch [data-act="beside"].on').waitFor()
  await at('#b').selectOption('credit-card')
  await at('#size').fill('80 × 50 × 1.6')
  await at('#sizes button').first().click()
  await action('saveproject')
  assert.equal(await at('[name="height"]').inputValue(), '1.6')
  await at('[name="name"]').fill('Example board')
  await at('#add-reference [type=submit]').click()
  await at('h1').getByText('Example board').waitFor()
  await page.reload()
  await at('[data-act=edit]').waitFor()
  assert.match(await at('.measurelist').innerText(), /6.4 cm³/)
  await action('actual')
  await at('.cal select').selectOption('50')
  await at('.cal-slider input').fill('200')
  await at('[data-cal=save]').click()
  await at('.cal-check').waitFor()
  assert.equal(await at('.cal-check span').evaluate((el) => el.offsetWidth), 40)
  await action('close')
  await action('profile')
  assert.match(await at('.profilevalues').innerText(), /283.5 mm/)
  await at('[name=handSpan]').fill('207')
  await at('#shareprofile').click()
  await at('#alias').fill('Demo visitor')
  assert.equal(
    await at('#pr').getAttribute('href'),
    'https://github.com/rpembry/metric-atlas/new/main?filename=profiles/demo-visitor.json',
  )
  assert.deepEqual(JSON.parse(await at('#preview').innerText()), {
    name: 'Demo visitor',
    measurements: { handSpan: 207 },
  })
  await at('#mine .primary').click()
  await page.goto(base + '#item/personal-handSpan')
  await page.reload()
  await at('.measurelist').waitFor()
  assert.match(await at('.measurelist').innerText(), /207 mm/)
  await page.goto(base + '#angles?angle=45deg')
  await at('#anglevalue').fill('0.25 turn')
  await at('#angleform .primary').click()
  assert.equal(await at('#degrees').innerText(), '90°')
  const rect = await at('#angleart svg').boundingBox()
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height * 0.15)
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width * 0.15, rect.y + rect.height / 2)
  await page.mouse.up()
  assert.equal(await at('#degrees').innerText(), '180°')
  await at('#sweep').press('ArrowRight')
  assert.equal(await at('#degrees').innerText(), '181°')
  await at('#save-angle').click()
  assert.equal(await at('#local-extras input[type=number]').inputValue(), '181')
  await action('close')
  await page.goto(base + '#practice')
  await at('#topic').selectOption('Angles')
  await at('.quiz .dial').waitFor()
  assert.match(await at('.quiz .kicker').textContent(), /Angles/)
  await at('#topic').selectOption('Time')
  await at('.quiz .sprite').waitFor()
  assert.match(await at('.quiz .kicker').textContent(), /Time/)
  await at('#guessinput').fill('15')
  await at('#guess button').first().click()
  await at('#answer button').waitFor()
  assert.match(await at('#score').innerText(), /of 1/)
  console.log(
    'Passed library, angles, time, printer, project, calibration, visitor profile, PR preview and practice',
  )
  for (const width of [320, 390, 768, 1024, 1366]) {
    await page.setViewportSize({ width, height: 850 })
    for (const link of [
      '#library',
      '#item/p1s',
      '#angles?a=clock-angle',
      '#compare?size=80x50x1.6&b=credit-card',
      '#time?t=10us&b=clock-ticks',
    ]) {
      await page.goto(base + link)
      await at('h1').first().waitFor()
      if (link.startsWith('#compare')) await at('#scene canvas').first().waitFor()
      if (link === '#library') {
        for (let i = 0; i < 6; i++) {
          await action('next')
          await checkWidth()
        }
        assert.ok(
          await at('.filtertabs button').evaluateAll((list) =>
            list.every((e) => e.scrollWidth <= e.clientWidth + 1),
          ),
        )
      }
      await checkWidth()
    }
    console.log('Passed viewport', width)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
