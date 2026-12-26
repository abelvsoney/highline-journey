import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  CalendarDays,
  Clock3,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  X,
  Check,
} from 'lucide-react'
import { localDate, instant, type Ride } from '../../domain'

type ScheduleKey = 'date' | 'time' | 'backDate' | 'backTime'
type Commit = (value: string) => void
const pad = (n: number) => String(n).padStart(2, '0')
// UTC arithmetic keeps a Pacific calendar day intact on every visitor's device.
const day = (date: string) => new Date(date + 'T00:00:00Z')
const iso = (d: Date) => d.toISOString().slice(0, 10)
function offset(date: string, days: number) {
  const d = day(date)
  d.setUTCDate(d.getUTCDate() + days)
  return iso(d)
}
function dateLabel(
  date: string,
  format: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' },
) {
  return day(date).toLocaleDateString('en-US', { ...format, timeZone: 'UTC' })
}
function timeLabel(time: string) {
  const [h, m] = time.split(':').map(Number)
  return (h % 12 || 12) + ':' + pad(m) + (h >= 12 ? ' PM' : ' AM')
}
export function scheduleLabel(date: string, time: string) {
  return dateLabel(date) + (time ? ' · ' + timeLabel(time) + ' PT' : '')
}
function Calendar({ value, min, save }: { value: string; min: string; save: Commit }) {
  const today = localDate()
  const [cursor, move] = useState(value >= min ? value : min)
  const start = cursor.slice(0, 8) + '01'
  const first = day(start)
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  const current = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    current.current?.focus({ preventScroll: true })
  }, [cursor])

  function month(delta: number) {
    const next = day(start)
    next.setUTCMonth(next.getUTCMonth() + delta + 1, 0)
    next.setUTCDate(Math.min(next.getUTCDate(), day(cursor).getUTCDate()))
    const target = iso(next)
    move(target < min ? min : target)
  }
  function navigate(event: KeyboardEvent) {
    const weekday = day(cursor).getUTCDay()
    const steps: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -weekday,
      End: 6 - weekday,
    }
    const key = event.key
    if (key === 'PageUp' || key === 'PageDown') {
      event.preventDefault()
      month(key === 'PageUp' ? -1 : 1)
    } else if (Object.hasOwn(steps, key)) {
      event.preventDefault()
      const target = offset(cursor, steps[key])
      move(target < min ? min : target)
    }
  }
  return (
    <>
      <div className="monthBar">
        <button
          type="button"
          aria-label="Previous month"
          disabled={start.slice(0, 7) === min.slice(0, 7)}
          onClick={() => month(-1)}
        >
          <ChevronLeft />
        </button>
        <strong aria-live="polite">{dateLabel(cursor, { month: 'long', year: 'numeric' })}</strong>
        <button type="button" aria-label="Next month" onClick={() => month(1)}>
          <ChevronRight />
        </button>
      </div>
      <div className="dayGrid" onKeyDown={navigate}>
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((w) => (
          <span aria-hidden="true" key={w}>
            {w}
          </span>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const date = start.slice(0, 8) + pad(i + 1)
          return (
            <button
              key={date}
              ref={cursor === date ? current : null}
              type="button"
              style={i === 0 ? { gridColumnStart: first.getUTCDay() + 1 } : undefined}
              tabIndex={cursor === date ? 0 : -1}
              disabled={date < min}
              aria-label={dateLabel(date, { dateStyle: 'full' })}
              aria-pressed={value === date}
              aria-current={date === today ? 'date' : undefined}
              onClick={() => save(date)}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
      <div className="pickerFooter">
        <button type="button" disabled={min > today} onClick={() => save(today)}>
          Today
        </button>
        <button type="button" disabled={min > offset(today, 1)} onClick={() => save(offset(today, 1))}>
          Tomorrow
        </button>
        {value && (
          <button type="button" className="clearSchedule" onClick={() => save('')}>
            Clear
          </button>
        )}
      </div>
    </>
  )
}

function Clock({
  value,
  date,
  after,
  save,
}: {
  value: string
  date: string
  after: number
  save: Commit
}) {
  // Suggest a time for the open picker only. The booking changes on confirmation.
  const earliest = new Date(Math.ceil((after + 60000) / 900000) * 900000)
  const next = earliest.toLocaleTimeString('en-GB', {
    timeZone: 'America/Los_Angeles',
    hour: '2-digit',
    minute: '2-digit',
  })
  const [h, m] = (value || (date === localDate() || after > Date.now() ? next : '10:00'))
    .split(':')
    .map(Number)
  const [hour, setHour] = useState(pad(h % 12 || 12))
  const [minute, setMinute] = useState(pad(m))
  const [pm, setPm] = useState(h >= 12)
  const [error, warn] = useState('')
  const time = pad((Number(hour) % 12) + (pm ? 12 : 0)) + ':' + pad(Number(minute))
  function confirm() {
    if (!hour || +hour < 1 || +hour > 12 || !minute || +minute > 59)
      return warn('Enter an hour from 1 to 12 and minutes from 00 to 59.')
    if (date) {
      const when = instant(date, time)
      if (!Number.isFinite(when))
        return warn('Choose a different time. This hour changes with daylight saving.')
      if (when <= Math.max(after, Date.now())) return warn('Choose a later time or change the date.')
    }
    save(time)
  }
  function segment(label: string, val: string, update: Commit, min: number, max: number) {
    function adjust(delta: number) {
      const n = Number(val) + delta
      update(pad(n > max ? min : n < min ? max : n))
      warn('')
    }
    return (
      <div className="timePart">
        <button type="button" aria-label={'Increase ' + label} onClick={() => adjust(1)}>
          <ChevronUp />
        </button>
        <input
          aria-label={label}
          value={val}
          inputMode="numeric"
          maxLength={2}
          autoComplete="off"
          onFocus={(e) => e.target.select()}
          onClick={(e) => e.currentTarget.select()}
          onChange={(e) => {
            update(e.target.value.replace(/\D/g, ''))
            warn('')
          }}
          onBlur={() => {
            if (val) update(pad(+val))
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault()
              adjust(e.key === 'ArrowUp' ? 1 : -1)
            }
            if (e.key === 'Enter') {
              e.preventDefault()
              confirm()
            }
          }}
        />
        <button type="button" aria-label={'Decrease ' + label} onClick={() => adjust(-1)}>
          <ChevronDown />
        </button>
      </div>
    )
  }
  return (
    <>
      {date && (
        <div className="timeDay">
          {dateLabel(date, { weekday: 'short', month: 'long', day: 'numeric' })}
        </div>
      )}
      <div className="clockControls">
        {segment('Hour', hour, setHour, 1, 12)}
        <span>:</span>
        {segment('Minutes', minute, setMinute, 0, 59)}
        <div className="meridiem">
          {['AM', 'PM'].map((v, i) => (
            <button
              type="button"
              key={v}
              aria-pressed={pm === !!i}
              onClick={() => {
                setPm(!!i)
                warn('')
              }}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="quickMinutes">
        {['00', '15', '30', '45'].map((v) => (
          <button
            type="button"
            key={v}
            aria-label={v + ' minutes'}
            aria-pressed={minute === v}
            onClick={() => {
              setMinute(v)
              warn('')
            }}
          >
            :{v}
          </button>
        ))}
      </div>
      {error && (
        <span role="alert" className="error">
          {error}
        </span>
      )}
      <div className="pickerFooter">
        {value && (
          <button type="button" onClick={() => save('')}>
            Clear
          </button>
        )}
        <button type="button" className="saveTime" onClick={confirm}>
          Set time <Check size={17} />
        </button>
      </div>
    </>
  )
}

export function ScheduleField({
  field,
  label,
  r,
  error,
  save,
}: {
  field: ScheduleKey
  label: string
  r: Ride
  error?: string
  save: Commit
}) {
  const [open, toggle] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const calendar = field === 'date' || field === 'backDate'
  const returning = field === 'backDate' || field === 'backTime'
  const Icon = calendar ? CalendarDays : Clock3
  const value = r[field]
  const today = localDate()
  const pickup = returning ? instant(r.date, r.time) : NaN
  useLayoutEffect(() => {
    if (!open) return
    const el = dialog.current!
    const trigger = document.getElementById(field)
    el.showModal()
    // Keep the mobile keyboard closed until the visitor explicitly edits a number.
    const timeFocus = matchMedia('(pointer:coarse)').matches
      ? '.meridiem [aria-pressed="true"]'
      : '.timePart input'
    el.querySelector<HTMLElement>('.dayGrid [tabindex="0"],' + timeFocus)?.focus({
      preventScroll: true,
    })
    return () => {
      el.close()
      trigger?.focus({ preventScroll: true })
    }
  }, [open, field])
  function commit(v: string) {
    toggle(false)
    save(v)
  }
  return (
    <div className="scheduleField">
      <label id={field + 'Label'} htmlFor={field}>
        {label}
      </label>
      <button
        type="button"
        className="scheduleTrigger"
        id={field}
        value={value}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={field + 'Label ' + field + 'Value'}
        aria-invalid={!!error}
        aria-describedby={error ? field + 'Error' : undefined}
        onClick={() => toggle(true)}
      >
        <Icon size={19} aria-hidden />
        <span id={field + 'Value'} data-empty={!value}>
          {value
            ? calendar
              ? dateLabel(value)
              : timeLabel(value)
            : calendar
              ? 'Select date'
              : 'Select time'}
        </span>
        <ChevronDown size={16} aria-hidden />
      </button>
      {error && (
        <span id={field + 'Error'} className="error">
          {error}
        </span>
      )}
      {open && (
        <dialog
          className="scheduleDialog"
          ref={dialog}
          aria-label={label}
          onCancel={() => toggle(false)}
          onClick={(e) => {
            if (e.target === e.currentTarget) toggle(false)
          }}
        >
          <div>
            <div className="pickerTitle">
              <Icon aria-hidden size={20} />
              {label.replace(' · PT', '')}
              <span>Pacific Time</span>
              <button type="button" aria-label="Close" onClick={() => toggle(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="pickerBody">
              {calendar ? (
                <Calendar
                  min={returning && r.date > today ? r.date : today}
                  value={value}
                  save={commit}
                />
              ) : (
                <Clock
                  date={returning ? r.backDate : r.date}
                  value={value}
                  after={Math.max(Date.now(), pickup || 0)}
                  save={commit}
                />
              )}
            </div>
          </div>
        </dialog>
      )}
    </div>
  )
}
