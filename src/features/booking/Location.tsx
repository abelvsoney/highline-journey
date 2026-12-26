import { useState, useEffect } from 'react'
import { MapPin, Plane, Anchor, CircleDot, Navigation } from 'lucide-react'
import { useRide } from '../../state/RideStore'
import { places, type Ride } from '../../domain'

export default function Location({
  field,
  label,
  r,
  change,
  error,
}: {
  field: 'from' | 'to'
  label: string
  r: Ride
  change: (v: Partial<Ride>) => void
  error?: string
}) {
  const [active, highlight] = useState(-1),
    [open, toggle] = useState(false)
  const { profile } = useRide()
  const saved = profile ? [profile.home, profile.destination].filter(Boolean) : []
  const options = [...new Set([...saved, ...places])].filter((v) =>
    v.toLowerCase().includes(r[field].trim().toLowerCase()),
  )
  const expanded = open && options.length > 0
  useEffect(() => {
    if (expanded && active >= 0)
      document.getElementById(field + active)?.scrollIntoView({ block: 'nearest' })
  }, [active, expanded, field])
  function pick(v: string) {
    change({ [field]: v })
    toggle(false)
    highlight(-1)
  }
  return (
    <div className="location">
      <label>
        {label}
        <span className="placeInput">
          {field === 'from' ? (
            <CircleDot size={18} aria-hidden />
          ) : (
            <MapPin size={19} aria-hidden />
          )}
          <input
            role="combobox"
            aria-expanded={expanded}
            aria-autocomplete="list"
            aria-controls={field + 'list'}
            aria-activedescendant={expanded && active >= 0 ? field + active : undefined}
            required
            maxLength={110}
            placeholder="Location or address"
            value={r[field]}
            onFocus={() => toggle(true)}
            onClick={() => toggle(true)}
            onBlur={() => {
              toggle(false)
              highlight(-1)
            }}
            onChange={(e) => {
              change({ [field]: e.target.value })
              highlight(-1)
              toggle(true)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                toggle(false)
                highlight(-1)
              }
              if (e.key === 'Enter' && expanded && options[active]) {
                e.preventDefault()
                pick(options[active])
              }
              if (options.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
                e.preventDefault()
                toggle(true)
                highlight(
                  e.key === 'ArrowUp'
                    ? active <= 0
                      ? options.length - 1
                      : active - 1
                    : (active + 1) % options.length,
                )
              }
            }}
            aria-invalid={!!error}
          />
        </span>
        {error && <span className="error">{error}</span>}
      </label>
      <div role="listbox" aria-label={label} id={field + 'list'} hidden={!expanded}>
        {options.map((v, i) => (
          <div
            role="option"
            aria-selected={active === i}
            key={v}
            id={field + i}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pick(v)}
          >
            {v.includes('Airport') ? (
              <Plane size={18} aria-hidden />
            ) : v.startsWith('Pier') ? (
              <Anchor size={18} aria-hidden />
            ) : (
              <Navigation size={17} aria-hidden />
            )}
            {v}
            {saved.includes(v) ? ' · Saved' : ''}
          </div>
        ))}
      </div>
    </div>
  )
}
