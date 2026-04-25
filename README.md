# OpenClaw PRD Manager

Plugin para OpenClaw que permite crear Product Requirement Documents (PRDs) de forma colaborativa y estructurada, utilizando un vault de Obsidian como persistencia y opcionalmente analizando repositorios de código locales.

## Características

- 🔍 **Descubrimiento automático**: Detecta proyectos en tu workspace y vault
- ❓ **Interrogatorio estructurado**: Genera preguntas inteligentes para clarificar requisitos
- 📝 **Persistencia en Obsidian**: Guarda todo en Markdown en tu vault
- 🎯 **Workflow guiado**: Flujo determinista: backlog → draft → review → done
- 📊 **Validación automática**: Calcula readiness_score y detecta blockers

## Instalación

### 1. Instalar el plugin

```bash
openclaw plugins install /ruta/al/openclaw-prd-manager --link
# o si está publicado:
openclaw plugins install openclaw-prd-manager
```

### 2. Configurar variables de entorno (opcional)

```bash
export OPENCLAW_VAULT_ROOT=/ruta/a/tu/vault/Obsidian
export OPENCLAW_WORKSPACE_ROOT=/ruta/a/tus/repos
export OPENCLAW_PROJECTS_FOLDER=Projects
```

### 3. Habilitar tools (¡IMPORTANTE!)

**Este paso es obligatorio.** Añade a tu `~/.openclaw/openclaw.json`:

```json
{
  "tools": {
    "profile": "coding",
    "allow": [
      "prd_manager.*"
    ]
  },
  "plugins": {
    "entries": {
      "openclaw-prd-manager": {
        "enabled": true,
        "config": {
          "vaultRoot": "/ruta/a/tu/vault/Obsidian",
          "workspaceRoot": "/ruta/a/tus/repos",
          "projectsFolder": "Projects"
        }
      }
    }
  }
}
```

### 4. Reiniciar OpenClaw

```bash
openclaw gateway restart
```

## Uso

Una vez instalado, simplemente di a tu agente:

> "Vamos a hacer un PRD para [feature] en el proyecto [nombre]"

El agente automáticamente:
1. Detectará si el proyecto existe
2. Creará la estructura si es necesario
3. Iniciará el interrogatorio
4. Generará el PRD en tu vault de Obsidian

## Estructura creada

```
vault/
└── projects/
    └── [nombre-proyecto]/
        ├── project.json
        └── features/
            └── [nombre-feature]/
                ├── feature.json
                ├── PRD.md
                ├── context.md
                ├── open-questions.md
                ├── changelog.md
                └── meta.md
```

## Tools disponibles

| Tool | Descripción |
|------|-------------|
| `prd_manager.bootstrap_project` | Crea estructura de proyecto |
| `prd_manager.bootstrap_feature` | Crea workspace de feature |
| `prd_manager.resolve_target` | Resuelve proyecto/feature |
| `prd_manager.interrogate_feature` | Genera preguntas de clarificación |
| `prd_manager.refresh_prd_artifacts` | Actualiza documentos PRD |
| `prd_manager.decide_workflow_transition` | Decide siguiente fase |

## Workflow

```
backlog (idle)
    ↓
draft (in_progress) ←→ puede volver a backlog
    ↓
review (in_progress) ←→ puede volver a draft
    ↓
done (completed)
```

## Configuración

### Opciones del plugin

- `vaultRoot`: Ruta absoluta al vault de Obsidian
- `workspaceRoot`: Ruta absoluta al directorio de repositorios
- `projectsFolder`: Subcarpeta dentro del vault para proyectos (default: "Projects")
- `defaultProject`: Proyecto por defecto para resolución ambigua (opcional)

### Comandos útiles

```bash
# Verificar instalación
openclaw plugins inspect openclaw-prd-manager

# Listar tools disponibles
openclaw plugins inspect openclaw-prd-manager --json | jq '.tools'

# Ver config actual
openclaw config get plugins.entries.openclaw-prd-manager
```

## Desarrollo

```bash
# Instalar dependencias
npm install

# Tests
npm test

# Type check
npm run typecheck
```

## Requisitos

- Node.js >= 22
- OpenClaw >= 2026.4.22
- Vault de Obsidian accesible en filesystem

## Licencia

MIT
