import define1 from "./4f3615c7e4d21e01@257.js";

function _1(htl){return(
htl.html`<style>
#info.box {
  display: flex;
  justify-content: space-between;
  font-family: Arial;
}
  
#left .name {
  color: green;
}
#right {
  text-align: right;
}
#right .course-title,
       .date  {
  color: Red;
  font-style: italic;
  font-weight: normal;
}

#middle .assign {
  align-content:end;
}
</style>

<div id="info"
  <div class="box">
    <div id="left"> <!-- My info -->
      <h3 class="name">Alexander Cadena</h3>
    </div>
    <div id="middle">
      <h1 class="assign">Assignment 5</h1>
    </div>
    <div id="right">  <!-- Class Info -->
      <h3 class="course-title">Data Visualization</h4>
      <h4 class="date">2026-04-24</h4>
    </div>
  </div>
</div>`
)}

function _states(d3){return(
d3.json("https://gist.githubusercontent.com/dakoop/771a0c3ca9c75c7c7fdc33b12b578724/raw/025cbd5dd1a263659bfb62594d0fe0463e008283/us-states.geosjson")
)}

async function _flights(d3){return(
(await d3.json("https://raw.githubusercontent.com/dakoop/niu-cs627-2026sp/refs/heads/main/a5/flights-2026-03-01.json")).map(d => ({...d, departure_dt: new Date(d.departure_dt + "Z"), arrival_dt: new Date(d.arrival_dt + "Z")}))
)}

function _airports(d3){return(
d3.json("https://raw.githubusercontent.com/dakoop/niu-cs627-2026sp/refs/heads/main/a5/airports.geojson")
)}

function _airportLookup(airports){return(
new Map(airports.features.map(d => [d.properties.loc_id, d.properties]))
)}

function _airportCounts(d3,flights){return(
d3.rollup(flights.flatMap(d => [d.origin_apt, d.dest_apt]), v => v.length, d => d)
)}

function _LARGE_THRESHOLD(){return(
100
)}

function _largeAirportCodes(airportCounts,LARGE_THRESHOLD){return(
new Set([...airportCounts].filter(([apt, count]) => count > LARGE_THRESHOLD).map(([apt, count]) => apt))
)}

function _largeAirportCodesSorted(largeAirportCodes){return(
[...largeAirportCodes].sort()
)}

function _largeAirports(airports,largeAirportCodes){return(
airports.features.filter(d => largeAirportCodes.has(d.properties.loc_id))
)}

function _flightCounts(d3,bothFilters,largeAirportCodes)
{
  const flightsRollup = d3.flatRollup(
    bothFilters.filter(d => largeAirportCodes.has(d.origin_apt) && largeAirportCodes.has(d.dest_apt)),
    v => v.length,
    d => d.origin_apt,
    d => d.dest_apt
  );
  const flightObjects = flightsRollup.map((d) => ({
    start: d[0],
    end: d[1],
    count: d[2]
  }));
  return d3.sort(flightObjects, (d) => [d.start, d.end]);
}


function _map(Plot,airports,states,flightCounts,airportLookup,largeAirports){return(
Plot.plot({
  projection: {
    type: "albers",
    domain: airports
  },
  inset: 20,
  marks: [
    Plot.geo(states, { fill: "white", title: "name", stroke: "gray" }),
    Plot.arrow(flightCounts, {
      x1: (d) => airportLookup.get(d.start).lon,
      y1: (d) => airportLookup.get(d.start).lat,
      x2: (d) => airportLookup.get(d.end).lon,
      y2: (d) => airportLookup.get(d.end).lat,
      z: (d) => [d.start,d.end],
      bend: true,
      insetEnd: 6,
      insetStart: 3,
      strokeWidth: (d) => 1.5 * Math.log10(d.count),
      title: (d) => `${d.start} -> ${d.end}`,
      className: "arrows"
    }),
    Plot.dot(largeAirports, {
      x: "lon",
      y: "lat",
      r: 3,
      sort: null,
      fill: "black",
      className: "airports"
    })    
  ],
  //height: 800
  width: 1000
})
)}

function _adjMatrix(Plot,largeAirportCodesSorted,flightCounts){return(
Plot.plot({
  height: 800,
  width: 800,
  padding: 0.05,
  x: {
    axis: "top",
    tickRotate: -90,
    domain: largeAirportCodesSorted
  },
  y: {
    domain: largeAirportCodesSorted
  },
  color: {
    scheme: "greens",
    legend: true,
    label: "Number of flights between each destinations"
  },
  marks: [
    Plot.cell(flightCounts, {
      x: d => d.end,
      y: d => d.start,
      fill: d => d.count,
      z: d => [d.start,d.end],
      title: d => `${d.start} -> ${d.end}`,
      className: "edges",
    }),
  ],
  marginLeft: 40,
  marginTop: 40,
})
)}

function _14(md){return(
md`### Parts 1 & 2 (Multiple View & Filtering)
Create the multiple view visualization with both the map and matrix defined above. Add color to the matrix and add the two filters.`
)}

function _owners(flights){return(
[...new Set(flights.map(d => d.owner))]
)}

function _dropdownfilter(pickAirline,flights)
{
  if(pickAirline == null)
  {
    return flights
  }
  else 
  {
    return flights.filter(d => {
      if (d.owner == pickAirline)
      {
        return true
      }
      else
      {
        return false
      }
    })
  }
}


function _minTime(){return(
new Date("2026-03-01T00:00:00Z")
)}

function _maxTime(){return(
new Date("2026-03-01T24:00:00Z")
)}

function _bothFilters(pickAirline,flights,myTimeSelection)
{

// Airline Filter (dropmenu)
  
  // Variable to hold the chosen airline from dropmenu
  let chosenAirline;

  // "All Airlines is the same as null"
  // Check if "All airlines was selected"
  if(pickAirline == null)
  {
    // All Airlines was selected 
    chosenAirline = flights // use the entire flights data
  }
  else 
  {
    // Filter the flights data to match the Airline that was picked
    chosenAirline = flights.filter(d => {

      // Match the picked Airline to the owner key in the dataset
      if (d.owner == pickAirline)
      {
        return true
      }
      else
      {
        return false
      }
    })
  }

// Time Range Filter

  let chosenRange = chosenAirline.filter(d => {

    // Getting the start time based on the range slider
    const startTime = myTimeSelection[0]

    // Getting the end time based on the range slider
    const endTime = myTimeSelection[1]

    // Assign the flights departure time to variable
    const departureCheck = new Date(d.departure_dt)

    // Check if the flights fall within the selected range
    if(departureCheck >= startTime && departureCheck <= endTime)
    {
      return true
    }
    else
    {
      return false
    }
  })

  // Returns the specific data set after filtering
  return chosenRange
}


function _21(md){return(
md`### Part 3 (Linked Highlighting)`
)}

function _dataJoin(d3,adjMatrix,flightCounts,map,largeAirports,largeAirportCodesSorted)
{
  // combined; // the name of the cell with your multiple view visualization

  const cells = d3.select(adjMatrix).selectAll(".edges rect").data(flightCounts);
  const lines = d3.select(map).selectAll(".arrows path").data(flightCounts);
  const points = d3.select(map).selectAll(".airports circle").data(largeAirports);
  const xLabels = d3.select(adjMatrix).selectAll('g[aria-label="x-axis tick label"] text').data(largeAirportCodesSorted);
  const yLabels = d3.select(adjMatrix).selectAll('g[aria-label="y-axis tick label"] text').data(largeAirportCodesSorted);

  return null;
}


function _23(dataJoin,d3,adjMatrix,flightCounts,map,largeAirports,largeAirportCodesSorted)
{
  dataJoin;

  // code for linked highliting

  const cells = d3.select(adjMatrix).selectAll(".edges rect").data(flightCounts);
  const lines = d3.select(map).selectAll(".arrows path").data(flightCounts);
  const points = d3.select(map).selectAll(".airports circle").data(largeAirports);

  const xLabels = d3.select(adjMatrix).selectAll('g[aria-label="x-axis tick label"] text').data(largeAirportCodesSorted);
  const yLabels = d3.select(adjMatrix).selectAll('g[aria-label="y-axis tick label"] text').data(largeAirportCodesSorted);

  // Hovering over the matrix
  cells.on("pointerover", function(event, d) {

    // Highlights the cell being hovered within the matrix
    d3.select(event.currentTarget).classed("highlight", true);

    // Highlights the arrow that match the starting and end of the hover cell (flightsCounts)
    lines.filter(dd => dd.start == d.start && dd.end == d.end).classed("highlight", true).raise();

    // Highlights the given location of the starting and ending aiport 
    points.filter(dd => dd.properties.loc_id == d.start || dd.properties.loc_id == d.end).classed("highlight",        true);
  });

  // Removing highlights when not hovering over a cell
  cells.on("pointerout", function(event, d) {

    d3.select(event.currentTarget).classed("highlight", false);

    lines.classed("highlight", false);
    
    points.classed("highlight", false);

  });

  // Hovering over the xLabels in the matrix
  xLabels.on("pointerover", function(event, d) {

    // Highlights the specific label being hovered (xLabel)
    d3.select(event.currentTarget).classed("highlight", true);

    // Highlights the arrows (paths) that have the hovered airport as their end location
    lines.filter(dd => dd.end == d).classed("highlight", true).raise();

    // Highlights the airport being hovered
    points.filter(dd => dd.properties.loc_id == d).classed("highlight",true);

  });
  
  // Removing highlights when not hovering over a xLabels
  xLabels.on("pointerout", function(event, d) {
    
    d3.select(event.currentTarget).classed("highlight", false);
    
    lines.classed("highlight", false);
    
    points.classed("highlight", false);

  });

  // Hovering over the xLabels in the matrix
  yLabels.on("pointerover", function(event, d) {

    // Highlights the specific label being hovered (yLabel)
    d3.select(event.currentTarget).classed("highlight", true);

    // Highlights the arrows (paths) that have the hovered airport as their strat location
    lines.filter(dd => dd.start == d).classed("highlight", true).raise();

    // Highlights the airport being hovered
    points.filter(dd => dd.properties.loc_id == d).classed("highlight",true);

  });
  
  // Removing highlights when not hovering over a xLabels
  yLabels.on("pointerout", function(event, d) {
    
    d3.select(event.currentTarget).classed("highlight", false);
    
    lines.classed("highlight", false);
    
    points.classed("highlight", false);

  });
}


function _24(htl){return(
htl.html`<style>

  .edges rect.highlight {
    stroke: red;
  }

  .arrows path.highlight {
    stroke:red;
    stroke-width: 3px;
  }

  .airports circle.highlight {
    fill:orange
  }
  
</style>`
)}

function _25(map,adjMatrix,htl){return(
htl.html`<style>
  .flights {
    display: flex;
  }
</style>
  
<div class="flights">
  ${map}
  ${adjMatrix}
</div>`
)}

function _pickAirline(Inputs,owners){return(
Inputs.select(
  [null, ...owners], 
  {value: null, 
   label: "Airline",
   format: d => {
     
     if ( d == null) 
     { return "All Airlines"}
     
     else
     {return d}
    }
  })
)}

function _myTimeSelection(timeRange,minTime,maxTime){return(
timeRange(
    minTime,
    maxTime,
    {interval: "minute",
     label:"Time Range"}
  )
)}

function _28(md){return(
md`### Part 4 (Hexbin)`
)}

async function _client(DuckDBClient)
{
  const client = await DuckDBClient.of();
  await client.sql`
    CREATE VIEW flight_paths AS SELECT * FROM read_parquet("https://raw.githubusercontent.com/dakoop/niu-cs627-2026sp/refs/heads/main/a5/us-flights-thin-2026-03-01.parquet");
  `;
  return client;
}


function _flightPaths(client){return(
client.sql`SELECT * from flight_paths;`
)}

function _mapHex(Plot,airports,flightPaths,states){return(
Plot.plot({
  projection: {
    type: "albers",
    domain: airports
  },
  color:{
    scheme: "Magma",
    legend: true,
    label: "Flight Density",
    type: "log"

  },
  marks: [
        
    Plot.dot(flightPaths, Plot.hexbin ({ fill: "count"},
                                         {x: "lon", y:"lat",
                                         binWidth: 7})),
    // Outline of the states
    Plot.geo(states, {stroke: "white"})
  ],
  //height: 800
  width: 1000
})
)}

function _32(md){return(
md`Notes:

-linear is default
-log matches the example
-magma matches the example
-the larger the bin width the larger the hexagon
-the larger the bin width the less pronounced the flight paths
-plot.geo has to be placed after plot.dot or else it is hidden behind the hex output`
)}

export default function define(runtime, observer) {
  const main = runtime.module();
  main.variable(observer()).define(["htl"], _1);
  main.variable(observer("states")).define("states", ["d3"], _states);
  main.variable(observer("flights")).define("flights", ["d3"], _flights);
  main.variable(observer("airports")).define("airports", ["d3"], _airports);
  main.variable(observer("airportLookup")).define("airportLookup", ["airports"], _airportLookup);
  main.variable(observer("airportCounts")).define("airportCounts", ["d3","flights"], _airportCounts);
  main.variable(observer("LARGE_THRESHOLD")).define("LARGE_THRESHOLD", _LARGE_THRESHOLD);
  main.variable(observer("largeAirportCodes")).define("largeAirportCodes", ["airportCounts","LARGE_THRESHOLD"], _largeAirportCodes);
  main.variable(observer("largeAirportCodesSorted")).define("largeAirportCodesSorted", ["largeAirportCodes"], _largeAirportCodesSorted);
  main.variable(observer("largeAirports")).define("largeAirports", ["airports","largeAirportCodes"], _largeAirports);
  main.variable(observer("flightCounts")).define("flightCounts", ["d3","bothFilters","largeAirportCodes"], _flightCounts);
  main.variable(observer("map")).define("map", ["Plot","airports","states","flightCounts","airportLookup","largeAirports"], _map);
  main.variable(observer("adjMatrix")).define("adjMatrix", ["Plot","largeAirportCodesSorted","flightCounts"], _adjMatrix);
  main.variable(observer()).define(["md"], _14);
  main.variable(observer("owners")).define("owners", ["flights"], _owners);
  main.variable(observer("dropdownfilter")).define("dropdownfilter", ["pickAirline","flights"], _dropdownfilter);
  const child1 = runtime.module(define1);
  main.import("timeRange", child1);
  main.variable(observer("minTime")).define("minTime", _minTime);
  main.variable(observer("maxTime")).define("maxTime", _maxTime);
  main.variable(observer("bothFilters")).define("bothFilters", ["pickAirline","flights","myTimeSelection"], _bothFilters);
  main.variable(observer()).define(["md"], _21);
  main.variable(observer("dataJoin")).define("dataJoin", ["d3","adjMatrix","flightCounts","map","largeAirports","largeAirportCodesSorted"], _dataJoin);
  main.variable(observer()).define(["dataJoin","d3","adjMatrix","flightCounts","map","largeAirports","largeAirportCodesSorted"], _23);
  main.variable(observer()).define(["htl"], _24);
  main.variable(observer()).define(["map","adjMatrix","htl"], _25);
  main.variable(observer("viewof pickAirline")).define("viewof pickAirline", ["Inputs","owners"], _pickAirline);
  main.variable(observer("pickAirline")).define("pickAirline", ["Generators", "viewof pickAirline"], (G, _) => G.input(_));
  main.variable(observer("viewof myTimeSelection")).define("viewof myTimeSelection", ["timeRange","minTime","maxTime"], _myTimeSelection);
  main.variable(observer("myTimeSelection")).define("myTimeSelection", ["Generators", "viewof myTimeSelection"], (G, _) => G.input(_));
  main.variable(observer()).define(["md"], _28);
  main.variable(observer("client")).define("client", ["DuckDBClient"], _client);
  main.variable(observer("flightPaths")).define("flightPaths", ["client"], _flightPaths);
  main.variable(observer("mapHex")).define("mapHex", ["Plot","airports","flightPaths","states"], _mapHex);
  main.variable(observer()).define(["md"], _32);
  return main;
}
