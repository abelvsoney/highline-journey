import { fleet, still } from './welcome.mjs'

// Each atlas contains camera poses rendered in Blender. Pose zero is always
// the parked car. Keeping a cursor lets a focus reversal start on the visible frame.
const pad = (n) => String(n).padStart(2, '0')
// Inline motion uses full, reversible 60 Hz camera tracks. The full-size
// Fleet luggage tour uses its original sequence of individual images.
const end = { front: 0, cargo: 51, door: 61 }
const driveLength = 30
const frameTime = 1000 / 60

export function createPreview(img, base, black, compartment) {
  const stage = img.parentElement
  const cache = new Map()
  // Crop a decoded tile into a stable viewport. No CSS translations or
  // changing image sources while the GPU is presenting a moving frame.
  const surface = document.createElement('canvas')
  surface.width = 512
  surface.height = 288
  surface.hidden = true
  surface.setAttribute('aria-hidden', 'true')
  let ctx
  // Decoded texture memory is shared with the full-screen approach sequence.
  const limit = (navigator.deviceMemory ?? 8) <= 4 ? 4 : 5
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let current,
    target,
    revision = 0,
    raf = 0,
    interrupt,
    fade
  async function decode(src) {
    // Image.decode() can leave WebP decompression until the first canvas draw.
    // Prepare the sheet once, off the animation clock, including its return path.
    if (src.includes('/preview/') && !src.endsWith('-front.webp') && window.createImageBitmap) {
      try {
        const response = await fetch(src)
        if (!response.ok) return null
        return await createImageBitmap(await response.blob())
      } catch {
        // Older engines may support WebP images but not WebP bitmap creation.
      }
    }
    const photo = new Image()
    photo.decoding = 'async'
    photo.src = src
    await photo.decode()
    return photo
  }
  function load(src) {
    let task = cache.get(src)
    if (!task) {
      task = decode(src).catch(() => {
        if (cache.get(src) === task) cache.delete(src)
        return null
      })
    }
    cache.delete(src)
    cache.set(src, task)
    // Keep a short window of the most recently used images.
    if (cache.size > limit) cache.delete(cache.keys().next().value)
    return task
  }
  function describe(id, view, bags, inline) {
    const dir = base + '/preview/hd/' + id + '/'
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
    const pose = !inline && zone === 'cargo' ? 26 : end[zone]
    return { id, zone, view, inside, bags, dir, front, src, alt, inline, pose }
  }
  function frame(shot, pose) {
    if (pose === 0) return describe(shot.id, 'front', 0, shot.inline)
    if (pose === shot.pose) return shot
    const sheet = (file, index, cols, rows) => ({
      ...shot,
      pose,
      src: shot.dir + file + '.webp',
      index,
      cols,
      rows,
    })
    if (shot.zone === 'drive') {
      return pose > 0
        ? sheet('leave', pose - 1, 6, 5)
        : sheet('arrive', driveLength + pose, 6, 5)
    }
    if (shot.zone === 'door')
      return pose <= 36 ? sheet('door', pose - 1, 6, 6) : sheet(shot.inside, pose - 37, 6, 4)
    if (!shot.inline)
      return { ...shot, pose, src: base + '/luggage/' + shot.id + '/cargo-' + pad(pose - 16) + '.webp' }
    if (pose <= 32) return sheet('rear', pose - 1, 8, 4)
    return sheet(shot.bags ? 'packed-' + pad(shot.bags) : 'empty', pose - 33, 6, 3)
  }

  function tile(source, index = 0, cols = 1, rows = 1) {
    const w = (source.naturalWidth ?? source.width) / cols
    const h = (source.naturalHeight ?? source.height) / rows
    ctx.drawImage(source, (index % cols) * w, Math.floor(index / cols) * h, w, h,
      0, 0, surface.width, surface.height)
    if (!surface.isConnected) img.after(surface)
    surface.hidden = false
  }
  function draw(shot, source, blend = false) {
    if (shot.cols) {
      tile(source, shot.index, shot.cols, shot.rows)
    } else {
      if (ctx && blend && current && !current.cols && img.naturalWidth && img !== source && !still()) {
        tile(img)
        fade = surface.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 200, easing: 'ease-in-out', fill: 'forwards',
        })
        fade.onfinish = () => {
          surface.hidden = true
          fade.cancel()
          fade = undefined
        }
      } else surface.hidden = true
      // Install the already-decoded photo in the very same paint as the
      // last tile. Reassigning src here could briefly redisplay the old car.
      if (img !== source) {
        img.replaceWith(source)
        img = source
      }
    }
    stage.hidden = false
    if (img.alt !== shot.alt) img.alt = shot.alt
    if (current?.id !== shot.id) stage.dataset.vehicle = shot.id
    if (current?.pose !== shot.pose) stage.dataset.pose = String(shot.pose)
    current = shot
  }
  function stop() {
    revision++
    cancelAnimationFrame(raf)
    interrupt?.()
    interrupt = undefined
    if (fade) {
      fade.onfinish = null
      fade.cancel()
      fade = undefined
      surface.hidden = true
    }
    delete stage.dataset.motion
    delete stage.dataset.buffering
  }
  function clear() {
    stop()
    current = target = undefined
    surface.hidden = true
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
        steps.push({ pose, name })
      }
    }
    if (next.inline && !still() && !ctx) ctx = surface.getContext('2d', { alpha: false })
    const animate = !still() && !document.hidden && (!next.inline || !!ctx)
    const changeClass = current && current.id !== next.id
    const sameZone = current?.zone === next.zone
    if (animate && !next.inline && next.zone === 'cargo' && !current) run(next, 15, next.pose, 'opening')
    if (animate && next.inline) {
      if (current && !sameZone && (current.zone === 'cargo' || current.zone === 'door')) {
        run(current, current.pose, 0, current.zone === 'door' ? 'stepping-out' : 'closing')
      }
      if (current?.zone === 'drive' || (changeClass && next.zone === 'front')) {
        // If a new request arrives on the driveway, continue from the exact
        // wheel position. An arriving car can roll straight through the shot.
        const start = current.zone === 'drive' ? current.pose : 0
        if (changeClass) {
          run({ ...current, zone: 'drive' }, start, driveLength, 'leaving')
          run({ ...describe(next.id, 'front', 0, true), zone: 'drive' }, -driveLength - 1, 0, 'arriving')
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
        draw(backup, ok)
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
          timeout = setTimeout(() => resolve(null), 3500)
        }),
      ])
      clearTimeout(timeout)
      if (!valid()) return
      interrupt = undefined
      delete stage.dataset.buffering
      if (decoded?.every(Boolean) && !still() && !document.hidden) {
        const images = new Map([...sources].map((url, i) => [url, decoded[i]]))
        const interval = next.inline ? frameTime : 54
        await new Promise((resolve) => {
          interrupt = resolve
          let index = -1, start
          function tick(now) {
            if (!valid() || document.hidden || still()) return resolve()
            start ??= now
            // Match the display clock without stretching the whole animation
            // after a missed refresh. Bound catch-up to two physical poses.
            const due = Math.min(steps.length - 1, Math.round((now - start) / interval))
            if (due > index) {
              index = Math.min(due, index + 2)
              const step = steps[index]
              if (stage.dataset.motion !== step.name) stage.dataset.motion = step.name
              draw(step.pose, images.get(step.pose.src))
              if (index === steps.length - 1) return resolve()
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
    if (current?.src !== next.src || current.pose !== next.pose)
      draw(next, ready, animate && !steps.length && sameZone)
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
    prepare(field, seats) {
      const shot = target
      if (!shot?.inline || shot.zone !== 'front' || still() || document.hidden ||
          /2g|3g/.test(navigator.connection?.effectiveType ?? '')) return
      // Warm only the strips for the control the rider is about to edit.
      if (field === 'people') {
        load(shot.dir + 'leave.webp')
        const neighbour = shot.id === 'sedan' || shot.id === 'van' ? 'suv' : 'van'
        load(describe(neighbour, 'front', 0, true).dir + 'arrive.webp')
      } else {
        const view = field === 'bags' ? 'cargo' : seats > 0 ? 'child' : 'cabin'
        const move = describe(shot.id, view, shot.bags, true)
        if (!move.src) return
        load(frame(move, 1).src)
        load(frame(move, move.pose - 1).src)
      }
    },
    update(id, view, bags, inline) {
      if (!id) return clear()
      const next = describe(id, view, bags, inline)
      if (next.src !== target?.src) transition(next)
      else if (target.zone === 'front') target.bags = bags
    },
    destroy() {
      clear()
      surface.remove()
      motion.removeEventListener('change', settle)
      document.removeEventListener('visibilitychange', settle)
    },
  }
}
