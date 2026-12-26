import { cars, mileage, type Car } from './catalog'
import { chosen, count, errors, fits, roundTrip, type Ride } from './ride'

export const usd = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n / 100)
export const meetGreetCents = 2500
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
