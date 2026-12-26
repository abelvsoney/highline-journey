import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
const root = process.env.BASE_URL || 'http://127.0.0.1:4173'
const out = 'test-results/black/'
mkdirSync(out, { recursive: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.setDefaultTimeout(8000)
// Keep Chrome's normal HTTP cache for the transfer measurement.
const session = await page.context().newCDPSession(page)
await session.send('Network.enable')
await session.send('Network.setBlockedURLs', { urls: ['*://gc.kis.v2.scr.kaspersky-labs.com/*'] })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('request', (req) => {
  if (new URL(req.url()).hostname === 'gc.kis.v2.scr.kaspersky-labs.com') return
  if (req.method() !== 'GET' || !req.url().startsWith(root)) errors.push(req.url())
})
const shot = async (name) => page.screenshot({ path: out + name + '.png', animations: 'disabled' })
const go = async (path) => {
  await page.goto(root + path)
  await page.locator('h1').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
}
const select = async (selector, src) =>
  page.waitForFunction(
    ([s, url]) => {
      const img = document.querySelector(s)
      return img?.complete && img.naturalWidth && img.src.endsWith(url)
    },
    [selector, src],
  )
const btn = (name) => page.getByRole('button', { name, exact: true })
const click = async (name) => btn(name).click()
const move = async (n) =>
  page.evaluate((i) => {
    const root = document.querySelector('#journey')
    scrollTo(
      0,
      (root.offsetHeight - document.querySelector('.hl-stage').offsetHeight) *
        (i === 44 ? 0.96 : (i * 0.78) / 44),
    )
  }, n)
const landed = async (n) =>
  page.waitForFunction((i) => document.querySelector('.hl-scene').dataset.frame === String(i), n)
const stats = async () =>
  page.evaluate(() => {
    const images = performance.getEntriesByType('resource').filter((r) => /\.(avif|webp)$/.test(r.name))
    return {
      requests: images.length,
      payload: images.reduce((sum, r) => sum + r.encodedBodySize, 0),
      transfer: images.reduce((sum, r) => sum + r.transferSize, 0),
      unique: new Set(images.map((r) => r.name)).size,
    }
  })
try {
  await go('/')
  await select('.hl-scene img', 'arrival.webp')
  await page.evaluate(() => performance.setResourceTimingBufferSize(2000))
  console.log('Initial images', await stats())
  for (let n = 1; n <= 44; n++) {
    await move(n)
    await landed(n)
    assert.ok((await page.locator('.hl-frame').count()) === 1)
  }
  console.log('Forward images', await stats())
  assert.equal(await btn('Explore the cabin').count(), 0)
  await go('/fleet')
  await btn('Explore the cabin').focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await page.locator('.fleetCabin .galleryAction:focus').waitFor()
  await btn('Amenities').focus()
  await page.keyboard.press('Enter')
  await select('.fleetCabin img', 'amenities.webp')
  await click('Leather')
  await select('.fleetCabin img', 'leather.webp')
  await click('Privacy')
  await select('.fleetCabin img', 'privacy.webp')
  await click('Privacy')
  await select('.fleetCabin img', 'lounge.webp')
  await click('Back outside')
  await go('/')
  await move(44)
  await landed(44)
  for (let n = 43; n >= 0; n--) {
    await move(n)
    await landed(n)
  }
  console.log('Reverse plus cabin', await stats())
  await page.route('**/*', (route) =>
    route.request().url().startsWith(root) ? route.continue() : route.abort(),
  )
  await page.locator('header .btn').click()
  await click('Try an example trip')
  await click('Continue')
  await page.locator('.choice').nth(1).click()
  assert.equal(await page.locator('.tabs [aria-pressed=true]').innerText(), 'Luxury SUV')
  await select('.summary img', 'suv-front.webp')
  await page.locator('header a[href="/fleet"]').click()
  await click('Explore the cabin')
  await page.keyboard.press('Escape')
  await page.locator('.fleetCabin .galleryAction:focus').waitFor()
  await click('Luggage')
  await select('.cabinCargo img', 'suv/bags-02.webp')
  assert.match(await page.locator('.fleetBody .capacity').innerText(), /6 passengers.*5 bags/s)
  assert.match(await page.locator('.fleetCabin > p').innerText(), /2 of 5 bags packed/)
  await click('Edit bags')
  await page.waitForFunction(() => document.activeElement?.id === 'bags')
  await page.locator('#bags').fill('6')
  assert.equal(await page.locator('.summary img').count(), 0)
  assert.equal(await page.locator('.receipt .total').count(), 0)
  await page.locator('.tabs button').nth(2).click()
  await select('.summary img', 'van-front.webp')
  await page.locator('header .btn').click()
  assert.equal(await page.locator('#bags').inputValue(), '6')
  await click('Continue')
  assert.equal(
    await page.locator('.choice[aria-pressed=true] img').getAttribute('src'),
    '/highline/black/fleet/van-front.webp',
  )
  console.log('Cabin, keyboard, bags, fleet and summary synchronized')
  await go('/services')
  const services = ['airport', 'corporate', 'cruise', 'hourly', 'wedding', 'group']
  for (const [i, name] of services.entries()) {
    await page.locator('.options button').nth(i).click()
    await select('.setting img', name === 'group' ? 'van-front.webp' : name + '.webp')
    await shot('service-' + name)
  }
  await page.locator('.options').evaluate((el) => {
    for (const i of [1, 2, 0, 5, 2]) el.children[i].click()
  })
  await select('.setting img', 'cruise.webp')
  for (const [i, name] of services.entries()) {
    await go('/services/' + name)
    await page.locator('.actions .btn').click()
    await page.locator('.booking').waitFor()
    await page.waitForFunction(
      (t) => document.querySelector('.modes [aria-pressed=true]')?.innerText === t,
      ['Airport', 'One-way', 'Cruise', 'Hourly', 'Hourly', 'Round trip'][i],
    )
  }
  await go('/fleet?car=suv')
  for (const [i, id] of ['sedan', 'suv', 'van'].entries()) {
    await page.locator('.tabs button').nth(i).click()
    await select('.carPhoto img', id + '-front.webp')
    assert.equal(new URL(page.url()).searchParams.get('car'), id)
    await shot('fleet-' + id)
  }
  await page.locator('.tabs').evaluate((el) => {
    for (const i of [1, 0, 1, 0, 2, 1]) el.children[i].click()
  })
  await select('.carPhoto img', 'suv-front.webp')
  await page.locator('.fleetBody .btn').click()
  await select('.summary img', 'suv-front.webp')
  await click('Try an example trip')
  await click('Continue')
  await page.locator('.choice').first().click()
  await page.waitForURL(/car=sedan/)
  await select('.summary img', 'sedan-front.webp')
  console.log('Service routes, fleet deep links and rapid switches OK')
  // Re-enter through the SPA router. A document reload would mask leaked listeners.
  async function scrollHandlers() {
    const { result } = await session.send('Runtime.evaluate', { expression: 'window' })
    const { listeners } = await session.send('DOMDebugger.getEventListeners', {
      objectId: result.objectId,
    })
    await session.send('Runtime.releaseObject', { objectId: result.objectId })
    return listeners.filter((entry) => entry.type === 'scroll').length
  }
  await go('/about')
  const initial = await scrollHandlers()
  for (let i = 0; i < 3; i++) {
    await page.locator('header .brand').click()
    await page.waitForSelector('.hl-journey')
    assert.equal(await scrollHandlers(), initial + 1)
    await page.locator('header a[href="/about"]').click()
    await page.waitForSelector('.hl-journey', { state: 'detached' })
    assert.equal(await scrollHandlers(), initial)
  }
  console.log('One scroll listener on mount, no accumulation on route changes')
  // An abandoned trunk opening must never take over the exterior again.
  await go('/reservation?car=van')
  await page.locator('#bags').focus()
  await page.waitForFunction(() => {
    const stage = document.querySelector('.preview .hw-look')
    return (
      stage.dataset.vehicle === 'van' &&
      stage.dataset.motion === 'opening' &&
      Number(stage.dataset.pose) >= 17
    )
  })
  await page.locator('#people').focus()
  await select('.preview img', 'van-front.webp')
  await page.waitForTimeout(1000)
  assert.match(await page.locator('.preview img').first().getAttribute('src'), /van-front.webp/)
  await page.locator('#bags').fill('10')
  await select('.preview img', 'van/bags-10.webp')
  await page.locator('#bags').fill('0')
  await select('.preview img', 'van/cargo-10.webp')
  await page.locator('#people').fill('12')
  await page.locator('#bags').focus()
  await page.locator('#people').focus()
  await select('.preview img', 'van-front.webp')
  await click('Try an example trip')
  await click('Continue')
  await page.locator('.choice').nth(1).click()
  assert.equal(await page.locator('body > img').count(), 0)
  await page.waitForTimeout(750)
  await shot('vehicle-selection')
  await go('/reservation?car=van&stills')
  await click('Try an example trip')
  await page.locator('#people').fill('12')
  await page.locator('#bags').focus()
  await select('.preview img', 'van/bags-02.webp')
  assert.equal(
    await page.evaluate(() =>
      performance.getEntriesByType('resource').some((r) => r.name.includes('/van/cargo-')),
    ),
    false,
  )
  await click('Continue')
  await click('Continue')
  await page.setViewportSize({ width: 320, height: 650 })
  await page.locator('#seats').fill('12')
  await select('.preview img', 'van-child.webp')
  assert.equal(await page.locator('.seatCount [data-filled=true]').count(), 12)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.locator('.quantityField').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await shot('seat-limit')
  await page.setViewportSize({ width: 1440, height: 900 })
  console.log('Blur, quantity limits, vehicle selection and still previews OK')
  await page.route('**/arrival.webp', (route) => route.abort())
  await go('/')
  await select('.hl-frame', '0000.webp')
  await page.unroute('**/arrival.webp')
  await page.route('**/lounge.webp', (route) => route.abort())
  await go('/fleet')
  await click('Explore the cabin')
  await page.keyboard.press('Escape')
  await select('.fleetCabin img', '0120.webp')
  await page.unroute('**/lounge.webp')
  await page.route('**/approach/0036.avif', (r) => r.abort())
  await page.route('**/sequence/0036.webp', (r) => r.abort())
  await go('/')
  await move(28)
  await landed(28)
  await move(36)
  await page.waitForTimeout(350)
  assert.equal(await page.locator('.hl-scene').getAttribute('data-frame'), '28')
  await move(37)
  await landed(37)
  await page.route('**/approach/*.avif', (r) => r.abort())
  await page.route('**/sequence/*.webp', (r) => r.abort())
  // Use a fresh navigation to keep the already-prefetched sequence out of this failure case.
  await go('/?offline#main')
  await move(18)
  await page.waitForSelector('.hl-journey[data-still=true]')
  await page.locator('header .btn').click()
  await page.locator('.booking').waitFor()
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
  )
  await go('/')
  await page.waitForSelector('.hl-journey[data-still=true]')
  await go('/fleet')
  await click('Explore the cabin')
  await click('Comfort')
  await select('.fleetCabin img', 'comfort.webp')
  await click('Comfort')
  await select('.fleetCabin img', 'lounge.webp')
  assert.equal(
    await page.evaluate(() =>
      performance.getEntriesByType('resource').some((entry) => entry.name.includes('/sequence/') || entry.name.includes('/approach/')),
    ),
    false,
  )
  await shot('save-data')
  console.log('Broken frames, fallback, Save-Data OK')
  assert.deepEqual(errors, [])
} catch (error) {
  console.error(
    await page.evaluate(() => ({
      location: location.href,
      y: scrollY,
      stage: document.querySelector('.hl-stage')?.dataset.progress,
      scene: document.querySelector('.hl-journey')?.dataset.scene,
      frame: document.querySelector('.hl-scene')?.dataset.frame,
      focus: document.activeElement?.className,
      dialog: document.querySelector('dialog')?.dataset.phase,
    })),
    errors,
  )
  throw error
} finally {
  await browser.close()
}
