import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const root = process.env.BASE_URL || 'http://127.0.0.1:4173'
const out = 'test-results/drive/'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
const ids = ['sedan', 'suv', 'van']
const names = ['Executive Sedan', 'Luxury SUV', 'Private Van']
const errors = []
try {
  const page = await browser.newPage({
    viewport: { width: 1536, height: 820 },
    hasTouch: true,
    deviceScaleFactor: 1.25,
  })
  page.setDefaultTimeout(7000)
  await page.route('**/*', (r) => (r.request().url().startsWith(root) ? r.continue() : r.abort()))
  const movies = []
  page.on('request', (r) => {
    if (r.url().endsWith('.mp4')) movies.push(r.url().split('/').pop())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  const q = (s) => page.locator(s)
  const frame = q('.fleetDrive')
  const clip = frame.locator('video')
  const tab = (id) => q('.fleet .tabs button').nth(ids.indexOf(id))
  // A parked vehicle never covers this section of the skyline. Compare the
  // decoded pixels to catch changes to the studio set, even at identical sizes.
  let skyline
  const checkSkyline = async () => {
    const pixels = await frame.locator('img').evaluate((img) => {
      const canvas = document.createElement('canvas')
      canvas.width = 40
      canvas.height = 100
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 90, 120, 160, 400, 0, 0, 40, 100)
      return Array.from(ctx.getImageData(0, 0, 40, 100).data)
    })
    skyline ??= pixels
    const difference = pixels.reduce((sum, value, i) => sum + Math.abs(value - skyline[i]), 0)
    assert.ok(difference / (40 * 100 * 3) < 3, 'The Fleet skyline moved between classes')
  }
  const parked = async (id) => {
    await frame.locator('img[src$="' + id + '-front.webp"]').evaluate((img) => img.decode())
    await clip.waitFor({ state: 'detached' })
    assert.equal(await tab(id).getAttribute('aria-pressed'), 'true')
    assert.equal(await frame.locator('img').getAttribute('alt'), names[ids.indexOf(id)])
    assert.equal(await q('.fleetBody h3').textContent(), names[ids.indexOf(id)])
    assert.ok((await q('.fleetBody a.btn').getAttribute('href')).includes('car=' + id))
  }
  const ready = () =>
    page.waitForFunction(() => {
      const v = document.querySelector('.fleetDrive video')
      return v && !v.paused && v.currentTime > 0 && v.style.opacity === '1'
    })
  const visit = async (url) => {
    movies.length = 0
    await page.goto(root + url, { waitUntil: 'domcontentloaded' })
    await frame.waitFor()
    await page.evaluate(() => document.fonts.ready)
    await frame.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await parked('sedan')
    assert.deepEqual(movies, [])
  }
  const shot = async (name) => frame.screenshot({ path: out + name + '.png' })
  await visit('/fleet')
  await checkSkyline()
  await shot('desktop-parked')
  assert.equal(await frame.locator('img').evaluate((el) => el.naturalWidth), 1920)
  let old = 'sedan'
  // Every directed pair, including switching immediately after arrival.
  for (const id of ['suv', 'van', 'sedan', 'van', 'suv', 'sedan']) {
    const key = old + '-to-' + id
    await frame.evaluate((node) => {
      node.addEventListener('ended', () => {
        const img = node.querySelector('img')
        img.dataset.atEnd = img.complete && img.naturalWidth === 1920
          ? img.currentSrc.split('/').pop().split('-')[0] : 'missing'
      }, { capture: true, once: true })
    })
    await tab(id).click()
    await ready()
    const details = await clip.evaluate((v) => [
      v.videoWidth,
      v.videoHeight,
      v.muted,
      v.controls,
      v.currentSrc.split('/').pop(),
    ])
    assert.deepEqual(details, [1920, 1080, true, false, key + '.mp4'])
    assert.equal(await q('.fleetBody h3').textContent(), names[ids.indexOf(id)])
    assert.equal(new URL(page.url()).searchParams.get('car'), id)
    if (old === 'sedan' && id === 'suv') {
      // Capture the original film frames without relying on screenshot scheduling.
      await clip.evaluate((v) => v.pause())
      for (const i of [0, 8, 14, 18, 22, 28, 36]) {
        await clip.evaluate(
          (v, i) =>
            new Promise((resolve) => {
              v.addEventListener(
                'seeked',
                () => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))),
                { once: true },
              )
              v.currentTime = (i + 0.1) / 24
            }),
          i,
        )
        await shot('frame-' + i)
      }
      await clip.evaluate((v) => v.play())
    }
    await parked(id)
    // A late image request used to let the outgoing vehicle flash through
    // when the film was removed. The backing photo must already be decoded.
    assert.equal(await frame.locator('img').evaluate((img) => img.dataset.atEnd), id)
    await checkSkyline()
    await shot(key)
    old = id
  }
  assert.equal(new Set(movies).size, 6)
  console.log('All six 1080p drives, parked photographs, class details and URLs passed')
  await tab('suv').click()
  await ready()
  await tab('van').click()
  await tab('sedan').click()
  await tab('van').click()
  await parked('van')
  assert.equal(new URL(page.url()).searchParams.get('car'), 'van')
  await tab('sedan').click()
  await ready()
  await q('.stepInside').click()
  await q('dialog[data-car="sedan"]').waitFor()
  await page.keyboard.press('Escape')
  await q('.fleetCabin').waitFor()
  await tab('suv').click()
  await ready()
  await parked('suv')
  await tab('van').click()
  await ready()
  await q('.fleetBody a.btn').click()
  await page.waitForURL('**/reservation?car=van')
  await q('.summary img[src$="van-front.webp"]').waitFor()
  assert.equal(await q('.fleetDrive video').count(), 0)
  console.log('Interrupted switches, cabin, navigation during a drive and booking handoff passed')

  await page.setViewportSize({ width: 390, height: 844 })
  await visit('/#fleet')
  await tab('suv').tap()
  await ready()
  await page.waitForTimeout(350)
  await page.screenshot({ path: out + 'phone-moving.png' })
  await parked('suv')
  await page.screenshot({ path: out + 'phone-parked.png' })
  await tab('van').tap()
  await ready()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await parked('van')
  movies.length = 0
  await tab('sedan').tap()
  await parked('sedan')
  assert.deepEqual(movies, [])
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await visit('/fleet?stills')
  await tab('suv').tap()
  await parked('suv')
  assert.deepEqual(movies, [])
  await visit('/fleet')
  await page.route('**/drive/*.mp4', (r) => r.abort())
  await tab('van').tap()
  await parked('van')
  await page.unroute('**/drive/*.mp4')
  await page.route('**/drive/suv-front.webp', (r) => r.abort())
  await tab('suv').tap()
  await frame.locator('img[src$="/fleet/suv-front.webp"]').evaluate((el) => el.decode())
  await parked('suv')
  await page.unroute('**/drive/suv-front.webp')
  await visit('/#ride')
  await page.locator('#people').fill('6')
  await page.locator('#people').fill('8')
  await page.waitForTimeout(220)
  assert.deepEqual(movies, [])
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
  )
  await visit('/fleet')
  await tab('suv').tap()
  await parked('suv')
  assert.deepEqual(movies, [])
  console.log(
    'Phone taps, Home, reduced motion, stills, missing film and poster, offscreen and Save-Data passed',
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
