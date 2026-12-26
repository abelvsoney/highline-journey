import { frameURL } from '../../media/assets'
export type Scene = 'arrival' | 'approach' | 'door' | 'still'
type Host = {
  section: HTMLElement
  stage: HTMLElement
  layer: HTMLElement
  base: string
  onScene: (scene: Scene) => void
}
const clip = (n: number) => Math.max(0, Math.min(n, 1))
export const approachFrame = (p: number) => Math.round(44 * clip(p / 0.78))

// The first home visit gets the short signature. Returning to a booking never replays it.
let introduced = false

// Adapted from Black Journey. Keep the displayed pose moving toward the current scroll target.
export function mountApproach({ section, stage, layer, base, onScene }: Host) {
  const device = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string; downlink?: number }
    deviceMemory?: number
  }
  const preference = matchMedia('(prefers-reduced-motion: reduce)')
  const stills = device.connection?.saveData || new URLSearchParams(location.search).has('stills')
  const small = (device.deviceMemory ?? 8) <= 4
  const header = document.querySelector<HTMLElement>('.homeHeader')!
  // A decoded 1080p image occupies about 8 MiB. Keep only a short look-ahead.
  const limit = small ? 4 : 7
  const neighbours = small ? [1, 2, -1] : [1, 2, -1, 3, -2, 4]
  const cache = new Map<string, HTMLImageElement>(),
    active = new Map<string, HTMLImageElement>(),
    failed = new Set<string>()
  // Download compressed WebPs while the signature draws. Only decode the
  // small window around the scroll position, even on a fast connection.
  const warming = new Map<string, HTMLImageElement>()
  const pending = new Set<HTMLImageElement>()
  // Phones and slower connections fetch the opening poses first. Keep the
  // full-resolution frames, then extend the buffer as the visitor scrolls.
  const constrained =
    /2g|3g/.test(device.connection?.effectiveType ?? '') ||
    (device.connection?.downlink ?? Infinity) <= 5
  const onDemand = constrained || small || matchMedia('(max-width: 950px), (pointer: coarse)').matches
  let nextWarm = 1, warmed = 0
  function warm() {
    if (!alive || !visible || document.hidden || preference.matches || stills || fallback) return
    if (onDemand && nextWarm < wanted) nextWarm = wanted
    const ahead = wanted === 0 || constrained ? 6 : 12
    const through = onDemand ? Math.min(44, wanted + ahead) : 44
    while (nextWarm <= through && pending.size < (constrained ? 1 : onDemand ? 3 : 7)) {
      // Keep the final parked pose ready even for a fast swipe to booking.
      const index = nextWarm++
      const pose = onDemand || index < 7 ? index : index === 7 ? 44 : index - 1
      const url = frameURL(base, pose)
      if (active.has(url) || cache.has(url) || failed.has(url)) continue
      const img = new Image()
      img.fetchPriority = 'low'
      img.decoding = 'async'
      img.onload = img.onerror = () => {
        pending.delete(img)
        if (img.naturalWidth) warmed++
        else warming.delete(url)
        warm()
      }
      warming.set(url, img)
      pending.add(img)
      img.src = url
    }
  }
  function cancelWarm() {
    for (const img of pending) {
      img.onload = img.onerror = null
      if (!active.has(img.getAttribute('src')!)) img.removeAttribute('src')
    }
    pending.clear()
    warming.clear()
  }
  let queue: string[] = [],
    node: HTMLImageElement | undefined
  let alive = true,
    raf = 0,
    wanted = 0,
    direction = 1,
    scene: Scene | undefined
  let dest = '',
    fallback = false,
    visible = true
  const poster = layer.querySelector('img')!
  const portrait = matchMedia('(max-aspect-ratio: 4/5)')
  let lamps: HTMLImageElement | undefined
  let drawing = 0,
    bend = 0,
    finish = 0
  const started = performance.now()
  const playIntro =
    !introduced && !stills && !preference.matches && !location.hash && !scrollY && !document.hidden
  introduced = true
  if (playIntro) {
    stage.dataset.ignition = 'loading'
    finish = window.setTimeout(skipIntro, 2900)
  }
  function skipIntro() {
    clearTimeout(drawing)
    clearTimeout(bend)
    clearTimeout(finish)
    delete stage.dataset.ignition
  }
  function reveal() {
    if (!alive || stage.dataset.ignition !== 'loading' || drawing) return
    // Use the breathing seal as a bounded loading state on a cold CDN.
    // Cached visits keep the original timing. Scroll and tap always bypass it.
    queue = (small ? [1, 2] : [1, 2, 3]).map((i) => frameURL(base, i))
    pump()
    warm()
    const deadline = Math.min(started + 2600, performance.now() + 1550)
    function drawWhenReady() {
      if (!alive || !stage.dataset.ignition) return
      if (warmed < (constrained ? 1 : onDemand ? 3 : 8) && performance.now() < deadline) {
        drawing = window.setTimeout(drawWhenReady, 60)
        return
      }
      stage.dataset.ignition = 'drawing'
      bend = window.setTimeout(() => layer.querySelector('animate')?.beginElement?.(), 595)
      clearTimeout(finish)
      finish = window.setTimeout(skipIntro, 2670)
    }
    drawing = window.setTimeout(drawWhenReady, Math.max(0, 360 - (performance.now() - started)))
  }
  // Start with the parked car. Only the illuminated area of the matching plate is needed.
  function lightCar() {
    if (!alive || !poster.naturalWidth || preference.matches || stills || fallback) return
    reveal()
    const path = base + (portrait.matches ? '/lamps-portrait.webp' : '/lamps.webp')
    if (lamps?.getAttribute('src') === path) return
    lamps?.remove()
    const image = new Image()
    lamps = image
    image.alt = ''
    image.className = 'hl-lamps'
    image.fetchPriority = 'low'
    image.src = path
    image
      .decode()
      .then(() => {
        if (alive && image === lamps && !preference.matches) poster.closest('.hl-arrival')?.append(image)
      })
      .catch(() => {
        /* Keep the parked car if the second exposure is unavailable. */
      })
  }
  let lastMove = -Infinity,
    continuous = false
  function paint(url: string) {
    const image = cache.get(url)
    if (!image || !alive || image === node) return
    let displayed = wanted
    if (dest !== url) {
      // Under load a decoded intermediate pose is useful while the exact target is in flight.
      // Never move away from the target or land on a different view after scrolling stops.
      if (!continuous || !wanted || failed.has(dest) || !image.dataset.pose) return
      const pose = Number(image.dataset.pose)
      const current = Number(layer.dataset.frame)
      if ((pose - current) * direction <= 0 || (wanted - pose) * direction <= 0) return
      displayed = pose
    }
    cache.delete(url)
    cache.set(url, image)
    if (node) node.replaceWith(image)
    else layer.append(image)
    node = image
    layer.dataset.frame = String(displayed)
    show(displayed)
  }
  function pump() {
    while (alive && visible && !document.hidden && active.size < (small ? 2 : 3) && queue.length) {
      const url = queue.shift()!
      if (cache.has(url) || active.has(url) || failed.has(url)) continue
      const image = warming.get(url) ?? new Image()
      warming.delete(url)
      active.set(url, image)
      image.className = 'hl-frame'
      const pose = url.match(/\/sequence\/(\d+)\.webp$/)
      if (pose) image.dataset.pose = pose[1]
      image.alt = ''
      image.setAttribute('aria-hidden', 'true')
      image.decoding = 'async'
      image.fetchPriority = url === dest ? 'high' : 'low'
      if (!image.hasAttribute('src')) image.src = url
      image
        .decode()
        .then(() => {
          if (!alive || !visible) return
          cache.set(url, image)
          paint(url)
          for (const [key, value] of cache) {
            if (cache.size <= limit) break
            if (value !== node && key !== dest) cache.delete(key)
          }
        })
        .catch(() => {
          if (!alive) return
          failed.add(url)
          if (failed.size >= 4) {
            fallback = true
            schedule()
          }
        })
        .finally(() => {
          active.delete(url)
          pump()
        })
    }
  }
  function requestFrame() {
    dest = frameURL(base, wanted)
    if (!wanted && poster.naturalWidth) {
      node?.remove()
      node = undefined
      queue = []
      layer.dataset.frame = '0'
      show(0)
      return
    }
    if (!wanted && !poster.complete) {
      node?.remove()
      node = undefined
      queue = []
      return
    }
    if (!wanted) dest = base + '/sequence/0000.webp'
    const requested = active.get(dest) ?? warming.get(dest)
    if (requested) requested.fetchPriority = 'high'
    paint(dest)
    queue = [dest]
    if (wanted > 0) {
      for (const delta of neighbours) {
        const n = wanted + direction * delta
        if (n > 0 && n <= 44) queue.push(frameURL(base, n))
      }
    }
    pump()
    if (wanted && nextWarm > 1) warm()
  }
  function tick() {
    raf = 0
    if (!alive) return
    const still = !!(preference.matches || stills || fallback)
    if (still && warming.size) cancelWarm()
    if (stage.dataset.ignition && (still || window.scrollY || document.hidden || location.hash))
      skipIntro()
    section.dataset.still = String(still)
    const rect = section.getBoundingClientRect(),
      height = stage.getBoundingClientRect().height
    header.toggleAttribute('data-day', rect.bottom <= header.offsetHeight + 4)
    header.style.setProperty('--release', String(clip((height - rect.bottom) / (0.13 * height))))
    const progress = still ? 0 : clip(-rect.top / Math.max(1, rect.height - height))
    stage.dataset.progress = progress.toFixed(4)
    const index = approachFrame(progress)
    if (index !== wanted) {
      const now = performance.now()
      continuous = now - lastMove < 180 && Math.abs(index - wanted) <= 4
      lastMove = now
      direction = index > wanted ? 1 : -1
    }
    wanted = index
    if (still || index === 0) show(0)
    if (visible) requestFrame()
  }
  // Caption and control availability follow the decoded image, even on a slow connection.
  function show(index: number) {
    const next: Scene =
      section.dataset.still === 'true'
        ? 'still'
        : index < 17
          ? 'arrival'
          : index === 44
            ? 'door'
            : 'approach'
    if (next !== scene) {
      scene = next
      section.dataset.scene = scene
      onScene(scene)
    }
    section.dataset.atDoor = String(index === 44)
    section.style.setProperty('--hl-approach', String(clip(index / 44)))
    section.style.setProperty('--hl-start', String(1 - clip(index / 12)))
    section.style.setProperty('--hl-title', String(1 - clip((index - 3) / 13)))
  }
  function schedule() {
    if (!raf && alive) raf = requestAnimationFrame(tick)
  }
  const observer =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(
          ([row]) => {
            visible = row.isIntersecting
            if (!visible) {
              cancelWarm()
              cache.clear()
              queue = []
            }
            schedule()
          },
          { rootMargin: '40% 0px' },
        )
  observer?.observe(section)
  const sizing = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule)
  sizing?.observe(stage)
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  document.addEventListener('visibilitychange', schedule)
  preference.addEventListener('change', schedule)
  poster.addEventListener('load', lightCar)
  function failedPoster() {
    skipIntro()
    schedule()
  }
  section.addEventListener('pointerdown', skipIntro)
  poster.addEventListener('error', failedPoster)
  if (poster.complete) {
    if (poster.naturalWidth) lightCar()
    else failedPoster()
  }
  tick()
  return {
    destroy() {
      alive = false
      delete section.dataset.atDoor
      section.style.removeProperty('--hl-approach')
      section.style.removeProperty('--hl-start')
      poster.removeEventListener('load', lightCar)
      lamps?.remove()
      observer?.disconnect()
      sizing?.disconnect()
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      preference.removeEventListener('change', schedule)
      document.removeEventListener('visibilitychange', schedule)
      skipIntro()
      section.removeEventListener('pointerdown', skipIntro)
      poster.removeEventListener('error', failedPoster)
      queue = []
      cancelWarm()
      active.forEach((image) => image.removeAttribute('src'))
      active.clear()
      cache.clear()
      node?.remove()
      delete section.dataset.scene
      delete section.dataset.still
      section.style.removeProperty('--hl-title')
      header.removeAttribute('data-day')
      header.style.removeProperty('--release')
    },
  }
}
