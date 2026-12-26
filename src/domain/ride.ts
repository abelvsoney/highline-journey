import { cars, places, services, types, norm, type Mode, type Service, type Car } from './catalog'
import { localDate, instant } from './clock'

export interface Ride {
  mode: Mode
  service: string
  from: string
  to: string
  date: string
  time: string
  backDate: string
  backTime: string
  hours: string
  flight: string
  ship: string
  people: string
  bags: string
  carry: string
  personal: string
  oversized: string
  oversizeCount: string
  dimensions: string
  stopNames: string[]
  withReturn: boolean
  car: string
  meet: boolean
  seats: string
  stops: string
  tip: string
  name: string
  email: string
  phone: string
  notes: string
}
export const blank = (service?: Service, car?: Car): Ride => ({
  mode: service?.mode ?? 'One-way',
  service: service?.id ?? '',
  from: service ? places[service.from] : '',
  to: service ? places[service.to] : '',
  date: '',
  time: '',
  backDate: '',
  backTime: '',
  hours: service?.mode === 'Hourly' ? '3' : '',
  flight: '',
  ship: '',
  people: '1',
  bags: '0',
  carry: '0',
  personal: '0',
  oversized: '',
  oversizeCount: '1',
  dimensions: '',
  stopNames: [],
  withReturn: false,
  car: car?.id ?? '',
  meet: false,
  seats: '0',
  stops: '0',
  tip: '0',
  name: '',
  email: '',
  phone: '',
  notes: '',
})
export const roundTrip = (r: Ride) =>
  r.mode === 'Round trip' || (r.withReturn && (r.mode === 'Airport' || r.mode === 'Cruise'))
export const modeFields = (mode: Mode) => ({
  withReturn: false,
  mode,
  flight: '',
  ship: '',
  hours: mode === 'Hourly' ? '3' : '',
  backDate: '',
  backTime: '',
})
export const samplePassenger = {
  name: 'Alex Morgan',
  email: 'alex@example.com',
  phone: '206-555-0142',
}
export function sample(r: Ride): Ride {
  const service = services.find((s) => s.id === r.service)
  return {
    ...r,
    ...samplePassenger,
    from: places[service?.from ?? 0],
    to: places[service?.to ?? (r.mode === 'Cruise' ? 2 : 1)],
    date: localDate(2),
    time: '10:30',
    people: '2',
    bags: '2',
    carry: '0',
    personal: '0',
    oversized: '',
    oversizeCount: '1',
    dimensions: '',
    stops: '0',
    stopNames: [],
    ...modeFields(r.mode),
    ...(roundTrip(r)
      ? { backDate: localDate(4), backTime: '16:00', withReturn: r.withReturn }
      : {}),
    ...(r.mode === 'Airport'
      ? { flight: 'AS 123' }
      : r.mode === 'Cruise'
        ? { ship: 'Pacific Voyager' }
        : {}),
  }
}
export const fits = (r: Ride, c: Car) => Number(r.people) <= c.people && Number(r.bags) <= c.bags
export const chosen = (r: Ride) => cars.find((c) => c.id === r.car && fits(r, c))
export const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
export const validPhone = (v: string) =>
  /^\+?[\d ().-]+$/.test(v.trim()) && /^\d{7,15}$/.test(v.replace(/\D/g, ''))
export const count = (n: string, min: number, max: number) =>
  /^(0|[1-9]\d*)$/.test(n) && +n >= min && +n <= max
export function errors(r: Ride, step: number, now = Date.now()) {
  const e: Partial<Record<keyof Ride, string>> = {}
  if (step === 0) {
    if (!types.includes(r.mode)) e.mode = 'Choose a journey type.'
    if (norm(r.from).length < 2) e.from = 'Enter a pickup location.'
    if (norm(r.to).length < 2) e.to = 'Enter a destination.'
    else if (norm(r.from) === norm(r.to)) e.to = 'Choose a different destination.'
    const t = instant(r.date, r.time)
    if (!r.date) e.date = 'Choose a pickup date.'
    else if (!r.time) e.time = 'Choose a pickup time.'
    else if (!Number.isFinite(t))
      e.date =
        'Choose a valid Pacific date and time. Avoid skipped or repeated daylight saving hours.'
    else if (t <= now) e.date = 'Choose a future pickup in Pacific Time.'
    if (roundTrip(r)) {
      if (!r.backDate) e.backDate = 'Choose a return date.'
      else if (!r.backTime) e.backTime = 'Choose a return time.'
      else if (Number.isFinite(t) && !(instant(r.backDate, r.backTime) > t))
        e.backDate = 'Choose a valid Pacific return after pickup.'
    } else if (r.backDate || r.backTime) e.backDate = 'Remove the unused return.'
    if (r.mode === 'Hourly' ? !count(r.hours, 1, 24) : r.hours !== '')
      e.hours = 'Use 1–24 whole hours for hourly rides only.'
    if (r.mode !== 'Airport' && r.flight) e.flight = 'Flight details apply to airport rides only.'
    if (r.mode !== 'Cruise' && r.ship) e.ship = 'Ship details apply to cruise rides only.'
    if (!count(r.people, 1, 12)) e.people = 'Enter 1–12 passengers.'
    if (!count(r.carry, 0, +r.bags)) e.carry = 'Carry-ons cannot exceed your bag count.'
    if (!count(r.personal, 0, 24)) e.personal = 'Enter up to 24 personal items.'
    if (!count(r.bags, 0, 10)) e.bags = 'Enter 0–10 bags.'
  }
  if (step === 1 && !chosen(r)) e.car = 'Choose a vehicle with enough seats and luggage space.'
  if (step === 2) {
    if (!count(r.seats, 0, +r.people)) e.seats = 'Choose up to one seat per passenger.'
    if (!count(r.stops, 0, 10)) e.stops = 'Choose 0–10 stops.'
    if (!count(r.tip, 0, 100)) e.tip = 'Use a whole percentage from 0 to 100.'
  }
  if (step === 3) {
    if (r.name.trim().length < 2) e.name = 'Enter your name.'
    if (!validEmail(r.email)) e.email = 'Enter a valid email address.'
    if (!validPhone(r.phone)) e.phone = 'Enter a phone number with 7–15 digits.'
  }
  return e
}
export function luggageDetails(r: Ride) {
  return [
    +r.carry ? quantity(r.carry, 'carry-on') + ' included' : '',
    +r.personal ? quantity(r.personal, 'personal item') : '',
    r.oversized
      ? r.oversized +
        ' × ' +
        r.oversizeCount +
        (r.dimensions.trim() ? ' · ' + r.dimensions.trim() : '')
      : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
export function quantity(value: string, noun: string) {
  return (value || '0') + ' ' + noun + (Number(value) === 1 ? '' : 's')
}

export function demoReference() {
  return (
    'HL-' +
    crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0').toUpperCase()
  )
}

// Quote requests can exceed a single vehicle's capacity and can return to the
// origin via a different city. Keep the standard planner's limits unchanged.
export function quoteError(r: Ride, multi: boolean, now = Date.now()) {
  const issues = errors(r, 0, now)
  const route = [r.from, ...r.stopNames, r.to].map(norm)
  return (
    issues.from ||
    (multi && (!r.stopNames.length || route.some((v, i) => v.length < 2 || v === route[i + 1]))
      ? 'Enter each city in order. Consecutive locations must be different.'
      : '') ||
    (!multi && issues.to) ||
    issues.date ||
    issues.time ||
    issues.backDate ||
    issues.backTime ||
    issues.hours ||
    (!count(r.people, 1, 99) ? 'Choose 1 to 99 passengers.' : '') ||
    (!count(r.bags, 0, 99) ? 'Choose 0 to 99 bags.' : '') ||
    issues.carry ||
    issues.personal ||
    Object.values(errors(r, 2))[0] ||
    Object.values(errors(r, 3))[0]
  )
}
