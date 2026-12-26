import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const root = process.env.BASE_URL || 'http://127.0.0.1:4173'
const out = 'test-results/browser/'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.CHANNEL || 'chrome',
})
const problems = [],
  requests = []
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  hasTouch: true,
  timezoneId: 'Asia/Kolkata',
})
page.setDefaultTimeout(12000)
await page.route('**/*', (route) => {
  const url = new URL(route.request().url())
  if (url.origin === root || url.protocol === 'blob:' || url.protocol === 'data:')
    return route.continue()
  return route.abort()
})
page.on('pageerror', (err) => problems.push(err.message))
page.on('request', (req) => {
  const url = req.url()
  if (url.startsWith('blob:') || url.startsWith('data:')) return
  if (new URL(url).hostname === 'gc.kis.v2.scr.kaspersky-labs.com') return // OS security software injects a script on localhost. Blocked above.
  requests.push(url)
  if (req.method() !== 'GET' || !url.startsWith(root) || url.includes('example.com'))
    problems.push(req.method() + ' ' + url)
})
page.on('response', (r) => {
  if (r.status() >= 400) problems.push(r.status() + ' ' + r.url())
})
const goto = async (path) => {
  await page.goto(root + path, { waitUntil: 'domcontentloaded' })
  await page.locator('h1').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
}
const shot = async (name, fullPage = false) => {
  await page.screenshot({ path: out + name + '.png', fullPage, animations: 'disabled' })
}
const size = (width, height) => page.setViewportSize({ width, height })
const button = (name) => page.getByRole('button', { name, exact: true })
const click = (name) => button(name).click()
const next = () => click('Continue')
const fill = (label, value) => page.getByLabel(label, { exact: true }).fill(value)
async function layout() {
  const result = await page.evaluate(() => [
    document.documentElement.scrollWidth - innerWidth,
    ...Array.from(document.images)
      .filter((i) => i.hasAttribute('src') && i.complete && !i.naturalWidth)
      .map((i) => i.src),
  ])
  assert.deepEqual(result, [0], page.url() + ' layout ' + JSON.stringify(result))
}

async function scrollJourney(progress) {
  await page.evaluate(
    (p) =>
      window.scrollTo(
        0,
        Math.round(
          (document.querySelector('#journey').offsetHeight -
            document.querySelector('.hl-stage').offsetHeight) *
            p,
        ),
      ),
    progress,
  )
  await page.waitForFunction(
    (p) =>
      Math.abs(Number(document.querySelector('.hl-stage').dataset.progress) - Math.min(p, 1)) < 0.005,
    progress,
  )
  await page.waitForFunction(
    () =>
      Number(document.querySelector('.hl-scene').dataset.frame) ===
      Math.round(Math.min(1, Number(document.querySelector('.hl-stage').dataset.progress) / 0.78) * 44),
  )
}
const frame = async () => Number(await page.locator('.hl-scene').getAttribute('data-frame'))
try {
  await goto('/')
  await page.waitForTimeout(1300)
  console.log(
    'local load ms',
    await page.evaluate(() => [
      performance.getEntriesByType('navigation')[0].loadEventEnd,
      ...performance.getEntriesByType('paint').map((x) => [x.name, x.startTime]),
    ]),
  )
  for (const [w, h] of [
    [320, 568],
    [360, 800],
    [390, 844],
    [430, 932],
    [768, 1024],
    [844, 390],
    [568, 320],
    [2560, 1080],
    [1024, 768],
    [1366, 768],
    [1440, 900],
    [1536, 730],
    [1920, 1080],
  ]) {
    await size(w, h)
    await page.waitForTimeout(160)
    await layout()
    await shot('home-' + w)
    assert.equal(await page.locator('header').count(), 1)
    const poses = [1, 10, 20, 28, 36, 42, 44],
      positions = poses.map((n) => (n === 44 ? 0.96 : (n * 0.78) / 44)),
      forward = []
    for (const [i, p] of positions.entries()) {
      await scrollJourney(p)
      await layout()
      forward.push(await frame())
      if (w === 1440 || w === 390) await shot('journey-' + w + '-' + i)
    }
    assert.deepEqual(forward, poses)
    await shot('door-' + w)
    assert.equal(await button('Explore the cabin').count(), 0)
    assert.equal(await page.locator('.planRide').getAttribute('href'), '#ride')
    for (const [i, p] of positions.entries()) {
      const index = positions.length - i - 1
      await scrollJourney(positions[index])
      assert.equal(await frame(), forward[index], String(w) + ' at ' + p)
    }
    await scrollJourney(0)
  }
  for (const [w, h] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await size(w, h)
    await goto('/fleet')
    await button('Explore the cabin').tap()
    await page.locator('.hw-skip').click()
    await page.locator('.fleetCabin .galleryAction:focus').waitFor()
    await shot('cabin-' + w)
    await button('Privacy').tap()
    assert.match(await page.locator('.fleetCabin p').innerText(), /shade/)
    await button('Comfort').click()
    await page.waitForSelector('.fleetCabin img[src$="comfort.webp"]')
    await button('Comfort').click()
    await page.waitForSelector('.fleetCabin img[src$="lounge.webp"]')
    if (w === 390 || w === 1440) {
      await button('Amenities').tap()
      await page.waitForSelector('.fleetCabin img[src$="amenities.webp"]')
      await shot('amenities-' + w)
      await button('Luggage').tap()
      await page.waitForSelector('.cabinCargo img[src$="cargo-10.webp"]')
      await shot('luggage-' + w)
    }
    await click('Back outside')
    await page.locator('.stepInside:focus').waitFor()
    await layout()
  }
  await goto('/')
  await size(390, 844)
  await button('Menu').tap()
  await page.keyboard.press('Escape')
  assert.equal(await button('Menu').getAttribute('aria-expanded'), 'false')
  await page.locator('#services').scrollIntoViewIfNeeded()
  await page.locator('.options button').nth(2).tap()
  await page.locator('.setting .textLink').tap()
  await page.locator('main a[href^="/fleet"]').tap()
  await page.locator('.tabs button').nth(2).tap()
  await page.locator('main .btn').tap()
  await page.locator('.booking').waitFor()
  assert.match(page.url(), /car=van&service=cruise/)
  await click('Try an example trip')
  await next()
  assert.match(await page.locator('.choice[aria-pressed=true]').innerText(), /Private Van/)
  await page.reload()
  await page.locator('.booking').waitFor()
  assert.equal(await page.getByLabel('Full name').count(), 0)
  assert.equal(await page.locator('#date').evaluate((el) => el.value), '')
  for (const path of [
    '/services',
    '/services/wedding',
    '/fleet',
    '/about',
    '/contact',
    '/missing',
    '/services/missing',
  ]) {
    await goto(path)
    await layout()
    if (path.includes('missing')) assert.match(await page.locator('h1').innerText(), /not found/)
  }
  await goto('/contact')
  await click('Review my inquiry')
  assert.match(await page.getByRole('status').innerText(), /name/)
  await fill('Name', 'Test Passenger')
  await fill('Email', 'a@example.com')
  await fill('Message', 'I need help choosing a vehicle.')
  await click('Review my inquiry')
  await page.locator('#inquiryTitle:focus').waitFor()
  assert.match(await page.getByRole('status').innerText(), /Check your details/)
  const checkPair = async (selector) => {
    const dimensions = await page.locator(selector).evaluateAll((els) => els.map((el) => {
      const style = getComputedStyle(el)
      return [el.offsetWidth, el.offsetHeight, style.fontSize, style.lineHeight, style.fontWeight]
    }))
    assert.equal(dimensions.length, 2)
    assert.deepEqual(dimensions[0], dimensions[1])
  }
  await checkPair('.pairedLinks > a')
  await checkPair('.inquiryBody .buttonPair > *')
  assert.deepEqual(await page.locator('.inquiryReview dd').allTextContents(), [
    'Test Passenger', 'a@example.com', 'I need help choosing a vehicle.',
  ])
  await click('Edit inquiry')
  await page.locator('textarea:focus').waitFor()
  assert.equal(await page.getByLabel('Message').inputValue(), 'I need help choosing a vehicle.')
  await fill('Message', 'How much luggage fits in the van?')
  await click('Review my inquiry')
  assert.equal(await page.locator('.inquiryReview dd').last().innerText(), 'How much luggage fits in the van?')
  await layout()
  const beforeSend = requests.length
  await click('Send inquiry')
  await page.locator('#thanksTitle:focus').waitFor()
  assert.match(await page.locator('#thanksTitle').innerText(), /Thank you, Test/)
  // The personalized heading can load the italic display font on first use.
  assert.deepEqual(requests.slice(beforeSend).filter(url=>!url.endsWith('.woff2')), [])
  await checkPair('.inquiryComplete .buttonPair > *')
  await click('New inquiry')
  await page.locator('input[name=name]:focus').waitFor()
  for (const name of ['Name','Email','Message']) assert.equal(await page.getByLabel(name,{exact:true}).inputValue(),'')
  await goto('/reservation?step=payment')
  await page.getByRole('combobox').first().focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  assert.match(await page.getByRole('combobox').first().inputValue(), /Airport/)
  await click('Swap locations')
  assert.match(await page.getByRole('combobox').last().inputValue(), /Airport/)
  await next()
  await page.locator('.error').first().waitFor()
  await click('Try an example trip')
  await page.getByRole('combobox').first().fill('Unknown road')
  await next()
  await page.locator('.choice').first().click()
  await next()
  await next()
  await next()
  await page.getByText('Prepare quote request', { exact: true }).waitFor()
  assert.equal(await button('Continue to payment').count(), 0)
  console.log('Navigation, contact, keyboard suggestions and quote OK')
  for (const [i, mode] of ['One-way', 'Airport', 'Hourly', 'Cruise', 'Round trip'].entries()) {
    await size(
      ...[
        [320, 640],
        [390, 844],
        [768, 1024],
        [1024, 768],
        [1440, 900],
      ][i],
    )
    await goto('/reservation' + (i === 1 ? '?retry' : ''))
    await click(mode)
    await click('Try an example trip')
    await layout()
    if (i === 1 || i === 4) await shot('booking-' + i, true)
    if (i === 1) {
      await page.locator('.summary>button').tap()
      await shot('summary-mobile', true)
    }
    await next()
    await page
      .locator('.choice')
      .nth(i % 3)
      .click()
    await layout()
    if (i === 4) await shot('classes', true)
    await next()
    await page.locator('input[type=checkbox]').check()
    await page.locator('input[type=number]').first().fill('1')
    await next()
    await next()
    await layout()
    if (i === 0) {
      await click('Edit Journey')
      await fill('Passengers', '6')
      await next()
      assert.equal(await page.locator('.choice').first().isDisabled(), true)
      await next()
      await page.locator('.error').waitFor()
      await page.locator('.choice').nth(1).click()
      await next()
      await next()
      await next()
    }
    const reference = await page.locator('.demoRef').innerText()
    if (i === 4) await shot('review', true)
    await click('Continue to payment')
    assert.equal(await page.locator('form input').count(), 0)
    if (i === 4) await shot('payment', true)
    await page.locator('button[type=submit]').evaluate((b) => {
      b.click()
      b.click()
    })
    if (i === 1) await click('Try again')
    await page.locator('.pass').waitFor()
    await page.locator('.hw-skip').click()
    await page.locator('.pass h1:focus').waitFor()
    assert.ok(
      await page.evaluate(() => {
        const bottom = document.querySelector('header').getBoundingClientRect().bottom
        return ['.pass>.row img', '.pass>.row b'].every((q) => {
          const rect = document.querySelector(q).getBoundingClientRect()
          return rect.top >= bottom && rect.bottom <= innerHeight
        })
      }),
      'Skip keeps the entire pass header visible',
    )
    await layout()
    const ref = await page.locator('.pass>.row b').innerText()
    assert.equal(ref, reference)
    assert.match(ref, /^HL-[A-F0-9]{8}$/)
    assert.match(
      await page.locator('.pass').innerText(),
      /Your journey pass is ready to print/,
    )
    if (i === 4) {
      await shot('pass', true)
      await page.pdf({ path: out + 'pass.pdf', format: 'A4' })
      await size(390, 844)
      assert.equal(await page.locator('.pass>.row b').innerText(), ref)
    }
    await click('Start over')
    await page.locator('.hw-skip').click()
    assert.equal(await page.getByRole('combobox').first().inputValue(), '')
    console.log(mode, 'OK')
  }
  assert.equal(
    requests.some((r) => /\.glb|\.hdr|assets\/studio-/.test(r)),
    false,
  )
  await size(1440, 900)
  for (const path of ['/services', '/fleet', '/about', '/contact']) {
    await goto(path)
    await page.waitForTimeout(600)
    if (path === '/fleet') {
      await page.locator('.classComparison summary').click()
      await page.locator('.classComparison').evaluate(async (el) => {
        await new Promise((resolve) => requestAnimationFrame(resolve))
        await Promise.allSettled(el.getAnimations({ subtree: true }).map((a) => a.finished))
        window.scrollTo({ top: 0, behavior: 'instant' })
      })
    }
    await shot(path.slice(1), true)
  }

  for (const viaHeader of [true, false]) {
    await size(...(viaHeader ? [390, 844] : [1440, 900]))
    await goto('/')
    if (viaHeader) await page.locator('header .btn').tap()
    else {
      await page.mouse.wheel(0, 450)
      await page.waitForFunction(() => Number(document.querySelector('.hl-scene').dataset.frame) >= 10)
      await page.mouse.wheel(0, -450)
      await page.waitForFunction(() => Number(document.querySelector('.hl-scene').dataset.frame) === 0)
      await page.mouse.wheel(0, 1100)
      await page.waitForFunction(
        () => document.querySelector('#ride').getBoundingClientRect().top < innerHeight * 0.6,
      )
      await page.waitForSelector('.hl-frame[data-pose="0044"]')
      await shot('journey-release')
      await page.mouse.wheel(0, 440)
    }
    await page.waitForSelector('header[data-day]')
    assert.equal(new URL(page.url()).pathname, '/')
    await shot(viaHeader ? 'home-reservation-mobile' : 'home-reservation')
    await click('Try an example trip')
    const pickup = await page.getByRole('combobox').first().inputValue()
    assert.ok(pickup)
    await scrollJourney(0.3)
    if (viaHeader) await page.locator('header .btn').click()
    else await page.mouse.wheel(0, 2300)
    await page.waitForSelector('header[data-day]')
    assert.equal(await page.getByRole('combobox').first().inputValue(), pickup)
    await next()
    await page.locator('.choice').first().click()
    await next()
    await next()
    await next()
    await click('Continue to payment')
    await page.locator('button[type=submit]').click()
    await page.locator('.pass').waitFor()
    await page.locator('.hw-skip').click()
    await page.waitForSelector('header[data-day]')
    await page.waitForFunction(
      () =>
        document.querySelector('.pass').getBoundingClientRect().top >=
          document.querySelector('header').getBoundingClientRect().bottom &&
        document.querySelector('.pass>.row b').getBoundingClientRect().bottom < innerHeight,
    )
    assert.match(
      await page.locator('.pass').innerText(),
      /Your journey pass is ready to print/,
    )
    if (!viaHeader) await page.pdf({ path: out + 'home-pass.pdf', format: 'A4' })
    await click('Start over')
    await page.locator('.hw-skip').click()
    assert.equal(await page.getByRole('combobox').first().inputValue(), '')
    await page.locator('header .brand').click()
    await page.waitForFunction(() => scrollY === 0)
  }
  console.log('Header and scrolling through confirmation, history, state and reset OK')
  // Hold the artwork and film back. The user should still be able to start a ride.
  const stalled = root + '/highline/black/*.webp'
  let unblock
  const gate = new Promise((resolve) => {
    unblock = resolve
  })
  await page.route(stalled, async (route) => {
    await gate
    await route.continue()
  })
  try {
    await goto('/')
    await page.locator('header .btn').click()
    await page.waitForSelector('header[data-day]')
    await click('Try an example trip')
    await next()
    await page.locator('.choice').first().waitFor()
  } finally {
    unblock()
    await page.unroute(stalled)
  }
  await page.waitForLoadState('load')
  console.log('Booking before media load OK')
  const marker = requests.length
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await goto('/')
  assert.equal(await page.locator('#journey').getAttribute('data-still'), 'true')
  await page.locator('header .btn').focus()
  await page.keyboard.press('Enter')
  await page.waitForSelector('header[data-day]')
  await goto('/about')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await goto('/experience?stills')
  await page.waitForURL(root + '/?stills')
  assert.equal(await page.locator('.stepInside').count(), 0)
  await page.locator('.planRide').click()
  await page.waitForSelector('header[data-day]')
  await goto('/fleet?stills')
  await button('Explore the cabin').click()
  await button('Luggage').click()
  await page.waitForSelector('.cabinCargo img[src$="cargo-10.webp"]')
  assert.equal(await page.locator('dialog.hw').count(), 0)
  await goto('/?stills')
  assert.equal(
    requests.slice(marker).some((r) => /(sequence|approach)\/\d{4}\.(webp|avif)$/.test(r)),
    false,
  )
  await page.locator('header .btn').click()
  await page.waitForSelector('header[data-day]')
  assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key!=='highline.intro:/')), [])
  assert.equal(await page.evaluate(()=>sessionStorage.length),0)
  console.log('Reversible sequence, stills, reduced motion and privacy OK. Requests', requests.length)
  assert.deepEqual(problems, [])
} catch (error) {
  console.log(problems, await page.locator('body').innerText())
  await shot('failure', true)
  throw error
} finally {
  await browser.close()
}
