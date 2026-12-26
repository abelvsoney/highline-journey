import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const root = process.env.BASE_URL || 'http://127.0.0.1:4173'
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
try {
  const p = await browser.newPage()
  const issues = []
  p.on('pageerror', (e) => issues.push(e.message))
  await p.route('**/*', (r) => (r.request().url().startsWith(root) ? r.continue() : r.abort()))
  const find = (q) => p.locator(q)
  const state = () => find('.hl-stage').getAttribute('data-ignition')
  const open = async (path = '') => {
    await p.goto(root + '/' + path, { waitUntil: 'domcontentloaded' })
    await find('.planRide').waitFor()
  }
  const progress = async (n) =>
    p.evaluate(
      (i) =>
        scrollTo(0, ((document.querySelector('#journey').offsetHeight - innerHeight) * 0.78 * i) / 44),
      n,
    )
  const loaded = async (n) =>
    p.waitForFunction((i) => Number(document.querySelector('.hl-scene').dataset.frame) === i, n)
  const warm = () =>
    p.evaluate(
      () => performance.getEntriesByType('resource').filter((e) => e.name.includes('/sequence/')).length,
    )
  for (const [width, height] of [
    [1520, 730],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height })
    await open()
    await find('[data-ignition=drawing]').waitFor()
    const started = await p.evaluate(() => performance.now())
    await p.waitForFunction(() => document.querySelector('.arrivalLine').getBBox().height > 50)
    await p.waitForFunction(() => !document.querySelector('[data-ignition]'))
    const elapsed = (await p.evaluate(() => performance.now())) - started
    assert.ok(elapsed > 2350 && elapsed < 3500, 'Reveal should have time to draw, then finish promptly')
    assert.ok((await warm()) >= 6, 'Prepare scroll frames during the intro')
    if (width === 390) assert.equal(await warm(), 6, 'Defer distant frames on mobile until scrolling')
    assert.equal(await find('.hl-lamps').evaluate((e) => getComputedStyle(e).opacity), '1')
    await open()
    await progress(10)
    await loaded(10)
    assert.equal(await state(), null)
    await progress(0)
    await loaded(0)
    assert.equal(await state(), null)
  }
  // Deliberately hold the target. The earlier pose should still appear during a continuous scroll.
  await open('?cold#main') // Force a fresh document and skip intro prefetch to exercise an uncached scroll.
  let releaseFirst, releaseRest
  const firstPose = new Promise((resolve) => {
    releaseFirst = resolve
  })
  const otherPoses = new Promise((resolve) => {
    releaseRest = resolve
  })
  const sequence = '**/sequence/*.webp'
  await p.route(sequence, async (r) => {
    await (r.request().url().endsWith('/0010.webp') ? firstPose : otherPoses)
    await r.continue()
  })
  try {
    const requested = p.waitForRequest('**/sequence/0010.webp')
    await progress(10)
    await requested
    await progress(12)
    await p.waitForFunction(() => Number(document.querySelector('.hl-stage').dataset.progress) > 0.2)
    releaseFirst()
    await loaded(10)
    releaseRest()
    await loaded(12)
  } finally {
    releaseFirst()
    releaseRest()
    await p.unroute(sequence)
  }
  await open('#ride')
  assert.equal(await state(), null)
  await open('?stills')
  assert.equal(await state(), null)
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await open()
  assert.equal(await state(), null)
  assert.equal(await warm(), 0)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.setViewportSize({ width: 1440, height: 900 })
  let resume
  const wait = new Promise((resolve) => {
    resume = resolve
  })
  await p.route('**/arrival.webp', async (r) => {
    await wait
    await r.continue()
  })
  try {
    await open()
    assert.equal(await state(), 'loading')
    await find('header .btn').click()
    await p.getByRole('button', { name: 'Try an example trip' }).click()
    assert.equal(await state(), null)
  } finally {
    resume()
  }
  await p.unroute('**/arrival.webp')
  await open()
  assert.equal(await find('.stepInside').count(), 0)
  await find('.planRide').click()
  await p.waitForURL(root + '/#ride')
  await find('header[data-day]').waitFor()
  assert.equal(await find('dialog.hw').count(), 0)
  assert.equal(await state(), null)
  assert.deepEqual(issues, [])
  console.log(
    'Logo, line, silhouette, lights, interrupted and reverse scrolling, reduced motion, stills, direct links, direct ride link and booking during slow load passed',
  )
} finally {
  await browser.close()
}
