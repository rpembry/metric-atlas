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
  await at('#query').fill('US Letter')
  assert.equal(await at('.card').count(), 1)
  assert.match(await at('.card').innerText(), /US Letter paper/)
  await at('.card img').evaluate((img) => img.decode())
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
  await page.goto(base + '#library?q=')
  await action('filter:Temperature')
  assert.ok((await at('.card').count()) >= 16)
  await at('#query').fill('215C')
  assert.match(await at('.card').first().innerText(), /190–230 °C/)
  await at('#explore a[href^="#temperature"]').click()
  assert.equal(await at('#heat-value').innerText(), '215 °C')
  assert.match(await at('#near-profile').innerText(), /Nearest preset/)
  assert.equal(await at('.heat-row.match').count(), 3)
  assert.equal(await at('.heat-printer tbody tr').count(), 10)
  assert.doesNotMatch(await at('main').innerText(), /°F/)
  await at('.reveal').hover()
  assert.match(await at('#heat-f').innerText(), /419 °F/)
  assert.match(await at('.heat-row[href="#item/bambu-pla-basic"]').innerText(), /374–446 °F/)
  await page.mouse.move(0, 0)
  assert.doesNotMatch(await at('main').innerText(), /°F/)
  await at('#heat-slider').fill('310')
  assert.match(await at('#heat-summary').innerText(), /P1S nozzle limit of 300 °C/)
  await at('[data-view=bed]').click()
  await at('#heat-input').fill('105')
  await at('#heat-form .primary').click()
  assert.match(await at('#heat-summary').innerText(), /P1S bed limit of 100 °C/)
  assert.equal(await at('.heat-row.match').first().getAttribute('href'), '#item/bambu-pc')
  await at('.heat-printer button[data-plot=chamber]').first().click()
  assert.equal(await at('#heat-value').innerText(), '60 °C')
  assert.match(await at('#near-profile').innerText(), /Matching preset · Creator 5 Pro · ABS Basic/)
  assert.equal(await at('[data-view=chamber]').getAttribute('aria-pressed'), 'true')
  assert.equal(await at('.heat-row').count(), 7)
  await at('.heat-stops button').first().click()
  assert.equal(await at('#heat-value').innerText(), '0 °C')
  assert.match(await at('#heat-kelvin').innerText(), /273.15 K/)
  await at('#heat-input').fill('-18')
  await at('#heat-form .primary').click()
  await page.reload()
  assert.equal(await at('#heat-input').inputValue(), '-18')
  assert.match(await at('#heat-summary').innerText(), /freezer/)
  await at('#save-heat').click()
  assert.equal(await at('#local-extras input[type=number]').inputValue(), '-18')
  await at('[name=name]').fill('Freezer example')
  await at('#add-reference [type=submit]').click()
  await at('h1').getByText('Freezer example').waitFor()
  await page.reload()
  assert.match(await at('.measurelist').innerText(), /-18 °C/)
  await at('a[href^="#temperature"]').click()
  assert.match(await at('#heat-value').innerText(), /-18 °C/)
  await at('.heat-row.match').click()
  assert.match(await at('.facts h1').innerText(), /Kitchen freezer/)
  await page.goto(base + '#practice?category=Temperature')
  assert.equal(await at('#topic').inputValue(), 'Temperature')
  assert.doesNotMatch(await at('.quiz').innerText(), /°F|15%/)
  await at('#guessinput').fill('0')
  await at('#guess button').first().click()
  await at('#answer button').waitFor()
  assert.doesNotMatch(await at('#answer').innerText(), /NaN|Infinity|% off/)
  console.log('Passed temperature comparisons, preset links, limits, practice and local save')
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
      '#temperature?c=220&view=nozzle',
      '#item/bambu-pla-basic',
      '#item/p1s-body',
      '#item/us-letter',
      '#item/us-legal',
      '#compare?a=desktop-arm&b=p1s-body&mode=beside',
      '#compare?a=desktop-arm&b=p1s&mode=beside',
      '#compare?size=80x50x1.6&b=credit-card',
      '#time?t=10us&b=clock-ticks',
    ]) {
      await page.goto(base + link)
      await at('h1').first().waitFor()
      if (link.startsWith('#compare')) await at('#scene canvas').first().waitFor()
      if (link.includes('b=p1s-body')) {
        assert.match(await at('.explain').innerText(), /11 mm wider.*108 mm shorter/)
        assert.equal(await at('#b option[value="desktop-arm"]').count(), 0)
      } else if (link.startsWith('#compare?a=desktop-arm')) {
        assert.match(await at('.explain').innerText(), /300 mm.*44 mm longer.*400 mm/)
        assert.equal(await at('#a').inputValue(), 'desktop-arm')
        assert.equal(await at('#b').inputValue(), 'p1s')
      }
      if (link.startsWith('#temperature')) {
        await checkWidth()
        await action('imperial')
        assert.match(await at('main').innerText(), /°F/)
      }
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
