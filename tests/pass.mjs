import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const base = process.env.BASE_URL || 'http://127.0.0.1:4173'
const out = '../private/final/qa/pass/'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
try {
  for (const round of [false, true]) {
    const context = await browser.newContext({
      viewport: { width: 1536, height: 730 },
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    page.setDefaultTimeout(12000)
    const f = (s) => page.locator(s)
    const click = (name) => page.getByRole('button', { name, exact: true }).click()
    const next = () => click('Continue')
    await page.goto(base + '/reservation')
    if (round) await click('Round trip')
    await click('Try an example trip')
    await f('#people').fill('3')
    await f('#bags').fill('4')
    await next()
    await f('.choice')
      .nth(round ? 2 : 1)
      .click()
    await next()
    await f('input[type=checkbox]').check()
    await f('#seats').fill('1')
    await f('#stops').fill('3')
    await f('#tip').fill('1')
    await next()
    if (round) {
      await f('#notes').fill('Please meet the group near the arrivals entrance. '.repeat(8))
      await f('#email').fill('sample.passenger.with.a.long.email.for.testing@example.com')
    }
    await next()
    const total = await f('.total b').last().textContent()
    if (!round) assert.equal(total, '$250.99')
    const reference = await f('.demoRef').innerText()
    await click('Continue to payment')
    await f('button[type=submit]').click()
    await f('.hw-pass').click()
    await f('.pass h1:focus').waitFor()
    await f('.passVehicle').evaluate((img) => img.decode())
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await f('.passReference b').textContent(), reference)
    assert.equal(await f('.total b').last().textContent(), total)
    assert.equal(await f('.passRoute li').count(), round ? 3 : 2)
    const prefix = round ? 'round' : 'pass'
    await page.screenshot({ path: out + prefix + '-entry.png' })
    for (const width of [1536, 1024, 768, 661, 390, 320]) {
      await page.setViewportSize({ width, height: 1950 })
      const pass = f('.pass')
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await pass.screenshot({ path: out + prefix + '-' + width + '.png' })
      const overflow = await pass.evaluate((el) => [
        el.scrollWidth - el.clientWidth,
        document.documentElement.scrollWidth - innerWidth,
      ])
      assert.ok(
        overflow.every((x) => x <= 1),
        width + 'px overflow ' + overflow,
      )
    }
    for (const format of ['A4', 'Letter'])
      await page.pdf({ path: out + prefix + '-' + format + '.pdf', format })
    const audit = await new AxeBuilder({ page })
      .include('.pass')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    assert.deepEqual(
      audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      [],
    )
    console.log(prefix, total, 'matched review, layout and accessibility passed, exported both PDFs')
    await context.close()
  }
} finally {
  await browser.close()
}
