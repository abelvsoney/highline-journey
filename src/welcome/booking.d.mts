import type { Car } from '../domain'
export type Focus = 'luggage' | 'child' | 'front'
type Route = { pickup: string; destination: string; step: number; hourly: boolean; roundTrip: boolean }
export function lightAt(hour?: number): string
export function progress(data: Route): number
export function drawRoute(
  paths: { outbound: SVGPathElement | null; inbound: SVGPathElement | null },
  data: Route,
): void
export function scenery(img: HTMLImageElement, key: string, alt: string, base: string): Promise<boolean>
export function extras(
  root: HTMLElement,
  paths: { base: string; black: string },
): {
  update(data: {
    inline: boolean
    vehicle: Car['id']
    focus: Focus
    bags: number
    bagLimit: number
    childSeats: number
    pacificHour?: number
  }): void
  destroy(): void
}
