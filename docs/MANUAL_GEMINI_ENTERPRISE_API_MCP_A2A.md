# Manual de Integración Agéntica: Gemini Enterprise (OpenAPI 3.0.3), Remote MCP Server y Google A2A

> **Plataforma:** AegisAI · Gobernanza, Seguridad y Prescripción Google Cloud para IA  
> **Versión:** 2.5.0  
> **Protocolos Soportados:** OpenAPI `3.0.3` (`/openapi.json`), Model Context Protocol `JSON-RPC 2.0` (`POST /mcp`), Google Agent-to-Agent Protocol (`GET /.well-known/agent.json` & `POST /api/v1/a2a`)

---

## 1. Arquitectura de Integración Agéntica

AegisAI expone sus capacidades de auditoría determinista (`temperature: 0.0`), el **Paso 2: Plano Prescriptivo de Google Cloud** (*Model Armor, Sensitive Data Protection / Cloud DLP, Vertex AI Agent Builder + HITL, VPC Service Controls + Cloud KMS CMEK, Security Command Center AI Protection*) y su motor de **Auto-Remediación de Ciclo Cerrado** a través de tres estándares abiertos:

1. **Gemini Enterprise (Google Agentspace) & Vertex AI Agent Builder:** Mediante la especificación dinámica **OpenAPI 3.0.3** (`GET /openapi.json`).
2. **Google Agent Development Kit (ADK), Gemini CLI & Antigravity:** Mediante el **Servidor MCP Remoto** (`POST /mcp` sobre Streamable HTTP JSON-RPC 2.0).
3. **Orquestación Multi-Agente (A2A):** Mediante el descriptor oficial **`/.well-known/agent.json`** y el endpoint de delegación **`POST /api/v1/a2a`**.

---

## 2. Gestión de API Keys con Scopes y Hash SHA-256 (`aisvs_...`)

Por seguridad criptográfica (OWASP AI-SVS C07 / C10), AegisAI **nunca almacena llaves API en texto plano**:
- Al crear una llave desde **Conexión por API**, sólo se persiste su digest **SHA-256** (`keyHash`).
- Cada llave cuenta con alcances granulares (*Scopes*):
  - **`audits:read` (Recomendado por defecto para asistentes de consulta):** Permite consultar postura global (`/api/v1/agent/posture`), listar sistemas auditados, inspeccionar hallazgos y generar el **Plano Prescriptivo Google Cloud** (`/api/v1/agent/audits/{auditId}/prescriptive-blueprint`).
  - **`audits:read, audits:write` (Ejecución y Auto-Remediación):** Permite además disparar nuevas auditorías de arquitectura (`evaluate_ai_architecture`) y reescribir documentos vulnerables (`remediate_architecture_artifact`).

---

## 3. Paso a Paso: Conectar AegisAI en Gemini Enterprise (Google Agentspace)

1. Abre **AegisAI** y entra en la pestaña **Conexión por API** en el menú lateral.
2. En el panel derecho, genera una nueva API Key (ej. `Gemini Enterprise CISO Assistant`) con alcance **`Sólo Lectura (audits:read)`** o **`Lectura + Ejecución (audits:write)`** y copia la llave `aisvs_...`.
3. Haz clic en el botón amarillo **Descargar `openapi.json`** (o copia la URL `https://aegis-ai-607603788049.us-central1.run.app/openapi.json`).
4. En la consola de **Google Cloud -> Gemini Enterprise (Agentspace) / Vertex AI Agent Builder**:
   - Crea una nueva **Tool / Extension** de tipo **OpenAPI**.
   - Sube el archivo `aegis-ai-gemini-enterprise-openapi.json`.
   - En **Authentication**, selecciona **Bearer Token** y pega tu llave `aisvs_...` (o referénciala desde **Secret Manager**).
   - *(Opcional en entornos con Cloud Run IAP activo)*: Habilita la propagación de identidad OIDC del Service Agent de Vertex AI con el rol `roles/iap.httpsResourceAccessor`.

### System Instructions Recomendadas para el Agente en Gemini Enterprise

```text
Eres el Asesor Ejecutivo de Seguridad de IA y Arquitectura Prescriptiva de Google Cloud conectado a AegisAI.
- Cuando un usuario pregunte por el estado general de seguridad o cumplimiento de IA, invoca `get_organization_ai_posture`.
- Cuando pregunten por un sistema específico (ej. FinBot-X), invoca `get_audit_findings` y `get_gcp_prescriptive_blueprint`.
- Presenta siempre la remediación consolidada en los bloques prescriptivos de Google Cloud (Model Armor, Sensitive Data Protection / Cloud DLP, IAM Workload Identity + Cloud Workflows HITL, VPC Service Controls + Cloud KMS CMEK, y Security Command Center AI Protection), incluyendo los comandos `gcloud` y los criterios de aceptación.
```

---

## 4. Paso a Paso: Conectar vía Servidor MCP Remoto (`POST /mcp`)

### A. Configuración JSON (`Gemini CLI`, `Antigravity`, clientes MCP)

```json
{
  "mcpServers": {
    "aegis-ai-security": {
      "type": "http",
      "url": "https://aegis-ai-607603788049.us-central1.run.app/mcp",
      "headers": {
        "Authorization": "Bearer aisvs_TU_API_KEY"
      }
    }
  }
}
```

### B. Integración en Google Agent Development Kit (ADK - Python)

```python
from google.adk.agents import Agent
from google.adk.tools.mcp_tool.mcp_toolset import MCPToolset, StreamableHTTPServerParams

aegis_tools = MCPToolset(
    connection_params=StreamableHTTPServerParams(
        url="https://aegis-ai-607603788049.us-central1.run.app/mcp",
        headers={"Authorization": "Bearer aisvs_TU_API_KEY"}
    )
)

security_gatekeeper = Agent(
    model="gemini-2.5-pro",
    name="aegis_security_gatekeeper",
    instruction=(
        "Use AegisAI MCP tools to audit candidate AI architectures, retrieve "
        "Step 2 Google Cloud Prescriptive Blueprints, and auto-remediate vulnerabilities."
    ),
    tools=[aegis_tools],
)
```

---

## 5. Catálogo de las 8 Herramientas Agénticas Expuestas

| `operationId` / Herramienta MCP | Endpoint REST | Scope Requerido | Descripción |
| :--- | :--- | :---: | :--- |
| `get_organization_ai_posture` | `GET /api/v1/agent/posture` | `audits:read` | KPIs globales de cumplimiento, brechas críticas y top servicios Google Cloud prescritos. |
| `list_audited_systems` | `GET /api/v1/agent/audits` | `audits:read` | Lista compacta de todos los sistemas de IA evaluados con su score y nivel (`L1`/`L2`/`L3`). |
| `get_audit_findings` | `GET /api/v1/agent/audits/{auditId}` | `audits:read` | Resumen ejecutivo, desglose por capítulo y controles fallidos de un sistema. |
| `get_gcp_prescriptive_blueprint` | `GET /api/v1/agent/audits/{auditId}/prescriptive-blueprint` | `audits:read` | **Paso 2:** Plano Prescriptivo Google Cloud completo (Infra Runbook, Qué pedir a GCP y Criterios de Aceptación). |
| `list_normative_frameworks` | `GET /api/v1/agent/frameworks` | `audits:read` | Catálogo de marcos normativos activos (`OWASP AI-SVS`, `ISO 42001`, `NOM`, `LFPDPPP`, `CNBV`) y estado SHA-256. |
| `ask_aegis_compliance_advisor` | `POST /api/v1/agent/ask` | `audits:read` | Consultor en lenguaje natural fundamentado en las auditorías y catálogos de la organización. |
| `evaluate_ai_architecture` | `POST /api/v1/agent/evaluate` | `audits:write` | Ejecuta una auditoría determinista sobre una arquitectura candidata y devuelve su prescripción GCP. |
| `remediate_architecture_artifact` | `POST /api/v1/agent/remediate` | `audits:write` | Auto-remedia un documento de arquitectura o código vulnerable para alcanzar 100% de cumplimiento. |
