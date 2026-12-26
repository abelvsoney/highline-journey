import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
const baseline = process.argv.includes('--baseline')
const out = 'test-results/definition/' + (baseline ? 'before' : 'after') + '/'
mkdirSync(out, { recursive: true })
const root = process.env.BASE_URL || 'http://127.0.0.1:4173'
const rows = []
try {
  const page = await browser.newPage({ viewport: { width: 1520, height: 730 }, deviceScaleFactor: 1.25 })
  const dev = await page.context().newCDPSession(page)
  await dev.send('Network.enable')
  await dev.send('Network.setBlockedURLs', { urls: ['*://gc.kis.v2.scr.kaspersky-labs.com/*'] })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()])
  })
  await page.goto(root)
  await page.locator('.hl-lamps').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() => !document.querySelector('.hl-stage[data-ignition]'))
  const initial = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map((r) => r.name)
      .filter((url) => url.includes('.mp4') || url.includes('/sequence/') || url.includes('/approach/')),
  )
  assert.ok(
    initial.length === 44 &&
      new Set(initial).size === initial.length &&
      initial.every((url) => /\/approach\/00(0[1-9]|[1-3][0-9]|4[0-4])\.avif$/.test(url)),
    'Only warm the active AVIF sequence, without duplicate frames or movies',
  )
  async function capture(name, selector) {
    const row = await page
      .locator(selector)
      .first()
      .evaluate((el) => {
        const r = el.getBoundingClientRect()
        return {
          width: el.naturalWidth || el.videoWidth,
          height: el.naturalHeight || el.videoHeight,
          displayWidth: Math.round(
            (getComputedStyle(el).objectFit === 'contain'
              ? Math.min(r.width, (r.height * 16) / 9)
              : r.width) * devicePixelRatio,
          ),
          source: el.currentSrc.split('/').pop(),
        }
      })
    rows.push({ name, ...row })
    await page.screenshot({ path: out + name + '.png' })
    if (!baseline) assert.deepEqual([row.width, row.height], [1920, 1080], name)
  }
  await capture('arrival', '.hl-arrival picture img')
  for (const index of [1, 11, 17, 27, 44]) {
    await page.evaluate((i) => {
      const d =
        document.querySelector('#journey').offsetHeight -
        document.querySelector('.hl-stage').offsetHeight
      scrollTo(0, d * (i === 44 ? 0.91 : (i * 0.78) / 44))
    }, index)
    await page.waitForFunction(
      (i) => Number(document.querySelector('.hl-scene').dataset.frame) === i,
      index,
    )
    await capture('scroll-' + index, '.hl-frame')
  }
  assert.equal(await page.locator('.stepInside').count(), 0)
  await page.goto(root + '/fleet')
  await page.locator('.stepInside').click()
  await page.waitForSelector('.hw[data-phase=moving]')
  const v = page.locator('dialog video')
  await v.evaluate((el) => el.pause())
  assert.ok(await v.evaluate((el) => el.currentSrc.endsWith('/sedan.mp4')))
  for (const n of [50, 74, 98, 119]) {
    await v.evaluate(
      (el, i) =>
        new Promise((resolve) => {
          el.addEventListener('seeked', () => resolve(true), { once: true })
          el.currentTime = i / 24
        }),
      n,
    )
    await page.waitForTimeout(85)
    await capture('opening-' + n, 'dialog video')
  }
  await page.keyboard.press('Escape')
  await page.waitForSelector('.fleetCabin .galleryAction:focus')
  await page.locator('.fleetCabin img').evaluate((el) => el.decode())
  await capture('cabin', '.fleetCabin img')
  if (!baseline) {
    for (const name of ['Comfort', 'Privacy', 'Leather', 'Amenities']) {
      await page.getByRole('button', { name, exact: true }).click()
      await page.waitForFunction((key) => {
        const frames = document.querySelectorAll('.fleetCabin img')
        return frames.length === 1 && frames[0].currentSrc.endsWith('/' + key + '.webp')
      }, name.toLowerCase())
      await capture(name.toLowerCase(), '.fleetCabin img')
    }
  }
  if (!baseline) {
    for (const [i, id] of ['sedan', 'suv', 'van'].entries()) {
      if (i) {
        await page.locator('.tabs button').nth(i).click()
        await page.locator('.stepInside').click()
        await page.waitForSelector('.hw[data-car=' + id + ']')
        await page.keyboard.press('Escape')
        await page.locator('.fleetCabin img').evaluate((el) => el.decode())
        await capture(id + '-cabin', '.fleetCabin img')
      }
      await page.getByRole('button', { name: 'Luggage' }).click()
      await page.locator('.cabinCargo img[src$="' + id + '/cargo-10.webp"]').waitFor()
      await capture(id + '-cargo', '.cabinCargo img')
    }
  }
  assert.deepEqual(errors, [])
  console.table(rows)
  writeFileSync(out + 'quality.json', JSON.stringify(rows, null, 2))
} finally {
  await browser.close()
}
