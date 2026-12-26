import { useEffect, useRef, useState } from 'react'
import type { Car } from '../../domain'
import { playBuffered, still } from '../../media/welcome.mjs'
import { base, fleetURL, media } from '../../media/assets'

const drive = base + '/drive/'
const photo = (car: Car) => drive + car.id + '-front.webp'

export default function FleetDrive({ car, previous }: { car: Car; previous?: Car }) {
  const [parked, setParked] = useState(previous ?? car)
  const [movingTo, setMovingTo] = useState<Car>()
  const stillImage = useRef<HTMLImageElement>(null)
  const film = useRef<HTMLVideoElement>(null)
  // A switch during loading replaces the request. Once the wheels are turning,
  // finish that move, then go directly to the most recent selection.
  const next = movingTo ?? car
  const shown = movingTo ?? parked
  const changing = next.id !== parked.id

  useEffect(() => {
    const video = film.current
    if (!video) return
    const rect = video.getBoundingClientRect()
    let disposed = false
    let timer: number
    let dissolve: Animation | undefined
    const settle = () => {
      if (disposed) return
      disposed = true
      clearTimeout(timer)
      setParked(next)
      setMovingTo(undefined)
    }
    // Booking also changes the shared car. Never fetch a movie below the fold.
    if (still() || document.hidden || rect.bottom <= 0 || rect.top >= innerHeight || !rect.width) {
      settle()
      return
    }
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const stopIfNeeded = () => {
      if (document.hidden || still()) settle()
    }
    // Swap the actual image underneath the opaque film while the car is
    // driving. Keep the last video frame until that same DOM image is ready.
    const finish = async () => {
      const img = stillImage.current
      if (!img || disposed) return
      clearTimeout(timer)
      timer = window.setTimeout(settle, 2000)
      try {
        await img.decode()
      } catch {
        // A missing poster can switch to a fallback during decode.
        if (!disposed) settle()
        return
      }
      if (disposed || still()) return settle()
      dissolve = video.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 150,
        easing: 'ease-in-out',
        fill: 'forwards',
      })
      dissolve.onfinish = settle
    }
    const playing = () => {
      if (disposed) return
      clearTimeout(timer)
      video.style.opacity = '1'
      setMovingTo(next)
      let previousTime = video.currentTime
      const check = () => {
        if (disposed) return
        if (video.currentTime <= previousTime) return settle()
        previousTime = video.currentTime
        timer = window.setTimeout(check, 3200)
      }
      timer = window.setTimeout(check, 3200)
    }
    const poster = new Image()
    poster.src = photo(next)
    // Decode the matching high-resolution still while the film plays.
    void poster.decode().catch(() => {})
    video.addEventListener('playing', playing, { once: true })
    video.addEventListener('ended', finish)
    video.addEventListener('error', settle)
    motion.addEventListener('change', stopIfNeeded)
    document.addEventListener('visibilitychange', stopIfNeeded)
    timer = window.setTimeout(settle, 4800)
    video.preload = 'auto'
    video.src = drive + parked.id + '-to-' + next.id + '.mp4'
    const stopBuffer = playBuffered(video, 0, 0.85, settle)
    return () => {
      disposed = true
      clearTimeout(timer)
      dissolve?.cancel()
      stopBuffer()
      motion.removeEventListener('change', stopIfNeeded)
      document.removeEventListener('visibilitychange', stopIfNeeded)
      video.removeEventListener('playing', playing)
      video.removeEventListener('ended', finish)
      video.removeEventListener('error', settle)
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [parked, next])

  useEffect(() => {
    if (film.current && movingTo) film.current.playbackRate = movingTo === car ? 1 : 1.6
  }, [car, movingTo])

  return (
    <div className="fleetDrive">
      <img
        ref={stillImage}
        loading={changing ? 'eager' : 'lazy'}
        src={photo(shown)}
        alt={shown.name}
        onError={(event) => {
          const img = event.currentTarget
          if (img.src.endsWith(photo(shown))) img.src = fleetURL(base, shown.id)
          else if (img.src.endsWith(fleetURL(base, shown.id)))
            img.src = media + '/' + shown.id + '-start.webp'
        }}
      />
      {changing && (
        <video
          key={parked.id + next.id}
          ref={film}
          muted
          playsInline
          disablePictureInPicture
          aria-hidden="true"
        />
      )}
    </div>
  )
}
