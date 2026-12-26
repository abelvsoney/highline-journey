export const types = ['One-way', 'Airport', 'Hourly', 'Cruise', 'Round trip'] as const
export type Mode = (typeof types)[number]
export const cars = [
  {
    id: 'sedan',
    name: 'Executive Sedan',
    people: 3,
    bags: 2,
    base: 9500,
    mile: 350,
    hour: 11000,
    copy: 'A quiet ride for solo travelers and couples heading to the airport or a meeting.',
  },
  {
    id: 'suv',
    name: 'Luxury SUV',
    people: 6,
    bags: 5,
    base: 13500,
    mile: 450,
    hour: 14500,
    copy: 'Extra room for families, small teams and luggage on longer trips.',
  },
  {
    id: 'van',
    name: 'Private Van',
    people: 12,
    bags: 10,
    base: 19500,
    mile: 600,
    hour: 19500,
    copy: 'Travel together to the cruise pier, a wedding or a team event.',
  },
] as const
export type Car = (typeof cars)[number]
export const places = [
  'Sea-Tac Airport (SEA)',
  'Downtown Seattle',
  'Pier 66',
  'Pier 91',
  'Bellevue',
  'Seattle Center',
]
// Fixed examples for the demo. The lower triangle mirrors these transfers.
const distances = [
  [0, 18, 17, 20, 19, 19],
  [0, 0, 2, 4, 11, 2],
  [0, 0, 0, 3, 12, 2],
  [0, 0, 0, 0, 15, 3],
  [0, 0, 0, 0, 0, 13],
]
export type Service = {
  id: string
  name: string
  mode: Mode
  copy: string
  detail: string
  from: number
  to: number
  car: Car['id']
}
export const services: Service[] = [
  {
    id: 'airport',
    name: 'Airport transfers',
    mode: 'Airport',
    copy: 'A private ride between Sea-Tac and your home, hotel or office.',
    detail:
      'Use Seattle time for your pickup. For arrivals, you can add your flight number and request a meet and greet.',
    from: 0,
    to: 1,
    car: 'sedan',
  },
  {
    id: 'corporate',
    name: 'Corporate travel',
    mode: 'One-way',
    copy: 'A quiet space to prepare for your next meeting.',
    detail:
      'Choose a single ride between offices or reserve a chauffeur by the hour for a full day of meetings.',
    from: 1,
    to: 4,
    car: 'sedan',
  },
  {
    id: 'cruise',
    name: 'Cruise transfers',
    mode: 'Cruise',
    copy: 'Travel from Sea-Tac or your hotel to Pier 66 or Pier 91.',
    detail:
      'Check your cruise documents for the right pier. Add your ship’s name and count the bags for everyone traveling with you.',
    from: 0,
    to: 2,
    car: 'suv',
  },
  {
    id: 'hourly',
    name: 'Hourly chauffeur',
    mode: 'Hourly',
    copy: 'A chauffeur for the afternoon, from your first stop to your last.',
    detail:
      'Enter your pickup location, final destination and the number of hours you need. Extra stops are priced separately.',
    from: 1,
    to: 5,
    car: 'sedan',
  },
  {
    id: 'wedding',
    name: 'Weddings',
    mode: 'Hourly',
    copy: 'A private moment together between the ceremony and the celebration.',
    detail:
      'Allow time for photos on the way to your reception. For guests traveling together, consider a private van.',
    from: 5,
    to: 1,
    car: 'sedan',
  },
  {
    id: 'group',
    name: 'Private groups',
    mode: 'Round trip',
    copy: 'Arrive together for a concert, a celebration or a day in the city.',
    detail: 'Set your pickup and return times, then compare vehicles by passenger and luggage capacity.',
    from: 4,
    to: 5,
    car: 'van',
  },
]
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
const pacific = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
function wallClock(timestamp: number) {
  const parts = Object.fromEntries(
    pacific.formatToParts(timestamp).map((part) => [part.type, part.value]),
  )
  return [parts.year, parts.month, parts.day].join('-') + ' ' + parts.hour + ':' + parts.minute
}
export const localDate = (days = 0) => wallClock(Date.now() + days * 86400000).slice(0, 10)
export function instant(day: string, time: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN
  // Round-trip both Pacific offsets. Reject missing and ambiguous local minutes.
  const matches = ['-07:00', '-08:00']
    .map((offset) => Date.parse(day + 'T' + time + offset))
    .filter((n) => Number.isFinite(n) && wallClock(n) === day + ' ' + time)
  return matches.length === 1 ? matches[0] : NaN
}
export const samplePassenger = { name: 'Alex Morgan', email: 'alex@example.com', phone: '206-555-0142' }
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
    ...(roundTrip(r) ? { backDate: localDate(4), backTime: '16:00', withReturn: r.withReturn } : {}),
    ...(r.mode === 'Airport'
      ? { flight: 'AS 123' }
      : r.mode === 'Cruise'
        ? { ship: 'Demo Voyager' }
        : {}),
  }
}
const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()
export const fits = (r: Ride, c: Car) => Number(r.people) <= c.people && Number(r.bags) <= c.bags
export const chosen = (r: Ride) => cars.find((c) => c.id === r.car && fits(r, c))
export const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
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
      e.date = 'Choose a valid Pacific date and time. Avoid skipped or repeated daylight saving hours.'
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
    if (!/^\+?[\d ().-]+$/.test(r.phone.trim()) || !/^\d{7,15}$/.test(r.phone.replace(/\D/g, '')))
      e.phone = 'Enter a phone number with 7–15 digits.'
  }
  return e
}
export const usd = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n / 100)
export const meetGreetCents = 2500
export function mileage(from: string, to: string) {
  const [i, j] = [from, to]
    .map((s) => places.findIndex((p) => norm(p) === norm(s)))
    .sort((a, b) => a - b)
  return distances[i]?.[j]
}
export function luggageDetails(r: Ride) {
  return [
    +r.carry ? quantity(r.carry, 'carry-on') + ' included' : '',
    +r.personal ? quantity(r.personal, 'personal item') : '',
    r.oversized
      ? r.oversized + ' × ' + r.oversizeCount + (r.dimensions.trim() ? ' · ' + r.dimensions.trim() : '')
      : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
export function fare(r: Ride, car = chosen(r)) {
  if (
    r.oversized ||
    !car ||
    !fits(r, car) ||
    !count(r.people, 1, 12) ||
    !count(r.bags, 0, 10) ||
    Object.keys(errors(r, 2)).length
  )
    return null
  const miles = mileage(r.from, r.to)
  if (r.mode === 'Hourly' ? !count(r.hours, 1, 24) : !miles) return null
  return priceRide(r, car, 1, miles)
}

function priceRide(r: Ride, car: Car, vehicles: number, miles?: number) {
  const lines: { label: string; cents: number }[] = []
  const add = (label: string, cents: number) => lines.push({ label, cents })
  const transport = (label: string, cents: number) =>
    add(label + (vehicles > 1 ? ' × ' + vehicles : ''), cents * vehicles)
  if (r.mode === 'Hourly') {
    transport(r.hours + ' hours × ' + usd(car.hour), +r.hours * car.hour)
  } else {
    for (const leg of roundTrip(r) ? ['Outbound', 'Return'] : ['Transfer']) {
      transport(leg + (miles ? ' · ' + miles + ' mi' : ' · Flat rate'), car.base)
      if (miles && miles > 15)
        transport('Extra ' + (miles - 15) + ' mi × ' + usd(car.mile), (miles - 15) * car.mile)
    }
  }
  if (r.meet) add('Meet & greet', meetGreetCents)
  if (+r.seats) add('Child seats × ' + r.seats, +r.seats * 1500)
  if (+r.stops) add('Extra stops × ' + r.stops, +r.stops * 2000)
  const sum = () => lines.reduce((a, b) => a + b.cents, 0)
  if (+r.tip) add('Gratuity · ' + r.tip + '%', Math.round((sum() * +r.tip) / 100))
  return { lines, total: sum() }
}

export function quantity(value: string, noun: string) {
  return (value || '0') + ' ' + noun + (Number(value) === 1 ? '' : 's')
}

export function demoReference() {
  return (
    'DEMO-' + crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0').toUpperCase()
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

export function makeOffer(ride: Ride, multi: boolean) {
  // These are illustrative packing allowances, never a real cargo-fit assessment.
  const spaces = +ride.bags + (ride.oversized ? 2 * +ride.oversizeCount : 0)
  const fitsParty = (c: Car) => c.people >= +ride.people && c.bags >= spaces
  const car = cars.find((c) => c.id === ride.car && fitsParty(c)) ?? cars.find(fitsParty) ?? cars[2]
  const vehicles = Math.max(Math.ceil(+ride.people / car.people), Math.ceil(spaces / car.bags))
  const miles = multi ? undefined : mileage(ride.from, ride.to)
  return {
    ride,
    multi,
    via: ride.stopNames.map((v, i) => v.trim() || 'Stop ' + (i + 1)).join(' → '),
    car,
    vehicles,
    vehicleLabel: vehicles > 1 ? vehicles + ' × ' + car.name : car.name,
    flat: ride.mode !== 'Hourly' && !miles,
    price: priceRide(ride, car, vehicles, miles),
  }
}
export type QuoteOffer = ReturnType<typeof makeOffer>
