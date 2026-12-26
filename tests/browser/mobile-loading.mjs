import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const root = (process.env.BASE_URL || 'http://127.0.0.1:4173').replace(/\/$/, '')
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
const out = 'test-results/mobile-loading'
mkdirSync(out, { recursive: true })
try {
  for (const [width, height, mobile] of [[390, 844, true], [844, 390, true], [1440, 900, false]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile })
    const errors = []
    const pages = new Set()
    page.on('request', request => {
      const name = request.url().split('/').pop()
      const match = name.match(/^(Account|Guides|Quote|Contact|About|Policies)(-.*\.js|\.tsx)$/)
      if (match) pages.add(match[1])
    })
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(10000)
    await page.route('**/*', route =>
      route.request().url().startsWith(root + '/') ? route.continue() : route.abort())
    await page.goto(root + '/')
    await page.waitForSelector('#ride', { state: 'attached' })
    await page.waitForSelector('.hl-lamps', { state: 'attached' })
    const initial = await page.evaluate(() => {
      const files = performance.getEntriesByType('resource').map(item => item.name.split('/').pop())
      return {
        images: files.filter(s => /^arrival(-portrait)?\.webp$/.test(s)),
        preload: document.querySelector('link[as=image]')?.href,
        layout: getComputedStyle(document.querySelector('#services')).contentVisibility,
      }
    })
    const image = width < height ? 'arrival-portrait.webp' : 'arrival.webp'
    assert.deepEqual(initial.images, [image])
    assert.equal(initial.preload, mobile ? root + '/highline/black/' + image : undefined)
    assert.equal(initial.layout, mobile ? 'auto' : 'visible')
    assert.equal(pages.size, mobile ? 0 : 6)
    console.log(width, initial, pages.size, 'secondary pages requested on startup')
    await page.keyboard.press('Escape')
    await page.screenshot({ path: out + '/' + width + '.png' })
    if (width === 390) {
      for (const n of [1, 10, 37, 44, 22, 5, 0]) {
        await page.evaluate(n => {
          const height = document.querySelector('#journey').offsetHeight - document.querySelector('.hl-stage').offsetHeight
          scrollTo(0, height * 0.78 * n / 44)
        }, n)
        await page.waitForFunction(n => +document.querySelector('.hl-scene').dataset.frame === n, n)
      }
      await page.locator('.seeFares').click()
      await page.waitForFunction(() => {
        const top = document.querySelector('#fares').getBoundingClientRect().top
        return top >= 0 && top < 180
      })
      await page.waitForTimeout(450)
      await page.screenshot({ path: out + '/fares.png' })
      for (const path of ['account', 'quote/multi-city', 'guides', 'contact', 'policies', 'about']) {
        await page.goto(root + '/' + path)
        await page.waitForSelector('main h1')
        assert.equal(await page.locator('link[as=image]').count(), 0)
      }
      assert.equal(pages.size, 6)
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
}
