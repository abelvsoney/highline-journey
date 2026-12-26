import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const root = process.env.BASE_URL || 'http://127.0.0.1:4173'
const out = 'test-results/travel/'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
try {
  const ctx = await browser.newContext({
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 900 },
  })
  const p = await ctx.newPage()
  const problems = []
  p.on('pageerror', (e) => problems.push(e.message))
  await p.route('**/*', (route) =>
    route.request().method() === 'GET' &&
    route
      .request()
      .url()
      .startsWith(root + '/')
      ? route.continue()
      : route.abort(),
  )
  p.setDefaultTimeout(8500)
  const f = (s) => p.locator(s)
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  const label = (name) =>
    ['Personal items', 'Carry-on bags', 'Oversized item', 'Favorite pickup'].includes(name)
      ? p.getByRole('combobox', { name, exact: true })
      : p.getByLabel(name, { exact: true })
  const goto = async (path) => {
    await p.goto(root + path, { waitUntil: 'domcontentloaded' })
    await f('main h1').waitFor()
    await p.evaluate(() => document.fonts.ready)
  }
  async function snap(key, fullPage = true) {
    if (fullPage) await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await p.waitForTimeout(150)
    await p.screenshot({
      path: out + key + '.jpg',
      type: 'jpeg',
      quality: 88,
      fullPage,
      animations: 'disabled',
    })
  }
  async function scan(key) {
    const { violations } = await new AxeBuilder({ page: p })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    for (const v of violations) {
      console.log(
        key,
        v.id,
        v.nodes.slice(0, 4).map((n) => [n.target.join(' '), n.failureSummary.slice(0, 170)]),
      )
      problems.push(key + ' ' + v.id)
    }
  }
  async function width(w) {
    await p.setViewportSize({ width: w, height: w <= 390 ? 844 : 900 })
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    if (over > 1) problems.push(p.url() + ' ' + w + ' overflow ' + over)
  }
  for (const path of [
    '/',
    '/areas',
    '/about',
    '/guides',
    '/guides/cruise',
    '/contact',
    '/policies',
    '/account',
    '/quote',
    '/quote/multi-city',
  ]) {
    await goto(path)
    if (path === '/') {
      for (const sel of ['.capacityFields', '#services', '#fleet', '#experience']) {
        await f(sel).scrollIntoViewIfNeeded()
        await p.waitForTimeout(260)
      }
      await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    }
    const name = path.slice(1).replace('/', '-') || 'home'
    for (const w of [1440, 980, 951, 768, 390, 320]) {
      await width(w)
      if (w === 1440 || w === 390) await snap(name + w)
    }
    await width(1440)
    if (path === '/') await scan('home')
    await click('Dark mode')
    if (path === '/' || path === '/quote' || path === '/areas') await snap(name + 'Night')
    await scan(name + 'Night')
    await click('Dark mode')
  }
  console.log('screen checks', problems)
  await goto('/')
  await f('.routeClasses button').nth(1).click()
  assert.match(await f('.rateList button').first().innerText(), /148.50/)
  await f('.rateList button').first().click()
  assert.equal(await f('.location input').first().inputValue(), 'Sea-Tac Airport (SEA)')
  assert.equal(await f('.location input').last().inputValue(), 'Downtown Seattle')
  assert.equal(await f('.total b').last().textContent(), '$148.50')
  await f('#experience .benefit button').nth(2).click()
  await click('Next review')
  await f('#faq summary').first().click()
  await f('#faq details[open] p').waitFor()
  await goto('/areas')
  await click('Reverse route')
  await f('.rateChoice').first().click()
  assert.equal(await f('.location input').first().inputValue(), 'Downtown Seattle')
  await goto('/reservation')
  await click('Airport')
  await label('Include a return ride').check()
  await click('Try an example trip')
  await f('.flightInfo summary').click()
  await click('Add a 30-minute delay')
  assert.match(await f('.flightReadout').innerText(), /10:30/)
  await f('.bagOptions summary').click()
  await label('Carry-on bags').selectOption('1')
  assert.equal(await f('#bags').inputValue(), '3')
  await label('Personal items').selectOption('2')
  await click('Dark mode')
  await snap('airport')
  await scan('airport')
  await click('Continue')
  assert.equal(await f('.choice').first().isDisabled(), true)
  await f('.choice').nth(1).click()
  await click('Continue')
  await f('#stops').fill('2')
  await f('#waypoint0').fill('Seattle Center')
  await f('#waypoint1').fill('Bellevue')
  await click('Move stop 2 up')
  assert.equal(await f('#waypoint0').inputValue(), 'Bellevue')
  await snap('stops')
  await click('Continue')
  await click('Continue')
  assert.match(await f('.review').first().innerText(), /Return/)
  assert.equal(await f('.total b').last().textContent(), '$337.00')
  await click('Continue to payment')
  await f('form button[type=submit]').click()
  await f('.hw-pass').click()
  await f('.pass h1:focus').waitFor()
  assert.match(await f('.pass').innerText(), /Bellevue/)
  await snap('return')
  await p.pdf({ path: out + 'return.pdf', format: 'Letter' })
  await goto('/reservation')
  await click('Try an example trip')
  await f('.location input').last().fill('Tacoma')
  await f('.bagOptions summary').click()
  await label('Oversized item').selectOption('Golf clubs')
  await label('Size or notes').fill('One case')
  await f('.bagOptions a').click()
  await f('.quoteLayout').waitFor()
  assert.equal(await label('Destination').inputValue(), 'Tacoma')
  await click('Review request')
  assert.match(await f('.quoteSheet').innerText(), /Golf clubs/)
  assert.match(await f('.quoteSheet').innerText(), /Alex Morgan/)
  await snap('quoteReview')
  await p.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (v) => {
          window.requestCopy = v
        },
      },
    }),
  )
  await click('Copy request')
  assert.match(await p.evaluate(() => window.requestCopy), /Golf clubs/)

  await click('Edit details')
  assert.equal(await label('Destination').inputValue(), 'Tacoma')
  await click('Review request')
  await click('View my quote')
  const accept = () => click('Accept quote & continue to payment')
  const amount = () => f('.total b').last().textContent()
  assert.equal(await amount(), '$135.00')
  await snap('offer')
  await scan('offer')
  for (const w of [980, 851, 768, 390, 320]) {
    await width(w)
    if (w === 390) await snap('offer390')
  }
  await width(1440)
  if (!(await f('html[data-night]').count())) await click('Dark mode')
  await snap('offerNight')
  await scan('offerNight')
  await accept()
  await f('.demoRef').waitFor()
  assert.equal(await amount(), '$135.00')
  const oldRef = await f('.demoRef').innerText()
  await click('Back')
  await f('.offerSheet').waitFor()
  await click('Edit details')
  await label('Optional gratuity (%)').fill('10')
  await click('Review request')
  await click('View my quote')
  assert.equal(await amount(), '$148.50')
  await accept()
  await f('.demoRef').waitFor()
  const quoteRef = await f('.demoRef').innerText()
  assert.notEqual(quoteRef, oldRef)
  await snap('offerPayment')
  await scan('offerPayment')
  assert.equal(await f('.paymentTotal strong').innerText(), '$148.50')
  await click('Create journey pass')
  await f('.hw[data-car=suv] .hw-pass').click()
  await f('.pass h1:focus').waitFor()
  assert.equal(await amount(), '$148.50')
  assert.equal(await f('.passReference b').innerText(), quoteRef)
  assert.match(await f('.pass').innerText(), /Golf clubs/)
  await snap('offerPass')
  await p.pdf({ path: out + 'offer.pdf', format: 'Letter' })
  await click('Start over')
  await f('.booking .location').first().waitFor()
  assert.equal(await f('.location input').first().inputValue(), '')
  assert.equal(await f('.total').count(), 0)
  await goto('/quote/multi-city')
  await click('Try an example trip')
  await click('Add city')
  await f('#waypoint1').fill('Redmond')
  await click('Review request')
  assert.match(await f('.quoteSheet').innerText(), /Redmond/)
  await click('Edit details')
  await label('Passengers').fill('25')
  await label('Destination').fill('Sea-Tac Airport (SEA)')
  await click('Review request')
  await click('View my quote')
  await width(390)
  assert.match(await f('.offerSheet').innerText(), /3 × Private Van/)
  assert.equal(await amount(), '$625.00')
  await snap('multiOffer')
  await accept()
  await f('.demoRef').waitFor()
  await width(320)
  assert.match(await f('.itinerary').textContent(), /Bellevue → Redmond/)
  await snap('multiPayment')
  assert.equal(await f('.paymentTotal strong').innerText(), '$625.00')
  await click('Create journey pass')
  await f('.hw[data-car=van] .hw-pass').waitFor()
  assert.match(await f('.hw-trip').innerText(), /Bellevue → Redmond/)
  await f('.hw[data-car=van] .hw-pass').click()
  await f('.pass h1:focus').waitFor()
  assert.equal(await amount(), '$625.00')
  assert.match(await f('.passRoute').innerText(), /Bellevue → Redmond/)
  assert.match(await f('.pass').innerText(), /3 × Private Van/)
  await snap('multiPass')
  await width(1440)
  await goto('/account')
  await click('Create account')
  await label('Full name').fill('Taylor Demo')
  await label('Email').fill('taylor@example.com')
  await f('input[name=password]').fill('temporary-ride')
  await f('.accessForm form .btn').click()
  await click('Edit preferences')
  await label('Favorite pickup').selectOption('Bellevue')
  await click('Save changes')
  await click('Use my preferences')
  assert.equal(await f('.location input').first().inputValue(), 'Bellevue')
  await f('.navTools a').click()
  await click('Delete account')
  await click('Yes, delete account')
  assert.equal(await label('Email').inputValue(), '')
  await width(390)
  await click('Menu')
  await click('Dark mode')
  await snap('menu', false)
  await p.keyboard.press('Escape')
  const night = await p.evaluate(() => document.documentElement.hasAttribute('data-night'))
  await goto('/account')
  assert.equal(await p.evaluate(() => document.documentElement.hasAttribute('data-night')), night)
  await width(1440)
  await click('Dark mode')
  await p.reload()
  await f('main h1').waitFor()
  assert.equal(await p.evaluate(() => document.documentElement.hasAttribute('data-night')), !night)
  assert.deepEqual(await p.evaluate(() => ({ ...localStorage })), { 'highline.theme': night ? 'light' : 'dark' })
  assert.equal(await p.evaluate(() => sessionStorage.length), 0)
  console.log(
    'Routes, mobile navigation, quotes, account, baggage, flight, return, stops, review and FAQ passed',
  )
  assert.deepEqual(problems, [])
} finally {
  await browser.close()
}
