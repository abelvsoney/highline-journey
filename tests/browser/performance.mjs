import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
const root = process.env.BASE_URL || 'http://127.0.0.1:4173'
const output = 'test-results/performance/'
mkdirSync(output, { recursive: true })
const result = []
try {
  for (const [width, height] of [
    [1536, 730],
    [390, 844],
  ]) {
    for (let i = 0; i < 3; i++) {
      const p = await browser.newPage({ viewport: { width, height } })
      const c = await p.context().newCDPSession(p)
      await c.send('Network.enable')
      await c.send('Network.setBlockedURLs', { urls: ['*://gc.kis.v2.scr.kaspersky-labs.com/*'] })
      await p.addInitScript(() => {
        window.metrics = { lcp: 0, shift: 0 }
        new PerformanceObserver((ls) => {
          for (const e of ls.getEntries()) window.metrics.lcp = Math.round(e.startTime)
        }).observe({ type: 'largest-contentful-paint', buffered: true })
        new PerformanceObserver((ls) => {
          for (const e of ls.getEntries()) if (!e.hadRecentInput) window.metrics.shift += e.value
        }).observe({ type: 'layout-shift', buffered: true })
      })
      await p.goto(root)
      await p.locator('.hl-intro').waitFor()
      await p.evaluate(() => document.fonts.ready)
      await p.waitForTimeout(1900)
      result.push({
        width,
        ...(await p.evaluate(() => {
          const assets = performance
            .getEntriesByType('resource')
            .filter((r) => r.name.startsWith(location.origin))
          return {
            ...window.metrics,
            assets: assets.length,
            bytes: assets.reduce((n, r) => n + r.encodedBodySize, 0),
            videos: assets.filter((r) => r.name.endsWith('.mp4')).length,
          }
        })),
      })
      await p.close()
    }
  }
} finally {
  await browser.close()
}
console.table(result)
writeFileSync(
  output + (process.argv[2] === 'before' ? 'before' : 'after') + '.json',
  JSON.stringify(result, null, 2),
)
