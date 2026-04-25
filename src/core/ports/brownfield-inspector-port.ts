export interface BrownfieldInspectionPolicy {
  readonly allowlist: readonly string[];
  readonly maxDepth: number;
  readonly maxFiles: number;
  readonly maxBytes: number;
}

export interface BrownfieldInspectionInput {
  readonly workspaceRoot: string;
  readonly repoRelativePath: string;
  readonly policy: BrownfieldInspectionPolicy;
}

export interface BrownfieldInspectionEvidence {
  readonly filePath: string;
  readonly fileSizeBytes: number;
  readonly contentSnippet: string;
}

export interface BrownfieldInspectedFile {
  readonly filePath: string;
  readonly fileSizeBytes: number;
}

export interface BrownfieldInspectionOutput {
  readonly repoRelativePath: string;
  readonly evidence: readonly BrownfieldInspectionEvidence[];
  readonly inspectedFiles: readonly BrownfieldInspectedFile[];
  readonly truncated: boolean;
}

export interface BrownfieldInspectorPort {
  inspect(input: BrownfieldInspectionInput): Promise<BrownfieldInspectionOutput>;
}
