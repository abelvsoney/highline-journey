import { cars, services } from '../domain'
export const base = import.meta.env.BASE_URL + 'highline/black'
export function fleetURL(root: string, id: string) {
  if (!cars.some((c) => c.id === id)) throw RangeError('Unknown vehicle')
  return root + '/fleet/' + id + '-front.webp'
}
export function serviceURL(root: string, key: string) {
  if (!services.some((s) => s.id === key)) throw RangeError('Unknown service')
  return key === 'group' ? fleetURL(root, 'van') : root + '/services/' + key + '.webp'
}
export const views = ['comfort', 'privacy', 'amenities', 'leather', 'luggage'] as const
export type View = (typeof views)[number]
export function cabinURL(root: string, key: View, car = 'sedan') {
  return key === 'luggage' ? fleetURL(root, car) : root + '/cabin/' + key + '.webp'
}
export function frameURL(root: string, index: number) {
  if (!Number.isInteger(index) || index < 0 || index > 120) throw RangeError('Unknown frame')
  return (
    root +
    '/' +
    (index === 0 ? 'arrival' : index === 120 ? 'lounge' : 'sequence/' + String(index).padStart(4, '0')) +
    '.webp'
  )
}
const revisions = new WeakMap<HTMLImageElement, symbol>()
export async function reveal(img: HTMLImageElement, src: string, alt: string) {
  const key = Symbol()
  revisions.set(img, key)
  if (img.getAttribute('src') === src && img.naturalWidth) {
    img.alt = alt
    return true
  }
  const next = new Image()
  next.src = src
  try {
    await next.decode()
  } catch {
    return false
  }
  if (revisions.get(img) !== key || !img.isConnected) return false
  img.src = src
  img.alt = alt
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
    img.getAnimations().forEach((a) => a.cancel())
    img.animate?.(
      [
        { filter: 'brightness(.78)' },
        { filter: 'brightness(1.09)', offset: 0.56 },
        { filter: 'brightness(1)' },
      ],
      { duration: 390, easing: 'ease-out' },
    )
  }
  return true
}
export const media = import.meta.env.BASE_URL + 'highline/welcome'
