import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const base = process.env.BASE_URL || 'http://127.0.0.1:4173'
const out = '../private/final/qa/summary/'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 } })
  const page = await context.newPage()
  page.setDefaultTimeout(14000)
  const session = await page.context().newCDPSession(page)
  await session.send('Network.enable')
  await session.send('Network.setBlockedURLs', { urls: ['*://gc.kis.v2.scr.kaspersky-labs.com/*'] })
  const failures = []
  page.on('pageerror', (e) => failures.push(e.message))
  const f = (s) => page.locator(s)
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const next = () => click('Continue')
  const check = async (label) => {
    const panel = f('.summary')
    await panel.evaluate(async (el) =>
      Promise.allSettled(
        el
          .getAnimations({ subtree: true })
          .filter((a) => a.effect.getTiming().iterations !== Infinity)
          .map((a) => a.finished),
      ),
    )
    assert.ok(['visible', 'clip'].includes(await panel.evaluate((el) => getComputedStyle(el).overflowY)))
    const metrics = await panel.evaluate((el) => [
      el.scrollHeight - el.clientHeight,
      el.scrollWidth - el.clientWidth,
      document.documentElement.scrollWidth - innerWidth,
    ])
    assert.ok(
      metrics.every((x) => x <= 1),
      label + ' overflow ' + metrics,
    )
  }
  const capture = async (name) => {
    await f('.columns').evaluate((el) =>
      window.scrollBy({
        top: el.getBoundingClientRect().top - document.querySelector('header').offsetHeight - 18,
        behavior: 'instant',
      }),
    )
    await page.waitForTimeout(350)
    await check(name)
    await page.screenshot({ path: out + name + '.png', animations: 'disabled' })
  }
  await page.goto(base + '/reservation')
  await f('.summary').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await capture('empty')
  await click('Round trip')
  await click('Try an example trip')
  await capture('journey')
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.screenshot({ path: out + 'booking.png', fullPage: true, animations: 'disabled' })
  await next()
  await f('.choice').nth(1).click()
  await next()
  const meet = f('input[type=checkbox]')
  const rideTotal = () => f('.receipt .total b').last().textContent()
  const before = await rideTotal()
  assert.equal(await f('.summaryMeet').count(), 0)
  await meet.check()
  assert.equal(await rideTotal(), '$322.00')
  await meet.uncheck()
  assert.equal(await rideTotal(), before)
  assert.equal(await f('.summaryMeet').count(), 0)
  await meet.check()
  await f('#seats').fill('1')
  await f('#stops').fill('2')
  await f('#tip').fill('15')
  await f('#tip').blur()
  await capture('extras')
  await next()
  await next()
  await capture('review')
  const summary = f('.summary')
  assert.equal(await summary.locator('.thumb img').count(), 1)
  assert.match(await summary.innerText(), /Luxury SUV/)
  assert.match(await summary.locator('.summaryMeet').textContent(), /Meet & greet · \$25/)
  assert.ok(!(await summary.innerText()).includes('Alex'))
  const total = await f('.total b').last().textContent()
  assert.equal(total, '$433.55')
  const reveal = summary.locator('summary')
  await reveal.focus()
  await page.keyboard.press('Enter')
  await f('.fareLines').waitFor()
  assert.equal(await f('.fareLines .row').count(), 8)
  await capture('breakdown')
  const report = await new AxeBuilder({ page })
    .include('.columns')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  assert.deepEqual(
    report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    [],
  )
  await f('.fareLines').scrollIntoViewIfNeeded()
  assert.ok(
    await f('.fareLines .row')
      .last()
      .evaluate((el) => el.getBoundingClientRect().bottom <= window.innerHeight + 1),
  )
  for (const [width, height] of [
    [1536, 730],
    [1024, 768],
    [881, 850],
    [768, 960],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height })
    if (width === 768) await f('.summary>button').click()
    await check('expanded ' + width)
    await reveal.click()
    assert.equal(await f('.fareLines').isVisible(), false)
    await capture('review-' + width)
    if (width === 1536)
      assert.ok(await summary.evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight))
    if (width < 881) assert.ok((await f('.summary>button').innerText()).includes(total))
    await reveal.click()
  }
  await f('.summary>button').click()
  await page.setViewportSize({ width: 1440, height: 960 })
  await reveal.click()
  await click('Continue to payment')
  await capture('payment')
  assert.ok((await f('.formActions').innerText()).includes(total))
  await click('Back')
  await click('Edit Journey')
  await f('[role=combobox]').first().fill('Long pickup address '.repeat(6))
  await f('[role=combobox]').last().fill('Destination'.repeat(12))
  await f('[role=combobox]').last().blur()
  await check('long address')
  assert.equal(await summary.locator('.total').count(), 0)
  await page.setViewportSize({ width: 320, height: 640 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await f('.summary>button').click()
  await check('long address on phone')
  await capture('address')
  assert.deepEqual(failures, [])
  console.log(
    'Trip summary verified at seven widths with keyboard disclosure, long addresses and a fully itemized round trip.',
  )
} finally {
  await browser.close()
}
