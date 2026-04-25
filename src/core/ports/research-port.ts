import type { PrdDimension } from '../domain/interrogation.js';
import type { Result, ResearchProviderError } from '../domain/result.js';

export interface ResearchIntentSignal {
  readonly kind: 'validation' | 'risk' | 'question';
  readonly key: string;
  readonly summary: string;
}

export interface ResearchIntent {
  readonly featureId: string;
  readonly generatedAt: string;
  readonly dimensions: readonly PrdDimension[];
  readonly queries: readonly string[];
  readonly signals: readonly ResearchIntentSignal[];
}

export interface ResearchEvidenceSourceCandidate {
  readonly label: string;
  readonly reference: string;
  readonly capturedAt: string;
}

export interface ResearchEvidenceCandidate {
  readonly dimension: PrdDimension;
  readonly theme: string;
  readonly claim: string;
  readonly confidence: string;
  readonly evidenceType: string;
  readonly source: ResearchEvidenceSourceCandidate;
}

export interface ResearchPort {
  lookup(intent: ResearchIntent): Promise<Result<readonly ResearchEvidenceCandidate[], ResearchProviderError>>;
}
