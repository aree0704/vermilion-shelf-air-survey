// Lays out the whole flying HUD on the 2D canvas, in a 1280x720 design space scaled to the
// screen. The chase view frames the centre with edge panels; the cockpit view puts the instrument
// panel across the bottom and keeps the big readouts and mission state above it.
import { drawSpeedReadout, drawAltitudeReadout, drawHeadingReadout } from './hud-readouts.js';
import { drawAttitudeIndicator } from './attitude-indicator.js';
import { drawHeadingTape } from './heading-tape.js';
import { drawSystemsPanel } from './systems-panel.js';
import { drawMissionPanel, missionPanelHeight } from './mission-panel.js';
import { drawCallouts, drawTicker } from './callout-banner.js';
import { drawControlsStrip } from './controls-strip.js';
import { drawMinimap } from './minimap.js';
import { drawTargetMarker } from './target-marker.js';
import { drawCockpitPanel } from './cockpit-panel.js';
import { drawGlideslopeIndicator } from './glideslope-indicator.js';
import { drawRadioLine, radioOnAir, RADIO_HEIGHT } from './radio-line.js';
import { drawScorePopup, streakTag } from './score-popup.js';
import { noseHeading } from '../flight/aircraft-state.js';
import { COLORS, text, FONT_VALUE, panel, outlinedText } from './hud-style.js';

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
  if (view.cockpit) {
    drawTargetMarker(ctx, view.project, hud.target, view.eye, W, H, view.session.mission.targetLabel || 'GATE',
      [[16, 46, 340, 186], [W / 2 - 262, 44, 524, 56], [0, H * 0.6, W, H * 0.4], [W / 2 - 300, 166, 600, RADIO_HEIGHT]]);
    drawRadioLine(ctx, view.session.radio, view.session.elapsed, W / 2, 166, 600);
    drawCockpitPanel(ctx, plane, W, H, bearing, hud.approachField);
    // Glass readout strip so altitude, speed and heading read at a glance.
    const knots = Math.round(plane.airspeed * 1.94384);
    const feet = Math.round(plane.position[1] * 3.28084);
    const hdg = String(Math.round(((heading * 180) / Math.PI + 360) % 360)).padStart(3, '0');
    panel(ctx, W / 2 - 260, 46, 520, 52, { accent: COLORS.accent });
    text(ctx, `SPD ${knots} KT`, W / 2 - 245, 82, 28, COLORS.text, 'left', FONT_VALUE);
    text(ctx, `ALT ${feet.toLocaleString('en-US')}`, W / 2 + 10, 82, 28, COLORS.text, 'center', FONT_VALUE);
    text(ctx, `HDG ${hdg}°`, W / 2 + 245, 82, 28, COLORS.text, 'right', FONT_VALUE);
    // Whatever the annunciator lamps already say is not repeated as a banner: one banner at most.
    const folded = /^(LOW FUEL|GEAR|ON GLIDESLOPE|ON SLOPE|STALL|FLAPS|BRAKES|ON CENTRELINE|ON LINE|ABOVE|BELOW|HIGH|LOW ON|SLOPE)/;
    drawCallouts(ctx, view.callouts.filter((c) => !folded.test(c.text)).slice(0, 1), W / 2, 112);
    drawMissionPanel(ctx, view.session.mission, view.missionNumber, view.missionCount, hud, view.atmosphereLabel, [], 16, 46);
    drawTicker(ctx, view.session.messages, view.session.elapsed, W / 2, 420);
    return;
  }
  const panelH = missionPanelHeight(view.roster.length);
  const spdY = 12 + panelH + 10;
  drawHeadingTape(ctx, heading, bearing, W / 2, 12, 440);
  drawHeadingReadout(ctx, heading, W / 2, 62);
  drawMissionPanel(ctx, view.session.mission, view.missionNumber, view.missionCount, hud, view.atmosphereLabel, view.roster, 16, 12, streakTag(view.session.state));
  drawMinimap(ctx, view.minimap, plane, hud, view.session.state.rings, W - 190, 16, 172);
  drawSpeedReadout(ctx, plane, 16, spdY);
  drawAltitudeReadout(ctx, plane, W - 212, 236);
  drawAttitudeIndicator(ctx, plane, 104, H - 150, 76);
  drawGlideslopeIndicator(ctx, hud.approachField, plane, 104, H - 150, 76);
  drawSystemsPanel(ctx, plane, W - 278, H - 282);
  drawControlsStrip(ctx, 200, H - 42, W - 490);
  const blocked = [
    [W / 2 - 222, 10, 444, 108], [16, 12, 340, panelH], [W - 198, 8, 188, 212],
    [16, spdY, 176, 140], [W - 212, 236, 196, 140], [18, H - 236, 172, 172],
    [W - 278, H - 282, 262, 236], [200, H - 44, W - 490, 36],
  ];
  if (view.callouts.length) blocked.push([W / 2 - 240, 124, 480, 54]);
  // The radio line sits under the callout (or in its place), between the mission panel and the
  // altitude readout.
  const radioY = view.callouts.length ? 184 : 128;
  const onAir = radioOnAir(view.session.radio, view.session.elapsed);
  if (onAir) blocked.push([W / 2 - 275, radioY, 550, RADIO_HEIGHT]);
  drawTargetMarker(ctx, view.project, hud.target, view.eye, W, H, view.session.mission.targetLabel || 'GATE', blocked);
  drawCallouts(ctx, view.callouts, W / 2, 128);
  drawRadioLine(ctx, view.session.radio, view.session.elapsed, W / 2, radioY, 550);
  // The points for the gate just threaded float beside the next gate, right of centre and clear of
  // the panels (left of the altitude readout, under the radio line).
  drawScorePopup(ctx, view.session, W / 2 + 150, radioY + 110);
  drawTicker(ctx, view.session.messages, view.session.elapsed, W / 2, H - 52);
  drawCrashBanner(ctx, plane, W, H);
}

/** The moment of ground contact reads at once: a big CRASH word and the cause, before the debrief. */
function drawCrashBanner(ctx, plane, W, H) {
  if (!plane.crashed || !plane.crash) return;
  panel(ctx, W / 2 - 300, H / 2 - 74, 600, 118, { accent: COLORS.bad, fill: 'rgba(40, 8, 6, 0.82)' });
  outlinedText(ctx, 'CRASH', W / 2, H / 2 - 18, 54, COLORS.bad, 'center');
  outlinedText(ctx, String(plane.crash.cause).toUpperCase(), W / 2, H / 2 + 24, 22, COLORS.text, 'center');
}
