import test from "node:test";
import assert from "node:assert/strict";
import {summarizeRaces} from "../race-stats.mjs";

const races=[
  {driver:"Rookie",track:"Sardinia Coast Run",car:"Apex R",distance:4.2,durationMs:120000,collisions:0,score:4400,date:"2026-12-02T10:00:00.000Z"},
  {driver:"Rookie",track:"Midnight Ring",car:"Vortex GT",distance:5.1,durationMs:98000,collisions:2,score:5100,date:"2026-12-03T10:00:00.000Z"},
  {driver:"Rookie",track:"Highland Sprint",car:"Solstice X",distance:3.7,durationMs:105000,collisions:0,score:3900,date:"2026-12-01T10:00:00.000Z"}
];

test("race summary calculates totals, average and personal distance record",()=>{
 const summary=summarizeRaces(races);
 assert.equal(summary.totalRaces,3);
 assert.equal(summary.totalDistance,13);
 assert.equal(summary.averageDistance,4.33);
 assert.equal(summary.bestDistance,5.1);
});

test("race summary identifies fastest, cleanest and highest-score records",()=>{
 const summary=summarizeRaces(races);
 assert.equal(summary.fastestRace.track,"Midnight Ring");
 assert.equal(summary.cleanestRace.track,"Sardinia Coast Run");
 assert.equal(summary.highestScoreRace.track,"Midnight Ring");
});

test("recent race history is newest first and capped at five",()=>{
 const extra=Array.from({length:6},(_,i)=>({
  track:"Extra "+i,distance:1,durationMs:150000,collisions:1,score:1000,
  date:"2026-12-04T00:00:0"+i+".000Z"
 }));
 const summary=summarizeRaces([...races,...extra]);
 assert.equal(summary.recentRaces.length,5);
 assert.equal(summary.recentRaces[0].track,"Extra 5");
});

test("empty or malformed local history returns a safe empty summary",()=>{
 const summary=summarizeRaces([null,{}, {distance:"bad"}, {distance:2,durationMs:0,collisions:0,score:10}]);
 assert.deepEqual(summary,{
  totalRaces:0,totalDistance:0,averageDistance:0,bestDistance:0,
  fastestRace:null,cleanestRace:null,highestScoreRace:null,recentRaces:[]
 });
});
