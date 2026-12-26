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
    await find('.planRide').waitFor({ state: 'attached' })
  }
  async function checkActions(visible) {
    for (const selector of ['header .navigation > .btn', '.planRide', '.seeFares']) {
      const el = find(selector)
      assert.equal(await el.isVisible(), visible, selector)
      assert.equal(await el.evaluate((node) => !!node.closest('[inert]')), !visible, selector)
    }
    assert.equal(await find('header .brand').isVisible(), true)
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
      () => performance.getEntriesByType('resource').filter((e) => e.name.includes('/sequence/') || e.name.includes('/approach/')).length,
    )
  for (const [width, height] of [
    [1520, 730],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height })
    await open()
    await find('[data-ignition=drawing]').waitFor()
    assert.equal(await find('.hl-stage').getAttribute('data-quick'), null)
    await checkActions(false)
    await p.waitForTimeout(410)
    assert.equal(await find('.arrivalSeal').evaluate(el=>getComputedStyle(el).transform), 'none')
    const started = await p.evaluate(() => performance.now())
    await p.waitForFunction(() => document.querySelector('.arrivalLine').getBBox().height > 50)
    await find('[data-ignition=reflecting]').waitFor()
    await checkActions(false)
    assert.equal(await find('.arrivalGlint').evaluate((el) => getComputedStyle(el).animationName), 'roof-glint')
    await find('[data-ignition=revealing]').waitFor()
    await checkActions(false)
    await p.waitForFunction(() => !document.querySelector('[data-ignition]'))
    await checkActions(true)
    const elapsed = (await p.evaluate(() => performance.now())) - started
    assert.ok(elapsed > 4400 && elapsed < 11000, 'Cold reveal should draw and then finish promptly')
    assert.equal(await warm(), 44, 'Prepare every approach frame before scrolling')
    assert.equal(await find('.hl-lamps').evaluate((e) => getComputedStyle(e).opacity), '1')
    await open()
    await find('.hl-stage[data-quick][data-ignition=drawing]').waitFor()
    const returning=await p.evaluate(()=>performance.now())
    await find('[data-ignition=reflecting]').waitFor()
    await find('[data-ignition=revealing]').waitFor()
    await checkActions(false)
    await p.waitForFunction(()=>!document.querySelector('[data-ignition]'))
    const duration=(await p.evaluate(()=>performance.now()))-returning
    assert.ok(duration>2300&&duration<elapsed, 'A repeat visit should finish the same sequence sooner')
    await checkActions(true)
    await p.evaluate(()=>localStorage.clear())
    await open()
    await progress(10)
    await loaded(10)
    await checkActions(true)
    assert.equal(await state(), null)
    await progress(0)
    await loaded(0)
    assert.equal(await state(), null)
  }
  // A stalled last pose extends the glint without trapping the visitor.
  let releaseLast
  const last = new Promise((resolve) => { releaseLast = resolve })
  await p.route('**/approach/0044.avif', async (r) => {
    await last
    await r.continue()
  })
  try {
    await open()
    await find('[data-ignition=reflecting]').waitFor()
    await p.waitForTimeout(1750)
    assert.equal(await state(), 'reflecting')
    await p.waitForFunction(() => !document.querySelector('[data-ignition]'), null, { timeout: 7500 })
    assert.equal(await warm(), 43)
    releaseLast()
    await progress(44)
    await loaded(44)
  } finally {
    releaseLast()
    await p.unroute('**/approach/0044.avif')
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
  const sequence = '**/approach/*.avif'
  await p.route(sequence, async (r) => {
    await (r.request().url().endsWith('/0010.avif') ? firstPose : otherPoses)
    await r.continue()
  })
  try {
    const requested = p.waitForRequest('**/approach/0010.avif')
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
  await p.route('**/approach/*.avif', (r) => r.abort())
  await open('?legacy#main')
  await progress(10)
  await loaded(10)
  assert.match(await find('.hl-frame').getAttribute('src'), /0010\.webp$/)
  await p.unroute('**/approach/*.avif')
  for (const colorScheme of ['dark', 'light']) {
    await p.emulateMedia({ colorScheme })
    await p.waitForFunction((name) => document.querySelector('link[rel=icon]').href.endsWith(name),
      colorScheme === 'dark' ? '/favicon-dark.png' : '/favicon.png')
  }
  await open('#ride')
  await checkActions(true)
  assert.equal(await state(), null)
  await open('?stills')
  assert.equal(await state(), null)
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await open()
  assert.equal(await state(), null)
  assert.equal(await warm(), 0)
  await checkActions(true)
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
    await checkActions(false)
    await p.keyboard.press('Tab')
    await checkActions(true)
    await find('header .btn').click()
    await p.getByRole('button', { name: 'Try an example trip' }).click()
    assert.equal(await state(), null)
  } finally {
    resume()
  }
  await p.unroute('**/arrival.webp')
  await open()
  assert.equal(await find('.stepInside').count(), 0)
  await checkActions(false)
  await find('.hl-stage').click()
  await checkActions(true)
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
