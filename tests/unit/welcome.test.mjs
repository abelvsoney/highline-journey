import { describe, expect, it } from 'vitest'
import { compartment, lightAt, progress, drawRoute } from '../../src/media/booking.mjs'
import { welcome, describe as describeTrip, firstName } from '../../src/media/welcome.mjs'
import { cars } from '../../src/domain'
import { existsSync } from 'node:fs'

describe('Welcome supplement', () => {
  it.each(cars)('covers every valid bag count for $id', ({ id, bags }) => {
    const root = 'public/highline/welcome'
    for (let n = 0; n <= bags; n++) expect(existsSync(compartment(root, id, n))).toBe(true)
    for (const n of [-1, 0.5, bags + 1, NaN]) expect(compartment(root, id, n)).toBeNull()
    for (const suffix of ['.mp4', '-exit.mp4', '-start.webp', '-cabin.webp', '-child.webp'])
      expect(existsSync(root + '/' + id + suffix)).toBe(true)
  })
  it('uses validated Pacific hours', () => {
    expect([0, 6, 9, 17, 20, 23, 24, -1, NaN].map(lightAt)).toEqual([
      'night',
      'dawn',
      'day',
      'dusk',
      'night',
      'night',
      'dusk',
      'dusk',
      'dusk',
    ])
  })
  it('draws only the legs requested and reaches the pass at step seven', () => {
    const path = () => ({ style: {}, classList: { add() {} }, setAttribute() {} })
    const lines = { outbound: path(), inbound: path() }
    const data = { pickup: '', destination: '', step: 1 }
    expect(progress(data)).toBe(0)
    data.pickup = 'SEA'
    expect(progress(data)).toBe(0.14)
    expect(progress({ ...data, hourly: true })).toBe(0.32)
    data.destination = 'Downtown'
    drawRoute(lines, data)
    expect(lines.inbound.style.visibility).toBe('hidden')
    drawRoute(lines, { ...data, step: 7, roundTrip: true })
    expect(lines.inbound.style.visibility).toBe('visible')
    for (const line of Object.values(lines)) expect(line.style.strokeDashoffset).toBe('0')
  })
  it('only accepts a confirmed reference once and never guesses the vehicle', async () => {
    const trip = { vehicle: 'van', reference: 'DEMO-TEST' }
    expect(await welcome(trip).finished).toBe('ineligible')
    trip.demoConfirmed = true
    expect(await welcome({ ...trip, vehicle: 'coupe' }).finished).toBe('ineligible')
    expect(await welcome(trip).finished).toBe('still')
    expect(await welcome(trip).finished).toBe('duplicate')
  })
  it('uses only a short first name and supports an hourly itinerary', () => {
    expect(firstName('  Álex Example ')).toBe('Álex')
    expect(firstName('a'.repeat(27))).toBe('')
    expect(describeTrip({ vehicle: 'suv', hourly: true }).destination).toBe('As directed')
  })
})
