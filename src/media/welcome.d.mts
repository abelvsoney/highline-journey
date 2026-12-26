import type { Car } from '../domain'
type Vehicle = Car['id']
export type Playback = { finished: Promise<string>; close(): void; destroy(): void }
type Options = {
  base?: string
  target?: HTMLElement | (() => HTMLElement | null)
  from?: number
  poster?: string
  onHome?: () => void
  onFinish?: (reason: string) => void
}
type Confirmation = {
  demoConfirmed: true
  reference: string
  vehicle: Vehicle
  firstName: string
  pickup: string
  destination: string
  pickupLabel: string
  hourly: boolean
  roundTrip: boolean
}
export function still(): boolean
export function firstName(value: string): string
export function welcome(trip: Confirmation, options: Options): Playback
export function leaveCabin(vehicle: Vehicle, options: Options): Playback
export function stepInside(vehicle: Vehicle, options: Options): Playback
export function playBuffered(video: HTMLVideoElement, minimumMs: number, ahead: number, failed: () => void): () => void
