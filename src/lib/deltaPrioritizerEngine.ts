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
  delta_standard: {
    id: 'delta_standard',
    name: 'Google Cloud Delta Estándar (Equilibrado)',
    shortDescription: 'Balance estratégico entre Valor de Negocio, Factibilidad Técnica y Gobernanza de IA',
    defaultWeights: {
      businessImpact: 40,
      technicalFeasibility: 30,
      regulatoryViability: 30,
    },
    focusAreas: [
      'Aceleración a Producción',
      'Mitigación Temprana de Fricción',
      'Gobernanza Pragmática ISO 42001',
      'Seguridad OWASP AI-SVS L1/L2',
    ],
    regulatoryStrictness: 'Equilibrado',
    primaryFrameworks: ['ISO/IEC 42001', 'OWASP AI-SVS v1.0', 'GCP AI Adoption Framework'],
  },
  banking_finance: {
    id: 'banking_finance',
    name: 'Banca & Servicios Financieros (CNBV / Basilea / MRM)',
    shortDescription: 'Tolerancia cero a decisiones opacas, fuga de datos financieros o alucinaciones no auditadas',
    defaultWeights: {
      businessImpact: 30,
      technicalFeasibility: 25,
      regulatoryViability: 45,
    },
    focusAreas: [
      'Cumplimiento CNBV Circular Única',
      'Protección de Datos Financieros (PCI-DSS)',
      'Model Risk Management (MRM / SR 11-7)',
      'Trazabilidad Inmutable 5 Años',
      'Explicabilidad y Cero Sesgo Crediticio',
    ],
    regulatoryStrictness: 'Extremo',
    primaryFrameworks: ['CNBV CUB', 'PCI-DSS v4.0', 'ISO/IEC 42001', 'OWASP AI-SVS'],
  },
  retail_ecommerce: {
    id: 'retail_ecommerce',
    name: 'Retail & E-Commerce Omnicanal (Customer Trust)',
    shortDescription: 'Prioriza la experiencia del cliente y la privacidad masiva de consumidores (LFPDPPP/GDPR)',
    defaultWeights: {
      businessImpact: 45,
      technicalFeasibility: 25,
      regulatoryViability: 30,
    },
    focusAreas: [
      'Privacidad de Consumidores (LFPDPPP)',
      'Prevención de Inyección en Bots de Atención',
      'Seguridad en Transacciones y Devoluciones',
      'Precios y Promociones Algorítmicas Éticas',
    ],
    regulatoryStrictness: 'Alto',
    primaryFrameworks: ['LFPDPPP / GDPR', 'PROFECO Comercio Electrónico', 'OWASP AI-SVS', 'ISO 42001'],
  },
  ciso_zerotrust: {
    id: 'ciso_zerotrust',
    name: 'CISO / Ciberseguridad Ofensiva & Zero-Trust',
    shortDescription: 'Foco agresivo en vectores de ataque adversario de IA: inyección de prompts, envenenamiento y fuga',
    defaultWeights: {
      businessImpact: 25,
      technicalFeasibility: 25,
      regulatoryViability: 50,
    },
    focusAreas: [
      'Inyección Indirecta de Prompts (OWASP LLM01)',
      'Envenenamiento de RAG y Embeddings (OWASP LLM03)',
      'Extracción de Modelos y Datos de Entrenamiento',
      'Aislamiento Perimetral VPC-SC & Cloud Armor',
    ],
    regulatoryStrictness: 'Crítico',
    primaryFrameworks: ['OWASP AI-SVS v1.0 (L3)', 'NIST AI RMF', 'Google SAIF (Secure AI Framework)'],
  },
  eu_ai_act: {
    id: 'eu_ai_act',
    name: 'Regulación Internacional / EU AI Act',
    shortDescription: 'Clasificación estricta por categorías de riesgo (Inaceptable, Alto Riesgo, Transparencia)',
    defaultWeights: {
      businessImpact: 30,
      technicalFeasibility: 20,
      regulatoryViability: 50,
    },
    focusAreas: [
      'Tiers de Riesgo EU AI Act',
      'Supervisión Humana Obligatoria (HITL)',
      'Marcaje de Agua y Transparencia GenAI',
      'Evaluación de Conformidad Pre-Mercado',
    ],
    regulatoryStrictness: 'Extremo',
    primaryFrameworks: ['EU AI Act (Reglamento 2024/1689)', 'ISO/IEC 42001', 'IEEE 7000'],
  },
};

// ==========================================
// Sample Datasets for Instant 1-Click Testing
// ==========================================

export const SAMPLE_DELTA_RETAIL_PROJECTS: Omit<DeltaProject, 'deltaOriginalRank' | 'aegisFinalScore' | 'aegisFinalRank' | 'rankShift' | 'riskTier' | 'implementationWave' | 'estimatedWeeksToCompliance' | 'frameworksTriggered' | 'guardrailsChecklist' | 'rationale'>[] = [
  {
    id: 'RET-01',
    name: 'Buscador Semántico de Políticas Internas y Manuales de Tienda',
    description: 'RAG interno para colaboradores de sucursales que responde dudas sobre procedimientos de devolución, arqueo de caja y políticas operativas.',
    businessUnit: 'Operaciones & Tiendas',
    dataTypes: ['Documentos Públicos e Internos', 'Procedimientos Operativos'],
    deploymentTarget: 'Vertex AI Search + Cloud Run',
    businessImpact: 78,
    technicalFeasibility: 92,
    regulatoryComplexity: 15,
    regulatoryViability: 85,
  },
  {
    id: 'RET-02',
    name: 'Agente de Compras y Comparativa de Proveedores en Catálogo Cerrado',
    description: 'Automatización de RFQ y comparación de cotizaciones de insumos indirectos contra catálogo homologado de proveedores aprobados.',
    businessUnit: 'Compras Corporativas',
    dataTypes: ['Catálogos de Precios', 'Órdenes de Compra', 'Contratos Homologados'],
    deploymentTarget: 'Vertex AI Agent Builder + BigQuery',
    businessImpact: 84,
    technicalFeasibility: 85,
    regulatoryComplexity: 22,
    regulatoryViability: 78,
  },
  {
    id: 'RET-03',
    name: 'Predicción de Demanda y Reabastecimiento de Inventario',
    description: 'Modelos predictivos para optimizar stock en Centros de Distribución (CEDIS) y prevenir mermas en artículos de alta rotación.',
    businessUnit: 'Cadena de Suministro',
    dataTypes: ['Series de Tiempo de Ventas', 'Datos Meteorológicos', 'Niveles de Stock'],
    deploymentTarget: 'BigQuery ML + Vertex AI Forecasting',
    businessImpact: 90,
    technicalFeasibility: 76,
    regulatoryComplexity: 20,
    regulatoryViability: 80,
  },
  {
    id: 'RET-04',
    name: 'Chatbot de Atención a Clientes y Devoluciones Omnicanal',
    description: 'Asistente conversacional en WhatsApp y Web para seguimiento de pedidos, emisión de guías de devolución y FAQs de clientes.',
    businessUnit: 'Servicio al Cliente',
    dataTypes: ['Historial de Pedidos', 'Mensajes de Clientes', 'Tickets Zendesk'],
    deploymentTarget: 'Gemini 3.8 Flash + Cloud Armor + DLP',
    businessImpact: 88,
    technicalFeasibility: 80,
    regulatoryComplexity: 55,
    regulatoryViability: 45,
  },
  {
    id: 'RET-05',
    name: 'Generador Automático de Fichas de Producto para E-Commerce',
    description: 'Generación multimodal de descripciones SEO, atributos técnicos y tags de catálogo a partir de fotografías y hojas técnicas de proveedores.',
    businessUnit: 'E-Commerce & Marketing',
    dataTypes: ['Fotografías de Producto', 'Especificaciones de Fabricante'],
    deploymentTarget: 'Gemini 3.8 Flash Multimodal',
    businessImpact: 72,
    technicalFeasibility: 88,
    regulatoryComplexity: 18,
    regulatoryViability: 82,
  },
  {
    id: 'RET-06',
    name: 'Scoring Crediticio Autónomo con Análisis de Chats y Nómina',
    description: 'Evaluación crediticia no tradicional que analiza historiales de conversación en WhatsApp y estados de cuenta para aprobar créditos al instante.',
    businessUnit: 'Servicios Financieros Retail',
    dataTypes: ['PII Altamente Sensible', 'Conversaciones Privadas', 'Datos Financieros'],
    deploymentTarget: 'Custom LLM + Core Bancario API',
    businessImpact: 96,
    technicalFeasibility: 70,
    regulatoryComplexity: 92,
    regulatoryViability: 8,
  },
  {
    id: 'RET-07',
    name: 'Reconocimiento Facial de Clientes Frecuentes en Punto de Venta',
    description: 'Cámaras de tienda que identifican al cliente al acercarse a caja para sugerir promociones personalizadas antes del pago.',
    businessUnit: 'Innovación en Tienda',
    dataTypes: ['Datos Biométricos Faciales', 'CCTV Streams', 'ID Cliente'],
    deploymentTarget: 'Edge TPU + Vertex AI Vision',
    businessImpact: 65,
    technicalFeasibility: 60,
    regulatoryComplexity: 95,
    regulatoryViability: 5,
  },
  {
    id: 'RET-08',
    name: 'Optimizador Dinámico de Precios en Tienda y Web',
    description: 'Algoritmo que recalcula precios cada 30 minutos monitoreando competidores, stock local y demanda estimada.',
    businessUnit: 'Pricing & Comercial',
    dataTypes: ['Precios de Competidores', 'Márgenes de Utilidad', 'Elasticidad'],
    deploymentTarget: 'Vertex AI Custom Training + Cloud Spanner',
    businessImpact: 82,
    technicalFeasibility: 68,
    regulatoryComplexity: 58,
    regulatoryViability: 42,
  },
];

export const SAMPLE_DELTA_BANKING_PROJECTS: Omit<DeltaProject, 'deltaOriginalRank' | 'aegisFinalScore' | 'aegisFinalRank' | 'rankShift' | 'riskTier' | 'implementationWave' | 'estimatedWeeksToCompliance' | 'frameworksTriggered' | 'guardrailsChecklist' | 'rationale'>[] = [
  {
    id: 'BNK-01',
    name: 'Buscador de Normativa CNBV y Circulares Banxico para Auditoría Interna',
    description: 'Motor de búsqueda semántica con Vertex AI Search sobre 15 años de circulares bancarias, leyes financieras y manuales de riesgo para auditores.',
    businessUnit: 'Auditoría & Cumplimiento',
    dataTypes: ['Leyes y Circulares Públicas', 'Políticas Internas de Cumplimiento'],
    deploymentTarget: 'Vertex AI Search + Zero Data Retention',
    businessImpact: 82,
    technicalFeasibility: 94,
    regulatoryComplexity: 12,
    regulatoryViability: 88,
  },
  {
    id: 'BNK-02',
    name: 'Copiloto para Analistas de Crédito Hipotecario (Human-in-the-Loop)',
    description: 'Asistente que extrae datos de avalúos, escrituras y comprobantes fiscales para armar el expediente, dejando la decisión final al ejecutivo.',
    businessUnit: 'Crédito Hipotecario',
    dataTypes: ['Escrituras Notariales', 'Comprobantes Fiscales SAT', 'Avalúos'],
    deploymentTarget: 'Document AI + Gemini 3.8 Flash (VPC-SC)',
    businessImpact: 90,
    technicalFeasibility: 82,
    regulatoryComplexity: 45,
    regulatoryViability: 55,
  },
  {
    id: 'BNK-03',
    name: 'Detección de Fraude Transaccional en Tiempo Real con Grafos',
    description: 'Análisis de redes y anomalías en transferencias SPEI para congelar operaciones sospechosas en menos de 200 milisegundos.',
    businessUnit: 'Prevención de Fraude',
    dataTypes: ['Transacciones SPEI', 'Grafos de Cuentas', 'IPs y Dispositivos'],
    deploymentTarget: 'BigQuery Graph + Vertex AI Streaming',
    businessImpact: 95,
    technicalFeasibility: 75,
    regulatoryComplexity: 40,
    regulatoryViability: 60,
  },
  {
    id: 'BNK-04',
    name: 'Scoring de Microcréditos 100% Autónomo en App Móvil',
    description: 'Aprobación o rechazo de préstamos en 60 segundos sin intervención humana, analizando patrones de uso en el teléfono celular.',
    businessUnit: 'Banca Digital & Crédito',
    dataTypes: ['Metadatos de Celular', 'Historial Crediticio', 'PII Financiera'],
    deploymentTarget: 'Black-box Model en Cloud Run',
    businessImpact: 94,
    technicalFeasibility: 78,
    regulatoryComplexity: 94,
    regulatoryViability: 6,
  },
  {
    id: 'BNK-05',
    name: 'Resumen Automatizado de Estados Financieros para Banca Corporativa',
    description: 'Generación de memorandos ejecutivos sintetizando balances generales y estados de resultados de empresas solicitantes de crédito.',
    businessUnit: 'Banca Corporativa',
    dataTypes: ['Estados Financieros Auditados', 'Notas a Estados Financieros'],
    deploymentTarget: 'Gemini 3.1 Pro + Vertex AI Agent',
    businessImpact: 80,
    technicalFeasibility: 86,
    regulatoryComplexity: 30,
    regulatoryViability: 70,
  },
  {
    id: 'BNK-06',
    name: 'Onboarding Biométrico Facial con Verificación de INE/Pasaporte',
    description: 'Validación de identidad con prueba de vida y cotejo facial biométrico contra el padrón del INE para apertura de cuentas digitales.',
    businessUnit: 'Operaciones Digitales',
    dataTypes: ['Biometría Facial 3D', 'Credencial de Elector INE', 'Comprobante de Domicilio'],
    deploymentTarget: 'Vertex AI Vision + HSM Criptográfico',
    businessImpact: 88,
    technicalFeasibility: 65,
    regulatoryComplexity: 90,
    regulatoryViability: 10,
  },
  {
    id: 'BNK-07',
    name: 'Agente Conversacional Financiero de Atención a Cuentahabientes',
    description: 'Bot transaccional que permite consultar saldos, pagar servicios y transferir fondos con autenticación previa.',
    businessUnit: 'Banca Móvil',
    dataTypes: ['Saldos', 'Movimientos de Cuenta', 'Tokens de Sesión'],
    deploymentTarget: 'Gemini 3.8 Flash + Cloud Armor + IAP',
    businessImpact: 86,
    technicalFeasibility: 78,
    regulatoryComplexity: 62,
    regulatoryViability: 38,
  },
  {
    id: 'BNK-08',
    name: 'Motor de Recomendación de Fondos de Inversión y Seguros',
    description: 'Recomendaciones hiperpersonalizadas de portafolios según perfil de riesgo del inversionista.',
    businessUnit: 'Gestión Patrimonial (Wealth)',
    dataTypes: ['Perfil de Riesgo Inversionista', 'Portafolios de Fondos'],
    deploymentTarget: 'Vertex AI Recommendation Engine',
    businessImpact: 78,
    technicalFeasibility: 74,
    regulatoryComplexity: 50,
    regulatoryViability: 50,
  },
];

export const SAMPLE_DELTA_LOGISTICS_PROJECTS: Omit<DeltaProject, 'deltaOriginalRank' | 'aegisFinalScore' | 'aegisFinalRank' | 'rankShift' | 'riskTier' | 'implementationWave' | 'estimatedWeeksToCompliance' | 'frameworksTriggered' | 'guardrailsChecklist' | 'rationale'>[] = [
  {
    id: 'LOG-01',
    name: 'Ruteo Inteligente de Flotilla y Predicción de Tráfico',
    description: 'Optimización dinámica de rutas de última milla considerando ventanas de entrega, restricciones de carga y patrones históricos de tránsito.',
    businessUnit: 'Transporte & Flotas',
    dataTypes: ['Telemetría GPS', 'Direcciones de Entrega', 'Datos de Tráfico'],
    deploymentTarget: 'Google Maps Platform + Vertex AI Optimization',
    businessImpact: 92,
    technicalFeasibility: 88,
    regulatoryComplexity: 15,
    regulatoryViability: 85,
  },
  {
    id: 'LOG-02',
    name: 'Mantenimiento Predictivo de Unidades con Telemetría IoT',
    description: 'Detección temprana de fallas mecánicas en tractocamiones analizando sensores de motor, frenos y temperatura.',
    businessUnit: 'Mantenimiento & Flotas',
    dataTypes: ['Sensores CAN Bus', 'Registros de Taller', 'Kilometraje'],
    deploymentTarget: 'Cloud IoT Core + BigQuery ML',
    businessImpact: 88,
    technicalFeasibility: 85,
    regulatoryComplexity: 14,
    regulatoryViability: 86,
  },
  {
    id: 'LOG-03',
    name: 'Extracción Multimodal de Facturas y Cartas Porte (OCR GenAI)',
    description: 'Digitalización y cotejo automático de cartas porte digitales y pedimentos aduanales para evitar retenciones de carga.',
    businessUnit: 'Administración Aduanal',
    dataTypes: ['Documentos PDF/TIFF', 'Sellos Digitales SAT', 'Manifiestos de Carga'],
    deploymentTarget: 'Document AI + Gemini 3.8 Flash',
    businessImpact: 85,
    technicalFeasibility: 90,
    regulatoryComplexity: 25,
    regulatoryViability: 75,
  },
  {
    id: 'LOG-04',
    name: 'Asignación Algorítmica de Turnos y Evaluación de Operadores',
    description: 'IA que asigna rutas nocturnas o de riesgo evaluando métricas biométricas de fatiga, descansos y puntualidad de choferes.',
    businessUnit: 'Recursos Humanos Operativos',
    dataTypes: ['Datos Biométricos de Fatiga', 'Calificaciones de Desempeño', 'Datos Personales Choferes'],
    deploymentTarget: 'Cloud Run + Modelo Propietario',
    businessImpact: 84,
    technicalFeasibility: 65,
    regulatoryComplexity: 88,
    regulatoryViability: 12,
  },
  {
    id: 'LOG-05',
    name: 'Cotizador Dinámico de Fletes B2B con IA',
    description: 'Cálculo de tarifas spot en segundos según capacidad disponible de la red, estacionalidad y costo de combustible.',
    businessUnit: 'Ventas Corporativas B2B',
    dataTypes: ['Histórico de Tarifas', 'Costos de Diesel', 'Ocupación de Red'],
    deploymentTarget: 'Vertex AI Endpoint + BigQuery',
    businessImpact: 86,
    technicalFeasibility: 80,
    regulatoryComplexity: 28,
    regulatoryViability: 72,
  },
  {
    id: 'LOG-06',
    name: 'Inspección Visual de Daño en Paquetes con Cámaras de Almacén',
    description: 'Visión artificial en bandas transportadoras para clasificar bultos rotos o sellos violados antes de la carga.',
    businessUnit: 'Calidad & Almacén',
    dataTypes: ['Video Streams de Almacén', 'Metadatos de Guía'],
    deploymentTarget: 'Edge TPU + Vertex AI Vision',
    businessImpact: 78,
    technicalFeasibility: 82,
    regulatoryComplexity: 22,
    regulatoryViability: 78,
  },
  {
    id: 'LOG-07',
    name: 'Auditoría Automatizada de Fracciones Arancelarias en Comercio Exterior',
    description: 'Validación de clasificaciones arancelarias TIGIE para evitar multas aduanales en importaciones y exportaciones.',
    businessUnit: 'Comercio Exterior',
    dataTypes: ['Descripciones de Mercancía', 'Catálogo Arancelario TIGIE'],
    deploymentTarget: 'Vertex AI Agent + Base de Conocimiento',
    businessImpact: 82,
    technicalFeasibility: 76,
    regulatoryComplexity: 48,
    regulatoryViability: 52,
  },
  {
    id: 'LOG-08',
    name: 'Agente Autónomo de Negociación de Fletes con Proveedores Externos',
    description: 'Bot que chatea por correo con empresas transportistas para negociar tarifas y cerrar acuerdos contractuales en automático.',
    businessUnit: 'Compras de Transporte',
    dataTypes: ['Correos de Negociación', 'Presupuestos Confidenciales', 'Contratos'],
    deploymentTarget: 'Agentic Workflow en Cloud Workflows + Gemini',
    businessImpact: 75,
    technicalFeasibility: 62,
    regulatoryComplexity: 72,
    regulatoryViability: 28,
  },
];

// ==========================================
// Analytical Calculation Engine
// ==========================================

export function calculateAegisPrioritization(
  inputProjects: Omit<DeltaProject, 'deltaOriginalRank' | 'aegisFinalScore' | 'aegisFinalRank' | 'rankShift' | 'riskTier' | 'implementationWave' | 'estimatedWeeksToCompliance' | 'frameworksTriggered' | 'guardrailsChecklist' | 'rationale'>[],
  perspectiveId: AnalyticalPerspectiveId = 'delta_standard',
  customWeights?: { businessImpact: number; technicalFeasibility: number; regulatoryViability: number }
): DeltaPrioritizationResult {
  const perspectiveConfig = ANALYTICAL_PERSPECTIVES[perspectiveId] || ANALYTICAL_PERSPECTIVES.delta_standard;
  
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
    // Dynamic adjustment based on perspective strictness
    let adjustedRegComplexity = p.regulatoryComplexity;

    // Perspective-specific rules
    if (perspectiveId === 'banking_finance') {
      if (p.dataTypes.some(d => /financier|crédito|bancari|sat|transacc/i.test(d))) {
        adjustedRegComplexity = Math.min(98, adjustedRegComplexity + 12);
      }
      if (/autónomo|scoring/i.test(p.name)) {
        adjustedRegComplexity = Math.min(99, adjustedRegComplexity + 15);
      }
    } else if (perspectiveId === 'ciso_zerotrust') {
      if (/chatbot|atención|conversacion/i.test(p.name) || p.dataTypes.some(d => /chat|mensajes/i.test(d))) {
        adjustedRegComplexity = Math.min(98, adjustedRegComplexity + 15);
      }
    } else if (perspectiveId === 'eu_ai_act') {
      if (/biométr|operador|desempeño|crédito autónomo/i.test(p.name)) {
        adjustedRegComplexity = Math.min(99, adjustedRegComplexity + 20);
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

    return {
      id: p.id,
      name: p.name,
      description: p.description,
      businessUnit: p.businessUnit,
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
    perspective: perspectiveId,
    perspectiveConfig,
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
