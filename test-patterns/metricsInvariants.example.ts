/**
 * Metrics Invariant Tests — Sanitized Example
 *
 * Invariant tests encode mathematical properties that must hold
 * regardless of input data. They are organized into three categories:
 *   NUM-* : Numeric rules (no NaN, no Infinity, no negative where impossible)
 *   REL-* : Relational rules (bounded rates, monotonic relationships)
 *   CC-*  : Structural completeness rules (required fields exist)
 */

import { computeMetrics, MetricsOutput } from '../metricsEngine';
import { createRequisition, createCandidate } from './fixtures';

describe('Metrics Invariants', () => {
  let metrics: MetricsOutput;

  beforeAll(() => {
    // Build a realistic dataset using fixture factories
    const requisitions = [
      createRequisition({ reqId: 'REQ-001', status: 'open' }),
      createRequisition({ reqId: 'REQ-002', status: 'open' }),
      createRequisition({ reqId: 'REQ-003', status: 'closed' }),
    ];

    const candidates = [
      createCandidate({ reqId: 'REQ-001', currentStage: 'SCREEN' }),
      createCandidate({ reqId: 'REQ-001', currentStage: 'OFFER' }),
      createCandidate({ reqId: 'REQ-002', currentStage: 'HIRED' }),
      createCandidate({ reqId: 'REQ-003', currentStage: 'HIRED' }),
      createCandidate({ reqId: 'REQ-003', currentStage: 'REJECTED' }),
    ];

    metrics = computeMetrics(requisitions, candidates);
  });

  // -------------------------------------------------------
  // NUM-* : Numeric rules
  // -------------------------------------------------------

  describe('NUM-001: No NaN values in computed metrics', () => {
    test('time-to-fill is null or a finite number', () => {
      expect(
        metrics.medianTimeToFill === null ||
          (Number.isFinite(metrics.medianTimeToFill) &&
            metrics.medianTimeToFill >= 0)
      ).toBe(true);
    });

    test('total hires is a non-negative integer', () => {
      expect(Number.isInteger(metrics.totalHires)).toBe(true);
      expect(metrics.totalHires).toBeGreaterThanOrEqual(0);
    });

    test('total offers is a non-negative integer', () => {
      expect(Number.isInteger(metrics.totalOffers)).toBe(true);
      expect(metrics.totalOffers).toBeGreaterThanOrEqual(0);
    });
  });

  // -------------------------------------------------------
  // REL-* : Relational rules
  // -------------------------------------------------------

  describe('REL-001: Conversion rates bounded [0, 1]', () => {
    test('offer accept rate is in [0, 1] or null', () => {
      const rate = metrics.offerAcceptRate;
      if (rate !== null) {
        expect(rate).toBeGreaterThanOrEqual(0);
        expect(rate).toBeLessThanOrEqual(1);
      }
    });

    test('screen-to-offer conversion rate is in [0, 1] or null', () => {
      const rate = metrics.screenToOfferRate;
      if (rate !== null) {
        expect(rate).toBeGreaterThanOrEqual(0);
        expect(rate).toBeLessThanOrEqual(1);
      }
    });
  });

  describe('REL-002: Monotonic relationships', () => {
    test('hires cannot exceed offers', () => {
      expect(metrics.totalHires).toBeLessThanOrEqual(metrics.totalOffers);
    });

    test('offer declines + offer accepts <= total offers', () => {
      const sum = metrics.offerDeclines + metrics.offerAccepts;
      expect(sum).toBeLessThanOrEqual(metrics.totalOffers);
    });
  });

  // -------------------------------------------------------
  // CC-* : Structural completeness rules
  // -------------------------------------------------------

  describe('CC-001: Required fields exist in output', () => {
    test('metrics output has all required top-level fields', () => {
      expect(metrics).toHaveProperty('totalHires');
      expect(metrics).toHaveProperty('totalOffers');
      expect(metrics).toHaveProperty('medianTimeToFill');
      expect(metrics).toHaveProperty('offerAcceptRate');
      expect(metrics).toHaveProperty('activeReqs');
      expect(metrics).toHaveProperty('activeCandidates');
    });

    test('per-recruiter summaries include required fields', () => {
      for (const summary of metrics.recruiterSummaries) {
        expect(summary).toHaveProperty('recruiterId');
        expect(summary).toHaveProperty('totalReqs');
        expect(summary).toHaveProperty('totalCandidates');
        expect(typeof summary.recruiterId).toBe('string');
        expect(typeof summary.totalReqs).toBe('number');
      }
    });
  });
});
