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

Its labels live under the `explorer.*` messages and its colours and fonts under the `--tlx-*` custom properties (override them with `theme.cssVars`). It is laid out for desktop widths.

Naming the route `ROUTE_NAMES.explorer` is optional: with it, the classic menu shows an **Explorer** button that opens the period on screen. The page keeps its view in the query string (`?view=statistics`), so a view can be linked and survives a reload.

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
