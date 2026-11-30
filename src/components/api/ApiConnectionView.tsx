import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import {
  Key,
  Copy,
  Plus,
  Trash2,
  CheckCircle2,
  Cloud,
  Terminal,
  Sparkles,
  FileDown,
  Play,
  ShieldCheck,
  Layers,
  Cpu,
  ExternalLink,
  Check
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import { ApiKey, ApiKeyScope } from '../../types';
import { DivisionHeader } from '../layout/BrandAssets';
import { useLanguage } from '../../lib/i18n';
import { AEGIS_MCP_TOOLS } from '../../lib/agentApiEngine';

export function ApiConnectionView() {
  const { lang } = useLanguage();
  const isEs = lang === 'es';

  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [newKeyName, setNewKeyName] = useState('');
  const [selectedScopeMode, setSelectedScopeMode] = useState<'read' | 'write'>('read');
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeProtocolTab, setActiveProtocolTab] = useState<'openapi' | 'mcp' | 'a2a' | 'cicd'>('openapi');
  const [playgroundLoading, setPlaygroundLoading] = useState(false);
  const [playgroundLabel, setPlaygroundLabel] = useState<string>('');
  const [playgroundOutput, setPlaygroundOutput] = useState<string>('');

  const originUrl = typeof window !== 'undefined' ? window.location.origin : 'https://aegis-ai-607603788049.us-central1.run.app';

  const buildAuthHeaders = async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    try {
      const token = await auth.currentUser?.getIdToken();
      if (token) {
        headers['X-Firebase-ID-Token'] = token;
      }
    } catch (_) {}
    return headers;
  };

  const fetchApiKeys = async () => {
    try {
      const headers = await buildAuthHeaders();
      const res = await fetch('/api/api-keys', { headers });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.apiKeys)) {
          setApiKeys(data.apiKeys);
        }
      }
    } catch (err) {
      console.warn('Error fetching API keys:', err);
    }
  };

  useEffect(() => {
    fetchApiKeys();
  }, []);

  const generateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    setLoading(true);
    try {
      const headers = await buildAuthHeaders();
      const scopes: ApiKeyScope[] =
        selectedScopeMode === 'write' ? ['audits:read', 'audits:write'] : ['audits:read'];

      const res = await fetch('/api/api-keys', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: newKeyName.trim(),
          scopes
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo generar la API Key');
      }
      setNewlyCreatedKey(data.rawKey);
      setNewKeyName('');
      await fetchApiKeys();
    } catch (err: any) {
      alert(err?.message || 'Error al generar API Key');
    } finally {
      setLoading(false);
    }
  };

  const deleteKey = async (id: string) => {
    if (
      !window.confirm(
        isEs
          ? '¿Estás seguro de que deseas revocar esta API Key? Los agentes e integraciones que la usen dejarán de funcionar de inmediato.'
          : 'Are you sure you want to revoke this API Key? Any agents or pipelines using it will lose access immediately.'
      )
    ) {
      return;
    }
    try {
      const headers = await buildAuthHeaders();
      await fetch(`/api/api-keys/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers
      });
      await fetchApiKeys();
    } catch (err) {
      console.error('Error revoking key:', err);
    }
  };

  const copyToClipboard = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2200);
  };

  const handleDownloadOpenApiJson = async () => {
    try {
      const res = await fetch('/openapi.json');
      const spec = await res.json();
      const blob = new Blob([JSON.stringify(spec, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'aegis-ai-gemini-enterprise-openapi.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download openapi.json:', err);
    }
  };

  const runLivePlayground = async (mode: 'posture' | 'audits' | 'mcp' | 'a2a') => {
    setPlaygroundLoading(true);
    try {
      const headers = await buildAuthHeaders();
      if (mode === 'posture') {
        setPlaygroundLabel('GET /api/v1/agent/posture');
        const res = await fetch(`/api/v1/agent/posture?lang=${lang}`, { headers });
        const json = await res.json();
        setPlaygroundOutput(JSON.stringify(json, null, 2));
      } else if (mode === 'audits') {
        setPlaygroundLabel('GET /api/v1/agent/audits');
        const res = await fetch('/api/v1/agent/audits', { headers });
        const json = await res.json();
        setPlaygroundOutput(JSON.stringify(json, null, 2));
      } else if (mode === 'mcp') {
        setPlaygroundLabel('POST /mcp (JSON-RPC 2.0 · tools/list)');
        const res = await fetch('/mcp', {
          method: 'POST',
          headers,
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} })
        });
        const json = await res.json();
        setPlaygroundOutput(JSON.stringify(json, null, 2));
      } else if (mode === 'a2a') {
        setPlaygroundLabel('GET /.well-known/agent.json (Google A2A AgentCard)');
        const res = await fetch('/.well-known/agent.json');
        const json = await res.json();
        setPlaygroundOutput(JSON.stringify(json, null, 2));
      }
    } catch (err: any) {
      setPlaygroundOutput(JSON.stringify({ error: err?.message || String(err) }, null, 2));
    } finally {
      setPlaygroundLoading(false);
    }
  };

  const mcpConfigJson = JSON.stringify(
    {
      mcpServers: {
        'aegis-ai-security': {
          type: 'http',
          url: `${originUrl}/mcp`,
          headers: {
            Authorization: `Bearer ${newlyCreatedKey || 'aisvs_TU_API_KEY'}`
          }
        }
      }
    },
    null,
    2
  );

  const adkPythonSnippet = `from google.adk.agents import Agent
from google.adk.tools.mcp_tool.mcp_toolset import MCPToolset, StreamableHTTPServerParams

aegis_tools = MCPToolset(
    connection_params=StreamableHTTPServerParams(
        url="${originUrl}/mcp",
        headers={"Authorization": "Bearer ${newlyCreatedKey || 'aisvs_TU_API_KEY'}"}
    )
)

security_gatekeeper = Agent(
    model="gemini-2.5-pro",
    name="aegis_security_gatekeeper",
    instruction="Use AegisAI tools to audit AI architectures, retrieve Step 2 Google Cloud Prescriptive Blueprints (Model Armor, Cloud DLP, VPC-SC, KMS), and auto-remediate non-compliant specs.",
    tools=[aegis_tools],
)`;

  const a2aCurlSnippet = `curl -X POST ${originUrl}/api/v1/a2a \\
  -H "Authorization: Bearer ${newlyCreatedKey || 'aisvs_TU_API_KEY'}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "id": "task-001",
    "skillId": "get_gcp_prescriptive_blueprint",
    "auditId": "FinBot-X",
    "lang": "${lang}"
  }'`;

  return (
    <div className="p-6 max-w-6xl mx-auto flex-1 overflow-y-auto font-sans space-y-6">
      <DivisionHeader
        title={
          isEs
            ? 'API, MCP & Conector Gemini Enterprise'
            : 'API, MCP & Gemini Enterprise Connector Hub'
        }
        subtitle={
          isEs
            ? 'Integra AegisAI como herramienta nativa en Gemini Enterprise (Agentspace), Vertex AI Agent Builder / ADK, flujos multi-agente (MCP / A2A) y pipelines CI/CD.'
            : 'Connect AegisAI as a native tool in Gemini Enterprise (Agentspace), Vertex AI Agent Builder / ADK, multi-agent workflows (MCP / A2A), and CI/CD pipelines.'
        }
      />

      {/* Top 3-Protocol Banner */}
      <div className="bg-white border-2 border-[#1A1A1A] p-5 shadow-[4px_4px_0px_#1A1A1A] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="bg-[#1B5FA6] text-white text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 border border-[#1A1A1A]">
              GEMINI ENTERPRISE READY
            </span>
            <span className="bg-[#FBE017] text-[#1A1A1A] text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 border border-[#1A1A1A]">
              OPENAPI 3.0.3 · REMOTE MCP · GOOGLE A2A
            </span>
          </div>
          <h2 className="text-lg font-extrabold text-[#1A1A1A]">
            {isEs
              ? 'Convierte a AegisAI en el Agente Guardián de Seguridad y Prescripción Google Cloud'
              : 'Turn AegisAI into Your Autonomous Security & Google Cloud Prescriptive Gatekeeper'}
          </h2>
          <p className="text-xs text-[#1A1A1A]/75 max-w-3xl">
            {isEs
              ? 'Cualquier agente en Gemini Enterprise o Google ADK puede invocar AegisAI para consultar postura global, obtener el Plano Prescriptivo de Google Cloud (Paso 2), auditar arquitecturas y auto-remediar documentos.'
              : 'Any agent in Gemini Enterprise or Google ADK can invoke AegisAI to query organization posture, fetch the Step 2 Google Cloud Prescriptive Blueprint, audit architectures, and auto-remediate specs.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadOpenApiJson}
            className="bg-[#FBE017] hover:bg-[#ebd009] text-[#1A1A1A] font-extrabold px-3.5 py-2 text-xs border-[1.5px] border-[#1A1A1A] flex items-center gap-1.5 shadow-[2px_2px_0px_#1A1A1A]"
          >
            <FileDown size={14} />
            <span>{isEs ? 'Descargar openapi.json' : 'Download openapi.json'}</span>
          </button>
          <a
            href="/openapi.json"
            target="_blank"
            rel="noreferrer"
            className="bg-white hover:bg-[#ECECEC] text-[#1A1A1A] font-bold px-3 py-2 text-xs border-[1.5px] border-[#1A1A1A] flex items-center gap-1.5"
          >
            <ExternalLink size={13} className="text-[#1B5FA6]" />
            <span>/openapi.json</span>
          </a>
          <a
            href="/.well-known/agent.json"
            target="_blank"
            rel="noreferrer"
            className="bg-white hover:bg-[#ECECEC] text-[#1A1A1A] font-bold px-3 py-2 text-xs border-[1.5px] border-[#1A1A1A] flex items-center gap-1.5"
          >
            <ExternalLink size={13} className="text-[#1B5FA6]" />
            <span>/.well-known/agent.json</span>
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Protocol Connectors & Exposed Tools */}
        <div className="lg:col-span-8 space-y-6">
          {/* Protocol Selector Tabs */}
          <Card className="border-2 border-[#1A1A1A] rounded-none shadow-none">
            <CardHeader className="border-b-[1.5px] border-[#1A1A1A] pb-3 bg-[#F7F7F5]">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <CardTitle className="text-base font-extrabold text-[#1A1A1A]">
                  {isEs ? 'Conectores para Agentes y Pipelines' : 'Agentic & Pipeline Protocol Connectors'}
                </CardTitle>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveProtocolTab('openapi')}
                    className={`px-3 py-1 text-xs font-extrabold border border-[#1A1A1A] ${
                      activeProtocolTab === 'openapi' ? 'bg-[#1B5FA6] text-white' : 'bg-white text-[#1A1A1A]'
                    }`}
                  >
                    1. Gemini Enterprise (OpenAPI)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveProtocolTab('mcp')}
                    className={`px-3 py-1 text-xs font-extrabold border border-[#1A1A1A] ${
                      activeProtocolTab === 'mcp' ? 'bg-[#1B5FA6] text-white' : 'bg-white text-[#1A1A1A]'
                    }`}
                  >
                    2. Remote MCP (/mcp)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveProtocolTab('a2a')}
                    className={`px-3 py-1 text-xs font-extrabold border border-[#1A1A1A] ${
                      activeProtocolTab === 'a2a' ? 'bg-[#1B5FA6] text-white' : 'bg-white text-[#1A1A1A]'
                    }`}
                  >
                    3. Google A2A Protocol
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveProtocolTab('cicd')}
                    className={`px-3 py-1 text-xs font-extrabold border border-[#1A1A1A] ${
                      activeProtocolTab === 'cicd' ? 'bg-[#1B5FA6] text-white' : 'bg-white text-[#1A1A1A]'
                    }`}
                  >
                    4. CI/CD Async Jobs
                  </button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-5 space-y-4 text-xs text-[#1A1A1A]">
              {activeProtocolTab === 'openapi' && (
                <div className="space-y-4">
                  <div className="bg-[#D9EBF7]/45 border-[1.5px] border-[#1A1A1A] p-4 space-y-2">
                    <div className="font-extrabold text-sm text-[#1B5FA6]">
                      {isEs
                        ? 'Cómo Conectar AegisAI en Gemini Enterprise (Google Agentspace / Vertex AI Agent Builder)'
                        : 'How to Register AegisAI as a Tool in Gemini Enterprise (Google Agentspace)'}
                    </div>
                    <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#1A1A1A]">
                      <li>
                        {isEs
                          ? 'Genera una API Key en el panel derecho (usa alcance "Sólo Lectura" para consultas de postura y prescripción GCP, o "Lectura + Escritura" para lanzar auditorías).'
                          : 'Generate an API Key on the right panel (use "Read-Only" scope for posture & GCP blueprints, or "Read + Write" to trigger new audits).'}
                      </li>
                      <li>
                        {isEs
                          ? 'Descarga el archivo openapi.json con el botón amarillo superior (o copia la URL /openapi.json).'
                          : 'Download openapi.json using the yellow button above (or copy the /openapi.json URL).'}
                      </li>
                      <li>
                        {isEs
                          ? 'En Gemini Enterprise / Vertex AI Agent Builder → Tools → Create OpenAPI Tool, sube el esquema JSON y configura Authentication = Bearer Token con tu API Key aisvs_...'
                          : 'In Gemini Enterprise / Vertex AI Agent Builder → Tools → Create OpenAPI Tool, upload the JSON schema and set Authentication = Bearer Token with your aisvs_... key.'}
                      </li>
                    </ol>
                  </div>

                  <div className="flex items-center justify-between bg-[#1A1A1A] text-white px-4 py-2.5 border border-[#1A1A1A]">
                    <div className="font-mono text-xs truncate">
                      <span className="text-[#FBE017] font-bold mr-2">OpenAPI 3.0.3 URL:</span>
                      <span>{`${originUrl}/openapi.json`}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard('openapi-url', `${originUrl}/openapi.json`)}
                      className="px-2.5 py-1 bg-white/15 hover:bg-white/25 text-white font-bold text-[11px] flex items-center gap-1 shrink-0"
                    >
                      {copiedId === 'openapi-url' ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedId === 'openapi-url' ? (isEs ? 'Copiado' : 'Copied') : (isEs ? 'Copiar URL' : 'Copy URL')}</span>
                    </button>
                  </div>
                </div>
              )}

              {activeProtocolTab === 'mcp' && (
                <div className="space-y-4">
                  <p className="text-xs text-[#1A1A1A]/80">
                    {isEs
                      ? 'AegisAI expone un servidor MCP remoto (Streamable HTTP JSON-RPC 2.0) en POST /mcp compatible con Google ADK (MCPToolset), Gemini Enterprise, Gemini CLI y Antigravity.'
                      : 'AegisAI exposes a remote Streamable HTTP JSON-RPC 2.0 MCP Server at POST /mcp compatible with Google ADK (MCPToolset), Gemini Enterprise, Gemini CLI, and Antigravity.'}
                  </p>

                  <div className="border-[1.5px] border-[#1A1A1A] bg-[#1A1A1A] text-white">
                    <div className="flex items-center justify-between px-3 py-2 border-b border-white/20 bg-black/40">
                      <span className="font-mono font-bold text-[#FBE017]">
                        {isEs ? 'Configuración JSON (Gemini CLI / Antigravity / MCP Client)' : 'MCP Client Configuration JSON'}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard('mcp-json', mcpConfigJson)}
                        className="px-2 py-0.5 bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold flex items-center gap-1"
                      >
                        {copiedId === 'mcp-json' ? <Check size={12} /> : <Copy size={12} />}
                        <span>{copiedId === 'mcp-json' ? (isEs ? 'Copiado' : 'Copied') : (isEs ? 'Copiar JSON' : 'Copy JSON')}</span>
                      </button>
                    </div>
                    <pre className="p-3.5 text-[11px] font-mono overflow-x-auto">{mcpConfigJson}</pre>
                  </div>

                  <div className="border-[1.5px] border-[#1A1A1A] bg-[#1A1A1A] text-white">
                    <div className="flex items-center justify-between px-3 py-2 border-b border-white/20 bg-black/40">
                      <span className="font-mono font-bold text-[#FBE017]">
                        Google Agent Development Kit (ADK) · Python MCPToolset
                      </span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard('adk-py', adkPythonSnippet)}
                        className="px-2 py-0.5 bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold flex items-center gap-1"
                      >
                        {copiedId === 'adk-py' ? <Check size={12} /> : <Copy size={12} />}
                        <span>{copiedId === 'adk-py' ? (isEs ? 'Copiado' : 'Copied') : (isEs ? 'Copiar Python' : 'Copy Python')}</span>
                      </button>
                    </div>
                    <pre className="p-3.5 text-[11px] font-mono overflow-x-auto">{adkPythonSnippet}</pre>
                  </div>
                </div>
              )}

              {activeProtocolTab === 'a2a' && (
                <div className="space-y-4">
                  <p className="text-xs text-[#1A1A1A]/80">
                    {isEs
                      ? 'Para flujos multi-agente (Agent-to-Agent), AegisAI publica su AgentCard oficial en /.well-known/agent.json y recibe delegación de tareas en POST /api/v1/a2a.'
                      : 'For multi-agent orchestration (Agent-to-Agent), AegisAI publishes its official AgentCard at /.well-known/agent.json and accepts delegated tasks at POST /api/v1/a2a.'}
                  </p>
                  <div className="border-[1.5px] border-[#1A1A1A] bg-[#1A1A1A] text-white">
                    <div className="flex items-center justify-between px-3 py-2 border-b border-white/20 bg-black/40">
                      <span className="font-mono font-bold text-[#FBE017]">
                        {isEs ? 'Ejemplo de Delegación A2A (POST /api/v1/a2a)' : 'A2A Task Delegation Example (POST /api/v1/a2a)'}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard('a2a-curl', a2aCurlSnippet)}
                        className="px-2 py-0.5 bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold flex items-center gap-1"
                      >
                        {copiedId === 'a2a-curl' ? <Check size={12} /> : <Copy size={12} />}
                        <span>{copiedId === 'a2a-curl' ? (isEs ? 'Copiado' : 'Copied') : (isEs ? 'Copiar Comando' : 'Copy Command')}</span>
                      </button>
                    </div>
                    <pre className="p-3.5 text-[11px] font-mono overflow-x-auto">{a2aCurlSnippet}</pre>
                  </div>
                </div>
              )}

              {activeProtocolTab === 'cicd' && (
                <div className="space-y-3">
                  <p className="text-xs text-[#1A1A1A]/80">
                    {isEs
                      ? 'Para pipelines de GitHub Actions / Cloud Build que requieren evaluación asíncrona por lotes con polling:'
                      : 'For GitHub Actions / Cloud Build pipelines requiring asynchronous batch evaluation with polling:'}
                  </p>
                  <div className="bg-[#1A1A1A] text-gray-100 p-3.5 border-[1.5px] border-[#1A1A1A] overflow-x-auto font-mono text-[11px]">
                    <pre>{`curl -X POST ${originUrl}/api/v1/audits \\
  -H "Authorization: Bearer ${newlyCreatedKey || 'aisvs_TU_API_KEY'}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "systemName": "Microservicio Recomendador",
    "standardType": "FULL",
    "description": "Arquitectura RAG usando Vertex AI y Cloud Run..."
  }'`}</pre>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Exposed Agent Tools Catalog + Live Interactive Playground */}
          <Card className="border-2 border-[#1A1A1A] rounded-none shadow-none">
            <CardHeader className="border-b-[1.5px] border-[#1A1A1A] pb-3 bg-[#F7F7F5]">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-extrabold text-[#1A1A1A]">
                    {isEs
                      ? `Catálogo de 8 Herramientas Agénticas y Probador en Vivo`
                      : `8 Exposed Agentic Tools & Live Playground`}
                  </CardTitle>
                  <p className="text-xs text-[#1A1A1A]/70">
                    {isEs
                      ? 'Disponibles simultáneamente vía OpenAPI (/api/v1/agent/*), Remote MCP (/mcp) y A2A.'
                      : 'Available simultaneously across OpenAPI (/api/v1/agent/*), Remote MCP (/mcp), and A2A.'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => runLivePlayground('posture')}
                    disabled={playgroundLoading}
                    className="px-2.5 py-1 bg-[#FBE017] hover:bg-[#ebd009] text-[#1A1A1A] text-[11px] font-extrabold border border-[#1A1A1A] flex items-center gap-1"
                  >
                    <Play size={11} />
                    <span>{isEs ? 'Probar Posture KPIs' : 'Test Posture KPIs'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runLivePlayground('mcp')}
                    disabled={playgroundLoading}
                    className="px-2.5 py-1 bg-white hover:bg-[#ECECEC] text-[#1A1A1A] text-[11px] font-bold border border-[#1A1A1A] flex items-center gap-1"
                  >
                    <Terminal size={11} className="text-[#1B5FA6]" />
                    <span>MCP tools/list</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runLivePlayground('a2a')}
                    disabled={playgroundLoading}
                    className="px-2.5 py-1 bg-white hover:bg-[#ECECEC] text-[#1A1A1A] text-[11px] font-bold border border-[#1A1A1A] flex items-center gap-1"
                  >
                    <Cpu size={11} className="text-[#1B5FA6]" />
                    <span>A2A AgentCard</span>
                  </button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-4 space-y-4">
              {playgroundOutput && (
                <div className="border-[1.5px] border-[#1A1A1A] bg-[#1A1A1A] text-white">
                  <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/20 bg-black/40 text-[11px] font-mono">
                    <span className="text-[#FBE017] font-bold">{playgroundLabel}</span>
                    <button
                      type="button"
                      onClick={() => setPlaygroundOutput('')}
                      className="text-white/70 hover:text-white text-[10px]"
                    >
                      {isEs ? 'Cerrar' : 'Close'}
                    </button>
                  </div>
                  <pre className="p-3 text-[11px] font-mono max-h-64 overflow-y-auto text-emerald-300">
                    {playgroundOutput}
                  </pre>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {AEGIS_MCP_TOOLS.map((tool) => {
                  const isWrite =
                    tool.name === 'evaluate_ai_architecture' || tool.name === 'remediate_architecture_artifact';
                  return (
                    <div
                      key={tool.name}
                      className="p-3 border-[1.5px] border-[#1A1A1A] bg-white flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <code className="text-xs font-mono font-extrabold text-[#1B5FA6]">{tool.name}</code>
                          <span
                            className={`text-[10px] font-extrabold px-1.5 py-0.5 border border-[#1A1A1A] ${
                              isWrite ? 'bg-[#FBF3C9] text-[#1A1A1A]' : 'bg-[#D9EBF7] text-[#1B5FA6]'
                            }`}
                          >
                            {isWrite ? 'audits:write' : 'audits:read'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#1A1A1A]/75 mt-1 leading-relaxed">{tool.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Scoped API Key Generator & Active Keys */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="border-2 border-[#1A1A1A] rounded-none shadow-none">
            <CardHeader className="border-b-[1.5px] border-[#1A1A1A] pb-3 bg-[#F7F7F5]">
              <CardTitle className="text-base font-extrabold text-[#1A1A1A] flex items-center gap-2">
                <Key size={16} className="text-[#1B5FA6]" />
                <span>{isEs ? 'Generar API Key para Agentes' : 'Generate Scoped Agent API Key'}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <form onSubmit={generateApiKey} className="space-y-3">
                <div>
                  <label className="text-[11px] font-extrabold uppercase text-[#1A1A1A]/70 block mb-1">
                    {isEs ? 'Nombre del Agente o Conector' : 'Agent or Connector Name'}
                  </label>
                  <Input
                    placeholder={isEs ? 'Ej. Gemini Enterprise CISO Agent' : 'e.g. Gemini Enterprise CISO Agent'}
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-[11px] font-extrabold uppercase text-[#1A1A1A]/70 block mb-1">
                    {isEs ? 'Alcance de Permisos (Scopes)' : 'Permission Scope'}
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedScopeMode('read')}
                      className={`p-2.5 text-left border-[1.5px] border-[#1A1A1A] text-xs transition-all ${
                        selectedScopeMode === 'read' ? 'bg-[#D9EBF7] font-bold' : 'bg-white hover:bg-[#ECECEC]'
                      }`}
                    >
                      <div className="font-extrabold text-[#1A1A1A]">
                        {isEs ? '🔒 Sólo Lectura (audits:read) · Recomendado' : '🔒 Read-Only (audits:read) · Recommended'}
                      </div>
                      <div className="text-[10px] text-[#1A1A1A]/75 mt-0.5">
                        {isEs
                          ? 'Consultar postura, hallazgos y el Paso 2: Plano Prescriptivo Google Cloud.'
                          : 'Query posture, findings, and Step 2: Google Cloud Prescriptive Blueprints.'}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedScopeMode('write')}
                      className={`p-2.5 text-left border-[1.5px] border-[#1A1A1A] text-xs transition-all ${
                        selectedScopeMode === 'write' ? 'bg-[#FBF3C9] font-bold' : 'bg-white hover:bg-[#ECECEC]'
                      }`}
                    >
                      <div className="font-extrabold text-[#1A1A1A]">
                        {isEs
                          ? '⚡ Lectura + Ejecución (audits:read, audits:write)'
                          : '⚡ Read + Execution (audits:read, audits:write)'}
                      </div>
                      <div className="text-[10px] text-[#1A1A1A]/75 mt-0.5">
                        {isEs
                          ? 'Permite además ejecutar nuevas auditorías de arquitectura y auto-remediar documentos.'
                          : 'Also allows triggering new architecture audits and auto-remediating documents.'}
                      </div>
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading || !newKeyName.trim()}
                  variant="primary"
                  className="w-full py-2 rounded-none flex items-center justify-center gap-1.5 font-extrabold"
                >
                  <Plus size={16} />
                  <span>{loading ? (isEs ? 'Generando...' : 'Generating...') : (isEs ? 'Crear API Key (SHA-256)' : 'Create API Key (SHA-256)')}</span>
                </Button>
              </form>

              {newlyCreatedKey && (
                <div className="p-3 bg-[#FBF3C9] border-2 border-[#1A1A1A] text-xs space-y-2">
                  <p className="font-extrabold text-[#1A1A1A]">
                    {isEs
                      ? '⚠️ Copia tu API Key ahora. Sólo almacenamos su hash SHA-256 y no volverá a mostrarse:'
                      : '⚠️ Copy your API Key now. Only its SHA-256 hash is stored and it will not be shown again:'}
                  </p>
                  <div className="flex items-center justify-between bg-white border border-[#1A1A1A] p-2">
                    <span className="font-mono font-bold text-[#1A1A1A] break-all text-[11px]">{newlyCreatedKey}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard('new-key', newlyCreatedKey)}
                      className="text-[#1A1A1A] hover:text-[#1B5FA6] p-1 shrink-0"
                    >
                      {copiedId === 'new-key' ? <CheckCircle2 size={15} className="text-emerald-700" /> : <Copy size={15} />}
                    </button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-2 border-[#1A1A1A] rounded-none shadow-none">
            <CardHeader className="border-b-[1.5px] border-[#1A1A1A] pb-3 bg-[#F7F7F5]">
              <CardTitle className="text-base font-extrabold text-[#1A1A1A]">
                {isEs ? `API Keys Activas (${apiKeys.length})` : `Active API Keys (${apiKeys.length})`}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              {apiKeys.length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-4">
                  {isEs ? 'No tienes API Keys activas.' : 'No active API Keys.'}
                </p>
              ) : (
                <ul className="space-y-3">
                  {apiKeys.map((key) => {
                    const displayPreview =
                      key.keyPreview || (key.key ? `${key.key.substring(0, 15)}...` : `SHA256:${key.id.slice(0, 12)}...`);
                    const scopes = key.scopes || ['audits:read', 'audits:write'];
                    const isWrite = scopes.includes('audits:write');
                    return (
                      <li
                        key={key.id}
                        className="p-3 bg-[#F7F7F5] border-[1.5px] border-[#1A1A1A] flex flex-col gap-2"
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <span className="font-extrabold text-xs text-[#1A1A1A] block">{key.name}</span>
                            <span
                              className={`inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 border border-[#1A1A1A] ${
                                isWrite ? 'bg-[#FBF3C9] text-[#1A1A1A]' : 'bg-[#D9EBF7] text-[#1B5FA6]'
                              }`}
                            >
                              {scopes.join(' · ')}
                            </span>
                          </div>
                          <button
                            onClick={() => deleteKey(key.id)}
                            className="text-gray-500 hover:text-red-700 transition-colors p-1"
                            title={isEs ? 'Revocar llave' : 'Revoke key'}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <div className="flex items-center justify-between bg-white border border-[#1A1A1A] p-1.5 pl-2">
                          <span className="text-[11px] font-mono font-bold text-gray-700 truncate">{displayPreview}</span>
                          <span className="text-[9px] font-mono text-emerald-800 bg-emerald-50 px-1.5 py-0.5 border border-emerald-300">
                            SHA-256
                          </span>
                        </div>
                        <div className="flex justify-between text-[10px] font-bold text-gray-500">
                          <span>
                            {isEs ? 'Creada:' : 'Created:'} {new Date(key.createdAt).toLocaleDateString()}
                          </span>
                          {key.lastUsedAt && (
                            <span>
                              {isEs ? 'Último uso:' : 'Last used:'} {new Date(key.lastUsedAt).toLocaleTimeString()}
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
