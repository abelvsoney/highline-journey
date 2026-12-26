import { ArrivalTrace } from './Arrival'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown } from 'lucide-react'
import { useRide } from '../../state/RideStore'
import { mountApproach, type Scene } from './scroll'
import { base, frameURL } from '../../media/assets'
import './journey.css'
import './approach.css'

export default function Journey() {
  const { step } = useRide()
  const track = useRef<HTMLElement>(null)
  const [scene, change] = useState<Scene>('arrival')
  useLayoutEffect(() => {
    const section = track.current!
    try {
      return mountApproach({
        section,
        stage: section.querySelector('.hl-stage')!,
        layer: section.querySelector('.hl-scene')!,
        base,
        onScene: change,
      }).destroy
    } catch {
      section.dataset.still = 'true'
      section.dataset.scene = 'still'
      change('still')
    }
  }, [])
  return (
    <section id="journey" ref={track} className="hl-journey" aria-label="Highline private car service">
      <div className="hl-stage">
        <div className="hl-scene" data-frame="0">
          <div className="hl-arrival">
            <picture>
              <source media="(max-aspect-ratio: 4/5)" srcSet={base + '/arrival-portrait.webp'} />
              <img
                width="1920"
                height="1080"
                loading="eager"
                fetchPriority="high"
                src={frameURL(base, 0)}
                alt="Glossy black executive sedan at a hotel entrance overlooking a Seattle-inspired skyline"
              />
            </picture>
            <ArrivalTrace />
          </div>
        </div>
        <div className="shell hl-intro">
          <div className="eyebrow">Highline · Seattle Chauffeurs</div>
          <h1>
            Every journey,
            <br />
            <em>elevated.</em>
          </h1>
          <p>From Sea-Tac arrivals to evenings in Seattle, travel in the comfort of your own private car.</p>
        </div>
        {scene !== 'arrival' && scene !== 'still' && (
          <div className="shell hl-portrait" aria-hidden="true">
            <div className="eyebrow">Private chauffeur</div>
            <div>{scene === 'door' ? 'At your door.' : 'Your car awaits.'}</div>
          </div>
        )}
        <div className="shell hl-caption">
          <a className="planRide" href="#ride">
            {step === 6 ? 'View journey pass' : step > 0 ? 'Continue booking' : 'Plan your ride'}{' '}
            <ArrowDown size={17} />
          </a>
          {step === 0 && (
            <a className="seeFares" href="#fares">
              View sample fares
            </a>
          )}
          {scene !== 'still' && (
            <span className="approachProgress" aria-hidden="true">
              Scroll <i />
            </span>
          )}
        </div>
      </div>
    </section>
  )
}
