// The plain-words callouts in the middle of the HUD: stall, terrain, fuel, engine, gear and the
// approach (glideslope and centre line), ranked so the most urgent shows first.
import { add, scale } from '../core/math3d.js';
import { isFuelLow, enduranceSeconds } from '../flight/fuel.js';
import { bankAngle } from '../flight/aircraft-state.js';
import { approachGuide } from '../flight/autopilot.js';
import { UNITS } from '../core/config.js';

const RANK = { bad: 0, warn: 1, good: 2, info: 3 };

/** Callouts for the aircraft and the mission's own HUD state: [{ text, tone }], most urgent first. */
export function statusCallouts(plane, hud, heightmap) {
  const list = [];
  if (plane.crashed) return list;
  if (!plane.onGround && plane.stalled) list.push({ text: 'STALL · NOSE DOWN', tone: 'bad' });
  else if (!plane.onGround && plane.stall > 0.25) list.push({ text: 'STALL WARNING', tone: 'bad' });
  if (!plane.onGround && plane.airspeed > 8) {
    const ahead = add(plane.position, scale(plane.velocity, 6));
    const ground = Math.max(heightmap.heightAt(ahead[0], ahead[2]), heightmap.waterLevel);
    if (ahead[1] < ground + 5 && plane.verticalSpeed < 1 && !(hud && hud.approachField && plane.gearDown)) list.push({ text: 'TERRAIN · PULL UP', tone: 'bad' });
  }
  if (plane.gForce > 4.4) list.push({ text: `OVERSTRESS ${plane.gForce.toFixed(1)} G`, tone: 'bad' });
  if (!plane.engineRunning) list.push({ text: plane.fuel <= 0 ? 'FUEL OUT · GLIDE' : 'ENGINE OUT · GLIDE', tone: 'bad' });
  else if (isFuelLow(plane)) list.push({ text: `LOW FUEL · ${Math.round(enduranceSeconds(plane) / 60 * 10) / 10} MIN`, tone: 'warn' });
  if (plane.damage.engine > 40 && plane.engineRunning) list.push({ text: `ENGINE ${Math.round(plane.damage.engine)} % DAMAGED`, tone: 'warn' });
  if (Math.abs(bankAngle(plane)) > 1.05 && !plane.onGround) list.push({ text: 'BANK ANGLE', tone: 'warn' });
  if (hud && hud.callouts) list.push(...hud.callouts);
  if (hud && hud.approachField && !plane.onGround) {
    const guide = approachGuide(hud.approachField, plane.position[0], plane.position[2]);
    if (guide.distance > -200 && guide.distance < 4500 && Math.abs(guide.local.across) < 600) {
      const deviation = plane.position[1] - guide.height;
      if (Math.abs(deviation) < 8) list.push({ text: 'ON GLIDESLOPE', tone: 'good' });
      else list.push({ text: deviation > 0 ? `HIGH ON SLOPE +${Math.round(deviation * UNITS.feet)} FT` : `LOW ON SLOPE ${Math.round(deviation * UNITS.feet)} FT`, tone: 'warn' });
      if (Math.abs(guide.local.across) > 12) list.push({ text: `${guide.local.across > 0 ? 'RIGHT' : 'LEFT'} OF CENTRELINE ${Math.round(Math.abs(guide.local.across))} M`, tone: 'warn' });
      if (plane.gearPosition < 0.95 && guide.distance < 2500) list.push({ text: plane.gearDown ? 'GEAR IN TRANSIT' : 'GEAR UP · PRESS G', tone: plane.gearDown ? 'warn' : 'bad' });
      else if (guide.distance < 2500) list.push({ text: 'GEAR DOWN · 3 GREEN', tone: 'good' });
    }
  }
  if (plane.onGround && plane.brakes) list.push({ text: 'BRAKES', tone: 'info' });
  list.sort((a, b) => RANK[a.tone] - RANK[b.tone]);
  return list;
}
