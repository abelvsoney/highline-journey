# Asset register

## Identity

The supplied Highline identity is used for this assignment. Original logo PNGs and the brand book stay outside the app. The horizontal file is derived from `horizental logo HIGHLINE.png`, the stacked file from `vertical logo HIGHLINE-1.png` and the emblem from `vertical logo HIGHLINE.png`. White margins were trimmed, proportions preserved and assets reduced for web use. The emblem uses transparency for its empty canvas. Surrounding layout supplies clear space. The employer references were reviewed for flows only.

## Browser icons and approach frames

The 64px tab icons and 180px touch icon use the original supplied gold emblem. The light tab and touch versions add a Highline navy background. The transparent tab icon follows the browser’s dark colour preference. The 44 AVIF frames under `public/highline/black/approach` were encoded from the same 1920 × 1080 sedan render masters as the WebP sequence, using 4:4:4 chroma. The original WebP sequence remains available as a fallback.

## Chauffeur portrait

The image at `public/highline/chauffeur.webp` is an AI-generated editorial illustration of a fictional chauffeur at a Seattle hotel. It was created for the Highline experience section and exported as WebP.

## Black Journey media

The supplied Black Journey work is the basis for the media under public/highline/black. The arrival, mobile portrait, light exposures, sedan approach and cabin views were rendered locally in Blender 4.3.2 with Cycles. The social preview uses the illuminated desktop view. They are staged visualizations for this frontend exercise. The Seattle-inspired skyline, vehicles, locations and interiors are illustrative. The website ships only final images and silent class clips, the existing brand derivatives, fonts and web code. The source meshes, private checks, render scripts and review films remain outside the build.

- [Volvo S90 by Adam Wiese](https://www.blendkit.com/asset-gallery-detail/b501e06a-f9fa-47b3-a164-de6300c64ac9/) from Blendkit, Royalty Free 1K variant according to the kit. Material changes, passenger door separation, trim, lighting, hinge and camera animation. Used for arrival, door sequence, lounge, cabin close-ups, the first five service settings and sedan class image.
- [Escalade 2022 by AmJViZ](https://www.blendkit.com/asset-gallery-detail/2dc0cd16-b966-4550-bbc5-d0a20e468941/) from Blendkit, Royalty Free 1K variant according to the kit. Paint, presentation and lighting changes, door geometry, glass, trim, hinge animation, seat trim, restraint hardware and door furniture for the SUV.
- [Passenger Van by vinish.dev](https://vinish.dev/free-3d-models/vans#passenger-van) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Adapted with black paint, modified window, trim, seat and lamp materials, lighting and camera placement, animated sliding door, sculpted cushions and headrests, piped seams, hardware, lighting, rear swing doors and cargo. The group service and van class use the same render. Keep the attribution and modification notes in the footer and notices.

## Welcome supplement

The Fleet class changes in public/highline/black/drive reuse these vehicle models and the studio driveway. The three parked WebPs and six silent H.264 transitions use native 1920 × 1080 Blender Cycles renders with a shared camera. The van uses the same hotel, skyline, lights and world as the SUV for these poses. The vehicles roll on their own axles, with wheel rotation derived from tire radius and distance. A fixed camera lets two vehicles share a frame as the first leaves and the next enters. The separate small booking previews remain in public/highline/welcome/preview.

The second Project 2 handoff supplies the underlying rigs and materials for public/highline/welcome. The local production pass rebuilds the three forward and reverse movies with 121 native 1920 × 1080 camera poses apiece, plus matching endpoint images. The confirmation stills use frame 80 for the sedan, 75 for the SUV and 83 for the van, each exported as a 1920 × 1080 WebP from the same camera sequence. They include silent H.264 entry and exit clips, posters, the supplied gold emblem, three locally re-rendered 960 × 540 child-seat illustrations and 50 cargo renders. Each class has ten 960 × 540 opening poses, a 1920 × 1080 empty cargo view and 1920 × 1080 packed views for every allowed bag count. Local Blender changes include fitted liners, floor runners, cargo sills, seat backs, light sources and latches. Seat and luggage imagery is illustrative. All requested quantities, limits and charges come from the ride state and pricing functions.

## Fonts and software

The bundled Latin variable fonts Montserrat and Playfair Display come from Fontsource under the SIL Open Font License. The two OFL notices are included in public/notices.txt. React, React DOM, React Router, Lucide and runtime dependency notices are reproduced from their packages in public/notices.txt. Three.js remains a development dependency for the original rig check. Run `npm run notices` after dependency updates and check the resulting notices before building.

### Inline reservation previews

The files in public/highline/welcome/preview/hd are local Blender renders and derivatives of the same three vehicles documented above. Changes include rolling wheels, a shared driveway camera, rear camera moves, loaded liftgates and paired doors, and a camera moving to the example child seat. The web build uses one 640 × 360 exterior image per vehicle and WebP sheets of 512 × 288 poses. The door approach uses the cabin scene and gradually raises the courtesy lights. The parked camera uses a shared driveway frame at each vehicle handoff. The full-screen welcome clips remain separate.
