import { describe, expect, it } from 'vitest'
import { approachFrame } from '../../src/features/journey/scroll'
describe('scroll to camera position', () => {
  it('shows every frame in order on desktop and short landscape screens', () => {
    for (const height of [320, 568, 844, 900, 1080]) {
      const distance = Math.round(0.61 * height)
      const frames = Array.from({ length: distance + 1 }, (_, i) =>
        Math.round(approachFrame(i / distance)),
      )
      const order = Array.from({ length: 45 }, (_, i) => i)
      expect([...new Set(frames)]).toEqual(order)
      expect([...new Set(frames.reverse())]).toEqual(order.reverse())
    }
  })
  it('holds the arrival and closed door at the ends of the approach', () => {
    expect(approachFrame(-1)).toBe(0)
    expect(approachFrame(0.003)).toBe(0)
    expect(approachFrame(0.78)).toBe(44)
    expect(approachFrame(1.1)).toBe(44)
  })
})
