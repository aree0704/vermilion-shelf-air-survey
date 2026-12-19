// Lays out the whole flying HUD on the 2D canvas, in a 1280x720 design space scaled to the
// screen. The chase view frames the centre with edge panels; the cockpit view puts the instrument
// panel across the bottom and keeps the big readouts and mission state above it.
import { drawSpeedReadout, drawAltitudeReadout, drawHeadingReadout } from './hud-readouts.js';
import { drawAttitudeIndicator } from './attitude-indicator.js';
import { drawHeadingTape } from './heading-tape.js';
import { drawSystemsPanel } from './systems-panel.js';
import { drawMissionPanel } from './mission-panel.js';
import { drawCallouts, drawTicker } from './callout-banner.js';
import { drawControlsStrip } from './controls-strip.js';
import { drawMinimap } from './minimap.js';
import { drawTargetMarker } from './target-marker.js';
import { drawCockpitPanel } from './cockpit-panel.js';
import { drawGlideslopeIndicator } from './glideslope-indicator.js';
import { noseHeading } from '../flight/aircraft-state.js';
import { COLORS, text, FONT_VALUE, panel } from './hud-style.js';

export const DESIGN_WIDTH = 1280;
export const DESIGN_HEIGHT = 720;

function bearingTo(plane, target) {
  if (!target) return null;
  return Math.atan2(target[0] - plane.position[0], -(target[2] - plane.position[2]));
}

/**
 * Draw the flying HUD. `view`: { session, hud, callouts, roster, missionNumber, missionCount,
 * atmosphereLabel, minimap, viewProj, eye, cockpit, paused }.
 */
export function drawFlightHud(ctx, view) {
  const plane = view.session.plane;
  const hud = view.hud;
  const heading = noseHeading(plane);
  const bearing = bearingTo(plane, hud.target);
  const W = DESIGN_WIDTH, H = DESIGN_HEIGHT;
  drawTargetMarker(ctx, view.project, hud.target, view.eye, W, H, view.session.mission.targetLabel || 'GATE');
  if (view.cockpit) {
    drawCockpitPanel(ctx, plane, W, H, bearing, hud.approachField);
    // Glass readout strip so altitude, speed and heading read at a glance.
    const knots = Math.round(plane.airspeed * 1.94384);
    const feet = Math.round(plane.position[1] * 3.28084);
    const hdg = String(Math.round(((heading * 180) / Math.PI + 360) % 360)).padStart(3, '0');
    panel(ctx, W / 2 - 260, 46, 520, 52, { accent: COLORS.accent });
    text(ctx, `SPD ${knots} KT`, W / 2 - 245, 82, 28, COLORS.text, 'left', FONT_VALUE);
    text(ctx, `ALT ${feet.toLocaleString('en-US')}`, W / 2 + 10, 82, 28, COLORS.text, 'center', FONT_VALUE);
    text(ctx, `HDG ${hdg}°`, W / 2 + 245, 82, 28, COLORS.text, 'right', FONT_VALUE);
    drawCallouts(ctx, view.callouts, W / 2, 112);
    drawMissionPanel(ctx, view.session.mission, view.missionNumber, view.missionCount, hud, view.atmosphereLabel, [], 16, 46);
    drawTicker(ctx, view.session.messages, view.session.elapsed, W / 2, 420);
    return;
  }
  drawHeadingTape(ctx, heading, bearing, W / 2, 12, 440);
  drawHeadingReadout(ctx, heading, W / 2, 62);
  drawCallouts(ctx, view.callouts, W / 2, 128);
  drawMissionPanel(ctx, view.session.mission, view.missionNumber, view.missionCount, hud, view.atmosphereLabel, view.roster, 16, 12);
  drawMinimap(ctx, view.minimap, plane, hud, view.session.state.rings, W - 190, 16, 172);
  drawSpeedReadout(ctx, plane, 16, 300 + view.roster.length * 21 - 84);
  drawAltitudeReadout(ctx, plane, W - 212, 236);
  drawAttitudeIndicator(ctx, plane, 104, H - 150, 76);
  drawGlideslopeIndicator(ctx, hud.approachField, plane, 104, H - 150, 76);
  drawSystemsPanel(ctx, plane, W - 278, H - 282);
  drawTicker(ctx, view.session.messages, view.session.elapsed, W / 2, H - 52);
  drawControlsStrip(ctx, 200, H - 42, W - 490);
}
