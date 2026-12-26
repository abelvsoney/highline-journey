import { it, expect, describe } from 'vitest'
import {
  blank,
  makeOffer,
  quoteError,
  cars,
  chosen,
  errors,
  fare,
  instant,
  modeFields,
  places,
  sample,
  services,
  types,
} from '../../src/domain'
const r = sample(blank(undefined, cars[0]))
describe('Pacific clock', () => {
  it('rejects both DST exceptions', () => {
    expect(instant('2027-03-14', '02:30')).toBeNaN()
    expect(instant('2027-11-07', '01:30')).toBeNaN()
  })
  it('uses the correct offset', () => {
    expect(instant('2027-07-11', '10:40')).toBe(Date.UTC(2027, 6, 11, 17, 40))
    expect(instant('2027-12-11', '10:40')).toBe(Date.UTC(2027, 11, 11, 18, 40))
  })
  it('rejects invalid days, times, current and past minutes', () => {
    expect(instant('2027-02-29', '13:10')).toBeNaN()
    expect(instant('2027-03-01', '24:00')).toBeNaN()
    expect(errors(r, 0, instant(r.date, r.time)).date).toBeTruthy()
    expect(errors(r, 0, instant(r.date, r.time) + 1).date).toBeTruthy()
  })
  it('orders the return', () => {
    expect(
      errors({ ...r, mode: 'Round trip', backDate: r.date, backTime: r.time }, 0).backDate,
    ).toBeTruthy()
    expect(errors({ ...r, mode: 'Round trip', backDate: r.date, backTime: '11:00' }, 0)).toEqual({})
  })
})
it.each(types)('accepts sample %s', (mode) => {
  const ride = sample({ ...r, ...modeFields(mode) })
  for (let i = 0; i < 4; i++) expect(errors(ride, i)).toEqual({})
  expect(fare(ride)).toBeTruthy()
})
it.each(services)('has a priced sample for $name', (s) =>
  expect(
    fare(
      sample(
        blank(
          s,
          cars.find((c) => c.id === s.car),
        ),
      ),
    ),
  ).toBeTruthy(),
)
it('rejects stale fields and normalizes endpoints', () => {
  expect(
    Object.keys(
      errors(
        {
          ...r,
          flight: 'AS',
          ship: 'ship',
          hours: '1',
          backTime: '13:00',
          to: '  sea-tac   AIRPORT (sea)',
        },
        0,
      ),
    ),
  ).toHaveLength(5)
  expect(errors({ ...r, ...modeFields('Hourly'), hours: '0' }, 0).hours).toBeTruthy()
})
it.each(['', '-1', '1.5', 'NaN', '1e1', '13'])('rejects count %s', (v) => {
  expect(errors({ ...r, people: v }, 0).people).toBeTruthy()
  expect(errors({ ...r, bags: v }, 0).bags).toBeTruthy()
  expect(errors({ ...r, stops: v }, 2).stops).toBeTruthy()
})
it('invalidates seats, gratuity and passenger', () => {
  expect(errors({ ...r, seats: '3', tip: '101' }, 2)).toHaveProperty('seats')
  expect(errors({ ...r, tip: '101' }, 2)).toHaveProperty('tip')
  expect(Object.keys(errors(blank(), 3))).toHaveLength(3)
})
it('rechecks capacity and clears fare', () => {
  expect(chosen({ ...r, bags: '3' })).toBeUndefined()
  expect(fare({ ...r, people: '4' })).toBeNull()
  expect(chosen({ ...r, people: '6', bags: '5', car: 'suv' })?.id).toBe('suv')
  expect(chosen({ ...r, bags: '6', car: 'suv' })).toBeUndefined()
})
it('charges both legs and adds extras once, rounds only cents', () => {
  const p = fare({ ...r, mode: 'Round trip', seats: '2', stops: '1', tip: '15', meet: true })
  expect(p?.total).toBe(32890)
  expect(p?.lines).toHaveLength(8)
  expect(fare({ ...r, tip: '1' })?.total).toBe(10656)
})
it('handles known, reversed and unsupported transfers', () => {
  expect(fare({ ...r, from: places[1], to: places[2] })?.total).toBe(9500)
  expect(fare({ ...r, from: r.to, to: r.from })?.total).toBe(10550)
  expect(fare({ ...r, from: 'Home' })).toBeNull()
})
it.each(cars)('prices $name', (c) => {
  expect(fare(r, c)?.total).toBe(c.base + 3 * c.mile)
  expect(fare({ ...r, mode: 'Hourly', hours: '4', from: 'Home', meet: true }, c)?.total).toBe(
    4 * c.hour + 2500,
  )
})

it('matches the independently calculated sample transfer totals in cents', () => {
  expect(fare({ ...r, meet: true }, cars[0])?.total).toBe(13050)
  expect(cars.map((c) => fare(r, c)?.total)).toEqual([10550, 14850, 21300])
  expect(cars.map((c) => fare({ ...r, meet: true, seats: '1' }, c)?.total)).toEqual([
    14550, 18850, 25300,
  ])
})

describe('Trip details', () => {
  it.each(['Airport', 'Cruise'] as const)(
    'retains %s details and prices both legs before extras',
    (mode) => {
      const ride = sample({ ...r, ...modeFields(mode), withReturn: true, stops: '2' })
      expect(ride.flight || ride.ship).toBeTruthy()
      expect(errors(ride, 0)).toEqual({})
      expect(fare(ride)?.total).toBe(2 * fare({ ...ride, withReturn: false })!.total)
      expect(fare({ ...ride, stops: '2' })?.total).toBe(fare(ride)!.total + 4000)
      expect(errors({ ...ride, backDate: '' }, 0).backDate).toBeTruthy()
    },
  )
  it('counts carry-ons within the bag total and sends oversized luggage to a custom quote', () => {
    expect(errors({ ...r, carry: '3' }, 0).carry).toBeTruthy()
    expect(fare({ ...r, carry: '1', personal: '2' })).toEqual(fare(r))
    expect(fare({ ...r, oversized: 'Golf clubs' })).toBeNull()
  })
})

describe('Simulated offers', () => {
  it('prices known trips like the planner, including round trips and extras', () => {
    const trip = { ...r, mode: 'Round trip' as const, meet: true, tip: '17', seats: '1', stops: '2' }
    expect(makeOffer(trip, false).price).toEqual(fare(trip))
  })
  it('reserves an itemized flat rate for custom addresses until accepted', () => {
    const trip = { ...r, to: 'Tacoma', oversized: 'Golf clubs', stops: '1', tip: '10' }
    expect(fare(trip)).toBeNull()
    const offer = makeOffer(trip, false)
    expect(offer.car.id).toBe('suv')
    expect(offer.flat).toBe(true)
    expect(offer.price.total).toBe(17050)
    expect(offer.price.lines.map((line) => line.cents)).toEqual([13500, 2000, 1550])
  })
  it('adds vans to cover either group or cargo and charges extras once', () => {
    const trip = { ...r, people: '25', bags: '22', meet: true, stops: '1', stopNames: ['Tacoma'] }
    expect(quoteError(trip, true)).toBeFalsy()
    expect(makeOffer(trip, true).vehicles).toBe(3)
    expect(makeOffer(trip, true).price.total).toBe(63000)
    expect(makeOffer({ ...trip, people: '2', bags: '99' }, true).vehicles).toBe(10)
    expect(quoteError({ ...trip, people: '100' }, true)).toBeTruthy()
    expect(quoteError(trip, true, instant(trip.date, trip.time))).toBeTruthy()
  })
  it('allows a multi-city loop but rejects empty or duplicated consecutive cities', () => {
    const trip = { ...r, to: r.from, stopNames: ['Bellevue'], stops: '1' }
    expect(quoteError(trip, true)).toBeFalsy()
    expect(quoteError(trip, false)).toBeTruthy()
    expect(quoteError({ ...trip, stopNames: [''] }, true)).toBeTruthy()
    expect(quoteError({ ...trip, stopNames: [trip.from] }, true)).toBeTruthy()
  })
})
