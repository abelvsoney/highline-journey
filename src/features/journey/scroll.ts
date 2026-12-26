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

// The first home visit gets the signature. Returning to a booking never replays it.
let introduced = false
const introKey = 'highline.intro:' + import.meta.env.BASE_URL
function hasSeenIntro() {
  try {
    return localStorage.getItem(introKey) === '1'
  } catch {
    return false
  }
}

// Adapted from Black Journey. Keep the displayed pose moving toward the current scroll target.
export function mountApproach({ section, stage, layer, base, onScene }: Host) {
  const device = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string }
    deviceMemory?: number
  }
  const preference = matchMedia('(prefers-reduced-motion: reduce)')
  const stills = device.connection?.saveData || new URLSearchParams(location.search).has('stills')
  const small = (device.deviceMemory ?? 8) <= 4
  const mobile = document.documentElement.hasAttribute('data-mobile-start')
  const header = document.querySelector<HTMLElement>('.homeHeader')!
  // A decoded 1080p image occupies about 8 MiB. Keep only a short look-ahead.
  const limit = small ? 4 : mobile ? 5 : 7
  const neighbours = small || mobile ? [1, 2, -1] : [1, 2, -1, 3, -2, 4]
  const cache = new Map<string, HTMLImageElement>(),
    active = new Map<string, HTMLImageElement>(),
    failed = new Set<string>()
  // Warm the compressed sequence in order. Only a small moving window is decoded
  // for painting. A tap or a fast scroll can promote a queued image immediately.
  const pending = new Set<HTMLImageElement>()
  const ready = new Set<string>()
  const slow = /2g|3g/.test(device.connection?.effectiveType ?? '')
  const parallel = mobile ? (slow ? 2 : 4) : slow ? 3 : 6
  const lastPose = 44
  let warming = false
  let nextWarm = 1
  let useAvif = true
  function loadFrame(url: string, priority: 'low' | 'high') {
    const image = new Image()
    image.alt = ''
    image.decoding = 'async'
    image.fetchPriority = priority
    const avif = useAvif && !url.endsWith('/0000.webp')
    const loaded = new Promise<boolean>((resolve) => {
      image.onload = () => resolve(true)
      image.onerror = () => {
        if (!alive || !image.hasAttribute('src')) return resolve(false)
        if (image.src.endsWith('.avif')) {
          // Older browsers can use the matching WebP master for every pose.
          useAvif = false
          image.src = url
        } else resolve(false)
      }
    }).then((ok) => {
      image.onload = image.onerror = null
      if (ok) ready.add(url)
      if (pending.delete(image)) warm()
      return ok
    })
    image.src = avif ? url.replace('/sequence/', '/approach/').replace('.webp', '.avif') : url
    return { image, loaded }
  }
  const downloads = new Map<string, ReturnType<typeof loadFrame>>()
  function warm() {
    if (!alive || !visible || document.hidden || preference.matches || stills || fallback) return
    // Count in-flight opening poses against the mobile download budget too.
    const budget = mobile ? parallel - active.size : parallel
    while (nextWarm <= lastPose && pending.size < budget) {
      const url = frameURL(base, nextWarm++)
      if (active.has(url) || cache.has(url) || downloads.has(url) || failed.has(url)) continue
      const job = loadFrame(url, 'low')
      downloads.set(url, job)
      pending.add(job.image)
    }
  }
  function cancelWarm() {
    for (const { image } of downloads.values()) {
      image.onload = image.onerror = null
      if (!image.complete) image.removeAttribute('src')
    }
    pending.clear()
    downloads.clear()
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
  const started = performance.now()
  const playIntro =
    !introduced && !stills && !preference.matches && !location.hash && !scrollY && !document.hidden
  const quick = playIntro && hasSeenIntro()
  introduced = true
  let timer = 0, bend = 0
  let lampReady = false
  const actions = [
    header.querySelector<HTMLElement>('.navigation > .btn'),
    stage.querySelector<HTMLElement>('.hl-caption'),
  ]
  if (playIntro) {
    stage.dataset.ignition = 'loading'
    if (quick) stage.dataset.quick = ''
    for (const action of actions) action?.setAttribute('inert', '')
    window.addEventListener('keydown', skipByKey)
    timer = window.setTimeout(skipIntro, 4000)
  }
  function skipByKey(event: KeyboardEvent) {
    if (event.key === 'Tab' || event.key === 'Escape') skipIntro()
  }
  function skipIntro() {
    if (!stage.dataset.ignition) return
    window.removeEventListener('keydown', skipByKey)
    for (const action of actions) action?.removeAttribute('inert')
    clearTimeout(timer)
    clearTimeout(bend)
    delete stage.dataset.ignition
    stage.style.removeProperty('--sweep')
    delete stage.dataset.quick
  }
  function finishIntro() {
    // An intentional skip restores controls immediately, without an entrance delay.
    skipIntro()
    if (preference.matches) return
    if (!quick) {
      try {
        localStorage.setItem(introKey, '1')
      } catch {
        // Storage is optional, including in private browsing.
      }
    }
    for (const action of actions) {
      action?.animate?.(
        [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 440, easing: 'cubic-bezier(.2,.7,.25,1)' },
      )
    }
  }
  function reveal() {
    if (!alive || stage.dataset.ignition !== 'loading' || warming) return
    warming = true
    const opening = (small || mobile ? [1, 2] : [1, 2, 3]).map((i) => frameURL(base, i))
    queue = [...opening]
    pump()
    warm()
    clearTimeout(timer)
    // A completed visit is more reliable than timing the poster's HTTP response.
    // On return, keep warming the full sequence behind the opening frames.
    const sweep = quick ? 650 : 1450
    stage.style.setProperty('--sweep', sweep + 'ms')
    const deadline = started + (quick ? 3350 : 8900)
    function finishSweep() {
      const buffered = ready.size >= (quick ? 12 : lastPose) && lampReady && opening.every((url) => cache.has(url))
      if (!buffered && performance.now() + sweep <= deadline) {
        timer = window.setTimeout(finishSweep, sweep)
        return
      }
      stage.dataset.ignition = 'revealing'
      timer = window.setTimeout(finishIntro, quick ? 900 : 1740)
    }
    function reflect() {
      stage.dataset.ignition = 'reflecting'
      timer = window.setTimeout(finishSweep, sweep)
    }
    function draw() {
      stage.dataset.ignition = 'drawing'
      const roof = layer.querySelector('animate')
      if (quick) roof?.setAttribute('dur', '.51s')
      bend = window.setTimeout(() => roof?.beginElement?.(), quick ? 420 : 760)
      timer = window.setTimeout(reflect, quick ? 1240 : 2240)
    }
    timer = window.setTimeout(draw, Math.max(0, (quick ? 300 : 1200) - (performance.now() - started)))
  }
  // Start with the parked car. Only the illuminated area of the matching plate is needed.
  function lightCar() {
    if (!alive || !poster.naturalWidth || preference.matches || stills || fallback) return
    const path = base + (portrait.matches ? '/lamps-portrait.webp' : '/lamps.webp')
    if (lamps?.getAttribute('src') === path) return
    lamps?.remove()
    const image = new Image()
    lamps = image
    lampReady = false
    image.alt = ''
    image.className = 'hl-lamps'
    image.fetchPriority = 'high'
    image.src = path
    reveal()
    image
      .decode()
      .then(() => {
        if (alive && image === lamps && !preference.matches) {
          poster.closest('.hl-arrival')?.append(image)
          lampReady = true
        }
      })
      .catch(() => {
        if (image === lamps) lampReady = true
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
    // Leave room for the exact scroll target when speculative decoding is busy.
    while (alive && visible && !document.hidden && queue.length) {
      const slots = mobile && queue[0] !== dest ? 2 : small ? 2 : 3
      if (active.size >= slots) break
      const url = queue.shift()!
      if (cache.has(url) || active.has(url) || failed.has(url)) continue
      const { image, loaded } = downloads.get(url) ?? loadFrame(url, url === dest ? 'high' : 'low')
      downloads.delete(url)
      active.set(url, image)
      image.className = 'hl-frame'
      const pose = url.match(/\/sequence\/(\d+)\.webp$/)
      if (pose) image.dataset.pose = pose[1]
      image.setAttribute('aria-hidden', 'true')
      if (url === dest) image.fetchPriority = 'high'
      loaded
        .then(async (ok) => {
          if (!ok) throw new Error('Unavailable journey frame')
          // A quick swipe can move past queued neighbours before their bytes arrive.
          if (mobile && (!visible || document.hidden ||
            (wanted > 0 && Math.abs(Number(image.dataset.pose) - wanted) > 2))) return
          await image.decode()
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
          if (mobile && warming) warm()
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
    const requested = active.get(dest) ?? downloads.get(dest)?.image
    if (requested) requested.fetchPriority = 'high'
    paint(dest)
    queue = [dest]
    if (wanted > 0) {
      for (const delta of neighbours) {
        const n = wanted + direction * delta
        if (n > 0 && n <= lastPose) queue.push(frameURL(base, n))
      }
    }
    pump()
    if (wanted && warming) warm()
  }
  function tick() {
    raf = 0
    if (!alive) return
    const still = !!(preference.matches || stills || fallback)
    if (still && downloads.size) cancelWarm()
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
