---
name: prd-manager
description: |
  Create, edit, and manage Product Requirement Documents (PRDs) with structured workflows and Obsidian vault persistence.
  
  Activates when user mentions: "PRD", "product requirements", "feature spec", "requirements document",
  "vamos a hacer un PRD", "documentar esta feature", "documentar feature", "especificación",
  "requerimientos", "product requirement document", "feature requirements", "backlog item",
  "user stories", "especificación de requisitos", or similar product/project documentation intent.
---

# PRD Manager

Structured workflow for creating and managing Product Requirement Documents in Obsidian vaults.

## Workflow Overview

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  resolveTarget  │────▶│ bootstrapProject │────▶│ bootstrapFeature│
│   (if needed)   │     │  (if missing)    │     │  (if missing)   │
└─────────────────┘     └──────────────────┘     └─────────────────┘
                                                          │
                                                          ▼
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│decideWorkflow   │◀────│refreshPrdArtifacts│◀────│ interrogateFeature│
│  Transition     │     │  (write/update)   │     │  (ask questions)  │
└─────────────────┘     └──────────────────┘     └─────────────────┘
```

## Tool Sequence

### 1. resolve_target (Optional - use when ambiguous)

**When to use:** First, if user input doesn't clearly identify project/feature.

**Input:** `targetInput` like "my-project/new-feature" or just "feature-name"

**Output:** Canonical project slug, feature slug, and file paths.

### 2. bootstrap_project (If project doesn't exist)

**When to use:** When the user mentions a project that doesn't exist in the vault yet.

**Input:** 
- `project`: Project name/slug
- `description` (optional): Brief project description

**Output:** Project structure created in vault.

### 3. bootstrap_feature (If feature doesn't exist)

**When to use:** After project exists, when user wants to define a new feature.

**Input:**
- `project`: Existing project slug
- `feature`: Feature name/slug
- `intent` (optional): Brief description of intent

**Output:** Feature workspace with PRD structure initialized.

### 4. interrogate_feature

**When to use:** When scope, requirements, dependencies, or key decisions are unclear.

**Input:**
- `project`: Project slug
- `feature`: Feature slug
- `mode`: "quick" (5 questions) or "deep" (all questions)

**Output:** Structured clarification questions to ask the user.

**Next step:** Ask user the questions, collect answers, then proceed to refresh_prd_artifacts.

### 5. refresh_prd_artifacts

**When to use:** After gathering information, answering questions, or whenever PRD content changes.

**Input:**
- `project`: Project slug
- `feature`: Feature slug
- `prdInput`: Object with context (summary, constraints, assumptions, answers)

**Output:** Upserts PRD.md, context.md, open-questions.md, changelog.md, meta.md + validation report.

### 6. decide_workflow_transition

**When to use:** After interrogation, refresh, or any significant change to determine next phase.

**Input:**
- `project`: Project slug
- `feature`: Feature slug
- `signals`: Object with `toPhase` and `reason`

**Phases:** `backlog` → `draft` → `review` → `done`

**Output:** Recommended next action and workflow phase.

## Response Language

All tool outputs should be presented to the user in the **same language as the conversation**.

## Common Patterns

### Starting a new PRD from scratch

```
User: "Vamos a hacer un PRD para el login con OAuth en el proyecto MiApp"

1. resolve_target (if ambiguous)
2. bootstrap_project (if MiApp doesn't exist)
3. bootstrap_feature (for "login-oauth")
4. interrogate_feature (mode: "deep")
5. Ask user the generated questions
6. refresh_prd_artifacts (with answers)
7. decide_workflow_transition
```

### Updating an existing feature

```
User: "Necesito añadir soporte para 2FA al login de MiApp"

1. resolve_target ("MiApp/login-oauth")
2. interrogate_feature (mode: "quick" - focus on 2FA changes)
3. Ask clarification questions
4. refresh_prd_artifacts (with new context)
5. decide_workflow_transition
```

### Quick PRD check

```
User: "¿En qué estado está el PRD del login?"

1. resolve_target
2. refresh_prd_artifacts (minimal update + validation)
3. Report validation results and readiness score
```

## File Structure Created

```
vault/
└── projects/
    └── {project}/
        ├── project-meta.md
        └── features/
            └── {feature}/
                ├── meta.md
                ├── PRD.md
                ├── context.md
                ├── open-questions.md
                └── changelog.md
```
