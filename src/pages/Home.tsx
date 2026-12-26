import { startTransition, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Journey from '../features/journey/Journey'
import Fleet from '../features/fleet/Fleet'
import Booking from '../features/booking/Booking'
import { Services } from './Services'
import { Popular } from '../features/routes/RouteFares'
import { Experience, Reviews, FAQ } from '../features/home/TravelSections'
import { Help } from '../components/ContactLinks'

export default function Home() {
  const { hash } = useLocation()
  const [ready, setReady] = useState(() =>
    Boolean(hash) || !document.documentElement.hasAttribute('data-mobile-start'),
  )
  useEffect(() => {
    if (ready) return
    // Give the hero a paint before mounting the form and secondary sections.
    // Direct links need their scroll targets in the very first commit.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => startTransition(() => setReady(true)))
    })
    return () => cancelAnimationFrame(frame)
  }, [ready])
  return (
    <>
      <Journey />
      {(ready || hash) && <HomeSections />}
    </>
  )
}

function HomeSections() {
  return (
    <>
      <div id="ride" tabIndex={-1}>
        <Booking embedded />
      </div>
      <Services home />
      <Popular />
      <Fleet home />
      <Experience />
      <Reviews />
      <FAQ />
      <Help />
    </>
  )
}
