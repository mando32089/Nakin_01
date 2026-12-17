import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BAND_FREQUENCIES,
  computeBiquadMagnitudeDb,
  computeCombinedResponseCurve,
  computeCrossoverFilterDb,
  computeEffectivePreampDb,
  computeParametricCurve,
  createBandsForCount,
  DEFAULT_ENHANCEMENTS,
  DEFAULT_PARAMETRIC_POINTS,
  generateLogFrequencyGrid,
  resampleGainsLog,
} from './eqMath';
import {
  BUILT_IN_PRESETS,
  getPresetGainsForBandCount,
  parseImportedPresetJson,
  serializePresetJson,
} from './presets';
import { COMPATIBILITY_MATRIX, filterCompatibilityFeatures } from './compatibilityData';

test('band frequency tables cover 5, 10, 15, 30, 35, 45, and 60 bands within 20Hz-20kHz', () => {
  assert.equal(BAND_FREQUENCIES[5].length, 5);
  assert.equal(BAND_FREQUENCIES[10].length, 10);
  assert.equal(BAND_FREQUENCIES[15].length, 15);
  assert.equal(BAND_FREQUENCIES[30].length, 30);
  assert.equal(BAND_FREQUENCIES[35].length, 35);
  assert.equal(BAND_FREQUENCIES[45].length, 45);
  assert.equal(BAND_FREQUENCIES[60].length, 60);
  assert.equal(BAND_FREQUENCIES[60][0], 20);
  assert.equal(BAND_FREQUENCIES[60][59], 20000);
});

test('peaking biquad magnitude matches target gain at center frequency', () => {
  const boostDb = computeBiquadMagnitudeDb('peaking', 1000, 1000, 1.41, 6.0, 48000);
  assert.ok(Math.abs(boostDb - 6.0) < 0.05, `Expected ~6.0dB, got ${boostDb}`);

  const cutDb = computeBiquadMagnitudeDb('peaking', 250, 250, 1.41, -4.5, 48000);
  assert.ok(Math.abs(cutDb - -4.5) < 0.05, `Expected ~-4.5dB, got ${cutDb}`);
});

test('combined response curve returns flat 0 dB when EQ is bypassed', () => {
  const bands = createBandsForCount(10, [6, 5, 4, 0, 0, 0, 0, 3, 4, 5]);
  const grid = generateLogFrequencyGrid(32);
  const bypassed = computeCombinedResponseCurve(bands, { ...DEFAULT_ENHANCEMENTS, bassBoost: 80, bassBoostEnabled: true }, grid, false);
  assert.ok(bypassed.every((v) => v === 0));
});

test('log frequency resampling preserves endpoints and interpolates smoothly', () => {
  const srcFreqs = BAND_FREQUENCIES[10];
  const srcGains = [6, 4, 2, 0, 0, 0, 0, 2, 4, 6];
  const resampled30 = resampleGainsLog(srcGains, srcFreqs, BAND_FREQUENCIES[30]);
  assert.equal(resampled30.length, 30);
  assert.equal(resampled30[0], 6);
  assert.equal(resampled30[29], 6);
  assert.ok(resampled30[16] === 0); // 1kHz stays 0
});

test('built-in preset suite includes all 15 presets and serializes/imports cleanly', () => {
  assert.equal(BUILT_IN_PRESETS.length, 15);
  const tightBass = BUILT_IN_PRESETS.find((p) => p.id === 'deep-bass');
  assert.ok(tightBass);
  const gains15 = getPresetGainsForBandCount(tightBass, 15);
  assert.equal(gains15.length, 15);

  const json = serializePresetJson(tightBass);
  const imported = parseImportedPresetJson(json);
  assert.equal(imported.name, 'Tight Bass');
  assert.equal(imported.bandCount, 10);
  assert.equal(imported.builtIn, false);
});

test('preset import rejects malformed JSON or mismatched band arrays', () => {
  assert.throws(() => parseImportedPresetJson('{bad json'), /Invalid JSON/);
  assert.throws(
    () => parseImportedPresetJson(JSON.stringify({ name: 'Bad', bandCount: 10, gainsDb: [0, 1] })),
    /exactly 10 numeric values/
  );
});

test('compatibility filter accurately isolates Root-required and OEM-dependent features', () => {
  const rootOnly = filterCompatibilityFeatures(COMPATIBILITY_MATRIX, 'Requires Root');
  assert.equal(rootOnly.length, 1);
  assert.equal(rootOnly[0].requiresRoot, true);

  const supported = filterCompatibilityFeatures(COMPATIBILITY_MATRIX, 'Supported');
  assert.ok(supported.length >= 3);
});

test('5-point parametric curve and crossover attenuation compute accurate response', () => {
  const pts = DEFAULT_PARAMETRIC_POINTS.map((p) =>
    p.id === 3 ? { ...p, frequency: 1000, gainDb: 8, q: 1.4 } : p
  );
  const pCurve = computeParametricCurve(pts, 100, [1000]);
  assert.ok(Math.abs(pCurve[0] - 8) < 0.15, `Expected ~8 dB at 1kHz, got ${pCurve[0]}`);

  const xovAtt = computeCrossoverFilterDb(40, {
    ...DEFAULT_ENHANCEMENTS,
    highPassEnabled: true,
    highPassHz: 80,
    highPassSlope: 24,
    xoverSendEnabled: true,
    xoverSendPercent: 100,
  });
  assert.equal(xovAtt, -24);
});

test('anti-clip auto preamp reduces headroom penalty when EQ boosts are high', () => {
  const bands = createBandsForCount(10, [10, 8, 6, 0, 0, 0, 0, 0, 0, 0]);
  const safePreamp = computeEffectivePreampDb(bands, {
    ...DEFAULT_ENHANCEMENTS,
    preampDb: 0,
    fineTrimDb: 0,
    autoPreampAntiClip: true,
  });
  assert.ok(safePreamp < -1.5, `Expected negative headroom compensation, got ${safePreamp}`);
});
