import { useRef, useEffect } from 'react'
import { scenery } from '../welcome/booking.mjs'
import { base, reveal } from './media'
export function Shot({
  src,
  alt,
  className,
  service,
}: {
  service?: string
  src: string
  alt: string
  className?: string
}) {
  const initial = useRef({ src, alt })
  const ref = useRef<HTMLImageElement>(null)
  const last = useRef(src)
  useEffect(() => {
    const img = ref.current
    if (img && last.current !== src) {
      if (service) void scenery(img, service, alt, base)
      else void reveal(img, src, alt)
    }
    last.current = src
  }, [src, alt, service])
  return (
    <img
      ref={ref}
      className={className}
      loading="lazy"
      {...initial.current}
      onError={(e) => {
        const image = e.currentTarget
        if (image.src.endsWith('/lounge.webp'))
          image.src = image.src.replace('/lounge.webp', '/sequence/0120.webp')
      }}
    />
  )
}
