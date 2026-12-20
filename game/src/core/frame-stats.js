// Frame timing for the test probe: the interval between frames, the main-thread work per frame
// (simulation, draw list, GL calls, HUD) and what the renderer drew, over the last few seconds.

const WINDOW = 180;

export function createFrameStats() {
  return { intervals: [], work: [], draws: 0, instances: 0, triangles: 0, chunkBuilds: 0 };
}

export function recordFrame(stats, intervalMs, workMs, rendererStats) {
  stats.intervals.push(intervalMs);
  stats.work.push(workMs);
  if (stats.intervals.length > WINDOW) {
    stats.intervals.shift();
    stats.work.shift();
  }
  if (rendererStats) {
    stats.draws = rendererStats.draws;
    stats.instances = rendererStats.instances;
    stats.triangles = rendererStats.triangles;
  }
}

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
}

const round = (v) => Math.round(v * 10) / 10;

/** Averages and worst cases over the window, in milliseconds. */
export function summarizeFrames(stats) {
  const n = stats.intervals.length;
  if (!n) return null;
  const avg = stats.intervals.reduce((a, b) => a + b, 0) / n;
  const workAvg = stats.work.reduce((a, b) => a + b, 0) / n;
  return {
    frames: n,
    fps: round(1000 / avg),
    avgMs: round(avg),
    p95Ms: round(percentile(stats.intervals, 0.95)),
    maxMs: round(Math.max(...stats.intervals)),
    workAvgMs: round(workAvg),
    workMaxMs: round(Math.max(...stats.work)),
    draws: stats.draws,
    instances: stats.instances,
    triangles: stats.triangles,
  };
}
