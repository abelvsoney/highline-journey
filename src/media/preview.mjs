import { fleet, still } from './welcome.mjs'

// Each atlas contains camera poses rendered in Blender. Pose zero is always
// the parked car. Keeping a cursor lets a focus reversal start on the visible frame.
const pad = (n) => String(n).padStart(2, '0')
const end = { front: 0, cargo: 26, door: 31 }

export function createPreview(img, base, black, compartment) {
  const stage = img.parentElement
  const cache = new Map()
  // Decoded texture memory is shared with the full-screen approach sequence.
  const limit = (navigator.deviceMemory ?? 8) <= 4 ? 4 : 7
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let current,
    target,
    revision = 0,
    raf = 0,
    interrupt,
    fade
  function load(src) {
    let task = cache.get(src)
    if (!task) {
      const photo = new Image()
      photo.decoding = 'async'
      photo.src = src
      task = photo.decode().then(
        () => photo,
        () => {
          if (cache.get(src) === task) cache.delete(src)
          return null
        },
      )
    }
    cache.delete(src)
    cache.set(src, task)
    // Keep a short window of the most recently used images.
    if (cache.size > limit) cache.delete(cache.keys().next().value)
    return task
  }
  function describe(id, view, bags, inline) {
    const dir = base + '/preview/' + id + '/'
    const front = inline ? dir + id + '-front.webp' : black + '/fleet/' + id + '-front.webp'
    const zone = view === 'front' ? 'front' : view === 'cargo' ? 'cargo' : 'door'
    const inside = view === 'child' ? 'seat' : 'inside'
    const src = {
      front,
      child: base + '/' + id + '-child.webp',
      cabin: base + '/' + id + '-cabin.webp',
      cargo: compartment(base, id, bags),
    }[view]
    const alt = {
      front: 'Glossy black ' + fleet[id],
      child: 'Child seat in the ' + fleet[id],
      cabin: 'Rear cabin of the ' + fleet[id],
      cargo: fleet[id] + ' with ' + bags + (bags === 1 ? ' bag' : ' bags'),
    }[view]
    return { id, zone, view, inside, bags, dir, front, src, alt, inline, pose: end[zone] }
  }
  function frame(shot, pose) {
    if (pose === 0) return describe(shot.id, 'front', 0, shot.inline)
    if (pose === end[shot.zone]) return shot
    const sheet = (file, index, cols, rows) => ({
      ...shot,
      pose,
      src: shot.dir + file + '.webp',
      index,
      cols,
      rows,
    })
    if (shot.zone === 'drive')
      return pose > 0 ? sheet('leave', pose - 1, 5, 3) : sheet('arrive', 15 + pose, 5, 3)
    if (shot.zone === 'door')
      return pose <= 18 ? sheet('door', pose - 1, 6, 3) : sheet(shot.inside, pose - 19, 4, 3)
    if (pose <= 15) return sheet('rear', pose - 1, 5, 3)
    if (pose <= 17 || !shot.inline)
      return {
        ...shot,
        pose,
        cols: 0,
        src: base + '/luggage/' + shot.id + '/cargo-' + pad(pose - 16) + '.webp',
      }
    return sheet(shot.bags ? 'packed-' + pad(shot.bags) : 'empty', pose - 18, 4, 2)
  }
  function draw(shot, blend = false) {
    if (blend && current && current.src !== shot.src && !current.cols && !still() && img.animate) {
      const old = document.createElement('div')
      old.className = 'outgoing'
      old.style.backgroundImage = 'url("' + img.src + '")'
      img.after(old)
      fade = old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out' })
      fade.onfinish = fade.oncancel = () => old.remove()
    }
    if (current?.src !== shot.src) img.src = shot.src
    if (shot.cols) {
      const { index, cols, rows } = shot
      img.style.width = cols * 100 + '%'
      img.style.height = rows * 100 + '%'
      img.style.transform =
        'translate(' +
        (-100 * (index % cols)) / cols +
        '%,' +
        (-100 * Math.floor(index / cols)) / rows +
        '%)'
    } else if (current?.cols) img.removeAttribute('style')
    stage.hidden = false
    if (img.alt !== shot.alt) img.alt = shot.alt
    if (current?.id !== shot.id) stage.dataset.vehicle = shot.id
    stage.dataset.pose = String(shot.pose)
    current = shot
  }
  function stop() {
    revision++
    cancelAnimationFrame(raf)
    interrupt?.()
    interrupt = undefined
    fade?.cancel()
    delete stage.dataset.motion
    delete stage.dataset.buffering
  }
  function clear() {
    stop()
    current = target = undefined
    img.removeAttribute('style')
    img.removeAttribute('src')
    img.alt = ''
    delete stage.dataset.vehicle
    delete stage.dataset.pose
    stage.hidden = true
    cache.clear()
  }
  // Decode the complete move before starting. Never leave a car stranded halfway
  // through a turn when a file is missing. A new request supersedes pending work.
  async function transition(next) {
    stop()
    const version = revision
    target = next
    const valid = () => revision === version && img.isConnected
    const steps = []
    function run(shot, start, finish, name) {
      const sign = Math.sign(finish - start)
      for (let i = start + sign; sign && sign * (finish - i) >= 0; i += sign) {
        const pose = frame(shot, i)
        steps.push({ pose, name, ms: shot.zone === 'cargo' && i >= 16 ? 54 : 40 })
      }
    }
    const animate = !still() && !document.hidden
    const changeClass = current && current.id !== next.id
    const sameZone = current?.zone === next.zone
    if (animate && !next.inline && next.zone === 'cargo' && !current) run(next, 15, end.cargo, 'opening')
    if (animate && next.inline) {
      if (current && !sameZone && (current.zone === 'cargo' || current.zone === 'door')) {
        run(current, current.pose, 0, current.zone === 'door' ? 'stepping-out' : 'closing')
      }
      if (current?.zone === 'drive' || (changeClass && next.zone === 'front')) {
        // If a new request arrives on the driveway, continue from the exact
        // wheel position. An arriving car can roll straight through the shot.
        const start = current.zone === 'drive' ? current.pose : 0
        if (changeClass) {
          run({ ...current, zone: 'drive' }, start, 15, 'leaving')
          run({ ...describe(next.id, 'front', 0, true), zone: 'drive' }, -16, 0, 'arriving')
        } else run(current, start, 0, start < 0 ? 'arriving' : 'returning')
      }
      if (next.zone !== 'front') {
        const start = sameZone ? current.pose : 0
        run(next, start, next.pose, next.zone === 'door' ? 'stepping-in' : 'opening')
      }
    }
    if (animate && next.inline) stage.dataset.buffering = ''
    const landing = load(next.src)
    const sources = new Set(steps.map((step) => step.pose.src))
    // Request each strip once, even on a page where HTTP caching is disabled.
    const frames = Promise.all([...sources].map((src) => (src === next.src ? landing : load(src))))
    const ready = await landing
    if (!valid()) return
    if (!ready) {
      const backup = describe(next.id, 'front', 0, next.inline && next.view !== 'front')
      const ok = await load(backup.src)
      if (!valid()) return
      if (ok) {
        delete stage.dataset.buffering
        draw(backup)
        target = backup
      } else clear()
      return
    }
    if (steps.length) {
      let timeout
      const decoded = await Promise.race([
        frames,
        new Promise((resolve) => {
          interrupt = () => resolve(null)
          timeout = setTimeout(() => resolve(null), 2000)
        }),
      ])
      clearTimeout(timeout)
      if (!valid()) return
      interrupt = undefined
      delete stage.dataset.buffering
      if (decoded?.every(Boolean) && !still() && !document.hidden) {
        await new Promise((resolve) => {
          interrupt = resolve
          let index = 0,
            until
          function tick(now) {
            if (!valid() || document.hidden || still()) return resolve()
            if (!until) until = now
            if (now >= until) {
              const step = steps[index++]
              stage.dataset.motion = step.name
              draw(step.pose)
              if (index === steps.length) return resolve()
              until = Math.max(until + step.ms, now + 12)
            }
            raf = requestAnimationFrame(tick)
          }
          raf = requestAnimationFrame(tick)
        })
        if (!valid()) return
        interrupt = undefined
      }
    }
    delete stage.dataset.buffering
    if (current !== next) draw(next, animate && !steps.length && sameZone)
    // Once the count settles, prepare the matching return if the field still has focus.
    if (animate && next.inline && next.zone !== 'front' && !steps.length) {
      const key = frame(next, next.pose - 1).src
      if (!cache.has(key))
        window.setTimeout(() => {
          if (valid() && !still() && !document.hidden) load(key)
        }, 240)
    }
    delete stage.dataset.motion
  }
  function settle() {
    if (target && (motion.matches || document.hidden)) transition(target)
  }
  motion.addEventListener('change', settle)
  document.addEventListener('visibilitychange', settle)
  return {
    update(id, view, bags, inline) {
      if (!id) return clear()
      const next = describe(id, view, bags, inline)
      if (next.src !== target?.src) transition(next)
    },
    destroy() {
      clear()
      motion.removeEventListener('change', settle)
      document.removeEventListener('visibilitychange', settle)
    },
  }
}
