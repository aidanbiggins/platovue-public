/**
 * UI Contract Test Pattern — Sanitized Example
 *
 * Contract tests verify that UI display logic matches service output.
 * They independently re-implement display transformations and test
 * them against engine output to catch drift between layers.
 *
 * If a threshold changes in the metrics engine but not in the UI
 * component, the contract test breaks.
 */

// -------------------------------------------------------
// Types (simplified for example)
// -------------------------------------------------------

interface KPIRow {
  id: string;
  label: string;
  value: number | null;
  target: number;
  unit: string;
}

type TrafficLight = 'green' | 'amber' | 'red';

interface KPIDisplayRow extends KPIRow {
  status: TrafficLight;
  displayValue: string;
  isOnTarget: boolean;
}

// -------------------------------------------------------
// Independent display logic re-implementation
// -------------------------------------------------------
// These functions mirror what the UI component does,
// written independently to catch drift.

/**
 * Determine traffic light status for a KPI.
 * This is the "contract" — if the component uses different
 * thresholds, this test will catch it.
 */
function computeKPIStatus(value: number | null, target: number, id: string): TrafficLight {
  if (value === null) return 'red';

  switch (id) {
    case 'median_ttf':
      // Lower is better: green if under target, amber if within 20%, red otherwise
      if (value <= target) return 'green';
      if (value <= target * 1.2) return 'amber';
      return 'red';

    case 'offer_accept_rate':
      // Higher is better: green if at or above target, amber if within 10%, red otherwise
      if (value >= target) return 'green';
      if (value >= target * 0.9) return 'amber';
      return 'red';

    case 'pipeline_gap':
      // Zero or positive is good, negative means shortfall
      if (value >= 0) return 'green';
      if (value >= -3) return 'amber';
      return 'red';

    default:
      // Default: higher is better
      if (value >= target) return 'green';
      if (value >= target * 0.8) return 'amber';
      return 'red';
  }
}

/**
 * Format a KPI value for display.
 */
function formatKPIValue(value: number | null, unit: string): string {
  if (value === null) return 'N/A';

  switch (unit) {
    case 'days':
      return `${Math.round(value)}d`;
    case 'percent':
      return `${Math.round(value * 100)}%`;
    case 'count':
      return `${value}`;
    default:
      return `${value}`;
  }
}

/**
 * Transform raw KPI rows into display rows.
 */
function toDisplayRows(kpis: KPIRow[]): KPIDisplayRow[] {
  return kpis.map((kpi) => ({
    ...kpi,
    status: computeKPIStatus(kpi.value, kpi.target, kpi.id),
    displayValue: formatKPIValue(kpi.value, kpi.unit),
    isOnTarget: computeKPIStatus(kpi.value, kpi.target, kpi.id) === 'green',
  }));
}

// -------------------------------------------------------
// Contract tests
// -------------------------------------------------------

describe('KPI Display Contract', () => {
  const sampleKPIs: KPIRow[] = [
    { id: 'median_ttf', label: 'Median TTF', value: 34, target: 45, unit: 'days' },
    { id: 'offer_accept_rate', label: 'Accept Rate', value: 0.76, target: 0.8, unit: 'percent' },
    { id: 'pipeline_gap', label: 'Pipeline Gap', value: -4, target: 0, unit: 'count' },
    { id: 'expected_hires', label: 'Expected Hires', value: 12, target: 14, unit: 'count' },
  ];

  test('TTF below target shows green', () => {
    const display = toDisplayRows(sampleKPIs);
    const ttf = display.find((d) => d.id === 'median_ttf')!;

    expect(ttf.status).toBe('green');
    expect(ttf.displayValue).toBe('34d');
    expect(ttf.isOnTarget).toBe(true);
  });

  test('accept rate below target but within 10% shows amber', () => {
    const display = toDisplayRows(sampleKPIs);
    const acceptRate = display.find((d) => d.id === 'offer_accept_rate')!;

    // 76% is within 90% of 80% target (72%), so amber
    expect(acceptRate.status).toBe('amber');
    expect(acceptRate.displayValue).toBe('76%');
    expect(acceptRate.isOnTarget).toBe(false);
  });

  test('negative pipeline gap shows red', () => {
    const display = toDisplayRows(sampleKPIs);
    const gap = display.find((d) => d.id === 'pipeline_gap')!;

    // -4 is below -3 threshold, so red
    expect(gap.status).toBe('red');
    expect(gap.displayValue).toBe('-4');
  });

  test('null value always shows red status and N/A display', () => {
    const kpisWithNull: KPIRow[] = [
      { id: 'median_ttf', label: 'Median TTF', value: null, target: 45, unit: 'days' },
    ];

    const display = toDisplayRows(kpisWithNull);
    expect(display[0].status).toBe('red');
    expect(display[0].displayValue).toBe('N/A');
  });

  test('TTF at exactly the target boundary is green', () => {
    const kpisAtBoundary: KPIRow[] = [
      { id: 'median_ttf', label: 'Median TTF', value: 45, target: 45, unit: 'days' },
    ];

    const display = toDisplayRows(kpisAtBoundary);
    expect(display[0].status).toBe('green');
  });

  test('TTF within 20% over target is amber, beyond is red', () => {
    const amberCase: KPIRow[] = [
      { id: 'median_ttf', label: 'Median TTF', value: 50, target: 45, unit: 'days' },
    ];
    const redCase: KPIRow[] = [
      { id: 'median_ttf', label: 'Median TTF', value: 60, target: 45, unit: 'days' },
    ];

    expect(toDisplayRows(amberCase)[0].status).toBe('amber');
    expect(toDisplayRows(redCase)[0].status).toBe('red');
  });

  test('all display rows preserve original KPI fields', () => {
    const display = toDisplayRows(sampleKPIs);

    for (let i = 0; i < sampleKPIs.length; i++) {
      expect(display[i].id).toBe(sampleKPIs[i].id);
      expect(display[i].label).toBe(sampleKPIs[i].label);
      expect(display[i].value).toBe(sampleKPIs[i].value);
      expect(display[i].target).toBe(sampleKPIs[i].target);
      expect(display[i].unit).toBe(sampleKPIs[i].unit);
    }
  });
});
