import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
const context = await browser.newContext({ reducedMotion: 'no-preference' })
const root = process.env.BASE_URL || 'http://127.0.0.1:4173'
await context.route('**/*', (r) => (r.request().url().startsWith(root) ? r.continue() : r.abort()))
const page = await context.newPage()
try {
  for (const path of ['/', '/?stills', '/reservation', '/contact', '/fleet', '/fleet?stills']) {
    await page.goto(root + path)
    await page.locator('h1').first().waitFor()
    if (path === '/fleet?stills') {
      await page.locator('.stepInside').click()
      await page.getByRole('button', { name: 'Privacy' }).click()
    }
    const report = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    console.log(
      path,
      report.violations.map((v) => [
        v.id,
        v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(' '))
          .join(', '),
        v.nodes[0].failureSummary,
      ]),
    )
    if (report.violations.length) process.exitCode = 1
  }
} finally {
  await browser.close()
}
