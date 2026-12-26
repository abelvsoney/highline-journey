import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const root = process.env.BASE_URL || 'http://127.0.0.1:4173'
const out = 'test-results/welcome/'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
const page = await browser.newPage({
  hasTouch: true,
  timezoneId: 'Asia/Kolkata',
  viewport: { width: 1366, height: 768 },
})
page.setDefaultTimeout(11000)
const session = await page.context().newCDPSession(page)
await session.send('Network.enable')
await session.send('Network.setBlockedURLs', { urls: ['*://gc.kis.v2.scr.kaspersky-labs.com/*'] })
const errors = [],
  movies = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('request', (req) => {
  if (new URL(req.url()).hostname === 'gc.kis.v2.scr.kaspersky-labs.com') return
  if (req.method() !== 'GET' || !req.url().startsWith(root)) errors.push(req.url())
  if (req.url().endsWith('.mp4')) movies.push(req.url().split('/').pop())
})
const find = (s) => page.locator(s)
const shot = (name) => page.screenshot({ path: out + name + '.png' })
const click = (name) => page.getByRole('button', { name, exact: true }).click()
async function tour() {
  await page.goto(root + '/fleet')
  await find('.stepInside').tap()
}
const exterior = async (id) => find('.preview img[src$="' + id + '-front.webp"]').waitFor()
async function payment(i, extras = false) {
  const id = ['sedan', 'suv', 'van'][i]
  await page.goto(root + '/reservation' + (extras ? '?car=' + id : ''))
  movies.length = 0
  await click('Try an example trip')
  if (extras) {
    await find('.capacityFields').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await exterior(id)
    await find('#bags').focus()
    await find('.preview img[src$="' + id + '/bags-02.webp"]').waitFor()
    await page.getByRole('button', { name: 'Remove a bag' }).tap()
    await find('.preview img[src$="' + id + '/bags-01.webp"]').waitFor()
    await page.getByRole('button', { name: 'Add a bag' }).tap()
    await find('.preview img[src$="' + id + '/bags-02.webp"]').waitFor()
    await page.waitForTimeout(480)
    await shot('bags-' + id)
    await find('#people').focus()
    await exterior(id)
    await page.waitForTimeout(350)
    await shot('default-' + id)
  }
  await click('Continue')
  await find('.choice').nth(i).click()
  await click('Continue')
  if (extras) {
    await find('input[type=checkbox]').check()
    await find('.quantityField').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await exterior(id)
    await find('#seats').tap()
    await find('.preview img[src$="' + id + '-cabin.webp"]').waitFor()
    await page.getByRole('button', { name: 'Add a child seat' }).tap()
    await find('.preview img[src$="' + id + '-child.webp"]').waitFor()
    await find('#seats').focus()
    await page.keyboard.press('ArrowUp')
    assert.ok(await page.getByRole('button', { name: 'Add a child seat' }).isDisabled())
    await find('.preview img[src$="' + id + '-child.webp"]').waitFor()
    assert.match(await find('.quantityCaption').innerText(), /2 child seats/)
    assert.equal(await find('.summaryExtras button').count(), 0)
    assert.equal(await find('.summary>button').getAttribute('aria-expanded'), 'false')
    await page.waitForTimeout(500)
    await shot('extras-' + id)
    assert.equal(await find('.seatCount [data-filled=true]').count(), 2)
    await click('Remove a child seat')
    assert.equal(await find('.seatCount [data-filled=true]').count(), 1)
    await find('#stops').tap()
    await exterior(id)
    assert.equal(await find('.seatCount').count(), 0)
    await find('#seats').fill('0')
    await find('.preview img[src$="' + id + '-cabin.webp"]').waitFor()
    await find('#seats').fill('2')
  }
  await click('Continue')
  await click('Continue')
  await click('Continue to payment')
  const ref = await find('.demoRef').innerText()
  assert.deepEqual(movies, [])
  await find('button[type=submit]').evaluate((b) => {
    b.click()
    b.click()
  })
  await find('.pass').waitFor()
  assert.equal(await find('.pass>.row b').innerText(), ref)
  assert.equal(await find('.pass').count(), 1)
  assert.match(
    await find('.pass .success').innerText(),
    /Welcome aboard, Alex.*Your journey pass is ready to print/,
  )
  return ref
}
const openStillPass = async () => {
  await find('dialog.hw[data-phase=arrived] .hw-pass:focus').waitFor()
  assert.equal(
    await find('dialog video').evaluate(
      (v) => v.paused && !v.hasAttribute('src') && v.poster.endsWith('-door.webp'),
    ),
    true,
  )
  await find('.hw-pass').click()
  await atPass()
}
const atPass = async () => {
  await find('.pass :is(h1,h2):focus').waitFor()
  assert.equal(await find('dialog.hw').count(), 0)
  const clear = await page.evaluate(() => {
    const head = document.querySelector('header').getBoundingClientRect()
    return ['.pass>.row img', '.pass>.row b'].every((sel) => {
      const el = document.querySelector(sel).getBoundingClientRect()
      return el.height > 0 && el.top >= head.bottom && el.bottom <= innerHeight
    })
  })
  assert.ok(clear, 'Logo and reference visible below the header')
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0)
}
try {
  for (const id of ['sedan', 'suv', 'van']) {
    for (const dir of ['', '-exit']) {
      const res = await page.request.get(root + '/highline/welcome/' + id + dir + '.mp4', {
        headers: { Range: 'bytes=0-1023' },
      })
      assert.equal(res.status(), 206)
      assert.match(res.headers()['content-type'], /^video\/mp4/)
      assert.match(res.headers()['content-range'], /^bytes 0-1023\//)
      assert.equal((await res.body()).length, 1024)
    }
  }
  await tour()
  await find('.hw[data-phase=moving]').waitFor()
  assert.ok(
    await find('video').evaluate((v) => v.currentSrc.endsWith('/sedan.mp4') && v.muted && !v.controls),
  )
  await shot('visit-1366')
  await find('.fleetCabin .galleryAction:focus').waitFor()
  await click('Back outside')
  await find('.stepInside:focus').waitFor()
  assert.deepEqual([...new Set(movies)], ['sedan.mp4'])
  console.log(root, 'all clips support seeking, Fleet opens the matching tour and restores focus')
  if (!process.env.SEEK_ONLY) {
    // A full-width clip must still reach both edges once the cabin camera starts moving.
    await page.setViewportSize({ width: 390, height: 697 })
    for (const id of ['sedan', 'suv', 'van']) {
      await page.goto(root + '/fleet?car=' + id, { waitUntil: 'domcontentloaded' })
      await find('.stepInside').tap()
      const clip = find('.hw[data-mode=visit][data-phase=moving][data-car=' + id + '] video')
      await clip.waitFor()
      await page.waitForFunction(() => document.querySelector('.hw video')?.currentTime >= 1.2)
      const covered = await clip.evaluate((video) => {
        const frame = video.parentElement.getBoundingClientRect()
        const rect = video.getBoundingClientRect()
        return rect.left <= frame.left + 0.5 && rect.right >= frame.right - 0.5
      })
      assert.ok(covered, id + ' cabin video should cover the full portrait width')
      await find('.hw-skip').tap()
      await find('.fleetCabin').waitFor()
    }
    for (const [i, id] of ['sedan', 'suv', 'van'].entries()) {
      const [width, height] = [
        [1366, 768],
        [390, 844],
        [320, 568],
      ][i]
      await page.setViewportSize({ width, height })
      const ref = await payment(i, true)
      await find('.hw[data-mode=welcome][data-car=' + id + '][data-phase=moving]').waitFor()
      assert.deepEqual(await find('video').evaluate((v) => [v.videoWidth, v.videoHeight]), [1920, 1080])
      await page.waitForTimeout(650)
      await shot('entry-' + id)
      await find('.hw[data-phase=arrived] .hw-pass:focus').waitFor()
      assert.equal(await find('.hw-welcome bdi').innerText(), 'Alex.')
      assert.match(await find('.hw-date').innerText(), /10:30 AM PT/)
      assert.deepEqual([...new Set(movies)], [id + '.mp4'])
      await page.waitForTimeout(1050)
      const heldTime = await find('dialog video').evaluate((v) => v.paused && !v.ended && v.currentTime)
      assert.ok(Math.abs(heldTime - [80, 75, 83][i] / 24) < 0.12, id + ' door at ' + heldTime)
      assert.equal(await find('.hw-skip').isVisible(), false)
      await shot('welcome-' + id)
      await find('.hw-pass').click()
      await atPass()
      assert.equal(await find('.pass>.row b').innerText(), ref)
      await click('Start over')
      await find('.hw[data-mode=exit][data-car=' + id + '][data-phase=moving]').waitFor()
      assert.equal(await find('.pass').count(), 0)
      assert.ok(movies.includes(id + '-exit.mp4'))
      await page.keyboard.press('Escape')
      await find('.booking h1:focus').waitFor()
      assert.equal(await page.getByRole('combobox').first().inputValue(), '')
      console.log(id, 'entry, extras, pass, focus, reset and exit OK')
    }
    await page.setViewportSize({ width: 1366, height: 768 })
    await page.goto(root + '/reservation')
    await find('#bags').scrollIntoViewIfNeeded()
    await exterior('sedan')
    await click('Add a bag')
    // The lid and luggage now share a rendered strip. Interrupt it after the lid starts moving.
    await page.waitForFunction(() => {
      const stage = document.querySelector('.preview .hw-look')
      return (
        stage.dataset.vehicle === 'sedan' &&
        stage.dataset.motion === 'opening' &&
        Number(stage.dataset.pose) >= 17
      )
    })
    await find('#bags').fill('3')
    await find('#bags').fill('7')
    await find('.preview img[src$="van/bags-07.webp"]').waitFor()
    await page.waitForTimeout(1000)
    assert.match(await find('.quantityCaption').innerText(), /Preview.*Private Van/)
    assert.equal(await find('.summary .thumb').count(), 0)
    assert.equal(new URL(page.url()).searchParams.has('car'), false)
    await page.goto(root + '/reservation?car=van')
    await click('Try an example trip')
    await click('Continue')
    await click('Continue')
    await exterior('van')
    await find('#seats').focus()
    await find('.preview img[src$="van-cabin.webp"]').waitFor()
    await page.route('**/van-child.webp', (r) => r.abort())
    await find('#seats').fill('1')
    await find('.preview img[src$="van-front.webp"]').waitFor()
    assert.match(await find('.quantityCaption').innerText(), /Private Van.*1 child seat/s)
    await page.unroute('**/van-child.webp')
    await click('Back')
    await find('.choice').nth(0).click()
    await find('.choice').nth(2).click()
    await find('.choice').nth(1).click()
    await click('Continue')
    await exterior('suv')
    await find('#seats').focus()
    await find('.preview img[src$="suv-child.webp"]').waitFor()
    await find('#seats').fill('2')
    await find('.preview img[src$="suv-child.webp"]').waitFor()
    await click('Back')
    await click('Back')
    await find('.capacityFields').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await exterior('suv')
    await find('#bags').focus()
    await find('.preview .hw-look[data-vehicle="suv"][data-motion="opening"]').waitFor()
    await find('#bags').fill('4')
    await find('.preview').scrollIntoViewIfNeeded()
    await find('.preview img[src$="suv/bags-04.webp"]').waitFor()
    await page.waitForTimeout(1100)
    await find('.preview img[src$="suv/bags-04.webp"]').waitFor()
    await shot('updated-bags')
    await find('#time').click()
    await page.getByLabel('Hour', { exact: true }).fill('09')
    await click('00 minutes')
    await click('PM')
    await click('Set time')
    await find('.preview').scrollIntoViewIfNeeded()
    await exterior('suv')
    await find('.preview[data-light=night]').waitFor()
    console.log('Class fallback, stale cargo, count updates and Pacific lighting OK')
    await page.setViewportSize({ width: 390, height: 844 })
    await tour()
    await find('.hw[data-phase=moving]').waitFor()
    await shot('visit-390')
    await page.keyboard.press('Escape')
    await find('.fleetCabin .galleryAction:focus').waitFor()
    await page.setViewportSize({ width: 1366, height: 768 })
    const url = '**/highline/welcome/*.mp4'
    await page.route(url, (r) => r.fulfill({ status: 200, body: 'no ranges' }))
    await tour()
    await find('.fleetCabin .galleryAction:focus').waitFor()
    await page.unroute(url)
    await page.route('**/highline/**/*.webp', (r) => r.abort())
    await page.route(url, (r) => r.abort())
    await payment(2)
    await openStillPass()
    assert.deepEqual([...new Set(movies)], ['van.mp4'])
    await page.unroute(url)
    await page.unroute('**/highline/**/*.webp')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await payment(0)
    await find('.hw[data-phase=arrived]').waitFor()
    await page.waitForFunction(() => document.querySelector('dialog video').videoWidth === 0)
    await page.waitForTimeout(350)
    await shot('reduced-door')
    await openStillPass()
    assert.deepEqual(movies, [])
    const saved = await payment(1)
    const home = find('dialog.hw').getByRole('link', { name: 'Highline home' })
    await find('.hw[data-phase=arrived] .hw-pass:focus').waitFor()
    await page.keyboard.press('Shift+Tab')
    assert.ok(await home.evaluate((a) => a === document.activeElement))
    await page.keyboard.press('Enter')
    await page.waitForURL(root + '/')
    await find('#journey .planRide').waitFor()
    assert.equal(await find('dialog.hw').count(), 0)
    assert.equal(await page.evaluate(() => window.scrollY), 0)
    await find('#journey .planRide').click()
    await find('.pass').waitFor()
    assert.equal(await find('.pass>.row b').innerText(), saved)
    console.log('Welcome logo returns home with the same journey pass')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await payment(1)
    await page.pdf({ path: out + 'during-welcome.pdf', format: 'A4' })
    await find('.hw[data-phase=arrived] .hw-pass').click()
    await atPass()
    await page.addInitScript(() => {
      HTMLMediaElement.prototype.play = () => Promise.reject(new Error('Playback blocked'))
    })
    await payment(1)
    await openStillPass()
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
    )
    await payment(2)
    await openStillPass()
    assert.deepEqual(movies, [])
    console.log('Missing, unsupported, reduced motion, print, blocked playback, save-data OK')
  }
  assert.deepEqual(errors, [])
} catch (error) {
  await shot('welcome-failure')
  throw error
} finally {
  await browser.close()
}
