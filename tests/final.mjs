import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const root = process.env.BASE_URL || 'http://127.0.0.1:4173'
const out = '../private/final/qa/'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
try {
  for (const [width, height] of [
    [1536, 730],
    [390, 844],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } })
    const issues = []
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setBlockedURLs', { urls: ['*://gc.kis.v2.scr.kaspersky-labs.com/*'] })
    page.on('pageerror', (e) => issues.push(e.message))
    page.on('response', (res) => {
      if (res.status() >= 400) issues.push(res.url())
    })
    page.on('request', (req) => {
      if (req.method() !== 'GET') issues.push(req.method())
    })
    page.setDefaultTimeout(14000)
    const f = (q) => page.locator(q),
      click = (name) => page.getByRole('button', { name, exact: true }).click()
    const next = () => click('Continue')
    const passenger = async (expected) => {
      assert.equal(await f('#name').inputValue(), expected)
      assert.match(await f('.summaryMeet').textContent(), /Meet & greet · \$25/)
      if (expected) assert.ok(!(await f('.summary').textContent()).includes(expected.split(' ')[0]))
    }
    await page.goto(root)
    const lamp = await f('.hl-lamps').getAttribute('src')
    assert.ok(lamp.endsWith(width < 500 ? 'lamps-portrait.webp' : 'lamps.webp'))
    assert.equal(await f('.hl-lamps').evaluate((x) => x.currentSrc === x.src), true)
    await page.goto(root + '/reservation')
    await click('Try an example trip')
    await next()
    await f('.choice').nth(1).click()
    await next()
    await f('input[type=checkbox]').check()
    await next()
    const name = f('#name')
    await passenger('Alex Morgan')
    await name.fill('')
    await passenger('')
    await name.pressSequentially('Sam Sample')
    await passenger('Sam Sample')
    await name.selectText()
    await page.keyboard.insertText('Taylor Example')
    await passenger('Taylor Example')
    await name.evaluate((el) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, 'Jamie Test')
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertReplacementText' }))
    })
    await passenger('Jamie Test')
    await click('Use sample passenger')
    await passenger('Alex Morgan')
    await next()
    await click('Edit Passenger')
    await name.fill('Abel Sample')
    await passenger('Abel Sample')
    await next()
    await click('Edit Vehicle')
    await f('.choice').nth(2).click()
    await next()
    await next()
    await passenger('Abel Sample')
    await next()
    await click('Back')
    await passenger('Abel Sample')
    await next()
    if (width < 500 && (await f('.summary>button').getAttribute('aria-expanded')) === 'false')
      await f('.summary>button').click()
    await f('.summaryMeet').waitFor()
    assert.ok(!(await f('.summary').textContent()).includes('Abel'))
    assert.match(await f('.review').last().innerText(), /Abel Sample/)
    await click('Continue to payment')
    await f('button[type=submit]').focus()
    await page.keyboard.press('Enter')
    await f('.hw[data-phase=arrived]').waitFor()
    assert.equal(await f('.hw-welcome bdi').textContent(), 'Abel.')
    await page.waitForTimeout(4500)
    const door = f('dialog.hw[open][data-phase=arrived]')
    assert.equal(await door.locator('button:visible').count(), 1)
    assert.equal(await door.locator('.hw-pass:focus').count(), 1)
    assert.equal(await door.locator('video').evaluate((v) => v.paused && !v.ended), true)
    await page.screenshot({ path: out + 'open-door-' + width + '.png' })
    if (width === 390) await door.locator('.hw-pass').click()
    else await page.keyboard.press('Enter')
    await f('.pass :is(h1,h2):focus').waitFor()
    const pos = await page.evaluate(() => {
      const rect = (sel) => document.querySelector(sel).getBoundingClientRect()
      return [
        rect('header').bottom,
        rect('.pass>.row img').top,
        rect('.pass>.row b').top,
        rect('.pass>.row b').bottom,
      ]
    })
    assert.ok(pos[1] >= pos[0] && pos[2] >= pos[0] && pos[3] < height)
    console.log(
      width,
      'Passenger edits, review, manual handoff, header bottom, logo top and reference bounds',
      pos,
    )
    await page.screenshot({ path: out + 'requested-pass-' + width + '.png' })
    await page.pdf({
      path: out + 'requested-pass-' + width + '.pdf',
      format: 'A4',
      printBackground: true,
    })
    const actions = f('.pass .actions')
    const buttons = await actions.locator(':scope > *').evaluateAll((nodes) =>
      nodes.map((node) => {
        const { width, height, top, left } = node.getBoundingClientRect()
        return { width, height, top, left }
      }),
    )
    assert.equal(buttons.length, 3)
    for (const button of buttons) {
      assert.ok(Math.abs(button.width - buttons[0].width) < 1 && button.height === buttons[0].height)
      assert.ok(button.height >= 44 && button.left + button.width <= width)
      assert.equal(
        width === 390 ? button.left : button.top,
        width === 390 ? buttons[0].left : buttons[0].top,
      )
    }
    await actions.screenshot({ path: out + 'pass-actions-' + width + '.png' })
    await click('Start over')
    await page.keyboard.press('Escape')
    await f('.booking h1:focus').waitFor()
    assert.equal(await f('.summaryMeet').count(), 0)
    assert.deepEqual(issues, [])
    if (width === 1536) {
      await page.goto(root + '/reservation')
      await f('form').waitFor()
      const activate = async (target) => {
        for (let count = 0; count < 55; count++) {
          if (await target.evaluate((el) => document.activeElement === el)) {
            await page.keyboard.press('Enter')
            return
          }
          await page.keyboard.press('Tab')
        }
        throw Error('Keyboard could not reach ' + (await target.innerText()))
      }
      const submit = () => activate(f('form button[type=submit]'))
      await activate(page.getByRole('button', { name: 'Try an example trip' }))
      await submit()
      await activate(f('.choice').first())
      for (let i = 0; i < 5; i++) await submit()
      await f('dialog .hw-skip:focus').waitFor()
      await page.keyboard.press('Escape')
      await f('.pass h1:focus').waitFor()
      assert.equal(await page.title(), 'Journey pass | Highline Luxury Car Service')
      await activate(page.getByRole('button', { name: 'Start over' }))
      await f('dialog .hw-skip:focus').waitFor()
      await page.keyboard.press('Escape')
      await f('.booking h1:focus').waitFor()
      await page.waitForTimeout(250)
      assert.equal(await f('.booking h1:focus').count(), 1)
      console.log('Keyboard-only sample, payment, Escape, reset and focus passed')
    }
    await page.close()
  }
} finally {
  await browser.close()
}
