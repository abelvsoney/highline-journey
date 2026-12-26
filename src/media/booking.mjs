// Small progressive enhancements. Host controls, facts, prices and validation
// remain authoritative. This module has no access to payment fields or storage.
import { createPreview } from './preview.mjs'
import { fleet, still } from './welcome.mjs'
const current = new WeakMap()
export function lightAt(pacificHour) {
  if (!Number.isInteger(pacificHour) || pacificHour < 0 || pacificHour > 23) return 'dusk'
  return pacificHour < 6 || pacificHour >= 20
    ? 'night'
    : pacificHour < 9
      ? 'dawn'
      : pacificHour < 17
        ? 'day'
        : 'dusk'
}
export function progress({ pickup, destination, hourly, step }) {
  if (!String(pickup ?? '').trim()) return 0
  if (!hourly && !String(destination ?? '').trim()) return 0.14
  return [0, 0.32, 0.43, 0.55, 0.64, 0.76, 0.88, 1][Number(step)] ?? 0.32
}
export function drawRoute({ outbound, inbound }, data) {
  const amount = progress(data)
  for (const line of [outbound, inbound]) {
    if (!line) continue
    line.setAttribute('pathLength', '1')
    line.style.strokeDasharray = '1'
    line.style.strokeDashoffset = String(1 - amount)
    line.style.visibility = line === inbound && !data.roundTrip ? 'hidden' : 'visible'
    line.classList.add('hw-route')
  }
}
async function swap(img, src, alt, fallback) {
  const token = Symbol()
  current.set(img, token)
  img.parentElement?.querySelectorAll('.hw-previous').forEach((el) => {
    el.getAnimations().forEach((a) => a.cancel())
    el.remove()
  })
  const live = () => img.isConnected && current.get(img) === token
  const next = new Image()
  next.src = src
  try {
    await next.decode()
  } catch {
    if (!live()) return false
    if (fallback) return swap(img, fallback, alt)
    // Retain the last decoded scene and keep its accessible name truthful.
    return false
  }
  if (!live()) return false
  const show = () => {
    if (live()) {
      img.src = src
      img.alt = alt
    }
  }
  if (next.src === img.src || still() || !img.animate) {
    show()
    return true
  }

  const previous = img.cloneNode(false)
  previous.className = 'hw-previous'
  previous.alt = ''
  img.after(previous)
  show()
  const fade = previous.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 460,
    easing: 'ease-in-out',
  })
  fade.onfinish = fade.oncancel = () => previous.remove()
  return true
}
const serviceKeys = ['airport', 'corporate', 'cruise', 'hourly', 'wedding', 'group']
export function scenery(img, service, alt, black = '/highline/black') {
  if (!serviceKeys.includes(service)) throw RangeError('Unknown service')
  return swap(
    img,
    black + (service === 'group' ? '/fleet/van-front.webp' : '/services/' + service + '.webp'),
    alt,
    service === 'group' ? black + '/../welcome/van-start.webp' : black + '/lounge.webp',
  )
}
// Validate the requested count before resolving a still or motion strip.
const countMax = { sedan: 2, suv: 5, van: 10 }
const two = (n) => String(n).padStart(2, '0')
export function compartment(base, id, bags) {
  if (!Object.hasOwn(fleet, id) || !Number.isInteger(bags) || bags < 0 || bags > countMax[id])
    return null
  return base + '/luggage/' + id + '/' + (bags ? 'bags-' + two(bags) : 'cargo-10') + '.webp'
}
// Each inline field owns its image and cancels obsolete frames on edit.
// Only call with the host's validated PT hour. Never infer it from browser time.
export function extras(root, { base = '/highline/welcome', black = '/highline/black' } = {}) {
  root.classList.add('hw-extras')
  root.innerHTML = `
  <div class="hw-look"><img alt=""><div class="hw-light"></div></div>
  <p class="hw-caption"></p>
`
  const get = (q) => root.querySelector(q),
    img = get('.hw-look img')
  const caption = get('.hw-caption')

  const preview = createPreview(img, base, black, compartment)
  let disposed = false
  const field = root.closest('.quantityField')
  const control = field?.querySelector('.quantityControl')
  const people = field?.closest('.capacityFields')?.querySelector('.numericField')
  const preparePeople = () => preview.prepare('people')
  const prepareField = () =>
    preview.prepare(field.dataset.kind, Number(control.querySelector('input')?.value))
  // Touchscreens have no hover. Prepare just the visible field after scrolling settles.
  let prepareTimer
  const nearField = field && 'IntersectionObserver' in window && matchMedia('(pointer: coarse)').matches
    ? new IntersectionObserver(([entry]) => {
        clearTimeout(prepareTimer)
        if (entry.isIntersecting) prepareTimer = setTimeout(prepareField, 350)
      })
    : null
  if (nearField) nearField.observe(field)
  control?.addEventListener('pointerenter', prepareField)
  people?.addEventListener('pointerenter', preparePeople)
  people?.addEventListener('focusin', preparePeople)
  return {
    update(data) {
      if (disposed) return
      const id = Object.hasOwn(fleet, data.vehicle) ? data.vehicle : null
      const bags = Math.max(0, Math.floor(Number(data.bags) || 0)),
        seats = Math.max(0, Math.floor(Number(data.childSeats) || 0))
      const atBags = data.focus === 'luggage',
        atSeats = data.focus === 'child' && seats > 0
      const capacity = Number(data.bagLimit) || countMax[id] || 0
      let view = 'front'
      if (atBags && bags <= capacity && compartment(base, id, bags)) view = 'cargo'
      else if (data.focus === 'child') view = atSeats ? 'child' : 'cabin'
      root.dataset.light = lightAt(data.pacificHour)
      preview.update(id, view, bags, data.inline)
      if (!id) {
        caption.textContent = 'Choose a vehicle to preview your journey.'
        return
      }
      caption.hidden = data.inline
      caption.textContent = atBags
        ? fleet[id] +
          ' · ' +
          bags +
          (capacity ? ' of ' + capacity : '') +
          (capacity || bags !== 1 ? ' bags' : ' bag') +
          (capacity && bags > capacity ? ' · Choose a larger vehicle' : '')
        : atSeats
          ? fleet[id] + ' · ' + seats + ' child seat' + (seats === 1 ? '' : 's') + ' requested'
          : fleet[id]
    },
    destroy() {
      disposed = true
      nearField?.disconnect()
      clearTimeout(prepareTimer)
      control?.removeEventListener('pointerenter', prepareField)
      people?.removeEventListener('pointerenter', preparePeople)
      people?.removeEventListener('focusin', preparePeople)
      preview.destroy()
      root.replaceChildren()
      root.classList.remove('hw-extras')
      delete root.dataset.light
    },
  }
}
