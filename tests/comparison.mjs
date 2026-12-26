import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const root = process.env.BASE_URL || 'http://127.0.0.1:4173'
const out = '../private/final/qa/comparison/'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
try {
  const context = await browser.newContext()
  await context.route('**/*', (r) => (r.request().url().startsWith(root) ? r.continue() : r.abort()))
  const page = await context.newPage()
  page.setDefaultTimeout(7000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const box = page.locator('.classComparison')
  const trigger = box.locator('summary')
  const state = () =>
    box.evaluate((el) => ({
      top: Math.round(el.getBoundingClientRect().top),
      height: el.offsetHeight,
      viewport: innerHeight,
      overflow: document.documentElement.scrollWidth - innerWidth,
      header: document.querySelector('header').offsetHeight,
      open: el.open,
    }))
  const shot = (name) => page.screenshot({ path: out + name + '.png' })
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [1536, 730],
    [320, 568],
    [768, 1024],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height })
    await page.goto(root + '/fleet?service=cruise')
    await trigger.waitFor()
    await page.evaluate(() => document.fonts.ready)
    await trigger.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await shot('closed-' + width)
    if (width === 1440 || width === 390) await trigger.click()
    else {
      await trigger.focus()
      await page.keyboard.press('Enter')
    }
    await page.mouse.move(0, 0)
    await page.waitForTimeout(200)
    const mid = await state()
    await shot('opening-' + width)
    await page.waitForTimeout(780)
    await shot('open-' + width)
    const end = await state()
    console.log(width, mid.height, end)
    assert.equal(end.overflow, 0)
    assert.equal(end.open, true)
    assert.ok(end.top >= end.header)
    if (end.height + end.header + 16 <= height) assert.ok(end.top + end.height <= height + 1)
    assert.equal(await box.locator('thead th').count(), 3)
    assert.deepEqual(await box.locator('tbody tr').first().locator('td').allTextContents(), [
      '3',
      '6',
      '12',
    ])
    assert.deepEqual(await box.locator('.transferRate td').allTextContents(), ['$95', '$135', '$195'])
    assert.equal(await box.locator('tfoot a').count(), 3)
    await box.screenshot({ path: out + 'panel-' + width + '.png' })
    if (width === 1440 || width === 390) {
      const result = await new AxeBuilder({ page })
        .include('.classComparison')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      assert.deepEqual(
        result.violations.map((v) => [v.id, v.nodes[0].failureSummary]),
        [],
      )
    }
    await trigger.press('Space')
    await page.waitForTimeout(135)
    const closing = await state()
    await page.waitForTimeout(420)
    const closed = await state()
    console.log('closed', closing.height, closed.height)
    assert.ok(mid.height > closed.height && mid.height < end.height)
    assert.ok(closing.height > closed.height && closing.height < end.height)
    assert.equal(closed.open, false)
  }
  await trigger.focus()
  for (const key of ['Enter', 'Space', 'Enter']) {
    await page.keyboard.press(key)
    await page.waitForTimeout(90)
  }
  await page.waitForTimeout(800)
  const reopened = await state()
  assert.ok(
    reopened.open &&
      reopened.top >= reopened.header &&
      reopened.top + reopened.height <= reopened.viewport,
  )
  await page.keyboard.press('Space')
  await page.waitForTimeout(500)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await trigger.click()
  assert.equal(await box.evaluate((el) => el.getAnimations({ subtree: true }).length), 0)
  assert.equal(
    await box.evaluate(
      (el) =>
        el.querySelector('.comparisonPanel').clientHeight ===
        el.querySelector('.comparisonPanel').scrollHeight,
    ),
    true,
  )
  await box.locator('tfoot a').last().click()
  await page.waitForURL('**/reservation?car=van&service=cruise')
  await page.locator('.summary img[src$="van-front.webp"]').waitFor()
  await page.goto(root + '/#ride')
  await page.locator('#people').fill('4')
  await page.locator('#bags').fill('4')
  await trigger.click()
  assert.equal(await box.locator('.noRoom').count(), 1)
  await box.locator('tfoot a').first().click()
  await page.waitForURL('**/reservation?car=suv')
  assert.equal(await page.locator('#people').inputValue(), '4')
  assert.equal(await page.locator('#bags').inputValue(), '4')
  const phone = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  })
  phone.on('pageerror', (e) => errors.push(e.message))
  await phone.route('**/*', (r) => (r.request().url().startsWith(root) ? r.continue() : r.abort()))
  await phone.goto(root + '/fleet')
  const mobile = phone.locator('.classComparison')
  await mobile.locator('summary').tap()
  await phone.waitForTimeout(1050)
  await mobile.screenshot({ path: out + 'touch.png' })
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
  await mobile.locator('tfoot a').first().tap()
  await phone.waitForURL('**/reservation?car=sedan')
  await phone.close()
  assert.deepEqual(errors, [])
  console.log('Fleet, Home, rates, keyboard, accessibility, reduced motion, capacity and booking passed')
} finally {
  await browser.close()
}
