# Routing

The engine does not create a router; it gives you route records.

```ts
const timeline = createTimeline(config)
const router = createRouter({ history: createWebHistory(), routes: timeline.routes })
```

`timeline.routes` (also `createTimelineRoutes(config, views?)`) contains:

| name | path | notes |
|---|---|---|
| `timeline-home` | `routes.home` (default `/`) + `routes.aliases` | landing page |
| `timeline-period` | `${routes.periodPrefix}/:slug` (default `/period`) | unknown slugs redirect home |
| `timeline-event` | `${routes.eventPrefix}/:slug` (default `/event`) | opens the overlay |
| catch-all | `/:pathMatch(.*)*` | unless `routes.catchAll: false` |

Pass `views: { landing, timeline }` to swap the page components; the defaults are the engine's `LandingPage` and `TimelinePage`.

## Explorer view

`ExplorerPage` is a second period view: period navigation on the left, a canvas of people (events marked `"kind": "person"`, drawn as lifespan bars) and events (everything else, drawn at their start year) in the middle, and a details panel for the selected entry. **View statistics** swaps the canvas for the period's figures (people, events, lifespans). It is not part of `timeline.routes`; mount it on a route of your own whose `:slug` param is a period slug:

```ts
import { ExplorerPage, ROUTE_NAMES } from '@davidtbilisi/timeline-engine'

routes: [{ path: '/explore/:slug', name: ROUTE_NAMES.explorer, component: ExplorerPage }, ...timeline.routes]
```

Its labels live under the `explorer.*` messages and its colours and fonts under the `--tlx-*` custom properties (override them with `theme.cssVars`). Below 860px it becomes one scrolling column with the period navigation in a drawer.

Naming the route `ROUTE_NAMES.explorer` is optional: with it, the classic menu shows an **Explorer** button that opens the period on screen.

The page keeps its view in the query string, so a view can be linked and survives a reload:

| Query | Shows |
|---|---|
| `?view=statistics` | the period's figures |
| `?view=compare` | two lifespans of the period side by side |
| `?view=periods` | every period, grouped by era (also reached by zooming out past 50%) |
| `?view=search&q=…` | search results as a page |
| `?view=genealogy&q=<slug>` | a person's recorded ancestors and descendants, generation by generation |
| `?view=saved` | saved entries by period, a link to share, and display settings |
| `?sel=<slug>&zoom=125&show=people&from=-1500&to=-1400&region=egypt` | a shared link: applied once on load, then removed from the address |

People who list `parents` (see [content-schema.md](content-schema.md)) get a family list in the details panel and a family tree.

With `config.regions`, the filters popover offers the regions of the period's entries, and the details panel names the entry's region and marks it on `assets.regionMap`.

`installRouterLogging(router)` logs navigations through the engine logger (on when `config.debug`).

## Navigating from your own components

```ts
const nav = useTimelineNav()
nav.toPeriod('settlement')
nav.toEvent('mira-the-mapmaker', { replace: true })
nav.toHome()
nav.isPeriodRoute(route) / nav.isEventRoute(route)
```

Names, not paths, so prefix changes never touch components.
