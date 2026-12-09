import {
  BeamProfileKey,
  DeflectionResult,
  GantryConfig,
  KinematicsResult,
  WeldPathFilter,
  WeldSegment,
} from '../types/gantry';

export const DEFAULT_GANTRY_CONFIG: GantryConfig = {
  doorLengthMm: 2440,
  doorWidthMm: 762,
  centerMemberWidthMm: 150,
  doorThicknessMm: 45,
  xTravelMm: 2500,
  yTravelMm: 850,
  xBlockSpanMm: 360,
  useAuxSupportRail: true,
  beamProfile: '60x60x3',
  torchHeightMm: 15,
  xGearRatio: 5,
  xRackModule: 1.5,
  xPinionTeeth: 20,
  xMicrostep: 16,
  yDriveType: 'timing_belt',
  yPulleyTeeth: 20,
  yBeltPitchMm: 3,
  yRackModule: 1.0,
  yPinionTeeth: 20,
  yMicrostep: 16,
  weldSpeedMmPerMin: 480,
  arcStartDelayMs: 350,
  craterFillDelayMs: 400,
};

interface BeamSpec {
  label: string;
  heightMm: number;
  widthMm: number;
  wallMm: number;
  areaCm2: number;
  ixCm4: number;
  massKgPerM: number;
}

export const BEAM_SPECS: Record<BeamProfileKey, BeamSpec> = {
  '50x50x3': {
    label: '50 × 50 × 3 mm MS Square Pipe',
    heightMm: 50,
    widthMm: 50,
    wallMm: 3,
    areaCm2: 5.64,
    ixCm4: 20.6,
    massKgPerM: 4.43,
  },
  '60x60x3': {
    label: '60 × 60 × 3 mm MS Square Pipe',
    heightMm: 60,
    widthMm: 60,
    wallMm: 3,
    areaCm2: 6.84,
    ixCm4: 36.8,
    massKgPerM: 5.37,
  },
  '80x40x3': {
    label: '80 × 40 × 3 mm Rectangular RHS',
    heightMm: 80,
    widthMm: 40,
    wallMm: 3,
    areaCm2: 6.84,
    ixCm4: 53.4,
    massKgPerM: 5.37,
  },
  '80x80x4': {
    label: '80 × 80 × 4 mm Heavy Square Pipe',
    heightMm: 80,
    widthMm: 80,
    wallMm: 4,
    areaCm2: 12.16,
    ixCm4: 116.2,
    massKgPerM: 9.55,
  },
};

export function calculateKinematics(config: GantryConfig): KinematicsResult {
  const motorBaseSteps = 200; // 1.8 deg NEMA 23 / 17

  // X-Axis: NEMA 23 + Planetary Gearbox + Helical Rack & Pinion
  const xPitchCircumferenceMm = Math.PI * config.xRackModule * config.xPinionTeeth;
  const xStepsPerPinionRev = motorBaseSteps * config.xMicrostep * config.xGearRatio;
  const xStepsPerMm = xStepsPerPinionRev / xPitchCircumferenceMm;
  const xResolutionUm = 1000 / xStepsPerMm;

  // Y-Axis: Timing Belt or Small Rack & Pinion
  const yTravelPerRevMm =
    config.yDriveType === 'timing_belt'
      ? config.yPulleyTeeth * config.yBeltPitchMm
      : Math.PI * config.yRackModule * config.yPinionTeeth;
  const yStepsPerRev = motorBaseSteps * config.yMicrostep;
  const yStepsPerMm = yStepsPerRev / yTravelPerRevMm;
  const yResolutionUm = 1000 / yStepsPerMm;

  // Constant resultant velocity vector at 45 deg
  const weldSpeedMmPerSec = config.weldSpeedMmPerMin / 60;
  const invSqrt2 = Math.SQRT1_2;
  const vx45MmPerSec = weldSpeedMmPerSec * invSqrt2;
  const vy45MmPerSec = weldSpeedMmPerSec * invSqrt2;

  const xPulseHzAt45 = vx45MmPerSec * xStepsPerMm;
  const yPulseHzAt45 = vy45MmPerSec * yStepsPerMm;
  const totalPulseHzAt45 = xPulseHzAt45 + yPulseHzAt45;

  // Arduino Uno GRBL max reliable step rate ~ 30,000 Hz
  const arduinoGrblHeadroomOk = Math.max(xPulseHzAt45, yPulseHzAt45) < 28000;
  const xMaxTravelTimeSec = config.xTravelMm / Math.max(weldSpeedMmPerSec, 0.1);

  return {
    xStepsPerMm,
    yStepsPerMm,
    xResolutionUm,
    yResolutionUm,
    xPitchCircumferenceMm,
    yTravelPerRevMm,
    weldSpeedMmPerSec,
    vx45MmPerSec,
    vy45MmPerSec,
    xPulseHzAt45,
    yPulseHzAt45,
    totalPulseHzAt45,
    arduinoGrblHeadroomOk,
    xMaxTravelTimeSec,
  };
}

export function calculateDeflection(config: GantryConfig): DeflectionResult {
  const spec = BEAM_SPECS[config.beamProfile];
  // Steel E = 200 GPa = 200,000 N/mm^2
  const E = 200000;
  const I_mm4 = spec.ixCm4 * 10000; // 1 cm^4 = 10^4 mm^4
  const spanMm = config.yTravelMm + 160; // structural beam overhang beyond travel

  // Concentrated carriage + Panasonic 400A torch + cable whip drag (~6.5 kg = 64 N) + distributed beam self-weight
  const torchLoadN = 64;
  const beamWeightN = spec.massKgPerM * (spanMm / 1000) * 9.81;

  // Cantilever tip deflection: (P * L^3)/(3*E*I) + (w * L^4)/(8*E*I)
  const cantileverSagMm =
    (torchLoadN * Math.pow(spanMm, 3)) / (3 * E * I_mm4) +
    ((beamWeightN / spanMm) * Math.pow(spanMm, 4)) / (8 * E * I_mm4);

  // Simply supported with opposite-side auxiliary roller: (P * L^3)/(48*E*I) + (5*w*L^4)/(384*E*I)
  const supportedSagMm =
    (torchLoadN * Math.pow(spanMm, 3)) / (48 * E * I_mm4) +
    (5 * (beamWeightN / spanMm) * Math.pow(spanMm, 4)) / (384 * E * I_mm4);

  const activeSagMm = config.useAuxSupportRail ? supportedSagMm : cantileverSagMm;

  // Racking resistance estimate: single-side drive yaw proportional to (span / blockSpan)
  const rackingRatio = spanMm / Math.max(config.xBlockSpanMm, 150);
  const rackingAngleDeg = config.useAuxSupportRail ? rackingRatio * 0.012 : rackingRatio * 0.038;

  let stiffnessRating: DeflectionResult['stiffnessRating'] = 'optimal';
  if (activeSagMm > 0.65 || config.xBlockSpanMm < 300) {
    stiffnessRating = 'flex_warning';
  } else if (activeSagMm > 0.25) {
    stiffnessRating = 'acceptable';
  }

  return {
    beamLabel: spec.label,
    momentOfInertiaCm4: spec.ixCm4,
    massPerMeterKg: spec.massKgPerM,
    cantileverSagMm,
    supportedSagMm,
    activeSagMm,
    rackingAngleDeg,
    stiffnessRating,
  };
}

export function buildFrenchDoorWeldPaths(
  config: GantryConfig,
  filter: WeldPathFilter = 'all'
): WeldSegment[] {
  const L = config.doorLengthMm;
  const W = config.doorWidthMm;
  const midX = L / 2;
  const halfCenter = config.centerMemberWidthMm / 2;
  const stile = 65; // 65mm French door outer frame width
  const foldOffset = 18; // Inner frame fold / rebate step width

  const segments: WeldSegment[] = [
    // 45° Corner Miter Joint Welds (diagonal welds where both X and Y run simultaneously)
    {
      id: 'corner-bl',
      labelEn: 'Corner 1 — Bottom-Left 45° Miter',
      labelHi: 'कोना 1 — बायाँ-निचला 45° जॉइंट',
      category: 'corner_45',
      x1: 0,
      y1: 0,
      x2: stile,
      y2: stile,
      angleDeg: 45,
    },
    {
      id: 'corner-br',
      labelEn: 'Corner 2 — Bottom-Right 45° Miter',
      labelHi: 'कोना 2 — दायाँ-निचला 45° जॉइंट',
      category: 'corner_45',
      x1: L,
      y1: 0,
      x2: L - stile,
      y2: stile,
      angleDeg: 135,
    },
    {
      id: 'corner-tr',
      labelEn: 'Corner 3 — Top-Right 45° Miter',
      labelHi: 'कोना 3 — दायाँ-ऊपरी 45° जॉइंट',
      category: 'corner_45',
      x1: L,
      y1: W,
      x2: L - stile,
      y2: W - stile,
      angleDeg: 225,
    },
    {
      id: 'corner-tl',
      labelEn: 'Corner 4 — Top-Left 45° Miter',
      labelHi: 'कोना 4 — बायाँ-ऊपरी 45° जॉइंट',
      category: 'corner_45',
      x1: 0,
      y1: W,
      x2: stile,
      y2: W - stile,
      angleDeg: 315,
    },
    // Middle Member (150 mm) — Welded 150 mm along the INSIDE of the frame (not on the member border)
    {
      id: 'center-inside-bottom',
      labelEn: `Middle Member (${config.centerMemberWidthMm}mm) — Bottom Frame Inside`,
      labelHi: `बीच का मेंबर (${config.centerMemberWidthMm}mm) — निचली फ़्रेम के अंदर`,
      category: 'center_inside',
      x1: midX - halfCenter,
      y1: stile,
      x2: midX + halfCenter,
      y2: stile,
      angleDeg: 0,
    },
    {
      id: 'center-inside-top',
      labelEn: `Middle Member (${config.centerMemberWidthMm}mm) — Top Frame Inside`,
      labelHi: `बीच का मेंबर (${config.centerMemberWidthMm}mm) — ऊपरी फ़्रेम के अंदर`,
      category: 'center_inside',
      x1: midX + halfCenter,
      y1: W - stile,
      x2: midX - halfCenter,
      y2: W - stile,
      angleDeg: 180,
    },
    // Middle Member Fold Welds (150 mm along the inner frame fold / rebate step)
    {
      id: 'center-fold-bottom',
      labelEn: `Middle Member (${config.centerMemberWidthMm}mm) — Bottom Fold Seam`,
      labelHi: `बीच का मेंबर (${config.centerMemberWidthMm}mm) — निचला फ़ोल्ड जोड़`,
      category: 'center_fold',
      x1: midX + halfCenter,
      y1: stile - foldOffset,
      x2: midX - halfCenter,
      y2: stile - foldOffset,
      angleDeg: 180,
    },
    {
      id: 'center-fold-top',
      labelEn: `Middle Member (${config.centerMemberWidthMm}mm) — Top Fold Seam`,
      labelHi: `बीच का मेंबर (${config.centerMemberWidthMm}mm) — ऊपरी फ़ोल्ड जोड़`,
      category: 'center_fold',
      x1: midX - halfCenter,
      y1: W - stile + foldOffset,
      x2: midX + halfCenter,
      y2: W - stile + foldOffset,
      angleDeg: 0,
    },
  ];

  if (filter === 'all') return segments;
  return segments.filter((seg) => seg.category === filter);
}

export function generateArduinoSketch(config: GantryConfig, kin: KinematicsResult): string {
  return `// 2-Axis Auto CO2 Welding Gantry — AccelStepper Controller
// Target: Panasonic 400A CO2 Welder (Dry Contact Trigger via Opto-Relay)
// Door Max: ${config.doorLengthMm} x ${config.doorWidthMm} mm | Center Member: ${config.centerMemberWidthMm} mm
// X: NEMA 23 + ${config.xGearRatio}:1 Planetary + Mod ${config.xRackModule} Helical Rack
// Y: NEMA 17 + ${config.yDriveType === 'timing_belt' ? `${config.yBeltPitchMm}mm Timing Belt` : 'Small Rack & Pinion'}

#include <AccelStepper.h>
#include <MultiStepper.h>

// Pin Definitions (Keep wiring shielded & away from welding cables)
#define X_STEP_PIN      2
#define X_DIR_PIN       5
#define Y_STEP_PIN      3
#define Y_DIR_PIN       6
#define ENABLE_PIN      8

#define X_HOME_SW       9
#define Y_HOME_SW       10
#define ESTOP_PIN       A0
#define RELAY_TRIG_PIN  12  // Drives Opto-Isolated Relay -> Panasonic NO/COM

// Calibrated Steps per mm (Calibrate X and Y independently!)
const float X_STEPS_PER_MM = ${kin.xStepsPerMm.toFixed(3)};
const float Y_STEPS_PER_MM = ${kin.yStepsPerMm.toFixed(3)};

// Welding Feedrate & Delays
const float WELD_SPEED_MM_S   = ${kin.weldSpeedMmPerSec.toFixed(2)}; // ${config.weldSpeedMmPerMin} mm/min
const int   ARC_START_DELAY   = ${config.arcStartDelayMs};           // ms
const int   CRATER_FILL_DELAY = ${config.craterFillDelayMs};         // ms

AccelStepper stepperX(AccelStepper::DRIVER, X_STEP_PIN, X_DIR_PIN);
AccelStepper stepperY(AccelStepper::DRIVER, Y_STEP_PIN, Y_DIR_PIN);
MultiStepper steppers;

void setTorchArc(bool active) {
  // Active LOW or HIGH depending on opto-relay module; verify before arc test!
  digitalWrite(RELAY_TRIG_PIN, active ? HIGH : LOW);
}

bool isEStopPressed() {
  return digitalRead(ESTOP_PIN) == LOW;
}

// Coordinated linear move keeping constant resultant speed at ANY angle (including 45 deg)
void weldLineTo(float targetXmm, float targetYmm, bool arcOn) {
  long targetSteps[2];
  targetSteps[0] = lround(targetXmm * X_STEPS_PER_MM);
  targetSteps[1] = lround(targetYmm * Y_STEPS_PER_MM);

  float dx = targetXmm - (stepperX.currentPosition() / X_STEPS_PER_MM);
  float dy = targetYmm - (stepperY.currentPosition() / Y_STEPS_PER_MM);
  float distMm = sqrt(dx * dx + dy * dy);
  if (distMm < 0.1) return;

  // Constant vector speed decomposition: v_x = v * cos(theta), v_y = v * sin(theta)
  float vx = (abs(dx) / distMm) * WELD_SPEED_MM_S * X_STEPS_PER_MM;
  float vy = (abs(dy) / distMm) * WELD_SPEED_MM_S * Y_STEPS_PER_MM;
  stepperX.setMaxSpeed(max(vx, 50.0f));
  stepperY.setMaxSpeed(max(vy, 50.0f));

  if (arcOn) {
    setTorchArc(true);
    delay(ARC_START_DELAY); // Arc stabilization before motion
  }

  steppers.moveTo(targetSteps);
  while (stepperX.distanceToGo() != 0 || stepperY.distanceToGo() != 0) {
    if (isEStopPressed()) {
      setTorchArc(false);
      digitalWrite(ENABLE_PIN, HIGH); // Disable TB6600 drivers
      while (1);
    }
    steppers.run();
  }

  if (arcOn) {
    delay(CRATER_FILL_DELAY); // Crater-fill dwell at seam end
    setTorchArc(false);
  }
}

void setup() {
  pinMode(ENABLE_PIN, OUTPUT);
  pinMode(RELAY_TRIG_PIN, OUTPUT);
  pinMode(X_HOME_SW, INPUT_PULLUP);
  pinMode(Y_HOME_SW, INPUT_PULLUP);
  pinMode(ESTOP_PIN, INPUT_PULLUP);

  setTorchArc(false);
  digitalWrite(ENABLE_PIN, LOW); // Enable TB6600

  steppers.addStepper(stepperX);
  steppers.addStepper(stepperY);
}

void loop() {
  // Example: 45-degree Corner Miter + 150mm Middle Member (Inside Frame & Fold)
  // Run Dry Run with welder power OFF before live welding!
  // weldLineTo(0, 0, false);
  // weldLineTo(65, 65, true);                        // 45-deg Corner Weld
  // weldLineTo(${config.doorLengthMm / 2 - config.centerMemberWidthMm / 2}, 65, false);
  // weldLineTo(${config.doorLengthMm / 2 + config.centerMemberWidthMm / 2}, 65, true);   // 150mm Inside of Bottom Frame
  // weldLineTo(${config.doorLengthMm / 2 + config.centerMemberWidthMm / 2}, 47, false);
  // weldLineTo(${config.doorLengthMm / 2 - config.centerMemberWidthMm / 2}, 47, true);   // 150mm Bottom Frame Fold
}
`;
}

export function generateGrblGcode(config: GantryConfig, kin: KinematicsResult): string {
  const segments = buildFrenchDoorWeldPaths(config, 'all');
  const lines: string[] = [
    `; GRBL Configuration for 2-Axis CO2 Welding Gantry`,
    `; $100=${kin.xStepsPerMm.toFixed(3)}  (X steps/mm — NEMA 23 + ${config.xGearRatio}:1 + Mod ${config.xRackModule})`,
    `; $101=${kin.yStepsPerMm.toFixed(3)}  (Y steps/mm — ${config.yDriveType === 'timing_belt' ? 'Timing Belt' : 'Small Rack'})`,
    `; $110=3500     (X max rate mm/min)`,
    `; $111=3500     (Y max rate mm/min)`,
    `; $130=${config.xTravelMm}     (X max travel mm)`,
    `; $131=${config.yTravelMm}      (Y max travel mm)`,
    ``,
    `G21 ; Millimeters`,
    `G90 ; Absolute positioning`,
    `G28 ; Home X and Y`,
    ``,
  ];

  segments.forEach((seg) => {
    lines.push(`; ${seg.labelEn} (${seg.angleDeg} deg)`);
    lines.push(`G0 X${seg.x1.toFixed(1)} Y${seg.y1.toFixed(1)}`);
    lines.push(`M3 ; Trigger Panasonic 400A CO2 Arc ON`);
    lines.push(`G4 P${(config.arcStartDelayMs / 1000).toFixed(2)} ; Arc-start delay`);
    lines.push(`G1 X${seg.x2.toFixed(1)} Y${seg.y2.toFixed(1)} F${config.weldSpeedMmPerMin}`);
    lines.push(`G4 P${(config.craterFillDelayMs / 1000).toFixed(2)} ; Crater-fill delay`);
    lines.push(`M5 ; Trigger Arc OFF`);
    lines.push(``);
  });

  lines.push(`G0 X0 Y0 ; Return to Corner Datum Stopper`);
  lines.push(`M2 ; End Program`);
  return lines.join('\n');
}
