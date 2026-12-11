export type TestStatus = 'Aprobado' | 'Fallido' | 'Falta Evidencia';
export type RiskImpact = 'Alto' | 'Medio' | 'Bajo' | 'High' | 'Medium' | 'Low';

export interface RemediationGuidance {
  strategy: string;
  actionableSteps: string[];
  codeOrConfigExample?: string;
  verificationRecipe?: string;
  effortLevel?: 'Quick Win (< 1 día)' | 'Medio (1-3 días)' | 'Estructural (> 1 semana)' | string;
  recommendedTools?: string[];
}

export interface PuntoProbado {
  id: string;
  name: string;
  status: TestStatus;
  level?: 'L1' | 'L2' | 'L3';
  isMandatoryForTargetLevel?: boolean;
  isInheritedFromPlatform?: boolean;
  inheritedPlatformName?: string;
  comoSeAprobo: string;
  comoFallo: string;
  fuenteEvidencia: string;
  textoEvidencia: string;
  riskImpact: RiskImpact;
  remediation: string;
  remediationDetails?: RemediationGuidance;
}

export type VerificationLevel = 'AUTO' | 'L1' | 'L2' | 'L3';
export type AssessedLevel = 'L1' | 'L2' | 'L3';

export type TechPlatformKey = 
  | 'auto'
  | 'gemini-enterprise'
  | 'vertex-ai'
  | 'azure-openai'
  | 'aws-bedrock'
  | 'anthropic-enterprise'
  | 'self-hosted'
  | 'custom';

export type DeploymentType = 'SaaS' | 'PaaS' | 'Self-Hosted' | 'Hybrid';

export type StandardType = 'AI-SVS' | 'ISO-42001' | 'FULL' | 'CUSTOM' | 'MULTI';

export interface StandardBreakdown {
  standardId: string;
  standardName: string;
  score: number;
  totalControls: number;
  passedControls: number;
  failedControls: number;
  missingControls: number;
}

export interface AISVSChapter {
  chapterId: string; // C1, C2, etc.
  chapterName: string;
  puntosProbados: PuntoProbado[];
  remediated?: boolean; // For the interactive toggle feature
  standardId?: string;
  standardName?: string;
}

export interface UploadedDocumentRecord {
  id: string;
  fileName: string;
  mimeType?: string;
  originalContent: string;
  remediatedContent?: string;
  remediatedSummary?: string;
  appliedControls?: string[];
  updatedAt?: string;
}

export interface AuditReport {
  id: string;
  date: string;
  systemName: string;
  technicalLead: string;
  email: string;
  description: string;
  overallScore: number;
  executiveSummary: string;
  chapters: AISVSChapter[];
  standard?: StandardType;
  standards?: string[];
  standardsBreakdown?: StandardBreakdown[];
  customFrameworkId?: string;
  customFrameworkName?: string;
  targetLevel?: VerificationLevel;
  assessedLevel?: AssessedLevel;
  levelAssessmentRationale?: string;
  techPlatform?: TechPlatformKey | string;
  techPlatformName?: string;
  deploymentType?: DeploymentType;
  remediatedArchitectureDoc?: string;
  uploadedDocuments?: UploadedDocumentRecord[];
  isLiveGcpScan?: boolean;
  gcpProjectId?: string;
  gcpTelemetry?: GCPScanTelemetry;
  ownerUid?: string;
  ownerEmail?: string;
  tenantDomain?: string;
}

export interface AuditRequestPayload {
  systemName: string;
  technicalLead: string;
  email: string;
  description: string;
  standard?: StandardType;
  standards?: string[];
  customFrameworkId?: string;
  targetLevel?: VerificationLevel;
  techPlatform?: TechPlatformKey | string;
}

export interface StandardControl {
  id: string; // e.g. "C1.1" or "EUAI-01.1"
  title: string;
  description: string;
  level: 'L1' | 'L2' | 'L3';
  objective: string;
  verificationGuidance: string;
  remediationGuidance: string;
}

export interface StandardChapter {
  chapterId: string; // "C1", "C2", "Capítulo 1", etc.
  title: string;
  shortDescription: string;
  fullDescription: string;
  controls: StandardControl[];
  order: number;
}

export interface CustomFramework {
  id: string; // e.g. "fw-eu-aiact"
  shortCode: string; // e.g. "EU-AIACT"
  name: string; // "Reglamento de Inteligencia Artificial de la UE (EU AI Act)"
  jurisdiction?: string; // "Unión Europea"
  description: string;
  version?: string;
  createdAt: string;
  createdBy?: string;
  totalChapters: number;
  totalControls: number;
  chapters: StandardChapter[];
  allowedDomains?: string[];
  tenantDomain?: string;
  ownerUid?: string;
  ownerEmail?: string;
}

export type ApiKeyScope = 'audits:read' | 'audits:write';

export interface ApiKey {
  id: string;
  name: string;
  key?: string;
  keyHash?: string;
  keyPreview?: string;
  scopes?: ApiKeyScope[];
  createdAt: string;
  lastUsedAt?: string;
  status: 'active' | 'revoked';
  ownerUid?: string;
  ownerEmail?: string;
  tenantDomain?: string;
}

export type AsyncAuditStatus = 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface AsyncAuditJob {
  id: string;
  status: AsyncAuditStatus;
  createdAt: string;
  completedAt?: string;
  systemName: string;
  technicalLead: string;
  email: string;
  standard: 'AI-SVS' | 'ISO-42001' | 'FULL' | 'CUSTOM';
  customFrameworkId?: string;
  webhookUrl?: string;
  result?: AuditReport;
  error?: string;
}

export type LLMProviderType = 'gemini' | 'anthropic' | 'openrouter' | 'openai' | 'custom_openai_compatible';

export interface AdminSettingsData {
  provider: LLMProviderType;
  isConfigured: boolean;
  // Gemini / Vertex AI settings
  geminiBackend?: 'vertex_ai' | 'api_key';
  maskedKey: string;
  preferredModel: string;
  // Universal / OpenAI-compatible / OpenRouter settings
  maskedOpenaiKey?: string;
  openaiBaseUrl?: string;
  openaiModel?: string;
  customHeaders?: Record<string, string>;
  temperature?: number;
  maxTokens?: number;
  fallbackModel?: string;
  updatedAt: string | null;
  source: string;
}

export interface AdminTestResult {
  ok: boolean;
  provider?: LLMProviderType;
  latencyMs?: number;
  model?: string;
  sampleResponse?: string;
  error?: string;
}

export type GCPAuthMode = 'demo' | 'token' | 'service_account';

export interface GCPScanComponents {
  iam: boolean;
  storage: boolean;
  cloudRun: boolean;
  vertexAi: boolean;
  kmsAndSecrets: boolean;
  logging: boolean;
}

export interface GCPResourceItem {
  id: string;
  name: string;
  type: string;
  location?: string;
  status?: string;
  details?: Record<string, any>;
  findings?: {
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
    title: string;
    description: string;
    standardClause?: string;
  }[];
}

export interface GCPScanTelemetry {
  projectId: string;
  projectNumber?: string;
  scanTime: string;
  authModeUsed: GCPAuthMode;
  totalResourcesFound: number;
  componentsScanned: string[];
  findingsSummary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
  };
  resources: {
    iamFindings: GCPResourceItem[];
    buckets: GCPResourceItem[];
    cloudRunServices: GCPResourceItem[];
    vertexEndpoints: GCPResourceItem[];
    vertexModels: GCPResourceItem[];
    kmsKeys: GCPResourceItem[];
    secrets: GCPResourceItem[];
  };
  rawManifestMarkdown?: string;
}

export interface GCPScanRequest {
  projectId: string;
  authMode: GCPAuthMode;
  accessToken?: string;
  serviceAccountJson?: string;
  components?: Partial<GCPScanComponents>;
  selectedStandards?: string[];
  systemName?: string;
  technicalLead?: string;
  email?: string;
  targetLevel?: VerificationLevel;
}

// ==========================================
// Priorización Inicial & Delta Governance
// ==========================================

export type AnalyticalPerspectiveId = 
  | 'gcp_standard'     // Google Cloud Estándar
  | 'iso_42001'        // ISO/IEC 42001 (Sistema de Gestión de IA)
  | 'owasp_aisvs'      // OWASP AI-SVS / LLM Top 10 (Ciberseguridad)
  | 'eu_ai_act'        // EU AI Act / Regulaciones Internacionales
  | 'byof_custom'      // Marcos Personalizados y Leyes Ingestadas (BYOF)
  | 'delta_standard'   // Alias compatible con GCP Estándar
  | 'banking_finance'  // Alias
  | 'retail_ecommerce' // Alias
  | 'ciso_zerotrust';  // Alias

export interface PerspectiveConfig {
  id: AnalyticalPerspectiveId;
  name: string;
  shortDescription: string;
  defaultWeights: {
    businessImpact: number;
    technicalFeasibility: number;
    regulatoryViability: number;
  };
  focusAreas: string[];
  regulatoryStrictness: 'Equilibrado' | 'Alto' | 'Extremo' | 'Crítico';
  primaryFrameworks: string[];
  customFrameworkId?: string;
}

export type RiskTier = 'BAJO' | 'MEDIO' | 'ALTO' | 'CRÍTICO';

export type ImplementationWave = 
  | 'Ola 1: Fast-Track Inmediato'
  | 'Ola 2: Estratégico con Hardening'
  | 'Ola 3: Alto Riesgo / Sandbox';

export interface GuardrailChecklistItem {
  id: string;
  title: string;
  priority: 'CRÍTICO' | 'ALTO' | 'MEDIO';
  frameworkClause: string;
  detail: string;
  gcpControl: string;
}

export interface DeltaProject {
  id: string;
  name: string;
  description: string;
  businessUnit: string;
  dataTypes: string[];
  deploymentTarget?: string;
  
  // Workshop / Client Original Fields (Preserved intact)
  userImpact?: number;           // Puntaje original de Impacto otorgado por el usuario (e.g. 7 en escala 1-10)
  userEffort?: number;           // Puntaje original de Esfuerzo otorgado por el usuario (e.g. 4 en escala 1-10)
  quadrant?: string;             // Cuadrante original del taller (Quick Win, Transformacional, Oport. Táctica, Apuesta a Futuro)
  userScoreFormula?: number;     // Puntaje de fórmula del cliente (ej. Cuadrante + (1.5×I - E))
  direction?: string;            // Dirección ejecutiva o corporativa
  area?: string;                 // Área funcional o departamento
  owner?: string;                // Responsable o correo de contacto
  justification?: string;        // Justificación detallada de impacto y esfuerzo del taller

  // 3D Raw Coordinates (0 to 100)
  businessImpact: number;        // X: Criterio 1 Cliente (Valor de Negocio)
  technicalFeasibility: number;  // Y: Criterio 2 Cliente (Factibilidad Técnica)
  regulatoryComplexity: number;  // Complejidad Normativa / Esfuerzo de Cumplimiento (0 = fácil, 100 = bloqueo extremo)
  regulatoryViability: number;   // Z: Viabilidad Normativa = 100 - regulatoryComplexity (0 a 100)

  // Computed Analytical Outputs
  deltaOriginalRank: number;     // Posición original del cliente en el portafolio (#1, #2...)
  aegisFinalScore: number;       // Score balanceado 3D (0 a 100)
  aegisFinalRank: number;        // Nueva posición calculada por AegisAI
  rankShift: number;             // Desplazamiento (deltaOriginalRank - aegisFinalRank: >0 sube, <0 baja)
  
  riskTier: RiskTier;
  implementationWave: ImplementationWave;
  estimatedWeeksToCompliance: number;
  frameworksTriggered: string[];
  guardrailsChecklist: GuardrailChecklistItem[];
  rationale: string;

  // Puntos Críticos, Actividades a Realizarse y Productos Google Cloud (Directivas 2 y 3)
  criticalPoints?: string[];          // Puntos críticos y generalidades de la norma
  remediationActivities?: string[];   // Actividades específicas a realizarse
  googleCloudProducts?: string[];     // Productos Google Cloud que subsanan la deficiencia
}

export type RawDeltaProject = Omit<
  DeltaProject,
  | 'deltaOriginalRank'
  | 'aegisFinalScore'
  | 'aegisFinalRank'
  | 'rankShift'
  | 'riskTier'
  | 'implementationWave'
  | 'estimatedWeeksToCompliance'
  | 'frameworksTriggered'
  | 'guardrailsChecklist'
  | 'rationale'
  | 'criticalPoints'
  | 'remediationActivities'
  | 'googleCloudProducts'
>;

export interface DeltaPrioritizationResult {
  perspective: AnalyticalPerspectiveId;
  perspectives?: AnalyticalPerspectiveId[];
  perspectiveConfig: PerspectiveConfig;
  perspectiveConfigs?: PerspectiveConfig[];
  weights: {
    businessImpact: number;
    technicalFeasibility: number;
    regulatoryViability: number;
  };
  projects: DeltaProject[];
  summary: {
    totalProjects: number;
    wave1Count: number;
    wave2Count: number;
    wave3Count: number;
    avgRegulatoryViability: number;
    criticalRiskCount: number;
  };
  analyzedAt: string;
}

