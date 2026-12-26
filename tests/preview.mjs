import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const root = process.env.BASE_URL || 'http://127.0.0.1:4173'
const out = '../private/final/qa/preview/'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    hasTouch: true,
    deviceScaleFactor: 1.25,
  })
  page.setDefaultTimeout(8500)
  const errors = []
  const requests = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  page.on('request', (req) => requests.push(req.url()))
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.setBlockedURLs', { urls: ['*://gc.kis.v2.scr.kaspersky-labs.com/*'] })
  const el = (s) => page.locator(s)
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const go = async (route = '') => {
    await page.goto(root + '/reservation' + route)
    await el('.capacityFields').evaluate((node) => node.scrollIntoView({ block: 'center' }))
  }
  const shot = async (name) =>
    page.screenshot({ path: out + name + '.png', clip: await el('.quantityArt').boundingBox() })
  const stage = '.preview .hw-look'
  const parked = async (id) => {
    await el(
      stage + '[data-vehicle="' + id + '"][data-pose="0"]:not([data-motion]) img[src$="-front.webp"]',
    ).waitFor()
    assert.ok(
      await el(stage + ' img').evaluate(
        (img) =>
          Math.abs(img.getBoundingClientRect().width - img.parentElement.getBoundingClientRect().width) <
          1,
      ),
    )
  }
  const motion = async (name) => el(stage + '[data-motion="' + name + '"]').waitFor()
  const show = async (file) => el(stage + ':not([data-motion]) img[src$="' + file + '.webp"]').waitFor()
  const trace = async () =>
    page.evaluate(() => {
      window.poses = []
      const stage = document.querySelector('.preview .hw-look')
      new MutationObserver(() =>
        window.poses.push([stage.dataset.motion, stage.dataset.vehicle, +stage.dataset.pose]),
      ).observe(stage, { attributeFilter: ['data-pose'] })
    })
  await go()
  await parked('sedan')
  assert.ok(!requests.some((r) => r.includes('/preview/') && !r.includes('-front.')))
  await trace()
  await page.waitForTimeout(320)
  await shot('sedan')
  await el('#people').fill('4')
  await motion('leaving')
  await page.waitForTimeout(325)
  await shot('leaving')
  await motion('arriving')
  await page.waitForTimeout(120)
  await shot('arriving')
  await parked('suv')
  await shot('suv')
  assert.match(await el('.quantityCaption').innerText(), /4 of 6 seats/)
  const path = await page.evaluate(() => window.poses)
  for (const [type, id] of [
    ['leaving', 'sedan'],
    ['arriving', 'suv'],
  ]) {
    const poses = path.filter(([name, car]) => name === type && id === car).map((row) => row[2])
    assert.ok(poses.length >= 14 && poses.every((n, i) => !i || n === poses[i - 1] + 1))
  }
  await el('#people').fill('7')
  await motion('leaving')
  await page.waitForTimeout(210)
  await el('#people').fill('2')
  await parked('sedan')
  await el('#people').fill('12')
  await motion('arriving')
  await el('#people').fill('6')
  await parked('suv')
  console.log('Driveway, interruption during exit and new arrival passed')
  if (!process.argv.includes('--drive')) {
    for (const id of (process.env.CARS || 'sedan,suv,van').split(',')) {
      if (id === 'suv') await page.setViewportSize({ width: 390, height: 844 })
      await go('?car=' + id)
      await click('Try an example trip')
      await el('.capacityFields').evaluate((node) => node.scrollIntoView({ block: 'center' }))
      await parked(id)
      await el('#bags').focus()
      await motion('opening')
      await page.waitForTimeout(260)
      await shot(id + '-rear')
      await show('/bags-02')
      await shot(id + '-loaded')
      await click('Remove a bag')
      await show('/bags-01')
      await click('Add a bag')
      await show('/bags-02')
      await el('#people').focus()
      await motion('closing')
      await page.waitForTimeout(165)
      await shot(id + '-closing')
      await parked(id)
      await shot(id + '-return')
      await el('#bags').focus()
      await motion('opening')
      await page.waitForTimeout(325)
      await el('#people').focus()
      await motion('closing')
      await parked(id)
      await click('Continue')
      await click('Continue')
      await el('.quantityField').evaluate((node) => node.scrollIntoView({ block: 'center' }))
      await parked(id)
      await el('#seats').focus()
      await motion('stepping-in')
      await show(id + '-cabin')
      await click('Add a child seat')
      await show(id + '-child')
      await page.waitForTimeout(275)
      await shot(id + '-child')
      await el('#stops').focus()
      await motion('stepping-out')
      await page.waitForTimeout(255)
      await shot(id + '-pullout')
      await page.waitForTimeout(270)
      await shot(id + '-door')
      await parked(id)
      await shot(id + '-parked')
      await el('#seats').focus()
      await motion('stepping-in')
      await page.waitForTimeout(420)
      await el('#stops').focus()
      await motion('stepping-out')
      await page.waitForTimeout(140)
      await el('#seats').focus()
      await show(id + '-child')
      console.log(id, 'Open and closed cargo, cabin and interrupted door reversal passed')
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.ok(!requests.some((r) => r.endsWith('.mp4')))
    requests.length = 0
    await go()
    await parked('sedan')
    await el('#people').fill('7')
    await parked('van')
    await el('#bags').fill('9')
    await show('/bags-09')
    await el('#people').focus()
    await parked('van')
    assert.ok(!requests.some((r) => r.includes('/preview/') && !r.includes('-front.')))
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.route('**/suv/arrive.webp', (r) => r.abort())
    await go()
    await parked('sedan')
    await el('#people').fill('5')
    await parked('suv')
    console.log('Reduced motion, missing arrival fallback passed')
  }
  assert.deepEqual(errors, [])
  assert.ok(!requests.some((r) => r.endsWith('.mp4')))
} finally {
  await browser.close()
}
