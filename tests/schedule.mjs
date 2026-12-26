import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const base = process.env.BASE_URL || 'http://127.0.0.1:4173'
const out = '../private/final/qa/schedule'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
try {
  for (const width of [1440, 390, 320]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 320 ? 568 : 844 },
      timezoneId: 'Asia/Kolkata',
      hasTouch: true,
    })
    const p = await context.newPage()
    p.setDefaultTimeout(5000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()))
    const el = (s) => p.locator(s)
    const click = (n) => p.getByRole('button', { name: n, exact: true }).click()
    const val = (id) => el('#' + id).evaluate((e) => e.value)
    const shot = async (name) => {
      await p.waitForTimeout(270)
      await p.screenshot({ path: out + '/' + width + '-' + name + '.png' })
      assert.ok(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            Array.from(document.querySelectorAll('dialog')).every((d) => d.scrollWidth <= d.clientWidth),
        ),
      )
    }
    async function axe() {
      if (width !== 1440) return
      const { violations } = await new AxeBuilder({ page: p })
        .include('.scheduleDialog')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      assert.deepEqual(
        violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        [],
      )
    }
    await p.goto(base + (width === 390 ? '/#ride' : '/reservation'))
    await el('#date').waitFor()
    await el('.locations').evaluate((e) => e.scrollIntoView({ block: 'start' }))
    await p.evaluate(() => scrollBy(0, -125))
    await p.getByRole('combobox').first().click()
    await p.keyboard.press('ArrowDown')
    await shot('places')
    await p.keyboard.press('Enter')
    await el('#date').click()
    const today = new Date(
      (await p.evaluate(() =>
        new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Los_Angeles' }),
      )) + 'T00:00:00Z',
    )
    assert.equal(await el('.dayGrid [aria-current=date]').innerText(), String(today.getUTCDate()))
    await click('Tomorrow')
    today.setUTCDate(today.getUTCDate() + 1)
    assert.equal(await val('date'), today.toISOString().slice(0, 10))
    await el('#time').click()
    await p.getByLabel('Hour', { exact: true }).fill('12')
    await click('00 minutes')
    await click('AM')
    await click('Set time')
    assert.equal(await val('time'), '00:00')
    await el('#time').click()
    await click('Clear')
    assert.equal(await val('time'), '')
    await el('#date').click()
    await click('Clear')
    assert.equal(await val('date'), '')
    await click('Round trip')
    await click('Try an example trip')
    await shot('fields')
    const initial = await val('date')
    await el('#date').click()
    await shot('date')
    await axe()
    await p.keyboard.press('PageDown')
    await p.keyboard.press('ArrowRight')
    await p.keyboard.press('Enter')
    assert.ok((await val('date')) > initial)
    assert.equal(await p.evaluate(() => document.activeElement.id), 'date')
    await el('#backDate').click()
    assert.ok(await el('.dayGrid button[tabindex="0"]').isEnabled())
    await p.keyboard.press('Enter')
    assert.equal(await val('backDate'), await val('date'))
    await el('#time').click()
    await shot('time')
    await axe()
    await p.getByLabel('Hour', { exact: true }).fill('12')
    await p.getByLabel('Minutes', { exact: true }).fill('07')
    await click('PM')
    await click('Set time')
    assert.equal(await val('time'), '12:07')
    await el('#backTime').click()
    await click('AM')
    await click('Set time')
    await el('dialog [role=alert]').waitFor()
    await click('PM')
    await click('45 minutes')
    await click('Set time')
    assert.equal(await val('backTime'), '16:45')
    await el('#date').click()
    await p.keyboard.press('Escape')
    assert.equal(await el('dialog').count(), 0)
    await click('Add a passenger')
    assert.equal(await el('#people').inputValue(), '3')
    await click('Continue')
    await el('.choice').first().waitFor()
    assert.deepEqual(errors, [])
    console.log(
      width,
      'Calendar, Pacific time, round trip, cancellation, quantity and vehicle handoff passed',
    )
    await context.close()
  }
} finally {
  await browser.close()
}
