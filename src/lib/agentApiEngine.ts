import { AuditReport, ApiKeyScope } from '../types';
import { generatePrescriptiveBlueprint, generatePrescriptiveBlueprintMarkdown } from './gcpPrescriptiveEngine';

export interface AgentToolContext {
  baseUrl: string;
  scopes: ApiKeyScope[];
  getAudits: () => Promise<AuditReport[]>;
  getFrameworks: () => Promise<any[]>;
  runEvaluation: (params: {
    systemName: string;
    technicalLead?: string;
    email?: string;
    description: string;
    standardType?: string;
    selectedStandards?: string[];
    targetLevel?: string;
    techPlatform?: string;
    language?: string;
  }) => Promise<AuditReport>;
  runRemediation: (params: {
    auditId?: string;
    systemName?: string;
    fileName?: string;
    originalContent: string;
    language?: string;
  }) => Promise<{
    fileName: string;
    remediatedContent: string;
    remediatedSummary: string;
    appliedControls: string[];
  }>;
  askAdvisor: (params: {
    question: string;
    auditId?: string;
    language?: string;
  }) => Promise<{
    answer: string;
    referencedAuditId?: string;
    prescribedGcpProducts: string[];
  }>;
}

export function hasRequiredScope(grantedScopes: ApiKeyScope[], required: ApiKeyScope): boolean {
  if (!Array.isArray(grantedScopes)) return false;
  if (required === 'audits:read') {
    return grantedScopes.includes('audits:read') || grantedScopes.includes('audits:write');
  }
  return grantedScopes.includes(required);
}

export function summarizeAuditCompact(a: AuditReport) {
  let totalControls = 0;
  let passedControls = 0;
  let failedControls = 0;
  let criticalOpenControls = 0;

  for (const ch of a.chapters || []) {
    for (const p of ch.puntosProbados || []) {
      totalControls++;
      if (p.status === 'Aprobado') {
        passedControls++;
      } else {
        failedControls++;
        const r = String(p.riskImpact || '').toLowerCase();
        if (r.includes('alto') || r.includes('crít') || r.includes('crit') || r.includes('high')) {
          criticalOpenControls++;
        }
      }
    }
  }

  return {
    id: a.id,
    systemName: a.systemName,
    date: a.date,
    overallScore: Number((a.overallScore || 0).toFixed(1)),
    standard: a.standard || 'AI-SVS',
    standards: a.standards || [a.standard || 'AI-SVS'],
    assessedLevel: a.assessedLevel || a.targetLevel || 'L2',
    techPlatform: a.techPlatformName || a.techPlatform || 'Google Cloud Vertex AI',
    totalControls,
    passedControls,
    failedControls,
    criticalOpenControls,
    isLiveGcpScan: Boolean(a.isLiveGcpScan),
    gcpProjectId: a.gcpProjectId || null
  };
}

export async function executeGetOrganizationPosture(ctx: AgentToolContext, lang: string = 'es') {
  const audits = await ctx.getAudits();
  const summaries = audits.map(summarizeAuditCompact);
  const totalSystems = summaries.length;
  const avgScore =
    totalSystems > 0
      ? Number((summaries.reduce((acc, s) => acc + s.overallScore, 0) / totalSystems).toFixed(1))
      : 0;
  const totalOpenFindings = summaries.reduce((acc, s) => acc + s.failedControls, 0);
  const totalCriticalFindings = summaries.reduce((acc, s) => acc + s.criticalOpenControls, 0);
  const compliantSystemsCount = summaries.filter((s) => s.overallScore >= 80).length;

  // Aggregate top prescribed Google Cloud products across all audited systems
  const productCounts = new Map<string, { product: string; systemsCount: number; findingsResolved: number }>();
  for (const audit of audits) {
    const bp = generatePrescriptiveBlueprint(audit, lang);
    for (const pillar of bp.activePillars) {
      const curr = productCounts.get(pillar.primaryProduct) || {
        product: pillar.primaryProduct,
        systemsCount: 0,
        findingsResolved: 0
      };
      curr.systemsCount += 1;
      curr.findingsResolved += pillar.matchedControls.length;
      productCounts.set(pillar.primaryProduct, curr);
    }
  }

  const topPrescribedGoogleCloudServices = Array.from(productCounts.values()).sort(
    (a, b) => b.findingsResolved - a.findingsResolved
  );

  return {
    organizationPosture: {
      totalAuditedSystems: totalSystems,
      averageComplianceScorePercent: avgScore,
      productionReadySystemsCount: compliantSystemsCount,
      blockedSystemsCount: totalSystems - compliantSystemsCount,
      totalOpenFindings,
      totalCriticalFindings
    },
    topPrescribedGoogleCloudServices,
    recentAudits: summaries.slice(0, 10)
  };
}

export async function executeGetAuditFindings(
  ctx: AgentToolContext,
  auditIdOrName: string,
  lang: string = 'es'
) {
  const audits = await ctx.getAudits();
  const needle = String(auditIdOrName || '').trim().toLowerCase();
  const match =
    audits.find((a) => String(a.id).toLowerCase() === needle) ||
    audits.find((a) => String(a.systemName || '').toLowerCase().includes(needle)) ||
    audits[0];

  if (!match) {
    throw new Error(`No se encontró ninguna auditoría coincidente con "${auditIdOrName}".`);
  }

  const failedControls: any[] = [];
  const chapterBreakdown = (match.chapters || []).map((ch) => {
    const puntos = ch.puntosProbados || [];
    const passed = puntos.filter((p) => p.status === 'Aprobado').length;
    for (const p of puntos) {
      if (p.status !== 'Aprobado') {
        failedControls.push({
          chapterId: ch.chapterId,
          chapterName: ch.chapterName,
          controlId: p.id,
          controlName: p.name,
          status: p.status,
          level: p.level || 'L1',
          riskImpact: p.riskImpact,
          rootCause: p.comoFallo,
          remediationSummary: p.remediation
        });
      }
    }
    return {
      chapterId: ch.chapterId,
      chapterName: ch.chapterName,
      standardId: ch.standardId || match.standard || 'AI-SVS',
      totalControls: puntos.length,
      passedControls: passed,
      openControls: puntos.length - passed
    };
  });

  const blueprint = generatePrescriptiveBlueprint(match, lang);

  return {
    audit: summarizeAuditCompact(match),
    executiveSummary: match.executiveSummary,
    chapterBreakdown,
    openFindingsCount: failedControls.length,
    openFindings: failedControls.slice(0, 40),
    prescriptiveSummary: {
      projectedComplianceScorePercent: blueprint.projectedScore,
      overallImplementationSize: blueprint.overallTShirtSize,
      estimatedDuration: blueprint.totalEstimatedWeeks,
      consolidatedGoogleCloudPillars: blueprint.activePillars.map((p) => ({
        order: p.order,
        wave: p.waveLabel,
        primaryGoogleCloudProduct: p.primaryProduct,
        supportingProducts: p.supportingProducts,
        apisToEnable: p.apisToEnable,
        controlsResolvedCount: p.matchedControls.length,
        scoreLiftPercent: p.scoreLiftPercent
      }))
    }
  };
}

export async function executeGetGcpPrescriptiveBlueprint(
  ctx: AgentToolContext,
  auditIdOrName: string,
  lang: string = 'es'
) {
  const audits = await ctx.getAudits();
  const needle = String(auditIdOrName || '').trim().toLowerCase();
  const match =
    audits.find((a) => String(a.id).toLowerCase() === needle) ||
    audits.find((a) => String(a.systemName || '').toLowerCase().includes(needle)) ||
    audits[0];

  if (!match) {
    throw new Error(`No audit found matching "${auditIdOrName}".`);
  }

  const bp = generatePrescriptiveBlueprint(match, lang);
  const markdownGuide = generatePrescriptiveBlueprintMarkdown(match, lang);

  return {
    auditId: bp.auditId,
    systemName: bp.systemName,
    currentScorePercent: bp.currentScore,
    projectedScorePercent: bp.projectedScore,
    totalFailedControlsConsolidated: bp.totalFailedControls,
    overallImplementationSize: bp.overallTShirtSize,
    totalEstimatedDuration: bp.totalEstimatedWeeks,
    executivePrescriptionSummary: bp.executivePrescriptionSummary,
    googleCloudPillars: bp.activePillars.map((p) => ({
      order: p.order,
      wave: p.waveLabel,
      tShirtSize: p.tShirtSize,
      estimatedWeeks: p.estimatedWeeks,
      title: p.title,
      primaryGoogleCloudProduct: p.primaryProduct,
      supportingProducts: p.supportingProducts,
      apisToEnable: p.apisToEnable,
      controlsResolvedCount: p.matchedControls.length,
      resolvedControlIds: p.matchedControls.map((c) => c.id),
      scoreLiftPercent: p.scoreLiftPercent,
      lens1_TechAndInfraRunbook: {
        directive: p.infraDirective,
        checklist: p.infraChecklist,
        gcloudQuickstart: p.gcloudAndTerraformSnippet,
        qaVerificationCommand: p.verificationCommand
      },
      lens2_WhatToAskGoogleCloudFor: {
        summary: p.customerAskSummary,
        requestChecklist: p.customerChecklist,
        technicalWorkstreamToRequest: p.psoOfferingName
      },
      lens3_ImplementationScopeAndAcceptanceCriteria: {
        objective: p.scopeObjective,
        expectedDeliverable: p.psoDeliverable,
        specialistRolesNeeded: p.specialistRoles,
        acceptanceCriteria: p.acceptanceCriteria
      }
    })),
    readyTemplates: {
      slackBriefForInfraTeam: bp.readySlackToInfraTeam,
      emailRequestForGoogleCloudTeam: bp.readyEmailToGoogleTeam
    },
    markdownGuide
  };
}

export function buildAegisOpenApiSpec(baseUrl: string) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return {
    openapi: '3.0.3',
    info: {
      title: 'AegisAI · Enterprise AI Security, Governance & Google Cloud Prescriptive API',
      version: '2.5.0',
      description:
        'OpenAPI 3.0.3 specification for integrating AegisAI as a native Tool/Extension inside Google Gemini Enterprise (Agentspace), Vertex AI Agent Builder, Google ADK, and CI/CD DevSecOps pipelines. Provides AI security posture KPIs, normative audits (OWASP AI-SVS, ISO/IEC 42001:2023, CNBV, LFPDPPP, NOM), Step 2 Google Cloud Prescriptive Blueprints (Model Armor, Cloud DLP, VPC-SC, Cloud KMS, SCC AI Protection), and closed-loop auto-remediation.'
    },
    servers: [{ url: cleanBase, description: 'AegisAI Production / Cloud Run Endpoint' }],
    security: [{ BearerAuth: [] }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'API_KEY',
          description: 'Use an AegisAI SHA-256 scoped API key (aisvs_...) with audits:read or audits:write scope.'
        }
      }
    },
    paths: {
      '/api/v1/agent/posture': {
        get: {
          operationId: 'get_organization_ai_posture',
          summary: 'Get organization-wide AI security & compliance posture KPIs and top prescribed Google Cloud services.',
          description:
            'Returns the average compliance score across all audited AI systems, total open/critical findings, production-ready vs. blocked systems, and the top Google Cloud products (Model Armor, Cloud DLP, VPC-SC, KMS, SCC) needed across the portfolio.',
          parameters: [
            {
              name: 'lang',
              in: 'query',
              required: false,
              schema: { type: 'string', enum: ['es', 'en'], default: 'es' },
              description: 'Output language (es or en).'
            }
          ],
          responses: {
            '200': {
              description: 'Organization AI security posture summary and top prescribed Google Cloud services.'
            }
          }
        }
      },
      '/api/v1/agent/audits': {
        get: {
          operationId: 'list_audited_systems',
          summary: 'List all audited AI systems with compliance scores, assurance levels, and open finding counts.',
          description:
            'Returns a compact list of all AI systems evaluated in AegisAI, including audit ID, systemName, overallScore, standard (OWASP AI-SVS, ISO/IEC 42001, MULTI), assessedLevel (L1/L2/L3), and failed control counts.',
          responses: {
            '200': {
              description: 'List of audited AI systems.'
            }
          }
        }
      },
      '/api/v1/agent/audits/{auditId}': {
        get: {
          operationId: 'get_audit_findings',
          summary: 'Get detailed audit findings, chapter breakdown, and open security gaps for a specific AI system.',
          description:
            'Accepts either an exact audit ID (e.g. AISVS-2026-1042) or a partial system name (e.g. FinBot-X) and returns the executive summary, chapter scores, failed controls, and prescriptive Google Cloud summary.',
          parameters: [
            {
              name: 'auditId',
              in: 'path',
              required: true,
              schema: { type: 'string' },
              description: 'Audit ID or system name to inspect.'
            },
            {
              name: 'lang',
              in: 'query',
              required: false,
              schema: { type: 'string', enum: ['es', 'en'], default: 'es' }
            }
          ],
          responses: {
            '200': {
              description: 'Detailed audit findings and prescriptive summary.'
            }
          }
        }
      },
      '/api/v1/agent/audits/{auditId}/prescriptive-blueprint': {
        get: {
          operationId: 'get_gcp_prescriptive_blueprint',
          summary: 'Get the Step 2 Google Cloud Prescriptive Blueprint & Tech Remediation Plan for an audited system.',
          description:
            'Consolidates all failed audit controls into 4-5 actionable Google Cloud architectural pillars (Model Armor, Sensitive Data Protection / Cloud DLP, Vertex AI Agent Builder + HITL, VPC Service Controls + Cloud KMS CMEK, Security Command Center AI Protection) with gcloud CLI commands, what to request from Google Cloud, and acceptance criteria.',
          parameters: [
            {
              name: 'auditId',
              in: 'path',
              required: true,
              schema: { type: 'string' },
              description: 'Audit ID or system name.'
            },
            {
              name: 'lang',
              in: 'query',
              required: false,
              schema: { type: 'string', enum: ['es', 'en'], default: 'es' }
            }
          ],
          responses: {
            '200': {
              description: 'Complete Step 2 Google Cloud Prescriptive Blueprint across all 3 lenses.'
            }
          }
        }
      },
      '/api/v1/agent/frameworks': {
        get: {
          operationId: 'list_normative_frameworks',
          summary: 'List all available AI security & governance standards and verify SHA-256 catalog integrity.',
          description:
            'Returns built-in standards (OWASP AI-SVS 1.0, ISO/IEC 42001:2023, NOM-EM-AI-2026, LFPDPPP-AI-MX, CNBV-AI-FIN) and custom BYOF regulatory frameworks.',
          responses: {
            '200': {
              description: 'Catalog of available normative frameworks and SHA-256 verification status.'
            }
          }
        }
      },
      '/api/v1/agent/ask': {
        post: {
          operationId: 'ask_aegis_compliance_advisor',
          summary: 'Ask the AegisAI CISO & Google Cloud Security Advisor a question grounded on audited systems and standards.',
          description:
            'Answers natural-language questions about compliance gaps, OWASP AI-SVS / ISO 42001 clauses, and which Google Cloud products or gcloud commands resolve specific vulnerabilities.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['question'],
                  properties: {
                    question: {
                      type: 'string',
                      description: 'Question for the AegisAI Advisor (e.g., How do we fix prompt injection and PII leakage in FinBot-X on Google Cloud?)'
                    },
                    auditId: {
                      type: 'string',
                      description: 'Optional audit ID or system name to ground the answer on.'
                    },
                    language: {
                      type: 'string',
                      enum: ['es', 'en'],
                      default: 'es'
                    }
                  }
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Grounded advisory response with prescribed Google Cloud products.'
            }
          }
        }
      },
      '/api/v1/agent/evaluate': {
        post: {
          operationId: 'evaluate_ai_architecture',
          summary: 'Run an AI security & compliance audit on a candidate architecture and get its Google Cloud Prescriptive Blueprint.',
          description:
            'Requires audits:write scope. Evaluates an AI system architecture description against OWASP AI-SVS, ISO/IEC 42001, or custom frameworks, persists the audit report, and returns the compliance score, critical findings, and Step 2 Google Cloud Prescriptive Blueprint.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['systemName', 'description'],
                  properties: {
                    systemName: { type: 'string', description: 'Name of the AI system or agent being audited.' },
                    description: {
                      type: 'string',
                      description: 'Architecture specification, prompt flow, IAM setup, RAG pipeline, and infrastructure details.'
                    },
                    standardType: {
                      type: 'string',
                      enum: ['AI-SVS', 'ISO-42001', 'FULL', 'MULTI'],
                      default: 'AI-SVS'
                    },
                    selectedStandards: {
                      type: 'array',
                      items: { type: 'string' },
                      description: 'Optional array of standard IDs (e.g., ["AI-SVS", "ISO-42001"]).'
                    },
                    targetLevel: {
                      type: 'string',
                      enum: ['AUTO', 'L1', 'L2', 'L3'],
                      default: 'AUTO'
                    },
                    techPlatform: {
                      type: 'string',
                      default: 'vertex-ai'
                    },
                    language: {
                      type: 'string',
                      enum: ['es', 'en'],
                      default: 'es'
                    }
                  }
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Completed audit summary + Step 2 Google Cloud Prescriptive Blueprint.'
            }
          }
        }
      },
      '/api/v1/agent/remediate': {
        post: {
          operationId: 'remediate_architecture_artifact',
          summary: 'Auto-remediate a vulnerable AI architecture document or code file into a 100%-compliant version.',
          description:
            'Requires audits:write scope. Rewrites an architecture document, Terraform file, or microservice code to incorporate all missing OWASP AI-SVS, ISO/IEC 42001, and Google Cloud security controls.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['originalContent'],
                  properties: {
                    auditId: { type: 'string', description: 'Optional existing audit ID to pull failed controls from.' },
                    systemName: { type: 'string', description: 'Name of the AI system.' },
                    fileName: { type: 'string', default: 'architecture.md' },
                    originalContent: { type: 'string', description: 'Original architecture markdown or source code to remediate.' },
                    language: { type: 'string', enum: ['es', 'en'], default: 'es' }
                  }
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Remediated document content, summary of applied controls, and verification instructions.'
            }
          }
        }
      }
    }
  };
}

export function buildAegisA2AAgentCard(baseUrl: string) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return {
    name: 'AegisAI Security, Governance & Google Cloud Prescriptive Agent',
    description:
      'Autonomous AI Security Auditor & Google Cloud Prescriptive Remediation Agent. Audits AI architectures and GCP projects against OWASP AI-SVS 1.0, ISO/IEC 42001:2023, CNBV, LFPDPPP, and NOM; consolidates findings into Google Cloud solution blueprints (Model Armor, Sensitive Data Protection, VPC-SC, Cloud KMS, SCC AI Protection); and auto-remediates vulnerable specifications.',
    url: `${cleanBase}/api/v1/a2a`,
    version: '2.5.0',
    provider: {
      organization: 'AegisAI Assurance Platform (Google Cloud Vertex AI)',
      url: cleanBase
    },
    capabilities: {
      streaming: false,
      pushNotifications: false,
      stateTransitionHistory: true
    },
    authentication: {
      schemes: ['Bearer'],
      credentials: 'Provide an AegisAI SHA-256 API Key (aisvs_...) in the Authorization: Bearer header.'
    },
    defaultInputModes: ['text/plain', 'application/json'],
    defaultOutputModes: ['application/json', 'text/markdown'],
    skills: [
      {
        id: 'get_organization_ai_posture',
        name: 'Organization AI Security Posture & Prescribed GCP Stack',
        description: 'Returns global compliance KPIs across all audited AI systems and top prescribed Google Cloud services.',
        tags: ['posture', 'kpis', 'ciso', 'google-cloud'],
        examples: ['What is our current AI security posture and which Google Cloud services do we need most?']
      },
      {
        id: 'get_gcp_prescriptive_blueprint',
        name: 'Google Cloud Prescriptive Blueprint & Tech Remediation (Step 2)',
        description:
          'Consolidates 30+ audit findings into 4-5 actionable Google Cloud pillars with gcloud commands, customer request checklists, and SOW acceptance criteria.',
        tags: ['google-cloud', 'remediation', 'model-armor', 'dlp', 'vpc-sc', 'blueprint'],
        examples: ['Generate the Google Cloud Prescriptive Blueprint for FinBot-X.']
      },
      {
        id: 'evaluate_ai_architecture',
        name: 'Deterministic AI Architecture Security & ISO 42001 Audit',
        description: 'Audits an AI system specification against OWASP AI-SVS and ISO/IEC 42001 at temperature 0.0.',
        tags: ['audit', 'owasp-aisvs', 'iso-42001', 'compliance'],
        examples: ['Audit this RAG agent architecture against OWASP AI-SVS and ISO 42001.']
      },
      {
        id: 'remediate_architecture_artifact',
        name: 'Closed-Loop AI Architecture & Code Auto-Remediation',
        description: 'Rewrites a vulnerable architecture or code artifact to achieve 100% normative compliance.',
        tags: ['remediation', 'auto-fix', 'devsecops'],
        examples: ['Rewrite this vulnerable agent specification so it passes all OWASP AI-SVS controls.']
      }
    ]
  };
}

export const AEGIS_MCP_TOOLS = [
  {
    name: 'get_organization_ai_posture',
    description:
      'Get organization-wide AI security & compliance posture KPIs, total audited systems, critical open findings, and top prescribed Google Cloud services (Model Armor, Cloud DLP, VPC-SC, KMS, SCC).',
    inputSchema: {
      type: 'object',
      properties: {
        lang: { type: 'string', enum: ['es', 'en'], description: 'Language for descriptions (es or en).' }
      }
    }
  },
  {
    name: 'list_audited_systems',
    description:
      'List all AI systems audited in AegisAI with their compliance score, assurance level (L1/L2/L3), standards, and open finding counts.',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'get_audit_findings',
    description:
      'Get the executive summary, chapter breakdown, failed controls, and prescriptive summary for a specific audit ID or system name.',
    inputSchema: {
      type: 'object',
      required: ['auditId'],
      properties: {
        auditId: { type: 'string', description: 'Audit ID (e.g. AISVS-2026-1042) or partial system name (e.g. FinBot-X).' },
        lang: { type: 'string', enum: ['es', 'en'] }
      }
    }
  },
  {
    name: 'get_gcp_prescriptive_blueprint',
    description:
      'Get the Step 2 Google Cloud Prescriptive Blueprint for an audited AI system: deduplicated Google Cloud solution pillars, gcloud CLI quickstarts, what to request from Google Cloud, and acceptance criteria.',
    inputSchema: {
      type: 'object',
      required: ['auditId'],
      properties: {
        auditId: { type: 'string', description: 'Audit ID or system name.' },
        lang: { type: 'string', enum: ['es', 'en'] }
      }
    }
  },
  {
    name: 'list_normative_frameworks',
    description:
      'List all available AI security and governance frameworks (OWASP AI-SVS 1.0, ISO/IEC 42001:2023, NOM, LFPDPPP, CNBV, and custom BYOF catalogs).',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'ask_aegis_compliance_advisor',
    description:
      'Ask a natural-language CISO, compliance, or Google Cloud security architecture question grounded on the organization’s audited systems and normative catalogs.',
    inputSchema: {
      type: 'object',
      required: ['question'],
      properties: {
        question: { type: 'string', description: 'Security, compliance, or Google Cloud remediation question.' },
        auditId: { type: 'string', description: 'Optional audit ID or system name for context.' },
        language: { type: 'string', enum: ['es', 'en'] }
      }
    }
  },
  {
    name: 'evaluate_ai_architecture',
    description:
      'Requires audits:write scope. Run a full AI security & governance audit on a candidate system description and return its score and Google Cloud Prescriptive Blueprint.',
    inputSchema: {
      type: 'object',
      required: ['systemName', 'description'],
      properties: {
        systemName: { type: 'string' },
        description: { type: 'string' },
        standardType: { type: 'string', enum: ['AI-SVS', 'ISO-42001', 'FULL', 'MULTI'] },
        targetLevel: { type: 'string', enum: ['AUTO', 'L1', 'L2', 'L3'] },
        techPlatform: { type: 'string' },
        language: { type: 'string', enum: ['es', 'en'] }
      }
    }
  },
  {
    name: 'remediate_architecture_artifact',
    description:
      'Requires audits:write scope. Auto-remediate a vulnerable architecture specification or code file into a 100%-compliant version.',
    inputSchema: {
      type: 'object',
      required: ['originalContent'],
      properties: {
        auditId: { type: 'string' },
        systemName: { type: 'string' },
        fileName: { type: 'string' },
        originalContent: { type: 'string' },
        language: { type: 'string', enum: ['es', 'en'] }
      }
    }
  }
];

export async function handleAegisMcpJsonRpc(body: any, ctx: AgentToolContext): Promise<any> {
  const id = body?.id ?? null;
  const method = String(body?.method || '');
  const params = body?.params || {};

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        serverInfo: {
          name: 'aegis-ai-mcp-server',
          version: '2.5.0'
        },
        capabilities: {
          tools: { listChanged: false },
          resources: { listChanged: false }
        }
      }
    };
  }

  if (method === 'notifications/initialized') {
    return { jsonrpc: '2.0', id, result: {} };
  }

  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: { status: 'ok', timestamp: new Date().toISOString() } };
  }

  if (method === 'tools/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        tools: AEGIS_MCP_TOOLS
      }
    };
  }

  if (method === 'resources/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        resources: [
          {
            uri: 'aegis://posture/summary',
            name: 'Organization AI Security Posture & Google Cloud Prescription Summary',
            mimeType: 'application/json'
          },
          {
            uri: 'aegis://frameworks/catalog',
            name: 'Active Normative Frameworks (OWASP AI-SVS, ISO 42001, CNBV, LFPDPPP, NOM)',
            mimeType: 'application/json'
          }
        ]
      }
    };
  }

  if (method === 'resources/read') {
    const uri = String(params?.uri || '');
    if (uri === 'aegis://posture/summary') {
      const data = await executeGetOrganizationPosture(ctx, 'es');
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(data, null, 2) }]
        }
      };
    }
    if (uri === 'aegis://frameworks/catalog') {
      const frameworks = await ctx.getFrameworks();
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(frameworks, null, 2) }]
        }
      };
    }
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32602, message: `Unknown resource URI: ${uri}` }
    };
  }

  if (method === 'tools/call') {
    const toolName = String(params?.name || '');
    const args = params?.arguments || {};

    try {
      let output: any;
      if (toolName === 'get_organization_ai_posture') {
        output = await executeGetOrganizationPosture(ctx, args.lang || 'es');
      } else if (toolName === 'list_audited_systems') {
        const audits = await ctx.getAudits();
        output = { total: audits.length, audits: audits.map(summarizeAuditCompact) };
      } else if (toolName === 'get_audit_findings') {
        output = await executeGetAuditFindings(ctx, args.auditId || '', args.lang || 'es');
      } else if (toolName === 'get_gcp_prescriptive_blueprint') {
        output = await executeGetGcpPrescriptiveBlueprint(ctx, args.auditId || '', args.lang || 'es');
      } else if (toolName === 'list_normative_frameworks') {
        output = { frameworks: await ctx.getFrameworks() };
      } else if (toolName === 'ask_aegis_compliance_advisor') {
        output = await ctx.askAdvisor({
          question: String(args.question || ''),
          auditId: args.auditId,
          language: args.language || 'es'
        });
      } else if (toolName === 'evaluate_ai_architecture') {
        if (!hasRequiredScope(ctx.scopes, 'audits:write')) {
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32001, message: 'Forbidden: API Key requires audits:write scope for evaluate_ai_architecture.' }
          };
        }
        const report = await ctx.runEvaluation({
          systemName: String(args.systemName || 'Agentic Candidate System'),
          description: String(args.description || ''),
          standardType: args.standardType || 'AI-SVS',
          targetLevel: args.targetLevel || 'AUTO',
          techPlatform: args.techPlatform || 'vertex-ai',
          language: args.language || 'es'
        });
        const bp = generatePrescriptiveBlueprint(report, args.language || 'es');
        output = {
          audit: summarizeAuditCompact(report),
          executiveSummary: report.executiveSummary,
          prescriptiveBlueprint: {
            projectedScorePercent: bp.projectedScore,
            overallTShirtSize: bp.overallTShirtSize,
            totalEstimatedWeeks: bp.totalEstimatedWeeks,
            activePillars: bp.activePillars.map((p) => ({
              wave: p.waveLabel,
              primaryProduct: p.primaryProduct,
              apisToEnable: p.apisToEnable,
              controlsResolved: p.matchedControls.length,
              gcloudQuickstart: p.gcloudAndTerraformSnippet
            }))
          }
        };
      } else if (toolName === 'remediate_architecture_artifact') {
        if (!hasRequiredScope(ctx.scopes, 'audits:write')) {
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32001, message: 'Forbidden: API Key requires audits:write scope for remediate_architecture_artifact.' }
          };
        }
        output = await ctx.runRemediation({
          auditId: args.auditId,
          systemName: args.systemName,
          fileName: args.fileName || 'architecture.md',
          originalContent: String(args.originalContent || ''),
          language: args.language || 'es'
        });
      } else {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Unknown tool: ${toolName}` }
        };
      }

      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
          isError: false
        }
      };
    } catch (err: any) {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify({ error: err?.message || String(err) }) }],
          isError: true
        }
      };
    }
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Unsupported JSON-RPC method: ${method}` }
  };
}
