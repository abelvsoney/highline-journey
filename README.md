# Highline • The Journey

[Open the live demo](https://abelvsoney.github.io/highline-journey/)

A Seattle chauffeur service concept built with React, TypeScript and Vite. The public site, pricing, simulation, fonts, images and scroll-driven cinematic sequence are self-contained. No API keys, account or second project are required.

The design follows a passenger from the curb to the rear seat. A native scroll brings the camera up to the closed door. The final approach and the door opening follow a successful simulation, with the selected car, route and passenger. The optional cabin tour is on the Fleet page.

## Planning a ride

Choose **View sample fares** on the homepage to start with one of four popular routes. **Routes** opens `/areas`, where you can reverse the trip and compare the same fare calculations as the planner. The homepage also covers the Highline experience, how to book, fictional rider reviews, common questions and help. The header offers a dark theme and My Highline. Only the theme and a flag for the completed homepage intro persist across refreshes.

- For an airport or cruise return, check **Include a return ride**. Entering an airport flight number unlocks an example delay preview. It leaves pickup times unchanged.
- **Bag types & oversized items** splits the total into checked bags and carry-ons. Personal items are separate. Oversized luggage requires a quote. Under Extras, add stops, optionally name them, change their order or remove them.
- **Custom quote** opens `/quote` with a copy of your draft. **Multi-city** opens `/quote/multi-city` with ordered stops. Both accept parties up to 99. Choose **Try an example trip**, enter a destination such as Tacoma, then select **Review request**, **Get demo quote** and **Accept quote & continue to payment**. The demo card leads to the same welcome scene and printable pass. You can still copy the request during review. Only acceptance replaces your current ride. Back from payment reopens the offer so you can edit and reprice it.
- `/account` offers sign-in, registration, password recovery and a sample account with a previous journey. Profiles, password verifiers and passes stay in memory until refresh. Recovery codes appear on screen. This frontend simulation provides no identity verification or email delivery. Use fictional data and temporary passwords. Guest booking is available throughout. See `/guides` for Seattle trip planning and `/policies` for the demo rules. The displayed phone number is fictional.

## Run locally

Use Node 24 and npm. Open PowerShell in the folder containing `package.json`. This is the repository root in a Git clone or the `app/` folder in the source ZIP.

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1
```

Open http://127.0.0.1:5173/ for development. In shells without the Windows npm wrapper, use `npm` in place of `npm.cmd`.

## Explore

- Scroll toward the passenger door on the homepage or use **Plan your ride** to reach the embedded booking form immediately. The link follows the current booking step. The header’s **Reserve a Ride** also jumps to /#ride. Reduced motion, Save-Data and ?stills keep the arrival still. Old /experience links redirect to the homepage.
- On Home or /fleet, switch classes to see the outgoing vehicle drive away and the selected class pull up. On /fleet, choose **Explore the cabin** to see its seating and luggage space. The sedan includes Comfort, Privacy, Amenities and Leather close-ups. Choose **Back outside** to return to the vehicle photo. **Edit bags** takes you back to the bag count in the same draft. Keyboard controls work with the still and animated versions.
- `/services` has six settings. Detail URLs include `/services/airport` and `/services/wedding`. Choose **Compare vehicles** to carry the service through class selection. Open **Compare all classes** on Home or Fleet to compare seats, bags, transfers and hourly rates. Select a class to continue with your saved trip. Classes that cannot fit the current group or luggage show **Over capacity**.
- `/reservation` opens the form directly. Pick a type, select **Try an example trip**, choose a class, customize extras and continue. Sample passenger details are fictional. The payment screen only displays a dummy ending in 4242. The same demo reference appears at review, retry and confirmation. After the door opens, choose **View journey pass** to see the printable details. The gold logo returns to Home and keeps the pass available through **View journey pass** on the opening scene. **Skip to pass** is available during the approach. **Print pass** uses the browser print dialog. **Start over** discards the ride.
- `/reservation?retry` simulates one interrupted payment so the retry path can be tested. The in-memory draft follows the visitor across internal routes. Refresh or start over to clear it. Step numbers in URLs cannot bypass validation.
- `/contact` validates an inquiry locally. Review, edit, then select **Send inquiry** to see the frontend confirmation and start another inquiry. Neither form transmits or persists details. No booking, payment, dispatch, flight lookup, email or quote request is made.

## Project structure

| Path | Responsibility |
| --- | --- |
| `src/main.tsx`, `src/App.tsx` | React entry point, providers, routes, focus and page titles |
| `src/layout/`, `src/components/` | Header, footer, navigation and shared contact links |
| `src/pages/` | Page composition, services, guides, account and informational pages |
| `src/features/booking/` | Trip editor, scheduling, quotes, checkout, summary and printable pass |
| `src/features/fleet/` | Vehicle selection, comparison, driving transitions and cabin tour |
| `src/features/home/`, `src/features/journey/`, `src/features/routes/` | Homepage sections, scroll sequence and route fare picker |
| `src/domain/` | Fleet and service catalog, Seattle time, validation, pricing and quotes |
| `src/state/` | In-memory booking state and route handoff |
| `src/media/` | Shared media paths, image loading, luggage and seat animations, welcome dialog |
| `src/styles/` | Global styles, editorial layouts and dark mode. Feature styles live beside their components. |
| `public/` | Web-ready images and clips, brand marks and license notices |
| `scripts/` | Maintenance scripts for third-party notices |
| `tests/` | Unit tests, browser scenarios and optional archived camera checks |

Generated files are kept in `dist/` and `test-results/`. Neither folder is tracked.

## Architecture and sample data

`src/main.tsx` mounts the router and shared state. `src/App.tsx` composes the layout and route table. The homepage mounts the same Booking component used by /reservation. The form remains mounted while the visitor scrolls. The embedded flag selects heading level and moves focus to the form when the step changes. The Journey pass in `src/features/booking/JourneyPass.tsx` pairs the selected vehicle and reference with a pickup timeline, an itemized fare and passenger contact details. It uses the same ride and fare calculation as review. The print layout hides the site navigation, decorative route and action buttons.

The Black Journey integration lives in `src/features/journey/`. Native page scrolling drives one requestAnimationFrame callback. CSS sticky positioning holds the scene during the approach. Scroll maps to frames 0–44 over the first 78% of the hold. The homepage stops at the closed door. The optional Fleet tour opens the selected vehicle and moves keyboard focus to the cabin controls. The poster stays behind a single decoded frame. The camera and door are prerendered together. Scroll position sets the target frame. During continuous movement the controller also shows decoded poses between the visible frame and the target, in the direction of travel. Larger jumps go directly to the destination. Decoding is limited to three concurrent images and the controller retains at most seven cached images, reduced to two and four on devices reporting 4 GB or less. The browser manages its own cache separately. Leaving the region releases the controller cache. The controller removes listeners and observers on unmount.

The hero masters are 1920 × 1080 and 900 × 1143. The initial desktop and portrait posters are 1920 × 1080 and 900 × 1142 WebPs. Two paired Cycles exposures let the headlights and their reflection come on together. Only the lower-right illuminated portion of the second exposure downloads, after the initial poster and only when motion is allowed. The matching mobile view uses a second camera framing. Each vehicle uses 121 original poses at 1920 × 1080, encoded as silent 24 fps H.264 entry and reverse movies. The numbered WebPs cover the 45 scroll poses plus the final fallback. Failed endpoints can use numbered equivalents. An isolated missing frame leaves the last successful image in place. Repeated failures switch to the static layout. If the journey controller fails to initialize, the same React form remains available. If JavaScript is entirely disabled, static images and descriptive copy remain available but the interactive demo requires JavaScript.

`src/domain/` holds typed service, ride and vehicle data, sample mileages, field validation and integer-cent pricing. `src/state/RideStore.tsx` shares the typed ride, step, selection and simulation state. `src/features/booking/Booking.tsx` validates transitions and owns the simulated payment timer. Only class and service choices are synchronized to route query parameters. Moving forward validates all relevant sections again. Choosing another type clears its dependent fields. Capacity changes remove incompatible selections. `src/features/booking/Summary.tsx` shares the same receipt and schematic SVG with the pass.

| Class | Passengers | Bags | Transfer | Additional mile | Hour |
| --- | ---: | ---: | ---: | ---: | ---: |
| Executive Sedan | 3 | 2 | $95 | $3.50 | $110 |
| Luxury SUV | 6 | 5 | $135 | $4.50 | $145 |
| Private Van | 12 | 10 | $195 | $6 | $195 |

The six suggestions are illustrative nodes. Their symmetric mileage table is deterministic and does not represent live directions. Each transfer leg includes 15 miles. The 18-mile airport to downtown sedan example costs $105.50 each way. A round trip starts at $211. Hourly service uses 1–24 whole hours with no mileage component. Unknown transfer pairs and multi-city requests use the class base price per vehicle per direction in the quote demo. Known routes retain their sample mileage. Each oversized item uses two example bag spaces. An offer uses the preferred class when possible, otherwise the smallest suitable class or enough vans for all passengers and bags. For multiple vehicles the welcome scene shows a representative van. Extras apply once to the whole trip. Meet-and-greet costs $25 once, each child seat $15 and each additional stop $20. Optional gratuity defaults to zero and is rounded once on the subtotal including extras. All rates and capacity numbers are samples.

New bookings leave the date and time blank. Choose a day from the calendar or use Today and Tomorrow. Arrow keys move by day or week, Page Up and Page Down switch months, Enter chooses a date and Escape cancels. Return dates before pickup are unavailable. Type the hour and minutes directly or use the arrow buttons and quarter-hour shortcuts. Confirm with Set time. The same controls open as a bottom sheet on phones. Number fields accept both direct input and the plus and minus controls.

Pickup and return use America/Los_Angeles regardless of browser location. Each Pacific offset is checked against the runtime's time-zone database. Missing and ambiguous DST minutes require another time. Return must be later than pickup. There is no live route-time estimate.

## Booking visuals

The desktop trip summary follows the form and grows with the page. Its illustrated route advances between steps. The timeline shows pickup, drop-off and return details. One vehicle image, the passenger and bag counts, the optional meet-and-greet fee and the estimated total update with the booking. Expand **Fare breakdown** to check the individual charges. The printed pass always includes them. On small screens the summary folds above the form and keeps the total visible on its button.

Changing passenger counts across vehicle capacities sends one car out of the driveway and brings the next car in. Focusing Bags moves the camera to the rear and opens the boot. Leaving the field closes it with the selected luggage inside. Focusing Child seats opens the door and moves into the cabin. Leaving the field pulls back and shuts the door. The controls work with typing and the stepper even with the mobile summary closed. A focus reversal resumes from the current pose. The booking previews play native camera and wheel positions on a 60 Hz timeline. A fixed canvas draws from decoded WebP strips, and the matching still takes over when the camera stops. Hovering over a quantity control or focusing Passengers prepares the relevant strips on standard connections. Other strips load on demand, and reduced motion, Save-Data and ?stills use static previews. Before class selection, luggage uses the smallest compatible vehicle as a labeled preview without setting the vehicle or fare. Each class has one child-seat illustration with an animated indicator for each requested seat and an exact count. The summary retains meet and greet, and lighting follows validated Pacific time. The optional animation in `src/media/welcome.mjs` runs on a successful simulation after the print-ready pass mounts. The store guards the reference. A restored pass, quote or retry cannot trigger a new greeting. Reset clears the draft before showing the prior class exit. No passenger information is persisted.

Fleet uses its own 1920 × 1080 drive sequences. The initial view requests a matching parked WebP. Only visible class changes request the corresponding silent clip, and the selected class and booking link update immediately. A new request during loading replaces the pending clip. During a drive, the current car finishes its move at a faster pace before continuing to the last class chosen. Reduced motion, Save-Data, ?stills and playback failures use the parked image.

Serve the silent H.264 clips locally as video/mp4 with byte ranges. A request for bytes 0–1023 should return 206 and Content-Range. Unsupported seeking takes the visitor straight to the cabin. At confirmation the camera stops at the selected open door until the rider requests the pass. Escape also dismisses the scene. Save-Data, reduced motion, ?stills and unavailable playback use the matching door poster. Printing uses the underlying pass without dismissing the scene.

## Visual assets

On a fresh visit to the top of Home, a gold line emerges below the intact emblem, draws the sedan and sends a reflection along its roof toward the headlight. The car and headlights appear after the sweep. The normal sequence takes about 6.6 seconds after mounting, or about 3.1 seconds on later visits in the same browser. A single local flag records a completed intro. If storage is unavailable, the full sequence remains available. The shorter version waits for the opening poses and continues loading the remaining frames in the background. The sweep can repeat while the opening frames load. A deadline limits the wait even if a request stalls. The reservation and fare links appear after the headlights finish. Scroll, tap the scene or press Tab or Escape to bring them up immediately. Direct hash links, reduced motion, Save-Data and ?stills bypass the intro and prefetch.

The 44 full-HD scroll frames total about 2.77 MB in AVIF, with matching WebP fallbacks. The loader fetches compressed frames and keeps a small decoded window near the scroll position. The Fleet still loads lazily. Touch devices prepare baggage and child-seat strips when the corresponding fields enter view. Payment prepares the selected vehicle’s entrance poster. Only the chosen animation is requested on confirmation. See [the asset register](ASSETS.md) for sources and attribution.

The theme switch stores only the chosen colour scheme under `highline.theme` in local storage. If storage is unavailable, the switch still works for the current visit.

## Limitations

The cars and environments are 3D illustrations. Each full-screen animation has a native 1080p source. Very large or high-density screens can still exceed its pixel count. The films buffer briefly before moving. A thin gold line appears on slow loads. Skip remains available. The 960 × 540 example child restraint illustrates the selected class and the indicators show the quantity. The simplified van represents a vehicle category. The demo capacities, fare rules and Seattle routes are examples. This exercise has no dispatch, live inventory, address lookup or payment processor. Desktop Chrome viewport tests do not cover physical devices or other browser engines.

## Verify

```powershell
npm.cmd run check
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

`check` runs lint, TypeScript and unit tests. Keep the preview running. In a second terminal in the same folder, use desktop Chrome to run the browser suites.

```powershell
npm.cmd run test:browser
npm.cmd run test:black
npm.cmd run test:welcome
npm.cmd run test:a11y
npm.cmd run test:drive
npm.cmd run test:comparison
npm.cmd run test:summary
npm.cmd run test:travel
npm.cmd run test:pass
npm.cmd run test:final
npm.cmd run test:performance
npm.cmd run test:preview
npm.cmd run test:schedule
npm.cmd run test:arrival
npm.cmd run test:definition
```

Run **npm run test:account** for in-place sign-in, independent profiles, pass history, rebooking, password recovery, mobile quote resumption and accessibility.

The travel test checks responsive layouts on ten routes, scans dark mode for accessibility issues, and exercises booking, custom quote acceptance and repricing, multi-city payment, account preferences, flight previews, luggage and stop ordering. It writes screenshots and example return and quoted passes to `test-results/travel/`.

The pass test compares the reference and amount against review for a one-way SUV and a round-trip van. It checks six viewport widths and accessibility, then exports A4 and Letter samples to `test-results/pass/` for visual inspection.

The drive test verifies the new photo is ready under the last video frame, compares the skyline across vehicle classes and covers six directions, switching rapidly, entering the cabin, choosing a class during the drive, phone taps and media fallbacks. See `test-results/drive/` for the browser captures.

The comparison test checks the opening and closing motion, layout at six screen sizes, keyboard access, reduced motion, fares and class selection. Screenshots are in `test-results/comparison/`.

The summary test checks seven viewport widths, long addresses, keyboard fare disclosure and a round trip with all extras. Screenshots are in `test-results/summary/`. The preview test exercises vehicle swaps, loaded boot and door reversals, rapid edits, reduced motion and missing images. The schedule test covers the calendar and clock, Pacific round trips, keyboard focus, date limits, cancellation, responsive layouts and automated accessibility checks for the open dialogs. The arrival test checks the silhouette, the opening download budget, interrupted scrolling, delayed frames and booking access while loading. The definition test records actual browser image and video dimensions during the approach, door opening and cabin handoff. The Playwright scripts default to Chrome on http://127.0.0.1:4173. Set CHANNEL or BASE_URL to override. Screenshots and PDFs are saved by suite under `test-results/`. The accessibility script runs automated WCAG A/AA checks on representative initial states. The optional local npm script `test:rig` requires two legacy study files kept outside the source archive. This regression only checks the archived V4 camera study, independently of the current prerenders. In the full local workspace it reads `../archive/sovereign/assets/sovereign.glb` and compares the sampled camera motion with `sovereign.json` in the same directory. It checks 121 forward and reverse samples and nearest triangle distances. The web app, production build, unit tests and browser tests run independently of the archive.

## GitHub Pages

Run `npm run build:pages` for the project URL. Publish the contents of `pages/highline-journey/`, including `.nojekyll`, at the root of the `gh-pages` branch. The generated route folders support direct links and refreshes. Update the route list in `scripts/pages.mjs` when adding new public pages. Publishing is separate from pushing source changes to `main`.

## Static hosting

Run `npm run build` and publish only the contents of `dist/` at the web root. Serve missing navigation paths with `/index.html` so direct links work. Preserve real asset paths and return an error for missing asset files. Support HTTP byte-range requests for seeking and serve MP4 files with the video/mp4 MIME type. After choosing a public URL, make the Open Graph image URL absolute using that origin. Serve JS modules, CSS, WOFF2, WebP and PNG with their normal MIME types. Cache hashed assets immutably and revalidate the index and fixed-name public files. Use an HTTP server for local preview. File URLs lack routing and asset loading support.

The production tree contains only the built shell, public derivatives, bundled fonts, notices and journey media. No private notes, source viewer, full-resolution logo masters or Blender file are needed. See [asset notes](ASSETS.md) before any reuse.
