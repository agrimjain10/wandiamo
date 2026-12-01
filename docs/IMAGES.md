# Visual Assets & Photography

Wandiamo bundles curated destination photography and bespoke visual assets locally inside `frontend/public/images` so pages render reliably without third-party image CDNs. Each photo represents either a named Indian destination or regional landscape inspiration.

## Bundled Visual Assets

| Asset | Purpose / Subject |
| --- | --- |
| `hero-sanctuary.jpg` | Atmospheric twilight mountain sanctuary hero artwork (`/` and `/dashboard`) |
| `spiti-valley.jpg` | Spiti Valley Himalayan pass and valley composition |
| `pondicherry-coast.jpg` | Pondicherry French Quarter coastal promenade |
| `hampi-boulders.jpg` | Hampi heritage ruins and boulder landscape |
| `meghalaya-mist.jpg` | Shillong & Cherrapunji cloud forest and waterfall scenery |
| `coorg-hills.jpg` | Coorg misty coffee plantation highlands |
| `manali.jpg`, `goa.jpg`, `jaipur.jpg`, `udaipur.jpg`, `rishikesh.jpg`, `dharamshala.jpg`, `alleppey.jpg`, `ladakh.jpg`, and regional cards | Destination photography served from `frontend/public/images` across all 39 Indian destinations |
| `app/icon.svg` | Custom architectural mountain-and-route SVG favicon & navigation emblem |

## Custom Trip Cover Rendering

Each owned trip workspace supports optional custom destination cover rendering cached per trip in the private database, never exposed in trip list previews or public share pages, and deleted automatically when the trip is removed. Requests are authenticated and rate-limited per user.
