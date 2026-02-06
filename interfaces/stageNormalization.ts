// Stage Normalization — Public API Contract
// Maps raw ATS stage names to canonical stages

import type { CanonicalStage } from '../types/entities';

/** A mapping from a raw ATS stage name to a canonical stage */
export interface StageMapping {
  rawStageName: string;
  canonicalStage: CanonicalStage;
  confidence: 'high' | 'medium' | 'low';
}

/**
 * Extract all unique stage names from candidates and events.
 * Used to build the stage mapping UI.
 */
export declare function extractAllStages(
  candidates: Array<{ current_stage: string }>,
  events: Array<{ from_stage: string | null; to_stage: string | null }>
): string[];

/**
 * Auto-suggest canonical stage mappings based on common naming patterns.
 * Supports ~25 patterns per canonical stage (e.g., "Phone Screen" -> SCREEN).
 */
export declare function autoSuggestMappings(
  atsStages: string[]
): StageMapping[];

/**
 * Validate that all required canonical stages have at least one mapping.
 * Reports which stages are covered and which are missing.
 */
export declare function validateStageMappingCompleteness(
  mappings: StageMapping[]
): {
  isComplete: boolean;
  missingStages: CanonicalStage[];
  mappedStages: CanonicalStage[];
};

/**
 * Apply stage mappings to normalize a raw stage name.
 * Returns the canonical stage or null if no mapping exists.
 */
export declare function normalizeStage(
  rawStageName: string,
  mappings: StageMapping[]
): CanonicalStage | null;
