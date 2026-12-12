export function summarizeRaces(races) {
  const valid = (Array.isArray(races) ? races : []).filter(race =>
    race && typeof race === "object" &&
    Number.isFinite(Number(race.distance)) && Number(race.distance) >= 0 &&
    Number.isFinite(Number(race.durationMs)) && Number(race.durationMs) > 0 &&
    Number.isFinite(Number(race.collisions)) && Number(race.collisions) >= 0 &&
    Number.isFinite(Number(race.score))
  ).map(race => ({
    ...race,
    distance:Number(race.distance),
    durationMs:Number(race.durationMs),
    collisions:Math.floor(Number(race.collisions)),
    score:Number(race.score)
  }));
  const fastest = [...valid].sort((a,b) => a.durationMs-b.durationMs || b.distance-a.distance);
  const cleanest = [...valid].sort((a,b) => a.collisions-b.collisions || b.score-a.score || a.durationMs-b.durationMs);
  const highestScore = [...valid].sort((a,b) => b.score-a.score || a.durationMs-b.durationMs);
  const recentRaces = [...valid].sort((a,b) => (Date.parse(b.date || "") || 0)-(Date.parse(a.date || "") || 0)).slice(0,5);
  const totalDistance = valid.reduce((sum,race) => sum+race.distance,0);
  return {
    totalRaces:valid.length,
    totalDistance:Number(totalDistance.toFixed(2)),
    averageDistance:valid.length ? Number((totalDistance/valid.length).toFixed(2)) : 0,
    bestDistance:valid.reduce((best,race) => Math.max(best,race.distance),0),
    fastestRace:fastest[0] || null,
    cleanestRace:cleanest[0] || null,
    highestScoreRace:highestScore[0] || null,
    recentRaces
  };
}
