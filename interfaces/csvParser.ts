// CSV Parser — Public API Contract
// Parses and validates ATS CSV exports into typed domain entities

import type { Requisition, Candidate, Event, User } from '../types/entities';

/** Validation error for a specific row/field */
export interface ValidationError {
  row: number;
  field: string;
  message: string;
  value: string;
}

/** Result of parsing a single entity type */
export interface ParseResult<T> {
  data: T[];
  errors: ValidationError[];
  warnings: ValidationError[];
  rowCount: number;
  successCount: number;
}

/** Combined result of parsing all CSV data */
export interface CsvImportResult {
  requisitions: ParseResult<Requisition>;
  candidates: ParseResult<Candidate>;
  events: ParseResult<Event>;
  users: ParseResult<User>;
  isValid: boolean;
  criticalErrors: string[];
}

/**
 * Parse raw CSV text into typed domain entities.
 * Supports column alias detection for multiple ATS formats (iCIMS, Greenhouse, Lever, Workday).
 * Applies data truth policy: missing dates become null, never fabricated.
 */
export declare function parseCsvData(
  requisitionsCsv: string,
  candidatesCsv: string,
  eventsCsv?: string,
  usersCsv?: string
): CsvImportResult;

/**
 * Detect which ATS format a CSV file matches based on column headers.
 * Returns the detected format name or 'unknown'.
 */
export declare function detectAtsFormat(
  headers: string[]
): 'icims' | 'greenhouse' | 'lever' | 'workday' | 'generic' | 'unknown';
