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

export const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()
export function mileage(from: string, to: string) {
  const [i, j] = [from, to]
    .map((s) => places.findIndex((p) => norm(p) === norm(s)))
    .sort((a, b) => a - b)
  return distances[i]?.[j]
}
