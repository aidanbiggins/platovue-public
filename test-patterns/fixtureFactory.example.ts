/**
 * Fixture Factory Pattern — Sanitized Example
 *
 * Builder functions with Partial<Entity> overrides provide a single
 * source of truth for test entity defaults. Tests override only the
 * fields they care about, keeping test code concise and focused.
 */

// -------------------------------------------------------
// Types (simplified for example)
// -------------------------------------------------------

interface Requisition {
  reqId: string;
  title: string;
  status: 'open' | 'closed' | 'on_hold';
  recruiterId: string | null;
  hiringManagerId: string | null;
  openedAt: Date;
  closedAt: Date | null;
  jobFamily: string;
  location: string;
}

interface Candidate {
  candidateId: string;
  reqId: string;
  currentStage: string;
  disposition: 'active' | 'hired' | 'rejected' | 'withdrew';
  appliedAt: Date;
  hiredAt: Date | null;
  source: string | null;
}

type ReqHealthStatus = 'ACTIVE' | 'STALLED' | 'ZOMBIE' | 'AT_RISK';

interface ReqHealthAssessment {
  reqId: string;
  status: ReqHealthStatus;
  daysOpen: number;
  activeCandidateCount: number;
  lastActivityDate: Date | null;
}

// -------------------------------------------------------
// Factory: createRequisition
// -------------------------------------------------------

let reqCounter = 0;

export function createRequisition(
  overrides: Partial<Requisition> = {}
): Requisition {
  reqCounter += 1;
  return {
    reqId: `REQ-${String(reqCounter).padStart(3, '0')}`,
    title: 'Software Engineer',
    status: 'open',
    recruiterId: 'recruiter-001',
    hiringManagerId: 'hm-001',
    openedAt: new Date('2025-01-15'),
    closedAt: null,
    jobFamily: 'Engineering',
    location: 'Remote',
    ...overrides,
  };
}

// -------------------------------------------------------
// Factory: createCandidate
// -------------------------------------------------------

let candidateCounter = 0;

export function createCandidate(
  overrides: Partial<Candidate> = {}
): Candidate {
  candidateCounter += 1;
  return {
    candidateId: `CAND-${String(candidateCounter).padStart(4, '0')}`,
    reqId: 'REQ-001',
    currentStage: 'APPLIED',
    disposition: 'active',
    appliedAt: new Date('2025-02-01'),
    hiredAt: null,
    source: 'LinkedIn',
    ...overrides,
  };
}

// -------------------------------------------------------
// Example test using factories
// -------------------------------------------------------

import { assessReqHealth } from '../reqHealthService';

describe('Req Health Assessment', () => {
  beforeEach(() => {
    // Reset counters between tests for deterministic IDs
    reqCounter = 0;
    candidateCounter = 0;
  });

  test('active req with recent candidates is ACTIVE', () => {
    const req = createRequisition({
      openedAt: new Date('2025-11-01'),
    });

    const candidates = [
      createCandidate({ reqId: req.reqId, currentStage: 'SCREEN' }),
      createCandidate({ reqId: req.reqId, currentStage: 'HM_SCREEN' }),
    ];

    const assessment = assessReqHealth(req, candidates, new Date('2025-11-10'));

    expect(assessment.status).toBe('ACTIVE');
    expect(assessment.activeCandidateCount).toBe(2);
  });

  test('req with no activity for 30+ days is ZOMBIE', () => {
    const req = createRequisition({
      openedAt: new Date('2025-06-01'),
    });

    // Candidate applied long ago, no movement since
    const candidates = [
      createCandidate({
        reqId: req.reqId,
        currentStage: 'SCREEN',
        appliedAt: new Date('2025-06-05'),
      }),
    ];

    const assessment = assessReqHealth(req, candidates, new Date('2025-08-15'));

    expect(assessment.status).toBe('ZOMBIE');
    expect(assessment.daysOpen).toBeGreaterThan(30);
  });

  test('req open 120+ days with fewer than 5 candidates is AT_RISK', () => {
    const req = createRequisition({
      openedAt: new Date('2025-01-01'),
    });

    const candidates = [
      createCandidate({ reqId: req.reqId }),
      createCandidate({ reqId: req.reqId }),
    ];

    const assessment = assessReqHealth(req, candidates, new Date('2025-06-01'));

    expect(assessment.status).toBe('AT_RISK');
    expect(assessment.activeCandidateCount).toBeLessThan(5);
  });

  test('closed req is not assessed as ZOMBIE regardless of age', () => {
    const req = createRequisition({
      status: 'closed',
      openedAt: new Date('2024-01-01'),
      closedAt: new Date('2025-03-01'),
    });

    const candidates: Candidate[] = [];
    const assessment = assessReqHealth(req, candidates, new Date('2025-06-01'));

    // Closed reqs should not be flagged as zombie/stalled
    expect(assessment.status).not.toBe('ZOMBIE');
    expect(assessment.status).not.toBe('STALLED');
  });
});
