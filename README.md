# Forex Market Session Clock

A live, browser-based clock that shows which of the four major forex trading sessions —
**Sydney, Tokyo, London, New York** — are currently open, with a countdown to the next open or
close for each.

Built with plain HTML, CSS, and vanilla JavaScript. No frameworks, no build tools, no
dependencies. Session windows are defined per financial centre using IANA time zones, so daylight
saving is handled automatically.

## Features

- Live local-time and UTC clocks
- Open/closed status for each major session
- Countdown to the next open or close
- Progress bar showing how far through each open session you are
- Fully responsive, dark theme

## Run locally

Open `index.html` in any browser — that's it.

## Deploy

Hosted free on GitHub Pages from the `main` branch.

## Notes

Forex is a 24-hour OTC market; these windows reflect when each major centre is most active rather
than literal exchange open/close times. Session hours are based on standard local business hours
(roughly 8:00–17:00) for each centre.
