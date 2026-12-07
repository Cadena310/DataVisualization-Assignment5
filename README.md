# Assignment 5 - US Flight Network: Linked Views & Hexbins
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6-yellow.svg)](https://shields.io/) [![D3](https://img.shields.io/badge/D3-v7-orange.svg)](https://d3js.org/) [![Plot](https://img.shields.io/badge/Observable_Plot-0.6-green.svg)](https://observablehq.com/plot/) [![DuckDB](https://img.shields.io/badge/DuckDB-WASM-yellow.svg)](https://duckdb.org/)

> Data Visualization. US flights from March 1, 2026, shown as two linked views: a node-link map of routes between the 69 busiest airports and an airport-to-airport adjacency matrix colored by flight count. An airline dropdown and a time-range slider filter both views. Hovering over a matrix cell highlights its route and both airports on the map. Hovering over an airport code highlights every route from or to that airport. The last part is a hexbin density map of more than 6 million aircraft position reports, queried from Parquet with DuckDB.

**Installation**
---
1. `git clone https://github.com/Cadena310/DataVisualization-Assignment5.git`
2. `cd DataVisualization-Assignment5`
3. `python -m http.server 8080` (or `npx http-server`)
4. Open `http://localhost:8080` in a browser. The hexbin map can take a minute or two to appear, because it loads a 64 MB file.

**Walkthrough**
---
The time-range slider is imported from the *Interactive Time Range Input* Observable notebook, which builds on the [offset slider](https://observablehq.com/@mootari/offset-slider) by Fabian Iwand. Those helper notebooks are included in this repo unchanged.

### Setup - Data and the two base views
**Step 1: load the data.** This means state outlines, the day's flights, and airport locations. The departure and arrival times are UTC strings, so I append `"Z"` before turning them into `Date` objects.
```js
states = d3.json(".../us-states.geosjson")

flights = (await d3.json(".../flights-2026-03-01.json"))
  .map(d => ({...d, departure_dt: new Date(d.departure_dt + "Z"), arrival_dt: new Date(d.arrival_dt + "Z")}))

airports = d3.json(".../airports.geojson")
airportLookup = new Map(airports.features.map(d => [d.properties.loc_id, d.properties]))
```

**Step 2: keep only the busiest airports.** I counted each airport's departures and arrivals and kept the airports with more than 100 flights, which leaves 69. That keeps the map and matrix readable.
```js
airportCounts = d3.rollup(flights.flatMap(d => [d.origin_apt, d.dest_apt]), v => v.length, d => d)
LARGE_THRESHOLD = 100
largeAirportCodes = new Set([...airportCounts].filter(([apt, count]) => count > LARGE_THRESHOLD).map(([apt, count]) => apt))
largeAirportCodesSorted = [...largeAirportCodes].sort()
largeAirports = airports.features.filter(d => largeAirportCodes.has(d.properties.loc_id))
```

**Step 3: count flights per route.** `d3.flatRollup` groups the filtered flights by origin and destination. It reads from `bothFilters` (see Part 2), so the route counts update whenever a filter changes.
```js
flightCounts = {
  const flightsRollup = d3.flatRollup(
    bothFilters.filter(d => largeAirportCodes.has(d.origin_apt) && largeAirportCodes.has(d.dest_apt)),
    v => v.length,
    d => d.origin_apt,
    d => d.dest_apt
  );
  const flightObjects = flightsRollup.map((d) => ({start: d[0], end: d[1], count: d[2]}));
  return d3.sort(flightObjects, (d) => [d.start, d.end]);
}
```

**Step 4: the node-link map.** Each route is a curved arrow whose thickness scales with the log of its flight count. The `className` values (`arrows`, `airports`) are what let D3 find these elements again in Part 3.
```js
map = Plot.plot({
  projection: {type: "albers", domain: airports},
  inset: 20,
  marks: [
    Plot.geo(states, {fill: "white", title: "name", stroke: "gray"}),
    Plot.arrow(flightCounts, {
      x1: (d) => airportLookup.get(d.start).lon,
      y1: (d) => airportLookup.get(d.start).lat,
      x2: (d) => airportLookup.get(d.end).lon,
      y2: (d) => airportLookup.get(d.end).lat,
      z: (d) => [d.start, d.end],
      bend: true,
      insetEnd: 6,
      insetStart: 3,
      strokeWidth: (d) => 1.5 * Math.log10(d.count),
      title: (d) => `${d.start} -> ${d.end}`,
      className: "arrows"
    }),
    Plot.dot(largeAirports, {x: "lon", y: "lat", r: 3, sort: null, fill: "black", className: "airports"})
  ],
  width: 1000
})
```

### Part 1 - Multiple views and matrix color
**Goal:** show the map and an adjacency matrix side by side, with matrix cells colored by flight count.

**Step 1: the adjacency matrix.** Rows are origins and columns are destinations, both in sorted airport order. Cell color comes from a sequential green scale with a legend.
```js
adjMatrix = Plot.plot({
  height: 800,
  width: 800,
  padding: 0.05,
  x: {axis: "top", tickRotate: -90, domain: largeAirportCodesSorted},
  y: {domain: largeAirportCodesSorted},
  color: {scheme: "greens", legend: true, label: "Number of flights between each destinations"},
  marks: [
    Plot.cell(flightCounts, {
      x: d => d.end,
      y: d => d.start,
      fill: d => d.count,
      z: d => [d.start, d.end],
      title: d => `${d.start} -> ${d.end}`,
      className: "edges",
    }),
  ],
  marginLeft: 40,
  marginTop: 40,
})
```

**Step 2: place them side by side** with a flex container.
```js
htl.html`<style>
  .flights { display: flex; }
</style>
<div class="flights">
  ${map}
  ${adjMatrix}
</div>`
```

![Flight map and adjacency matrix side by side, Southwest Airlines selected, one matrix cell boxed in red with its route highlighted on the map](images/part1-southwest-cell-highlight.png)

*Part 1 - Route map (left) and adjacency matrix (right) working together: with Southwest Airlines selected, hovering over one matrix cell boxes it in red and highlights that route in red (and both airports in orange) on the map*

### Part 2 - Filtering
**Goal:** an airline dropdown and a time-range slider that filter both views together.

**Step 1: the inputs.** The dropdown lists every aircraft owner, with `null` shown as "All Airlines". The slider covers all of March 1, 2026, in one-minute steps.
```js
owners = [...new Set(flights.map(d => d.owner))]

viewof pickAirline = Inputs.select([null, ...owners], {
  value: null,
  label: "Airline",
  format: d => { if (d == null) { return "All Airlines" } else { return d } }
})

minTime = new Date("2026-03-01T00:00:00Z")
maxTime = new Date("2026-03-01T24:00:00Z")

viewof myTimeSelection = timeRange(minTime, maxTime, {interval: "minute", label: "Time Range"})
```

**Step 2: a first version that only filters by airline.**
```js
dropdownfilter = {
  if (pickAirline == null) { return flights }
  else { return flights.filter(d => d.owner == pickAirline) }
}
```

**Step 3: the final combined filter.** This applies the airline filter first, then keeps the flights whose departure falls inside the selected time range. Because `flightCounts` reads from `bothFilters`, Observable re-runs the map and the matrix automatically whenever either input changes.
```js
bothFilters = {
  // Airline filter (dropdown)
  let chosenAirline;
  if (pickAirline == null) {
    chosenAirline = flights                       // "All Airlines"
  } else {
    chosenAirline = flights.filter(d => d.owner == pickAirline)
  }

  // Time range filter
  let chosenRange = chosenAirline.filter(d => {
    const startTime = myTimeSelection[0]
    const endTime = myTimeSelection[1]
    const departureCheck = new Date(d.departure_dt)
    return departureCheck >= startTime && departureCheck <= endTime
  })

  return chosenRange
}
```

![Map and matrix filtered to Southwest Airlines only](images/part2-airline-filter.png)

*Part 2 - Airline filter set to Southwest Airlines: both views redraw with only Southwest's routes, and the matrix color legend rescales from 10-30 down to 2-10 flights*

### Part 3 - Linked highlighting
**Goal:** hovering over the matrix should highlight the matching elements on the map.

**Step 1: bind data to the elements Plot drew.** Plot renders SVG but doesn't keep data attached for D3. So I selected the elements by the class names set earlier and re-bound the same arrays in the same order. That gives every cell, arrow, airport and axis label its data back.
```js
const cells  = d3.select(adjMatrix).selectAll(".edges rect").data(flightCounts);
const lines  = d3.select(map).selectAll(".arrows path").data(flightCounts);
const points = d3.select(map).selectAll(".airports circle").data(largeAirports);
const xLabels = d3.select(adjMatrix).selectAll('g[aria-label="x-axis tick label"] text').data(largeAirportCodesSorted);
const yLabels = d3.select(adjMatrix).selectAll('g[aria-label="y-axis tick label"] text').data(largeAirportCodesSorted);
```

**Step 2: cell → route and airports.** Hovering over a cell highlights that cell, the arrow with the same start and end (raised above the others), and both airports. Moving the pointer away clears everything.
```js
cells.on("pointerover", function(event, d) {
  d3.select(event.currentTarget).classed("highlight", true);
  lines.filter(dd => dd.start == d.start && dd.end == d.end).classed("highlight", true).raise();
  points.filter(dd => dd.properties.loc_id == d.start || dd.properties.loc_id == d.end).classed("highlight", true);
});

cells.on("pointerout", function(event, d) {
  d3.select(event.currentTarget).classed("highlight", false);
  lines.classed("highlight", false);
  points.classed("highlight", false);
});
```

![Hovering one matrix cell highlights a single cross-country route on the map](images/part3-cell-highlight.png)

*Part 3 - Cell → route: hovering over one matrix cell (red box) highlights that single route on the map, with all airlines shown*

**Step 3: airport code → all of its routes.** Hovering over a column label (a destination) highlights every arrow *into* that airport. Hovering over a row label (an origin) highlights every arrow *out of* it.
```js
xLabels.on("pointerover", function(event, d) {
  d3.select(event.currentTarget).classed("highlight", true);
  lines.filter(dd => dd.end == d).classed("highlight", true).raise();
  points.filter(dd => dd.properties.loc_id == d).classed("highlight", true);
});

yLabels.on("pointerover", function(event, d) {
  d3.select(event.currentTarget).classed("highlight", true);
  lines.filter(dd => dd.start == d).classed("highlight", true).raise();
  points.filter(dd => dd.properties.loc_id == d).classed("highlight", true);
});
// (matching pointerout handlers clear the highlights)
```

![Hovering a destination column label highlights every route into that airport](images/part3-destination-label.png)

*Part 3 - Destination label: hovering over a column label at the top of the matrix highlights every route flying into that airport*

![Hovering an origin row label highlights every route out of that airport](images/part3-origin-label.png)

*Part 3 - Origin label: hovering over a row label on the left of the matrix highlights every route departing from that airport*

**Step 4: highlight styles.** These use the stroke and outline, so the cell's fill color (which encodes the count) stays visible.
```css
.edges rect.highlight      { stroke: red; }
.arrows path.highlight     { stroke: red; stroke-width: 3px; }
.airports circle.highlight { fill: orange; }
```

### Part 4 - Hexbin density map
**Goal:** summarize more than 6 million aircraft position reports, which is far too many to draw as individual points, by binning them into hexagons.

**Step 1: query the Parquet file with DuckDB.** DuckDB runs in the browser and reads the Parquet file straight from its URL.
```js
client = {
  const client = await DuckDBClient.of();
  await client.sql`
    CREATE VIEW flight_paths AS SELECT * FROM read_parquet(".../us-flights-thin-2026-03-01.parquet");
  `;
  return client;
}

flightPaths = client.sql`SELECT * from flight_paths;`
```

**Step 2: hexbin with a log color scale.** `Plot.hexbin` counts the points in each hexagon. Busy corridors have thousands of times more reports than quiet areas, so a log scale is needed to show both. State outlines are drawn last so they sit on top of the hexagons.
```js
mapHex = Plot.plot({
  projection: {type: "albers", domain: airports},
  color: {scheme: "Magma", legend: true, label: "Flight Density", type: "log"},
  marks: [
    Plot.dot(flightPaths, Plot.hexbin({fill: "count"}, {x: "lon", y: "lat", binWidth: 7})),
    Plot.geo(states, {stroke: "white"})   // outlines on top of the hexagons
  ],
  width: 1000
})
```

![Hexbin map of US flight path density on a log Magma color scale](images/hexbin.png)

*Part 4 - Hexbin density map of 6+ million aircraft position reports (log Magma scale)*

**Notes from tuning the hexbin:**
- A linear scale (the default) hid most of the detail. A log scale with the Magma scheme showed the flight corridors clearly.
- A larger `binWidth` makes bigger hexagons, which blur the individual flight paths.
- `Plot.geo` has to come after `Plot.dot`, or the state outlines end up hidden behind the hexagons.

**Data**
---
ADS-B flight tracking data from [adsb.lol](https://adsb.lol/) for March 1, 2026: flights, aircraft position reports, and primary US passenger airports.

**Lessons learned**
---
Coordinating several views with shared reactive filters, binding D3 event handlers to elements generated by Plot for linked highlighting, querying large files in the browser with DuckDB, and using hexbins with a log scale to show density in a dataset with millions of rows.
