import './arrival.css'

// Coordinates in the 960 x 540 camera view. The portrait uses the same camera position
// with a different lens and sensor shift, so the drawing can follow both plates.
const contour =
  'M338 264 C348 261 354 260 363 258 C407 224 441 206 489 205 C558 204 598 201 646 209 C676 215 714 239 751 261 C844 277 888 286 904 312'
const line =
  'M338 264 C348 264 354 264 363 264 C407 264 441 264 489 264 C558 264 598 264 646 264 C676 264 714 264 751 264 C844 264 888 264 904 264'

export function ArrivalTrace() {
  return (
    <div className="arrivalTrace" aria-hidden="true">
      <div className="arrivalSeal" />
      <svg viewBox="0 0 960 540" fill="none" strokeLinecap="round">
        <defs>
          <linearGradient id="coachLight" gradientUnits="userSpaceOnUse" x1="338" x2="904" y1="0" y2="0">
            <stop stopColor="#be8734" />
            <stop offset=".29" stopColor="#ffe6a2" />
            <stop offset=".54" stopColor="#fff8df" />
            <stop offset=".76" stopColor="#f3c95e" />
            <stop offset="1" stopColor="#bd8330" />
          </linearGradient>
        </defs>
        <path
          className="arrivalLine"
          d={line}
          stroke="url(#coachLight)"
          pathLength="1"
          strokeWidth="1.65"
        >
          <animate
            attributeName="d"
            from={line}
            to={contour}
            begin="indefinite"
            dur=".69s"
            calcMode="spline"
            keySplines=".25 0 .12 1"
            fill="freeze"
          />
        </path>
        <path
          className="arrivalGlint"
          d={contour + ' Q879 308 794 327 L781 328'}
          pathLength="1"
          stroke="#fff6d4"
          strokeWidth="2.65"
        />
        <g className="arrivalDetail" stroke="url(#coachLight)" strokeWidth=".95">
          <path
            pathLength="1"
            d="M338 265 Q329 299 329 323 L346 342 C347 278 392 274 400 355 L587 383 C591 288 680 290 687 405 Q778 421 909 391"
          />
          <path
            className="arrivalGlass"
            pathLength="1"
            d="M394 254 Q423 215 486 211 C501 210 519 206 535 224 L565 266 Q457 262 394 254"
          />
          <path
            className="arrivalGlass"
            pathLength="1"
            d="M534 210 Q618 203 649 218 Q686 236 724 261 L594 262 Q578 257 552 222 Z"
          />
          <path pathLength="1" d="M364 258 Q548 267 590 266 Q739 281 794 310 Q860 317 904 312" />
        </g>
        <g className="arrivalRims" stroke="#fada94" strokeWidth=".85">
          <ellipse pathLength="1" cx="374" cy="344" rx="18.5" ry="35" transform="rotate(-5 374 344)" />
          <ellipse pathLength="1" cx="635" cy="379" rx="36.5" ry="54" transform="rotate(-7 635 379)" />
          <path
            pathLength="1"
            d="M805 323 Q814 314 892 312 Q906 309 905 324 Q909 353 882 355 Q827 362 813 352 Q802 347 805 323"
          />
        </g>
        <path
          className="arrivalBeam"
          stroke="#fff5d8"
          d="M690 309 L705 314 L716 323 L788 329"
          strokeWidth="2.3"
          pathLength="1"
        />
      </svg>
    </div>
  )
}
