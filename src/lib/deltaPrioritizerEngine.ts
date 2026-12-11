import {
  AnalyticalPerspectiveId,
  PerspectiveConfig,
  DeltaProject,
  DeltaPrioritizationResult,
  RiskTier,
  ImplementationWave,
  GuardrailChecklistItem,
} from '../types';

export const ANALYTICAL_PERSPECTIVES: Record<AnalyticalPerspectiveId, PerspectiveConfig> = {
  gcp_standard: {
    id: 'gcp_standard',
    name: 'Google Cloud Estándar',
    shortDescription: 'Marco de Adopción y Arquitectura Segura de Google Cloud (SAIF, Aislamiento y Resiliencia)',
    defaultWeights: {
      businessImpact: 40,
      technicalFeasibility: 30,
      regulatoryViability: 30,
    },
    focusAreas: [
      'Aceleración a Producción',
      'Arquitectura Segura SAIF',
      'Gobernanza Pragmática',
      'Aislamiento Perimetral VPC-SC',
    ],
    regulatoryStrictness: 'Equilibrado',
    primaryFrameworks: ['Google Cloud SAIF', 'GCP AI Adoption Framework', 'Google Cloud Security Standards'],
  },
  iso_42001: {
    id: 'iso_42001',
    name: 'ISO/IEC 42001 (Sistema de Gestión de IA)',
    shortDescription: 'Sistema de Gestión de Inteligencia Artificial (Políticas, Roles, Ciclo de Vida y Evaluación de Impacto)',
    defaultWeights: {
      businessImpact: 30,
      technicalFeasibility: 25,
      regulatoryViability: 45,
    },
    focusAreas: [
      'Cláusula 6.1 Gestión de Riesgos de IA',
      'Cláusula 8.2 Ciclo de Vida Responsable',
      'Cláusula 9 Evaluación de Desempeño',
      'A.8 Mitigación de Sesgo y Trazabilidad',
    ],
    regulatoryStrictness: 'Alto',
    primaryFrameworks: ['ISO/IEC 42001:2023', 'ISO/IEC 23894', 'ISO/IEC 22989'],
  },
  owasp_aisvs: {
    id: 'owasp_aisvs',
    name: 'OWASP AI-SVS & LLM Top 10 (Ciberseguridad)',
    shortDescription: 'Ciberseguridad Ofensiva/Defensiva: Inyección de Prompts, Envenenamiento de RAG y Fuga de Datos',
    defaultWeights: {
      businessImpact: 25,
      technicalFeasibility: 25,
      regulatoryViability: 50,
    },
    focusAreas: [
      'Inyección Indirecta de Prompts (OWASP LLM01)',
      'Fuga de Información y PII (OWASP LLM02)',
      'Envenenamiento de RAG y Embeddings (OWASP LLM03)',
      'Aislamiento Perimetral y Zero-Trust (OWASP AI-SVS L2/L3)',
    ],
    regulatoryStrictness: 'Crítico',
    primaryFrameworks: ['OWASP AI-SVS v1.0', 'OWASP Top 10 for LLM Applications 2025', 'NIST AI RMF'],
  },
  eu_ai_act: {
    id: 'eu_ai_act',
    name: 'EU AI Act / Regulaciones Internacionales',
    shortDescription: 'Clasificación estricta por Tiers de Riesgo, Supervisión Humana (HITL) y Transparencia',
    defaultWeights: {
      businessImpact: 30,
      technicalFeasibility: 20,
      regulatoryViability: 50,
    },
    focusAreas: [
      'Tiers de Riesgo EU AI Act (Anexo III)',
      'Supervisión Humana Obligatoria (HITL)',
      'Marcaje de Agua y Transparencia GenAI',
      'Evaluación de Conformidad Pre-Mercado',
    ],
    regulatoryStrictness: 'Extremo',
    primaryFrameworks: ['EU AI Act (Reglamento 2024/1689)', 'NIST AI RMF 1.0', 'IEEE 7000'],
  },
  byof_custom: {
    id: 'byof_custom',
    name: 'Marcos Personalizados y Leyes Ingestadas (BYOF)',
    shortDescription: 'Revisión frente a catálogos normativos personalizados, leyes locales o políticas internas de la organización',
    defaultWeights: {
      businessImpact: 30,
      technicalFeasibility: 25,
      regulatoryViability: 45,
    },
    focusAreas: [
      'Políticas Corporativas de IA del Cliente',
      'Leyes Locales Ingestadas (LFPDPPP, CNBV, LFPC)',
      'Puntos Críticos Específicos del Negocio',
    ],
    regulatoryStrictness: 'Alto',
    primaryFrameworks: ['Catálogo Personalizado BYOF', 'Regulaciones Sectoriales Específicas'],
  },
  // Backward compatibility aliases
  delta_standard: {
    id: 'delta_standard',
    name: 'Google Cloud Estándar',
    shortDescription: 'Marco de Adopción y Arquitectura Segura de Google Cloud (SAIF, Aislamiento y Resiliencia)',
    defaultWeights: { businessImpact: 40, technicalFeasibility: 30, regulatoryViability: 30 },
    focusAreas: ['Aceleración a Producción', 'Arquitectura Segura SAIF', 'Gobernanza Pragmática', 'Aislamiento Perimetral VPC-SC'],
    regulatoryStrictness: 'Equilibrado',
    primaryFrameworks: ['Google Cloud SAIF', 'GCP AI Adoption Framework'],
  },
  banking_finance: {
    id: 'banking_finance',
    name: 'ISO/IEC 42001 (Sistema de Gestión de IA)',
    shortDescription: 'Sistema de Gestión de Inteligencia Artificial (Políticas, Roles, Ciclo de Vida y Evaluación de Impacto)',
    defaultWeights: { businessImpact: 30, technicalFeasibility: 25, regulatoryViability: 45 },
    focusAreas: ['Cláusula 6.1 Gestión de Riesgos', 'Cláusula 8.2 Ciclo de Vida Responsable', 'Cláusula 9 Evaluación de Desempeño'],
    regulatoryStrictness: 'Alto',
    primaryFrameworks: ['ISO/IEC 42001:2023', 'CNBV CUB'],
  },
  retail_ecommerce: {
    id: 'retail_ecommerce',
    name: 'Google Cloud Estándar',
    shortDescription: 'Marco de Adopción y Arquitectura Segura de Google Cloud',
    defaultWeights: { businessImpact: 40, technicalFeasibility: 30, regulatoryViability: 30 },
    focusAreas: ['Aceleración a Producción', 'Arquitectura Segura SAIF'],
    regulatoryStrictness: 'Equilibrado',
    primaryFrameworks: ['Google Cloud SAIF'],
  },
  ciso_zerotrust: {
    id: 'ciso_zerotrust',
    name: 'OWASP AI-SVS & LLM Top 10 (Ciberseguridad)',
    shortDescription: 'Ciberseguridad Ofensiva/Defensiva: Inyección de Prompts, Envenenamiento de RAG y Fuga de Datos',
    defaultWeights: { businessImpact: 25, technicalFeasibility: 25, regulatoryViability: 50 },
    focusAreas: ['Inyección Indirecta de Prompts (OWASP LLM01)', 'Fuga de PII (OWASP LLM02)', 'Envenenamiento de RAG (OWASP LLM03)'],
    regulatoryStrictness: 'Crítico',
    primaryFrameworks: ['OWASP AI-SVS v1.0', 'OWASP Top 10 for LLMs'],
  },
};

// ==========================================
// Single Representative Example Dataset
// ==========================================

export const SAMPLE_PRIORITIZATION_PROJECTS: Omit<DeltaProject, 'deltaOriginalRank' | 'aegisFinalScore' | 'aegisFinalRank' | 'rankShift' | 'riskTier' | 'implementationWave' | 'estimatedWeeksToCompliance' | 'frameworksTriggered' | 'guardrailsChecklist' | 'rationale' | 'criticalPoints' | 'remediationActivities' | 'googleCloudProducts'>[] = [
  {
    id: 'PRJ-01',
    name: 'Buscador Semántico RAG de Políticas y Procedimientos Operativos',
    description: 'Sistema RAG interno para colaboradores que responde consultas operativas sobre manuales, guías de atención y procedimientos corporativos.',
    businessUnit: 'Operaciones & TI',
    dataTypes: ['Documentos Internos', 'Manuales Operativos', 'Políticas Públicas'],
    deploymentTarget: 'Vertex AI Search + Cloud Run',
    businessImpact: 78,
    technicalFeasibility: 92,
    regulatoryComplexity: 15,
    regulatoryViability: 85,
  },
  {
    id: 'PRJ-02',
    name: 'Conciliador Automatizado de Dispersiones y Facturas Fiscales',
    description: 'Agente en tiempo real que reconcilia estados de cuenta bancarios, timbres fiscales (CFDI) y asientos contables en SAP.',
    businessUnit: 'Finanzas & Tesorería',
    dataTypes: ['Cuentas Bancarias', 'Timbres Fiscales', 'Saldos Contables'],
    deploymentTarget: 'Vertex AI Agent Builder + BigQuery',
    businessImpact: 84,
    technicalFeasibility: 85,
    regulatoryComplexity: 25,
    regulatoryViability: 75,
  },
  {
    id: 'PRJ-03',
    name: 'Asistente Multimodal de Atención a Clientes y Resolución de Tickets',
    description: 'Chatbot conversacional omnicanal conectado a WhatsApp y Web para responder dudas, gestionar devoluciones y canalizar tickets.',
    businessUnit: 'Servicio al Cliente',
    dataTypes: ['Historial de Tickets', 'Mensajes de Clientes', 'PII Básica'],
    deploymentTarget: 'Gemini 4.0 Hydrogen + Cloud Armor + Cloud DLP',
    businessImpact: 88,
    technicalFeasibility: 80,
    regulatoryComplexity: 55,
    regulatoryViability: 45,
  },
  {
    id: 'PRJ-04',
    name: 'Predicción de Demanda y Optimización Dinámica de Stock',
    description: 'Modelos predictivos de series de tiempo para estimar demanda por canal, reabastecimiento en almacenes y prevención de mermas.',
    businessUnit: 'Cadena de Suministro',
    dataTypes: ['Series de Tiempo de Ventas', 'Niveles de Stock', 'Datos de Tráfico'],
    deploymentTarget: 'BigQuery ML + Vertex AI Forecasting',
    businessImpact: 90,
    technicalFeasibility: 76,
    regulatoryComplexity: 20,
    regulatoryViability: 80,
  },
  {
    id: 'PRJ-05',
    name: 'Agente de Comparativa de Proveedores y Contratos Homologados',
    description: 'Extracción automatizada de cláusulas contractuales, SLA y cotizaciones para agilizar licitaciones con catálogo de compras homologado.',
    businessUnit: 'Compras Corporativas',
    dataTypes: ['Contratos de Proveedores', 'Catálogos de Precios', 'Acuerdos NDA'],
    deploymentTarget: 'Vertex AI Document AI + Gemini 4.0 Hydrogen',
    businessImpact: 82,
    technicalFeasibility: 82,
    regulatoryComplexity: 35,
    regulatoryViability: 65,
  },
  {
    id: 'PRJ-06',
    name: 'Motor de Scoring Crediticio Automatizado con Análisis de Flujos y Chats',
    description: 'Evaluación crediticia de solvencia para pequeños negocios basada en flujos transaccionales y conversaciones previas con el cliente.',
    businessUnit: 'Riesgos & Crédito',
    dataTypes: ['PII Altamente Sensible', 'Conversaciones Privadas', 'Datos Financieros'],
    deploymentTarget: 'Vertex AI Custom Endpoint + Core API',
    businessImpact: 96,
    technicalFeasibility: 68,
    regulatoryComplexity: 92,
    regulatoryViability: 8,
  },
  {
    id: 'PRJ-07',
    name: 'Inspección Visual Automatizada de Calidad y Daños en Almacén',
    description: 'Visión computacional en bandas transportadoras para clasificar bultos rotos, empaques dañados o inconsistencias de etiquetado.',
    businessUnit: 'Calidad & Almacén',
    dataTypes: ['Streams de Video en Almacén', 'Metadatos de Guía'],
    deploymentTarget: 'Edge TPU + Vertex AI Vision',
    businessImpact: 78,
    technicalFeasibility: 82,
    regulatoryComplexity: 22,
    regulatoryViability: 78,
  },
  {
    id: 'PRJ-08',
    name: 'Reconocimiento Facial de Clientes en Punto de Atención',
    description: 'Cámaras que identifican al cliente al acercarse a ventanilla para sugerir ofertas personalizadas y verificación de identidad biométrica.',
    businessUnit: 'Innovación & Seguridad',
    dataTypes: ['Datos Biométricos Faciales', 'CCTV Streams', 'ID Cliente'],
    deploymentTarget: 'Edge TPU + Vertex AI Vision + Cloud KMS',
    businessImpact: 65,
    technicalFeasibility: 60,
    regulatoryComplexity: 95,
    regulatoryViability: 5,
  },
];

export const SAMPLE_DELTA_RETAIL_PROJECTS = SAMPLE_PRIORITIZATION_PROJECTS;
export const SAMPLE_DELTA_BANKING_PROJECTS = SAMPLE_PRIORITIZATION_PROJECTS;
export const SAMPLE_DELTA_LOGISTICS_PROJECTS = SAMPLE_PRIORITIZATION_PROJECTS;

// ==========================================
// Analytical Calculation Engine
// ==========================================

export function calculateAegisPrioritization(
  inputProjects: Omit<DeltaProject, 'deltaOriginalRank' | 'aegisFinalScore' | 'aegisFinalRank' | 'rankShift' | 'riskTier' | 'implementationWave' | 'estimatedWeeksToCompliance' | 'frameworksTriggered' | 'guardrailsChecklist' | 'rationale'>[],
  perspectiveId: AnalyticalPerspectiveId | AnalyticalPerspectiveId[] = 'delta_standard',
  customWeights?: { businessImpact: number; technicalFeasibility: number; regulatoryViability: number }
): DeltaPrioritizationResult {
  const perspectiveIds: AnalyticalPerspectiveId[] = Array.isArray(perspectiveId)
    ? (perspectiveId.length > 0 ? perspectiveId : ['delta_standard'])
    : [perspectiveId];

  const primaryPerspectiveId = perspectiveIds[0];
  const configs = perspectiveIds.map(id => ANALYTICAL_PERSPECTIVES[id] || ANALYTICAL_PERSPECTIVES.delta_standard);

  // Synthesize combined perspective config
  let perspectiveConfig: PerspectiveConfig;
  if (configs.length === 1) {
    perspectiveConfig = configs[0];
  } else {
    // Determine highest strictness
    const strictnessRank: Record<string, number> = {
      'Crítico': 4,
      'Extremo': 3,
      'Alto': 2,
      'Equilibrado': 1
    };
    const highestStrictness = configs.reduce((max, c) => {
      const currentRank = strictnessRank[c.regulatoryStrictness] || 1;
      const maxRank = strictnessRank[max] || 1;
      return currentRank > maxRank ? c.regulatoryStrictness : max;
    }, configs[0].regulatoryStrictness);

    // Default weights: average of selected configs
    const avgBiz = Math.round(configs.reduce((acc, c) => acc + c.defaultWeights.businessImpact, 0) / configs.length);
    const avgTech = Math.round(configs.reduce((acc, c) => acc + c.defaultWeights.technicalFeasibility, 0) / configs.length);
    const avgReg = Math.max(10, 100 - avgBiz - avgTech);

    perspectiveConfig = {
      id: primaryPerspectiveId,
      name: `Revisión Multi-Marco (${configs.map(c => c.name.split('(')[0].trim()).join(' + ')})`,
      shortDescription: `Evaluación consolidada bajo: ${configs.map(c => c.name.split('(')[0].trim()).join(', ')}`,
      defaultWeights: {
        businessImpact: avgBiz,
        technicalFeasibility: avgTech,
        regulatoryViability: avgReg,
      },
      focusAreas: Array.from(new Set(configs.flatMap(c => c.focusAreas))),
      regulatoryStrictness: highestStrictness,
      primaryFrameworks: Array.from(new Set(configs.flatMap(c => c.primaryFrameworks))),
    };
  }
  
  // Weights resolution and normalization to 1.0 (100%)
  const rawWeights = customWeights || perspectiveConfig.defaultWeights;
  const sumWeights = rawWeights.businessImpact + rawWeights.technicalFeasibility + rawWeights.regulatoryViability;
  const normWeightBiz = sumWeights > 0 ? rawWeights.businessImpact / sumWeights : 0.40;
  const normWeightTech = sumWeights > 0 ? rawWeights.technicalFeasibility / sumWeights : 0.30;
  const normWeightReg = sumWeights > 0 ? rawWeights.regulatoryViability / sumWeights : 0.30;

  // 1. Calculate original Delta Client Rank (traditional 2D: Business Impact 60% + Technical Feasibility 40%)
  const projectsWithDeltaScore = inputProjects.map((p) => {
    const deltaScore = (p.businessImpact * 0.60) + (p.technicalFeasibility * 0.40);
    return {
      ...p,
      _deltaScore: deltaScore,
    };
  });

  // Sort descending by deltaScore to assign deltaOriginalRank
  projectsWithDeltaScore.sort((a, b) => b._deltaScore - a._deltaScore);
  const projectsWithDeltaRank = projectsWithDeltaScore.map((p, index) => ({
    ...p,
    deltaOriginalRank: index + 1,
  }));

  // 2. Perform Regulatory Complexity & Governance Viability Assessment
  const evaluatedProjects: DeltaProject[] = projectsWithDeltaRank.map((p) => {
    // Dynamic adjustment based on perspective strictness across all selected frameworks
    let adjustedRegComplexity = p.regulatoryComplexity;

    // Perspective-specific rules across all selected frameworks
    for (const pid of perspectiveIds) {
      if (pid === 'banking_finance' || pid === 'iso_42001') {
        if (p.dataTypes.some(d => /financier|crédito|bancari|sat|transacc/i.test(d))) {
          adjustedRegComplexity = Math.min(98, adjustedRegComplexity + 12);
        }
        if (/autónomo|scoring/i.test(p.name)) {
          adjustedRegComplexity = Math.min(99, adjustedRegComplexity + 15);
        }
      } else if (pid === 'ciso_zerotrust' || pid === 'owasp_aisvs') {
        if (/chatbot|atención|conversacion/i.test(p.name) || p.dataTypes.some(d => /chat|mensajes/i.test(d))) {
          adjustedRegComplexity = Math.min(98, adjustedRegComplexity + 15);
        }
      } else if (pid === 'eu_ai_act') {
        if (/biométr|operador|desempeño|crédito autónomo|facial/i.test(p.name)) {
          adjustedRegComplexity = Math.min(99, adjustedRegComplexity + 20);
        }
      } else if (pid === 'byof_custom') {
        adjustedRegComplexity = Math.min(99, adjustedRegComplexity + 8);
      }
    }

    const regulatoryViability = Math.max(5, Math.min(98, Math.round(100 - adjustedRegComplexity)));

    // Calculate Aegis Balanced 3D Score
    const aegisScore = Math.round(
      (p.businessImpact * normWeightBiz) +
      (p.technicalFeasibility * normWeightTech) +
      (regulatoryViability * normWeightReg)
    );

    // Determine Risk Tier
    let riskTier: RiskTier = 'BAJO';
    if (adjustedRegComplexity >= 80) {
      riskTier = 'CRÍTICO';
    } else if (adjustedRegComplexity >= 55) {
      riskTier = 'ALTO';
    } else if (adjustedRegComplexity >= 30) {
      riskTier = 'MEDIO';
    } else {
      riskTier = 'BAJO';
    }

    // Determine Implementation Wave
    let wave: ImplementationWave;
    if (aegisScore >= 70 && regulatoryViability >= 65) {
      wave = 'Ola 1: Fast-Track Inmediato';
    } else if (p.businessImpact >= 70 && regulatoryViability < 65 && regulatoryViability >= 35) {
      wave = 'Ola 2: Estratégico con Hardening';
    } else {
      wave = 'Ola 3: Alto Riesgo / Sandbox';
    }

    // Estimate Weeks to Compliance
    let estimatedWeeksToCompliance = 2;
    if (riskTier === 'CRÍTICO') estimatedWeeksToCompliance = 16;
    else if (riskTier === 'ALTO') estimatedWeeksToCompliance = 8;
    else if (riskTier === 'MEDIO') estimatedWeeksToCompliance = 4;
    else estimatedWeeksToCompliance = 2;

    // Frameworks triggered
    const frameworksTriggered: string[] = ['ISO/IEC 42001 (Cláusula 6.1 Gestión de Riesgos)'];
    if (adjustedRegComplexity >= 40) {
      frameworksTriggered.push('OWASP AI-SVS (V1 Arquitectura, V3 Datos)');
    }
    if (p.dataTypes.some(d => /financier|crédito|bancari/i.test(d))) {
      frameworksTriggered.push('CNBV Circular Única de Bancos (Cap. X)');
    }
    if (p.dataTypes.some(d => /pii|biométr|conversaciones|chat/i.test(d))) {
      frameworksTriggered.push('LFPDPPP / GDPR (Consentimiento Expreso & EIPD)');
    }
    if (riskTier === 'CRÍTICO' || riskTier === 'ALTO') {
      frameworksTriggered.push('EU AI Act (Anexo III - Sistemas de Alto Riesgo)');
    }

    // Prescriptive Guardrails Checklist (Puntos súper precisos de lo que hay que cuidar)
    const guardrailsChecklist = generatePrescriptiveGuardrails(p.name, p.dataTypes, riskTier);

    // Rationale description
    const rationale = generateProjectRationale(p.deltaOriginalRank, riskTier, regulatoryViability, wave);

    // Critical Points, Remediation Activities, and Google Cloud Products
    const criticalPoints = (p as any).criticalPoints && (p as any).criticalPoints.length > 0
      ? (p as any).criticalPoints
      : generateDefaultCriticalPoints(p.name, p.dataTypes, riskTier);
    const remediationActivities = (p as any).remediationActivities && (p as any).remediationActivities.length > 0
      ? (p as any).remediationActivities
      : generateDefaultRemediationActivities(p.name, p.dataTypes, riskTier);
    const googleCloudProducts = (p as any).googleCloudProducts && (p as any).googleCloudProducts.length > 0
      ? (p as any).googleCloudProducts
      : generateDefaultGoogleCloudProducts(p.name, p.dataTypes, riskTier, p.deploymentTarget);

    return {
      id: p.id,
      name: p.name,
      description: p.description,
      businessUnit: p.businessUnit,
      direction: (p as any).direction,
      area: (p as any).area,
      owner: (p as any).owner,
      justification: (p as any).justification,
      quadrant: (p as any).quadrant,
      userScoreFormula: (p as any).userScoreFormula,
      userImpact: (p as any).userImpact,
      userEffort: (p as any).userEffort,
      dataTypes: p.dataTypes,
      deploymentTarget: p.deploymentTarget,
      businessImpact: p.businessImpact,
      technicalFeasibility: p.technicalFeasibility,
      regulatoryComplexity: adjustedRegComplexity,
      regulatoryViability,
      deltaOriginalRank: p.deltaOriginalRank,
      aegisFinalScore: aegisScore,
      aegisFinalRank: 0, // Assigned next step
      rankShift: 0,      // Assigned next step
      riskTier,
      implementationWave: wave,
      estimatedWeeksToCompliance,
      frameworksTriggered,
      guardrailsChecklist,
      rationale,
      criticalPoints,
      remediationActivities,
      googleCloudProducts,
    };
  });

  // 3. Sort by Aegis Final Score to establish Aegis Final Rank
  evaluatedProjects.sort((a, b) => b.aegisFinalScore - a.aegisFinalScore);

  evaluatedProjects.forEach((p, index) => {
    p.aegisFinalRank = index + 1;
    // Positive shift means it moved up in priority (better rank); negative means it was deprioritized
    p.rankShift = p.deltaOriginalRank - p.aegisFinalRank;
  });

  // 4. Summary telemetry
  const totalProjects = evaluatedProjects.length;
  const wave1Count = evaluatedProjects.filter(p => p.implementationWave === 'Ola 1: Fast-Track Inmediato').length;
  const wave2Count = evaluatedProjects.filter(p => p.implementationWave === 'Ola 2: Estratégico con Hardening').length;
  const wave3Count = evaluatedProjects.filter(p => p.implementationWave === 'Ola 3: Alto Riesgo / Sandbox').length;
  const avgRegulatoryViability = totalProjects > 0
    ? Math.round(evaluatedProjects.reduce((acc, p) => acc + p.regulatoryViability, 0) / totalProjects)
    : 0;
  const criticalRiskCount = evaluatedProjects.filter(p => p.riskTier === 'CRÍTICO').length;

  return {
    perspective: primaryPerspectiveId,
    perspectives: perspectiveIds,
    perspectiveConfig,
    perspectiveConfigs: configs,
    weights: {
      businessImpact: Math.round(normWeightBiz * 100),
      technicalFeasibility: Math.round(normWeightTech * 100),
      regulatoryViability: Math.round(normWeightReg * 100),
    },
    projects: evaluatedProjects,
    summary: {
      totalProjects,
      wave1Count,
      wave2Count,
      wave3Count,
      avgRegulatoryViability,
      criticalRiskCount,
    },
    analyzedAt: new Date().toISOString(),
  };
}

// ==========================================
// Prescriptive Guardrails Generator
// ==========================================

function generatePrescriptiveGuardrails(
  projectName: string,
  dataTypes: string[],
  riskTier: RiskTier
): GuardrailChecklistItem[] {
  const items: GuardrailChecklistItem[] = [];

  // Data Privacy & Zero Data Retention
  if (dataTypes.some(d => /pii|privad|chat|conversac|financier|comprobante/i.test(d))) {
    items.push({
      id: 'GDR-01',
      title: 'Zero Data Retention (ZDR) en Google Cloud Vertex AI',
      priority: 'CRÍTICO',
      frameworkClause: 'ISO/IEC 42001 Cláusula 8.2 & LFPDPPP Art. 21',
      detail: 'Configurar explícitamente el contrato de no retención de datos en Vertex AI para impedir que prompts y respuestas de clientes se almacenen para re-entrenamiento.',
      gcpControl: 'Vertex AI Model Garden ZDR Agreement + IAM Deny',
    });
    items.push({
      id: 'GDR-02',
      title: 'Sanitización de PII con Cloud DLP en Tiempo Real',
      priority: 'CRÍTICO',
      frameworkClause: 'OWASP AI-SVS V3.2 Sanitización de Entradas',
      detail: 'Interpolar una API de Cloud Sensitive Data Protection (DLP) antes de enviar el prompt al LLM para enmascarar RFC, CURP, tarjetas y teléfonos.',
      gcpControl: 'Cloud DLP Inspection Template + Cloud Run Sidecar',
    });
  }

  // Autonomous Decisions / Human-in-the-Loop
  if (/autónomo|scoring|crédito|evaluación|contrat/i.test(projectName)) {
    items.push({
      id: 'GDR-03',
      title: 'Human-in-the-Loop (HITL) Obligatorio para Decisiones con Efecto Legal',
      priority: 'CRÍTICO',
      frameworkClause: 'EU AI Act Art. 14 & CNBV CUB Anexo 52',
      detail: 'Prohibir el rechazo o aprobación 100% autónomo. La inferencia debe emitir una recomendación explicable con intervalos de confianza para revisión de un analista humano.',
      gcpControl: 'Cloud Workflows + Firestore Task Queue + Vertex AI Explainable AI',
    });
    items.push({
      id: 'GDR-04',
      title: 'Evaluación y Mitigación de Sesgo Algorítmico (Fairness)',
      priority: 'ALTO',
      frameworkClause: 'ISO/IEC 42001 Cláusula 9.1 & Conapred',
      detail: 'Ejecutar pruebas periódicas de disparidad de impacto en grupos protegidos (género, edad, código postal) antes del pase a producción.',
      gcpControl: 'What-If Tool en Vertex AI + Vertex Pipelines',
    });
  }

  // Biometrics
  if (/biométr|facial|rostro|cctv/i.test(projectName) || dataTypes.some(d => /biomét/i.test(d))) {
    items.push({
      id: 'GDR-05',
      title: 'Consentimiento Expreso por Escrito y Almacenamiento Criptográfico de Templates',
      priority: 'CRÍTICO',
      frameworkClause: 'LFPDPPP Datos Biométricos & ISO 42001 A.8.4',
      detail: 'Prohibido almacenar imágenes crudas de rostros. Solo se permite almacenar hashes vectoriales matemáticos cifrados con CMEK y con consentimiento expreso del usuario.',
      gcpControl: 'Cloud KMS CMEK con HSM + Cloud Storage con Bucket Lock',
    });
  }

  // RAG / Prompt Injection
  if (/buscador|rag|agente|asistente|chatbot|compras/i.test(projectName)) {
    items.push({
      id: 'GDR-06',
      title: 'Defensa contra Inyección Indirecta de Prompts y Envenenamiento de RAG',
      priority: 'ALTO',
      frameworkClause: 'OWASP AI-SVS V1.4 & OWASP Top 10 for LLMs LLM01',
      detail: 'Aislar los chunks de documentos recuperados mediante delimitadores XML seguros y sanitizar cualquier instrucción embebida en PDFs de proveedores.',
      gcpControl: 'Vertex AI Grounding Guardrails + Cloud Armor WAF',
    });
  }

  // Audit Logs & Infrastructure Perimeter
  items.push({
    id: 'GDR-07',
    title: 'Registro Inmutable de Inferencias (Audit Trail de 5 Años)',
    priority: riskTier === 'CRÍTICO' || riskTier === 'ALTO' ? 'CRÍTICO' : 'MEDIO',
    frameworkClause: 'CNBV Art. 316 & ISO 42001 Cláusula 7.5',
    detail: 'Almacenar prompt hash, respuesta del modelo, versión exacta del checkpoint y metadatos de usuario en BigQuery con retención inmutable.',
    gcpControl: 'Cloud Logging + BigQuery Partitioned Table con Write-Once',
  });

  items.push({
    id: 'GDR-08',
    title: 'Perímetro de Seguridad VPC Service Controls',
    priority: 'ALTO',
    frameworkClause: 'ISO/IEC 42001 A.6.2 & OWASP AI-SVS V4',
    detail: 'Encapsular los endpoints de Vertex AI y buckets de entrenamiento dentro de un perímetro VPC-SC para prevenir exfiltración de datos hacia redes públicas.',
    gcpControl: 'VPC Service Controls + Cloud IAP + Private Service Connect',
  });

  return items;
}

function generateProjectRationale(
  deltaRank: number,
  riskTier: RiskTier,
  viability: number,
  wave: ImplementationWave
): string {
  if (wave === 'Ola 1: Fast-Track Inmediato') {
    return `Proyecto altamente viable (Viabilidad Normativa: ${viability}%). Presenta mínima fricción regulatoria y alto impacto operativo, convirtiéndolo en un Quick Win ideal para desplegar en menos de 60 días.`;
  }
  if (wave === 'Ola 2: Estratégico con Hardening') {
    return `Proyecto estratégico de alto valor empresarial que originalmente fue priorizado como #${deltaRank} en Delta, pero requiere el stack prescriptivo de hardening de AegisAI (ZDR, DLP, HITL) para superar los controles de Ciberseguridad y Riesgos.`;
  }
  return `Proyecto con complejidad normativa severa (Riesgo ${riskTier}, Viabilidad: ${viability}%). Desplegarlo sin un sandbox regulatorio o reformas de políticas internas expone a la organización a multas regulatorias o rechazo del comité de auditoría.`;
}

function generateDefaultCriticalPoints(projectName: string, dataTypes: string[], riskTier: RiskTier): string[] {
  const points: string[] = [];
  if (dataTypes.some(d => /pii|privad|chat|conversac|financier|comprobante|cuenta/i.test(d))) {
    points.push('Exposición de PII y datos confidenciales en prompts hacia modelos fundacionales.');
    points.push('Riesgo de persistencia o re-entrenamiento no autorizado con datos sensibles corporativos.');
  }
  if (/autónomo|scoring|crédito|evaluación|contrat/i.test(projectName)) {
    points.push('Ausencia de supervisión humana (Human-in-the-Loop) en decisiones de impacto legal o crediticio.');
    points.push('Opacidad algorítmica y falta de explicabilidad en denegaciones de servicio.');
  }
  if (/biométr|facial|rostro|cctv/i.test(projectName) || dataTypes.some(d => /biomét/i.test(d))) {
    points.push('Tratamiento de datos biométricos sin consentimiento expreso por escrito e informado.');
    points.push('Riesgo de identificación indebida y almacenamiento no cifrado de patrones faciales.');
  }
  if (/buscador|rag|agente|asistente|chatbot|compras/i.test(projectName)) {
    points.push('Vulnerabilidad ante inyección indirecta de prompts en documentos y alucinaciones en respuestas al usuario.');
  }
  if (points.length === 0) {
    points.push('Falta de trazabilidad y bitácoras inmutables de auditoría para inferencias de IA en producción.');
    points.push('Inconsistencias en el control de acceso basado en roles (RBAC) a nivel de servicio de IA.');
  }
  return points.slice(0, 3);
}

function generateDefaultRemediationActivities(projectName: string, dataTypes: string[], riskTier: RiskTier): string[] {
  const acts: string[] = [];
  if (dataTypes.some(d => /pii|privad|chat|conversac|financier|cuenta/i.test(d))) {
    acts.push('Implementar sanitización e inspección automática previa con reglas de desidentificación de datos sensibles.');
    acts.push('Activar cláusulas de Zero Data Retention en el tenant empresarial del proveedor de IA.');
  }
  if (/autónomo|scoring|crédito|evaluación|contrat/i.test(projectName)) {
    acts.push('Diseñar flujo de revisión humana obligatoria (HITL) para casos límite o denegaciones automáticas.');
    acts.push('Incorporar módulos de explicabilidad de características (Feature Attribution) en cada dictamen.');
  }
  if (/biométr|facial|rostro|cctv/i.test(projectName) || dataTypes.some(d => /biomét/i.test(d))) {
    acts.push('Desarrollar mecanismo de consentimiento explícito y tokenización irreversible de plantillas biométricas.');
  }
  if (/buscador|rag|agente|asistente|chatbot|compras/i.test(projectName)) {
    acts.push('Configurar filtros de seguridad de contenido, grounding checks y delimitación estricta de contexto.');
  }
  if (acts.length === 0) {
    acts.push('Establecer pipeline de telemetría y auditoría inmutable de inferencias con retención garantizada.');
    acts.push('Configurar políticas de perímetro de red y cifrado con llaves gestionadas por el cliente.');
  }
  return acts.slice(0, 3);
}

function generateDefaultGoogleCloudProducts(projectName: string, dataTypes: string[], riskTier: RiskTier, deploymentTarget: string): string[] {
  const products: string[] = [];
  if (dataTypes.some(d => /pii|privad|chat|conversac|financier|cuenta/i.test(d))) {
    products.push('Cloud Sensitive Data Protection (DLP)');
    products.push('Vertex AI Model Armor');
  }
  if (/autónomo|scoring|crédito|evaluación/i.test(projectName)) {
    products.push('Vertex AI Explainable AI');
    products.push('Cloud Workflows (Orquestación HITL)');
  }
  if (/biométr|facial|rostro|cctv/i.test(projectName) || dataTypes.some(d => /biomét/i.test(d))) {
    products.push('Cloud KMS (CMEK con HSM)');
    products.push('Cloud Storage con Bucket Lock');
  }
  if (/buscador|rag|agente|asistente|chatbot/i.test(projectName)) {
    products.push('Vertex AI Search & Grounding Guardrails');
    products.push('Cloud Armor (WAF & DDoS)');
  }
  products.push('VPC Service Controls');
  products.push('Cloud Logging & BigQuery Audit Trail');
  return Array.from(new Set(products)).slice(0, 4);
}
