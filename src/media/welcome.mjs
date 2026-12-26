// Presentational only. The caller owns booking success, prices, pass and reset.
export const fleet = Object.freeze({ sedan: 'Executive Sedan', suv: 'Luxury SUV', van: 'Private Van' })
// The sliding door and hinged doors finish opening at different points in the 24 fps films.
const doorFrame = { sedan: 80, suv: 75, van: 83 }
const seen = new Set()
const clean = (x = '') =>
  String(x ?? '')
    .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, ' ')
    .trim()
export function firstName(value) {
  const name = clean(value).split(/\s+/u)[0]
  return Array.from(name).length <= 26 ? name : ''
}
export function describe(trip) {
  if (!Object.hasOwn(fleet, trip?.vehicle)) return null
  const name = firstName(trip.firstName)
  return {
    vehicle: trip.vehicle,
    label: fleet[trip.vehicle],
    name,
    origin: clean(trip.pickup),
    destination: clean(trip.destination) || (trip.hourly ? 'As directed' : ''),
    date: clean(trip.pickupLabel),
    roundTrip: Boolean(trip.roundTrip),
  }
}
export function still() {
  return (
    typeof window === 'undefined' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !!navigator.connection?.saveData ||
    new URLSearchParams(location.search).has('stills')
  )
}
// Let the browser build a short buffer before revealing a moving vehicle.
// A deadline also covers mobile browsers that fetch only after play().
export function playBuffered(video, minimumMs, ahead, failed) {
  const frame = video.parentElement
  const events = new AbortController()
  const { signal } = events
  const started = performance.now()
  let timer
  function pending() {
    if (!video.ended) frame.dataset.buffering = ''
  }
  function ready() {
    delete frame.dataset.buffering
  }
  video.addEventListener('waiting', pending, { signal })
  video.addEventListener('playing', ready, { signal })
  pending()
  const start = () => {
    const elapsed = performance.now() - started
    const data = video.buffered
    const seconds = data.length ? data.end(0) - video.currentTime : 0
    if (elapsed < minimumMs || (seconds < ahead && elapsed < minimumMs + 1600)) {
      timer = setTimeout(start, 60)
      return
    }
    try {
      video.play().catch(() => { if (!signal.aborted) failed() })
    } catch {
      failed()
    }
  }
  start()
  return () => {
    clearTimeout(timer)
    events.abort()
    ready()
  }
}
const done = () => {}
function result(reason) {
  return { close: done, destroy: done, finished: Promise.resolve(reason) }
}
let active = null
// Call once from the successful demo transaction event, after the pass is
// mounted. Never call from a render function or on restoring a confirmation.
export function welcome(trip, options = {}) {
  const id = clean(trip?.reference)
  if (trip?.demoConfirmed !== true || !id || !describe(trip)) return result('ineligible')
  if (seen.has(id)) return result('duplicate')
  if (seen.size >= 64) seen.delete(seen.values().next().value)
  seen.add(id)
  return present('welcome', trip, options)
}
// "Explore the cabin" and Start over use the same footage without confirmation copy.
export const stepInside = (vehicle = 'sedan', options = {}) => present('visit', { vehicle }, options)
export const leaveCabin = (vehicle, options = {}) => present('exit', { vehicle }, options)
function present(
  mode,
  trip,
  { base = '/highline/welcome', target, from = 0, poster, onHome, onFinish = done },
) {
  const info = describe(trip),
    confirmed = mode === 'welcome',
    reverse = mode === 'exit'
  const finishNow = (why) => {
    onFinish(why)
    focusTarget()
    return result(why)
  }
  function focusTarget() {
    const node = typeof target === 'function' ? target() : target
    if (node?.isConnected) {
      node.focus({ preventScroll: true })
      const section = node.closest('.hl-pass') ?? node
      section.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }
  if (active) return result('busy')
  const staticView = still() || document.hidden
  if (!info || typeof HTMLDialogElement === 'undefined' || (!confirmed && staticView))
    return finishNow('still')
  const path = base.replace(/\/$/, '') + '/' + info.vehicle
  const dialog = document.createElement('dialog')
  dialog.className = 'hw'
  dialog.dataset.mode = mode
  dialog.dataset.car = info.vehicle
  dialog.setAttribute('aria-label', confirmed ? 'Demo confirmed. ' + info.label : info.label)
  // Static, trusted markup only. All inputs are text nodes.
  dialog.innerHTML = `
    <div class="hw-stage">
      <div class="hw-film"><video muted playsinline disablepictureinpicture disableremoteplayback aria-hidden="true"></video></div>
      <div class="hw-shade"></div>
      <div class="hw-top"><a href="/" class="hw-home"><img alt="Highline home"></a><button type="button" class="hw-skip" autofocus></button>
        <span class="hw-confirmed" hidden>Demo confirmed</span>
      </div>
      <div class="hw-travel" aria-hidden="true">
        <div class="hw-tag"></div>
        <div class="hw-line"><i></i><span></span><i></i></div>
        <div class="hw-ends"><bdi></bdi><bdi></bdi></div>
      </div>
      <div class="hw-welcome">
        <div class="hw-tag"></div>
        <h2></h2>
        <div class="hw-trip"></div><div class="hw-date"></div>
        <button type="button" class="hw-pass">View journey pass <span aria-hidden="true">→</span></button>
      </div>
      <div class="hw-foot"></div>
    </div>`
  const el = (s) => dialog.querySelector(s),
    movie = el('video'),
    panel = el('.hw-welcome')
  const skip = el('.hw-skip'),
    pass = el('.hw-pass')
  el('.hw-home').href = import.meta.env?.BASE_URL || '/'
  el('img').src = base.replace(/\/$/, '') + '/gold.png'
  skip.textContent = confirmed ? 'Skip to pass  →' : reverse ? 'Skip to start  →' : 'Skip to cabin  →'
  el('.hw-foot').textContent = confirmed ? 'Demo only · No charge or reservation' : info.label
  const tag = el('.hw-travel .hw-tag')
  tag.textContent = confirmed ? 'Demo confirmed' : reverse ? 'Until next time' : 'Explore the cabin'
  const route = info.origin && info.destination
  const ends = dialog.querySelectorAll('.hw-ends bdi')
  ends[0].textContent = info.origin
  ends[1].textContent = info.destination
  el('.hw-ends').hidden = !route
  el('.hw-welcome .hw-tag').textContent = info.label
  const h = el('h2')
  h.id = 'hw-greeting'
  pass.setAttribute('aria-describedby', h.id)
  h.append(info.name ? 'Welcome aboard,' : 'Welcome aboard.')
  if (info.name) {
    const name = document.createElement('bdi')
    name.textContent = info.name + '.'
    h.append(name)
    if (Array.from(info.name).length > 12) h.className = 'hw-long'
  }
  if (route)
    el('.hw-trip').textContent = info.origin + (info.roundTrip ? '  ↔  ' : '  →  ') + info.destination
  el('.hw-date').textContent = info.date
  panel.hidden = !confirmed
  panel.inert = true
  if (mode === 'visit') dialog.style.setProperty('--approach', String(Math.min(1, (from * 24) / 44)))
  movie.muted = true
  movie.playsInline = true
  if (!staticView) movie.poster = poster || path + (reverse ? '-cabin' : '-start') + '.webp'
  const preference = matchMedia('(prefers-reduced-motion: reduce)')
  const ac = new AbortController(),
    listen = (node, event, fn) => node?.addEventListener?.(event, fn, { signal: ac.signal })
  let resolve,
    ended = false,
    watch,
    frame,
    arrived = false,
    stopBuffer = done,
    started = false
  const finished = new Promise((r) => {
    resolve = r
  })
  function end(why = 'skip') {
    if (ended) return
    ended = true
    active = null
    ac.abort()
    clearTimeout(watch)
    cancelAnimationFrame(frame)
    stopBuffer()
    movie.pause()
    movie.removeAttribute('src')
    movie.load()
    if (dialog.open) dialog.close()
    dialog.remove()
    resolve(why)
    if (why === 'home') onHome()
    else if (why !== 'unmount') {
      onFinish(why)
      focusTarget()
    }
  }
  // The pass stays printable behind the dialog. Only a deliberate dismissal reveals it.
  function arrive(usePoster = false) {
    if (ended || arrived) return
    arrived = true
    clearTimeout(watch)
    stopBuffer()
    cancelAnimationFrame(frame)
    movie.pause()
    if (usePoster) {
      movie.poster = path + '-door.webp'
      movie.removeAttribute('src')
      movie.load()
    }
    dialog.dataset.phase = 'arrived'
    skip.hidden = true
    el('.hw-confirmed').hidden = false
    panel.inert = false
    pass.focus({ preventScroll: true })
  }
  function unavailable(why) {
    if (confirmed) arrive(true)
    else end(why)
  }
  function approachDoor() {
    if (ended || arrived) return
    const remaining = doorFrame[info.vehicle] / 24 - movie.currentTime
    if (remaining <= 0) return arrive()
    if (remaining < 0.3 && movie.playbackRate === 1) movie.playbackRate = 0.5
    frame = requestAnimationFrame(approachDoor)
  }
  const controls = { close: () => end(), destroy: () => end('unmount'), finished }
  active = controls
  listen(el('.hw-home'), 'click', (event) => {
    if (
      !onHome ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return
    event.preventDefault()
    end('home')
  })
  listen(skip, 'click', () => end())
  listen(pass, 'click', () => end('pass'))
  listen(dialog, 'cancel', (event) => {
    event.preventDefault()
    end()
  })
  listen(dialog, 'close', () => end())
  listen(preference, 'change', () => {
    if (still()) unavailable('still')
  })
  listen(navigator.connection, 'change', () => {
    if (still()) unavailable('still')
  })
  if (!confirmed) listen(window, 'beforeprint', () => end('print'))
  listen(window, 'pagehide', controls.destroy)
  listen(document, 'visibilitychange', () => {
    if (document.hidden) unavailable('hidden')
  })
  listen(movie, 'error', () => unavailable('unavailable'))
  listen(movie, 'playing', () => {
    if (started || arrived) return
    if (mode === 'visit' && from > 0 && movie.currentTime + 0.12 < from) return end('unseekable')
    started = true
    dialog.dataset.phase = 'moving'
    if (confirmed) approachDoor()
    clearTimeout(watch)
    // A larger movie may take longer to buffer on a slow connection.
    // Bound actual playback stalls without cutting off a progressing visit.
    let lastTime = movie.currentTime
    const checkProgress = () => {
      if (ended || arrived || movie.ended) return
      if (movie.currentTime <= lastTime) return unavailable('stall')
      lastTime = movie.currentTime
      watch = setTimeout(checkProgress, 3500)
    }
    watch = setTimeout(checkProgress, 3500)
  })
  listen(movie, 'ended', () => (confirmed ? arrive(true) : end('complete')))
  document.body.append(dialog)
  try {
    dialog.showModal()
  } catch {
    end('unavailable')
    return controls
  }
  if (staticView) {
    arrive(true)
    return controls
  }
  watch = setTimeout(() => unavailable('unavailable'), 6000)
  async function start() {
    const url = path + (reverse ? '-exit' : '') + '.mp4'
    if (mode === 'visit' && from > 0) {
      // Confirm seek support before the browser can paint a frame from the beginning.
      const probe = await fetch(url, { headers: { Range: 'bytes=0-1023' }, signal: ac.signal })
      void probe.body?.cancel()
      if (probe.status !== 206 || !probe.headers.get('content-range')?.startsWith('bytes 0-1023/'))
        return end('unseekable')
      listen(movie, 'loadedmetadata', () => {
        try {
          movie.currentTime = Math.min(1.84, from)
        } catch {
          end('unseekable')
        }
      })
    }
    if (ended) return
    movie.preload = 'auto'
    movie.src = url
    stopBuffer = playBuffered(movie, confirmed ? 1050 : 220, 2, () => unavailable('unavailable'))
  }
  start().catch(() => unavailable('unavailable'))
  return controls
}
