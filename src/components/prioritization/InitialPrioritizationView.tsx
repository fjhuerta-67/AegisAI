import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  AnalyticalPerspectiveId,
  DeltaProject,
  RawDeltaProject,
  DeltaPrioritizationResult,
  CustomFramework,
} from '../../types';
import {
  ANALYTICAL_PERSPECTIVES,
  SAMPLE_PRIORITIZATION_PROJECTS,
  calculateAegisPrioritization,
} from '../../lib/deltaPrioritizerEngine';
import { getAuthHeaders } from '../../lib/firebase';
import { Prioritization3DPlot } from './Prioritization3DPlot';
import { Delta2DMatrix } from './Delta2DMatrix';
import { PrioritizationRoadmapView } from './PrioritizationRoadmapView';
import { exportPrioritizationPDF, exportPrioritizationCSV } from '../../lib/prioritizationPdfExport';
import { parseDeltaCsv, parseDeltaExcel } from '../../lib/deltaCsvParser';
import * as XLSX from 'xlsx';
import { useLanguage } from '../../lib/i18n';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { DivisionHeader } from '../layout/BrandAssets';
import {
  Sliders,
  Layers,
  ShieldCheck,
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  Upload,
  CheckCircle,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Sparkles,
  Info,
  ChevronRight,
  Cloud,
  X,
  Award,
  Loader2,
  Check,
  FileCode,
  FolderOpen,
} from 'lucide-react';

interface InitialPrioritizationViewProps {
  onAuditProject?: (project: DeltaProject) => void;
}

export type PrioritizationTabType = '3D_SPACE' | 'DELTA_2D' | 'TABLE' | 'ROADMAP' | 'CALIBRATION' | 'ALL';

export const STANDARD_FRAMEWORKS = [
  {
    id: 'gcp_standard',
    name: 'Google Cloud Estándar',
    desc: 'Arquitectura Segura SAIF, Perímetro VPC-SC y mejores prácticas de adopción empresarial.',
    badge: 'GCP SAIF',
    perspectiveKey: 'gcp_standard' as AnalyticalPerspectiveId,
  },
  {
    id: 'iso_42001',
    name: 'ISO/IEC 42001 (Sistema de Gestión de IA)',
    desc: 'AIMS, evaluación de riesgos de IA, ciclo de vida responsable y cláusulas de gobernanza.',
    badge: 'ISO AIMS',
    perspectiveKey: 'iso_42001' as AnalyticalPerspectiveId,
  },
  {
    id: 'owasp_aisvs',
    name: 'OWASP AI-SVS & LLM Top 10',
    desc: 'Ciberseguridad y defensa contra inyección de prompts, envenenamiento de RAG y fuga de datos.',
    badge: 'OWASP AI',
    perspectiveKey: 'owasp_aisvs' as AnalyticalPerspectiveId,
  },
  {
    id: 'eu_ai_act',
    name: 'EU AI Act / Regulaciones Internacionales',
    desc: 'Clasificación de riesgo, supervisión humana (HITL), transparencia y requisitos de alto riesgo.',
    badge: 'EU AI Act',
    perspectiveKey: 'eu_ai_act' as AnalyticalPerspectiveId,
  },
];

export const InitialPrioritizationView: React.FC<InitialPrioritizationViewProps> = ({
  onAuditProject,
}) => {
  const { t } = useLanguage();

  // Active Tab View (Pills Metálicas Modernas)
  const [activeTab, setActiveTab] = useState<PrioritizationTabType>('3D_SPACE');

  // Multi-Framework Normative Review Selector (supports single or multi-selection)
  const [customFrameworks, setCustomFrameworks] = useState<CustomFramework[]>([]);
  const [selectedReviewIds, setSelectedReviewIds] = useState<string[]>(['gcp_standard']);
  const [selectedReviewNames, setSelectedReviewNames] = useState<string[]>(['Google Cloud Estándar']);
  const [selectedPerspectiveIds, setSelectedPerspectiveIds] = useState<AnalyticalPerspectiveId[]>(['gcp_standard']);
  const [isReviewMenuOpen, setIsReviewMenuOpen] = useState(false);

  // Computed backward-compatible accessors
  const selectedReviewId = selectedReviewIds[0] || 'gcp_standard';
  const selectedReviewName = selectedReviewNames.join(' + ') || 'Google Cloud Estándar';
  const selectedPerspectiveId = selectedPerspectiveIds[0] || 'gcp_standard';

  // Active raw projects list (defaults to the single representative 8-initiative portfolio)
  const [activeProjectsList, setActiveProjectsList] = useState<RawDeltaProject[]>(SAMPLE_PRIORITIZATION_PROJECTS);
  const [activeDatasetName, setActiveDatasetName] = useState('Portafolio Empresarial IA (8 Iniciativas)');

  // Sensitivity Sliders State (defaults match Google Cloud Estándar)
  const [weights, setWeights] = useState({
    businessImpact: ANALYTICAL_PERSPECTIVES.gcp_standard.defaultWeights.businessImpact,
    technicalFeasibility: ANALYTICAL_PERSPECTIVES.gcp_standard.defaultWeights.technicalFeasibility,
    regulatoryViability: ANALYTICAL_PERSPECTIVES.gcp_standard.defaultWeights.regulatoryViability,
  });

  // Selected project for detail inspection drawer
  const [inspectedProject, setInspectedProject] = useState<DeltaProject | null>(null);

  // Gemini 4.0 Hydrogen Analysis Execution State
  const [isAnalyzingGemini, setIsAnalyzingGemini] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [analysisStepMessage, setAnalysisStepMessage] = useState('');
  const [analysisSuccess, setAnalysisSuccess] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Fetch BYOF frameworks on mount
  useEffect(() => {
    const fetchFrameworks = async () => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/frameworks', { headers });
        if (res.ok) {
          const list: CustomFramework[] = await res.json();
          setCustomFrameworks(list);
        }
      } catch (err) {
        console.warn('Could not fetch custom frameworks for prioritization:', err);
      }
    };
    fetchFrameworks();
  }, []);

  // Filter & Search in table
  const [searchQuery, setSearchQuery] = useState('');
  const [waveFilter, setWaveFilter] = useState<'ALL' | 'OLA1' | 'OLA2' | 'OLA3'>('ALL');

  // UI state for modal
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadMode, setUploadMode] = useState<'text' | 'file'>('text');
  const [uploadText, setUploadText] = useState('');
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccessMessage, setUploadSuccessMessage] = useState<string | null>(null);
  const [isConvertingAi, setIsConvertingAi] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [parsedPreview, setParsedPreview] = useState<RawDeltaProject[] | null>(null);
  const [previewDatasetName, setPreviewDatasetName] = useState<string>('');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Excel (.xlsx/.xls) workbook sheets management
  const [excelAvailableSheets, setExcelAvailableSheets] = useState<string[]>([]);
  const [excelSelectedSheet, setExcelSelectedSheet] = useState<string>('');
  const [excelBuffer, setExcelBuffer] = useState<ArrayBuffer | null>(null);

  // Recalculate prioritization whenever projects, perspectives, or weights change
  const prioritizationResult: DeltaPrioritizationResult = useMemo(() => {
    return calculateAegisPrioritization(activeProjectsList, selectedPerspectiveIds, weights);
  }, [activeProjectsList, selectedPerspectiveIds, weights]);

  // Handle changing perspective and setting default weights
  const handlePerspectiveChange = (id: AnalyticalPerspectiveId) => {
    setSelectedPerspectiveIds([id]);
    const pConfig = ANALYTICAL_PERSPECTIVES[id];
    if (pConfig) {
      setWeights(pConfig.defaultWeights);
    }
  };

  // Toggle selection of a normative framework
  const handleToggleReview = (id: string, name: string, perspectiveKey: AnalyticalPerspectiveId) => {
    setSelectedReviewIds((prevIds) => {
      const isAlreadySelected = prevIds.includes(id);
      let newIds: string[];
      let newNames: string[];
      let newPerspectives: AnalyticalPerspectiveId[];

      if (isAlreadySelected) {
        // Must keep at least one framework selected
        if (prevIds.length <= 1) return prevIds;
        newIds = prevIds.filter((item) => item !== id);
        newNames = selectedReviewNames.filter((item) => item !== name);
        newPerspectives = selectedPerspectiveIds.filter((item) => item !== perspectiveKey);
        if (newPerspectives.length === 0) newPerspectives = ['gcp_standard'];
      } else {
        newIds = [...prevIds, id];
        newNames = [...selectedReviewNames, name];
        newPerspectives = [...selectedPerspectiveIds, perspectiveKey];
      }

      setSelectedReviewNames(newNames);
      setSelectedPerspectiveIds(newPerspectives);

      // Recalibrate default weights based on all selected perspectives
      const configs = newPerspectives.map((pid) => ANALYTICAL_PERSPECTIVES[pid] || ANALYTICAL_PERSPECTIVES.gcp_standard);
      const avgBiz = Math.round(configs.reduce((acc, c) => acc + c.defaultWeights.businessImpact, 0) / configs.length);
      const avgTech = Math.round(configs.reduce((acc, c) => acc + c.defaultWeights.technicalFeasibility, 0) / configs.length);
      const avgReg = Math.max(10, 100 - avgBiz - avgTech);
      setWeights({ businessImpact: avgBiz, technicalFeasibility: avgTech, regulatoryViability: avgReg });

      return newIds;
    });
  };

  const handleSelectAllReviews = () => {
    const stdIds = STANDARD_FRAMEWORKS.map((f) => f.id);
    const stdNames = STANDARD_FRAMEWORKS.map((f) => f.name);
    const stdPerspectives = STANDARD_FRAMEWORKS.map((f) => f.perspectiveKey);

    const customIds = customFrameworks.map((f) => f.id);
    const customNames = customFrameworks.map((f) => f.name);
    const customPerspectives: AnalyticalPerspectiveId[] = customFrameworks.map(() => 'byof_custom');

    const allIds = [...stdIds, ...customIds];
    const allNames = [...stdNames, ...customNames];
    const allPerspectives = Array.from(new Set([...stdPerspectives, ...customPerspectives]));

    setSelectedReviewIds(allIds);
    setSelectedReviewNames(allNames);
    setSelectedPerspectiveIds(allPerspectives);

    const configs = allPerspectives.map((pid) => ANALYTICAL_PERSPECTIVES[pid] || ANALYTICAL_PERSPECTIVES.gcp_standard);
    const avgBiz = Math.round(configs.reduce((acc, c) => acc + c.defaultWeights.businessImpact, 0) / configs.length);
    const avgTech = Math.round(configs.reduce((acc, c) => acc + c.defaultWeights.technicalFeasibility, 0) / configs.length);
    const avgReg = Math.max(10, 100 - avgBiz - avgTech);
    setWeights({ businessImpact: avgBiz, technicalFeasibility: avgTech, regulatoryViability: avgReg });
  };

  const handleSelectOnlyGcpStandard = () => {
    setSelectedReviewIds(['gcp_standard']);
    setSelectedReviewNames(['Google Cloud Estándar']);
    setSelectedPerspectiveIds(['gcp_standard']);
    setWeights(ANALYTICAL_PERSPECTIVES.gcp_standard.defaultWeights);
  };

  // Quick preset weight buttons
  const applyPresetWeights = (type: 'delta_classic' | 'balanced' | 'ciso' | 'speed') => {
    if (type === 'delta_classic') {
      // 60% Business, 40% Technical, 0% Normative (the blind spot of traditional workshops)
      setWeights({ businessImpact: 60, technicalFeasibility: 40, regulatoryViability: 0 });
    } else if (type === 'balanced') {
      setWeights({ businessImpact: 40, technicalFeasibility: 30, regulatoryViability: 30 });
    } else if (type === 'ciso') {
      setWeights({ businessImpact: 25, technicalFeasibility: 25, regulatoryViability: 50 });
    } else if (type === 'speed') {
      setWeights({ businessImpact: 55, technicalFeasibility: 30, regulatoryViability: 15 });
    }
  };

  // Single sample loader (8 Standard Projects)
  const loadSingleSample = () => {
    setActiveDatasetName('Portafolio Empresarial IA (8 Iniciativas)');
    setActiveProjectsList(SAMPLE_PRIORITIZATION_PROJECTS);
    setInspectedProject(null);
    setAnalysisSuccess(null);
    setAnalysisError(null);
  };


  // Run AI analysis with Gemini 4.0 Hydrogen (User Requirements 2, 3, 5, 7)
  const runGeminiAnalysis = async () => {
    setIsAnalyzingGemini(true);
    setAnalysisError(null);
    setAnalysisSuccess(null);
    setAnalysisStep(1);
    setAnalysisStepMessage('Conectando con Gemini 4.0 Hydrogen...');

    const frameworkSummaryText = selectedReviewNames.length > 1
      ? `${selectedReviewNames.length} marcos normativos (${selectedReviewNames.join(', ')})`
      : `"${selectedReviewNames[0]}"`;

    const startTime = Date.now();

    const t2 = setTimeout(() => {
      setAnalysisStep(2);
      setAnalysisStepMessage(`Analizando ${activeProjectsList.length} iniciativas frente a ${frameworkSummaryText}...`);
    }, 800);

    const t3 = setTimeout(() => {
      setAnalysisStep(3);
      setAnalysisStepMessage('Interpretando justificaciones y deduciendo puntos críticos normativos...');
    }, 1800);

    const t4 = setTimeout(() => {
      setAnalysisStep(4);
      setAnalysisStepMessage('Calibrando score normativo y remediaciones Google Cloud...');
    }, 2800);

    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/prioritization/analyze', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          projects: activeProjectsList,
          frameworkIds: selectedReviewIds,
          frameworkNames: selectedReviewNames,
          frameworkId: selectedReviewIds.join(','),
          frameworkName: selectedReviewNames.join(' + '),
        }),
      });

      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Error ${res.status}: Falló el análisis de priorización con Gemini`);
      }

      const data = await res.json();

      // Ensure cognitive stages are clearly visible for user confidence (at least 3 seconds)
      const elapsed = Date.now() - startTime;
      if (elapsed < 3000) {
        setAnalysisStep(4);
        setAnalysisStepMessage('Recalibrando score 3D y asignación de olas...');
        await new Promise((resolve) => setTimeout(resolve, 3000 - elapsed));
      }

      if (data.analyzedProjects && Array.isArray(data.analyzedProjects)) {
        // Deep merge with activeProjectsList to guarantee 100% preservation of user scores and metadata
        const mergedProjects = data.analyzedProjects.map((ap: any) => {
          const original = activeProjectsList.find((p) => p.id === ap.id);
          return {
            ...(original || {}),
            ...ap,
            // Strictly preserve user metrics
            businessImpact: original?.businessImpact !== undefined && original?.businessImpact !== null ? original.businessImpact : (ap.businessImpact ?? 50),
            technicalFeasibility: original?.technicalFeasibility !== undefined && original?.technicalFeasibility !== null ? original.technicalFeasibility : (ap.technicalFeasibility ?? 50),
            userImpact: original?.userImpact ?? ap.userImpact,
            userEffort: original?.userEffort ?? ap.userEffort,
            name: original?.name || ap.name,
            description: original?.description || ap.description,
            businessUnit: original?.businessUnit || ap.businessUnit,
            direction: original?.direction || ap.direction,
            area: original?.area || ap.area,
            owner: original?.owner || ap.owner,
            justification: original?.justification || ap.justification,
            quadrant: original?.quadrant || ap.quadrant,
            userScoreFormula: original?.userScoreFormula ?? ap.userScoreFormula,
          };
        });

        setActiveProjectsList(mergedProjects);
        setAnalysisSuccess(
          `Revisión normativa completada exitosamente con Gemini 4.0 Hydrogen bajo ${frameworkSummaryText}. Se calibraron ${mergedProjects.length} iniciativas preservando el impacto y esfuerzo del usuario y deduciendo el riesgo normativo.`
        );
      } else {
        throw new Error('Respuesta inválida del servidor');
      }
    } catch (err: any) {
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      console.error('Error in runGeminiAnalysis:', err);
      setAnalysisError(err.message || 'Error al conectar con Gemini 4.0 Hydrogen');
    } finally {
      setIsAnalyzingGemini(false);
      setAnalysisStep(0);
      setAnalysisStepMessage('');
    }
  };

  // Filtered projects for table
  const filteredProjects = useMemo(() => {
    return prioritizationResult.projects.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.businessUnit.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.id.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;
      if (waveFilter === 'OLA1') return p.implementationWave.includes('Ola 1');
      if (waveFilter === 'OLA2') return p.implementationWave.includes('Ola 2');
      if (waveFilter === 'OLA3') return p.implementationWave.includes('Ola 3');
      return true;
    });
  }, [prioritizationResult.projects, searchQuery, waveFilter]);

  // Export handlers
  const handleExportPdf = async () => {
    try {
      setIsExportingPdf(true);
      await exportPrioritizationPDF(prioritizationResult, activeDatasetName);
    } catch (error) {
      console.error('Error exporting PDF:', error);
      alert('Error al generar el PDF. Verifica los datos.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportCsv = () => {
    exportPrioritizationCSV(prioritizationResult);
  };

  // Template loader for free-text testing
  const loadSampleFreeText = () => {
    const sample = `Taller Delta: Casos de Uso IA para Banca & Retail Q3

1. Asistente Virtual para Resolución de Siniestros (Unidad: Seguros y Atención)
RAG multimodal conectado a WhatsApp para recibir fotos de pólizas y daños automotrices, estimando cobertura preliminar y canalizando al ajustador.
Impacto de negocio: 88 pts. Factibilidad técnica: 72 pts. Complejidad regulatoria: 45 pts.
Datos: PII de asegurados, imágenes de pólizas, geolocalización.

2. Conciliador Automatizado de Dispersiones y Facturas SAT (Unidad: Finanzas y Tesorería)
Agente de reconciliación en tiempo real entre estado de cuenta bancario, CFDI 4.0 del SAT y ERP SAP.
Impacto de negocio: 82 pts. Factibilidad técnica: 85 pts. Complejidad regulatoria: 30 pts.
Datos: Cuentas bancarias, timbres fiscales SAT, saldos contables.

3. Motor de Scoring de Microcrédito PyME con Modelos Explainable (Unidad: Riesgos y Crédito)
Evaluación paramétrica de solvencia para pequeños negocios basada en flujos de terminal punto de venta.
Impacto de negocio: 92 pts. Factibilidad técnica: 58 pts. Complejidad regulatoria: 75 pts (Requiere dictamen ante CNBV y no discriminación).
Datos: Historial de transacciones, buró de crédito, PII de apoderados.`;
    setUploadText(sample);
    setUploadError(null);
    setUploadSuccessMessage('✨ Calibrando ejemplo con Gemini IA en automático...');
    setParsedPreview(null);
    setPreviewDatasetName('Taller Delta Banca & Retail');
    handleConvertWithAi(sample, 'Taller Delta Banca & Retail');
  };

  // Convert free-text or messy file using LLM
  const handleConvertWithAi = async (overrideText?: string, overrideDatasetName?: string) => {
    const textToProcess = (overrideText !== undefined ? overrideText : uploadText).trim();
    if (!textToProcess || textToProcess.length < 10) {
      setUploadError('Por favor ingresa o sube texto con la descripción de al menos un proyecto o taller.');
      return;
    }

    try {
      setIsConvertingAi(true);
      setUploadError(null);
      setUploadSuccessMessage(null);

      const dName = overrideDatasetName || previewDatasetName || uploadFileName.replace(/\.[^/.]+$/, '') || 'Iniciativas IA Delta';

      const response = await fetch('/api/prioritization/convert-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToProcess,
          perspective: selectedPerspectiveId,
          datasetName: dName
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Error al estructurar iniciativas con IA.');
      }

      setParsedPreview(data.projects);
      setPreviewDatasetName(data.datasetName || dName);
      setAiSummary(data.summary || null);
      setUploadSuccessMessage(`✨ Gemini estructuró y calibró automáticamente ${data.projects.length} iniciativas con rigor normativo.`);
    } catch (err: any) {
      console.error('Error converting with AI:', err);
      if (!parsedPreview) {
        setUploadError(err.message || 'Error al comunicarse con el servicio de IA.');
      }
    } finally {
      setIsConvertingAi(false);
    }
  };

  // Handle switching active Excel sheet in the workbook
  const handleSelectExcelSheet = (sheetName: string) => {
    if (!excelBuffer) return;
    try {
      setUploadError(null);
      setUploadSuccessMessage(null);
      const excelResult = parseDeltaExcel(excelBuffer, { sheetName });
      setExcelSelectedSheet(sheetName);

      let sheetCsv = '';
      try {
        const workbook = XLSX.read(excelBuffer, { type: 'array' });
        const worksheet = workbook.Sheets[sheetName];
        sheetCsv = worksheet ? XLSX.utils.sheet_to_csv(worksheet) : '';
        setUploadText(sheetCsv);
      } catch {}

      if (excelResult.success && excelResult.projects.length > 0) {
        setParsedPreview(excelResult.projects);
        setUploadSuccessMessage(
          `✅ Se cargaron ${excelResult.projects.length} iniciativas de "${sheetName}". Calibrando con IA en automático...`
        );
      }

      const textForAi = sheetCsv || (excelResult.projects.length > 0 ? JSON.stringify(excelResult.projects) : '');
      if (textForAi && textForAi.length >= 10) {
        handleConvertWithAi(textForAi, previewDatasetName);
      }
    } catch (err: any) {
      setUploadError(`Error al cambiar a la hoja ${sheetName}: ${err?.message || err}`);
    }
  };

  // File Upload (XLSX, XLS, CSV, TSV, JSON, TXT)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploadSuccessMessage(null);
    setParsedPreview(null);
    setAiSummary(null);
    setUploadFileName(file.name);
    setExcelAvailableSheets([]);
    setExcelSelectedSheet('');
    setExcelBuffer(null);

    const baseName = file.name.replace(/\.[^/.]+$/, '');
    setPreviewDatasetName(baseName);

    const lowerName = file.name.toLowerCase();

    // 1. If Excel file (.xlsx or .xls)
    if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const buffer = event.target?.result as ArrayBuffer;
          setExcelBuffer(buffer);
          const excelResult = parseDeltaExcel(buffer);
          setExcelAvailableSheets(excelResult.availableSheets || []);
          setExcelSelectedSheet(excelResult.selectedSheet || '');

          let rawCsv = '';
          try {
            const workbook = XLSX.read(buffer, { type: 'array' });
            const sheetName = excelResult.selectedSheet || workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            rawCsv = worksheet ? XLSX.utils.sheet_to_csv(worksheet) : '';
            setUploadText(rawCsv);
          } catch {}

          if (excelResult.success && excelResult.projects.length > 0) {
            setParsedPreview(excelResult.projects);
            setUploadSuccessMessage(
              `✅ Se detectaron ${excelResult.projects.length} iniciativas en la hoja "${excelResult.selectedSheet}". Calibrando con IA en automático...`
            );
          } else {
            setUploadSuccessMessage('✨ Interpretando y estructurando archivo Excel con Gemini IA en automático...');
          }

          const textForAi = rawCsv || (excelResult.projects.length > 0 ? JSON.stringify(excelResult.projects) : '');
          if (textForAi && textForAi.length >= 10) {
            handleConvertWithAi(textForAi, baseName);
          }
        } catch (err: any) {
          setUploadError(`Error al procesar el archivo Excel: ${err?.message || err}.`);
        }
      };
      reader.onerror = () => {
        setUploadError('No se pudo leer el archivo binario Excel seleccionado.');
      };
      reader.readAsArrayBuffer(file);
      return;
    }

    // 2. If Text file (JSON, CSV, TSV, TXT, MD)
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = (event.target?.result as string) || '';
      setUploadText(content);

      // If JSON file
      if (lowerName.endsWith('.json')) {
        try {
          const parsed = JSON.parse(content);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const valid: RawDeltaProject[] = parsed.map((item, idx) => ({
              id: String(item.id || `PROJ-${idx + 1}`).trim(),
              name: String(item.name || `Proyecto ${idx + 1}`).trim(),
              description: String(item.description || '').trim(),
              businessUnit: String(item.businessUnit || 'General').trim(),
              direction: item.direction ? String(item.direction).trim() : undefined,
              area: item.area ? String(item.area).trim() : undefined,
              owner: item.owner ? String(item.owner).trim() : undefined,
              justification: item.justification ? String(item.justification).trim() : undefined,
              quadrant: item.quadrant ? String(item.quadrant).trim() : undefined,
              userImpact: typeof item.userImpact === 'number' ? item.userImpact : undefined,
              userEffort: typeof item.userEffort === 'number' ? item.userEffort : undefined,
              userScoreFormula: typeof item.userScoreFormula === 'number' ? item.userScoreFormula : undefined,
              dataTypes: Array.isArray(item.dataTypes) ? item.dataTypes : ['Datos Internos'],
              deploymentTarget: item.deploymentTarget || 'Cloud Run',
              businessImpact: Number(item.businessImpact) || 50,
              technicalFeasibility: Number(item.technicalFeasibility) || 50,
              regulatoryComplexity: Number(item.regulatoryComplexity) || 35,
              regulatoryViability: Number(item.regulatoryViability) || 65,
            }));
            setParsedPreview(valid);
            setUploadSuccessMessage(`✅ Se detectaron ${valid.length} proyectos en JSON. Calibrando con IA en automático...`);
            handleConvertWithAi(content, baseName);
          } else {
            setUploadError('El archivo JSON no contiene un arreglo de proyectos válido.');
          }
        } catch (jsonErr: any) {
          handleConvertWithAi(content, baseName);
        }
        return;
      }

      // If CSV, TSV or TXT file
      if (lowerName.endsWith('.csv') || lowerName.endsWith('.tsv') || lowerName.endsWith('.txt') || lowerName.endsWith('.md')) {
        const csvResult = parseDeltaCsv(content);
        if (csvResult.success && csvResult.projects.length > 0) {
          setParsedPreview(csvResult.projects);
          setUploadSuccessMessage(`✅ Se detectaron ${csvResult.projects.length} proyectos en CSV. Calibrando con IA en automático...`);
        } else {
          setUploadSuccessMessage('✨ Interpretando y estructurando archivo con Gemini IA en automático...');
        }
        handleConvertWithAi(content, baseName);
      }
    };

    reader.onerror = () => {
      setUploadError('No se pudo leer el archivo seleccionado.');
    };

    reader.readAsText(file);
  };

  // Direct Apply or Parse
  const handleProcessUpload = () => {
    setUploadError(null);

    // If preview already exists, commit it
    if (parsedPreview && parsedPreview.length > 0) {
      setActiveProjectsList(parsedPreview);
      setActiveDatasetName(previewDatasetName || uploadFileName.replace(/\.[^/.]+$/, '') || 'Dataset Personalizado');
      setInspectedProject(null);
      setIsUploadModalOpen(false);
      setUploadText('');
      setParsedPreview(null);
      setUploadSuccessMessage(null);
      return;
    }

    // Otherwise try parsing what's in uploadText as CSV or JSON
    const text = uploadText.trim();
    if (!text) {
      setUploadError('Por favor ingresa texto o selecciona un archivo.');
      return;
    }

    // Try CSV first
    const csvResult = parseDeltaCsv(text);
    if (csvResult.success && csvResult.projects.length > 0) {
      setActiveProjectsList(csvResult.projects);
      setActiveDatasetName(previewDatasetName || 'Dataset CSV Importado');
      setInspectedProject(null);
      setIsUploadModalOpen(false);
      setUploadText('');
      return;
    }

    // Try JSON
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const valid: RawDeltaProject[] = parsed.map((item, idx) => ({
          id: String(item.id || `PROJ-${idx + 1}`).trim(),
          name: String(item.name || `Proyecto ${idx + 1}`).trim(),
          description: String(item.description || '').trim(),
          businessUnit: String(item.businessUnit || 'General').trim(),
          direction: item.direction ? String(item.direction).trim() : undefined,
          area: item.area ? String(item.area).trim() : undefined,
          owner: item.owner ? String(item.owner).trim() : undefined,
          justification: item.justification ? String(item.justification).trim() : undefined,
          quadrant: item.quadrant ? String(item.quadrant).trim() : undefined,
          userImpact: typeof item.userImpact === 'number' ? item.userImpact : undefined,
          userEffort: typeof item.userEffort === 'number' ? item.userEffort : undefined,
          userScoreFormula: typeof item.userScoreFormula === 'number' ? item.userScoreFormula : undefined,
          dataTypes: Array.isArray(item.dataTypes) ? item.dataTypes : ['Datos Internos'],
          deploymentTarget: item.deploymentTarget || 'Cloud Run',
          businessImpact: Number(item.businessImpact) || 50,
          technicalFeasibility: Number(item.technicalFeasibility) || 50,
          regulatoryComplexity: Number(item.regulatoryComplexity) || 35,
          regulatoryViability: Number(item.regulatoryViability) || 65,
        }));
        setActiveProjectsList(valid);
        setActiveDatasetName(previewDatasetName || 'Dataset JSON Importado');
        setInspectedProject(null);
        setIsUploadModalOpen(false);
        setUploadText('');
        return;
      }
    } catch {}

    // If both failed, instruct user to use Gemini AI
    setUploadError('No se detectó un formato CSV o JSON estándar. Haz clic en "✨ Convertir con IA (Gemini)" para que el LLM lo interprete y estructure automáticamente.');
  };

  const currentPerspective = prioritizationResult.perspectiveConfig;

  return (
    <div className="p-6 md:p-8 flex-1 overflow-y-auto bg-white font-sans max-w-7xl mx-auto w-full space-y-6">
      {/* 1. Official DivisionHeader */}
      <DivisionHeader
        title={t('Priorización Inicial')}
        subtitle="Evaluación multidimensional pre-auditoría: cruce de impacto de negocio, factibilidad técnica y viabilidad normativa (Google Cloud Estándar, ISO/IEC 42001, OWASP & BYOF)."
        badge={
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-[#1A73E8] border border-blue-200 shadow-2xs">
            <Cloud size={12} className="text-[#1A73E8]" /> Google Cloud Estándar 3D
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* Multi-Framework Normative Review Menu (Catálogos AI + BYOF) */}
            <div className="relative">
              <button
                onClick={() => setIsReviewMenuOpen(!isReviewMenuOpen)}
                className="cursor-pointer font-bold px-3 py-2 text-xs border border-blue-200 text-blue-900 bg-blue-50/70 hover:bg-blue-100 transition-all rounded-xl shadow-2xs flex items-center gap-1.5"
                title="Seleccionar catálogo o marco normativo para la revisión (permite selección múltiple)"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#1A73E8]" />
                <span>
                  Revisión: <strong>{selectedReviewNames.length === 1 ? selectedReviewNames[0] : `${selectedReviewNames.length} marcos`}</strong>
                </span>
                {selectedReviewNames.length > 1 && (
                  <span className="px-1.5 py-0.2 bg-[#1A73E8] text-white rounded-full text-[10px] font-bold">
                    {selectedReviewNames.length}
                  </span>
                )}
                <ChevronRight className={`w-3.5 h-3.5 text-blue-500 transition-transform ${isReviewMenuOpen ? '-rotate-90' : 'rotate-90'}`} />
              </button>

              {isReviewMenuOpen && (
                <div className="absolute left-0 sm:right-0 sm:left-auto mt-1.5 w-88 rounded-2xl bg-white border border-slate-200 shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-1 flex flex-col max-h-[85vh]">
                  {/* Dropdown Header & Quick Selection Actions */}
                  <div className="px-3.5 py-2 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#1A73E8]" />
                        <span>Marcos Normativos</span>
                      </div>
                      <div className="text-[10px] text-slate-500">Selección múltiple para cruce simultáneo</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={handleSelectAllReviews}
                        className="px-2 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-50 rounded border border-blue-200 transition-colors cursor-pointer"
                        title="Seleccionar todos los marcos"
                      >
                        Todos
                      </button>
                      <button
                        onClick={handleSelectOnlyGcpStandard}
                        className="px-2 py-0.5 text-[10px] font-bold text-slate-600 hover:bg-slate-100 rounded border border-slate-200 transition-colors cursor-pointer"
                        title="Solo Google Cloud Estándar"
                      >
                        Solo GCP
                      </button>
                    </div>
                  </div>

                  {/* Frameworks List with Checkboxes */}
                  <div className="overflow-y-auto py-1 max-h-96 divide-y divide-slate-100">
                    {/* Global AI Standards */}
                    <div className="py-1">
                      <div className="px-3.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Estándares Globales de IA
                      </div>
                      {STANDARD_FRAMEWORKS.map((fw) => {
                        const isSelected = selectedReviewIds.includes(fw.id);
                        return (
                          <div
                            key={fw.id}
                            onClick={() => handleToggleReview(fw.id, fw.name, fw.perspectiveKey)}
                            className={`px-3.5 py-2 text-xs flex items-center justify-between transition-colors cursor-pointer select-none ${
                              isSelected ? 'bg-blue-50/70 text-blue-900' : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-start gap-2.5 pr-2">
                              <div
                                className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-all ${
                                  isSelected
                                    ? 'bg-[#1A73E8] border-[#1A73E8] text-white shadow-2xs'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5 font-bold">
                                  {fw.id === 'gcp_standard' && <Cloud className="w-3.5 h-3.5 text-[#1A73E8]" />}
                                  {fw.id === 'iso_42001' && <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />}
                                  {fw.id === 'owasp_aisvs' && <ShieldCheck className="w-3.5 h-3.5 text-rose-600" />}
                                  {fw.id === 'eu_ai_act' && <Award className="w-3.5 h-3.5 text-amber-600" />}
                                  <span>{fw.name}</span>
                                </div>
                                <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">{fw.desc}</div>
                              </div>
                            </div>
                            <span
                              className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider shrink-0 ${
                                isSelected ? 'bg-blue-200/60 text-blue-800' : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {fw.badge}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* BYOF Frameworks */}
                    <div className="py-1">
                      <div className="px-3.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                        <span>Marcos Personalizados (BYOF)</span>
                        <span className="text-slate-500">{customFrameworks.length} disponibles</span>
                      </div>
                      {customFrameworks.length === 0 ? (
                        <div className="px-3.5 py-2 text-[11px] text-slate-500 italic">
                          No hay marcos BYOF ingestados aún (puedes crearlos en Catálogos).
                        </div>
                      ) : (
                        customFrameworks.map((fw) => {
                          const isSelected = selectedReviewIds.includes(fw.id);
                          return (
                            <div
                              key={fw.id}
                              onClick={() => handleToggleReview(fw.id, fw.name, 'byof_custom')}
                              className={`px-3.5 py-2 text-xs flex items-center justify-between transition-colors cursor-pointer select-none ${
                                isSelected ? 'bg-purple-50/70 text-purple-900' : 'text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-start gap-2.5 pr-2">
                                <div
                                  className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-all ${
                                    isSelected
                                      ? 'bg-purple-600 border-purple-600 text-white shadow-2xs'
                                      : 'border-slate-300 bg-white'
                                  }`}
                                >
                                  {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                </div>
                                <div>
                                  <div className="flex items-center gap-1.5 font-bold">
                                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                      {fw.shortCode || 'BYOF'}
                                    </span>
                                    <span className="truncate">{fw.name}</span>
                                  </div>
                                  <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                                    {fw.jurisdiction || 'Marco personalizado ingestador'}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Dropdown Footer */}
                  <div className="px-3.5 pt-2 pb-1 border-t border-slate-100 flex items-center justify-between gap-2 shrink-0 bg-slate-50/60 rounded-b-2xl">
                    <div className="text-[11px] text-slate-600 font-medium">
                      <strong className="text-blue-700">{selectedReviewIds.length}</strong> marco(s) activo(s)
                    </div>
                    <button
                      onClick={() => setIsReviewMenuOpen(false)}
                      className="px-3 py-1 bg-[#1A73E8] hover:bg-blue-600 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer shadow-2xs"
                    >
                      Listo
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Single Sample Portfolio Button (User Requirement 1) */}
            <Button
              variant="outline"
              onClick={loadSingleSample}
              className="cursor-pointer font-bold px-3 py-2 text-xs border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 transition-all rounded-xl shadow-2xs flex items-center gap-1.5"
              title="Cargar el conjunto representativo de 8 iniciativas de IA"
            >
              <Layers className="w-3.5 h-3.5 text-[#1A73E8]" />
              <span>Ejemplo (8 Casos)</span>
            </Button>


            {/* Run Gemini 4.0 Hydrogen Analysis Button (User Requirement 2, 5, 7) */}
            <Button
              variant="primary"
              onClick={runGeminiAnalysis}
              disabled={isAnalyzingGemini}
              className="cursor-pointer font-bold px-3.5 py-2 text-xs bg-[#1A73E8] hover:bg-blue-600 text-white rounded-xl shadow-xs flex items-center gap-1.5 transition-all disabled:opacity-50"
              title="Ejecutar análisis de puntos críticos y remediaciones con Gemini 4.0 Hydrogen"
            >
              {isAnalyzingGemini ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                  <span>Analizando con Gemini 4.0...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                  <span>Revisar con Gemini 4.0 Hydrogen</span>
                </>
              )}
            </Button>

            {/* Upload Projects Button */}
            <Button
              variant="outline"
              onClick={() => setIsUploadModalOpen(true)}
              className="cursor-pointer font-bold px-3 py-2 text-xs border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 rounded-xl shadow-2xs flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5 text-slate-600" />
              Subir Taller (Excel/CSV)
            </Button>

            {/* CSV Export */}
            <Button
              variant="outline"
              onClick={handleExportCsv}
              className="cursor-pointer font-bold px-3 py-2 text-xs border border-emerald-200 text-emerald-800 bg-emerald-50/40 hover:bg-emerald-100/60 rounded-xl shadow-2xs flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              Exportar CSV
            </Button>

            {/* PDF Executive Export */}
            <Button
              variant="primary"
              onClick={handleExportPdf}
              disabled={isExportingPdf}
              className="cursor-pointer font-bold px-4 py-2 text-xs rounded-xl shadow-xs flex items-center gap-2 bg-[#1A73E8] text-white hover:bg-blue-700 transition-all disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5" />
              {isExportingPdf ? 'Generando PDF...' : 'Informe Ejecutivo PDF'}
            </Button>
          </div>
        }
      />

      {/* Active Multi-Frameworks Pills Bar */}
      {selectedReviewNames.length > 1 && (
        <div className="p-3 bg-blue-50/50 border border-blue-200/80 rounded-2xl flex flex-wrap items-center justify-between gap-2 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#1A73E8]" />
              <span>Marcos Normativos Activos ({selectedReviewNames.length}):</span>
            </span>
            {selectedReviewIds.map((id, idx) => {
              const name = selectedReviewNames[idx] || id;
              const isStandard = STANDARD_FRAMEWORKS.some((f) => f.id === id);
              const pKey = isStandard
                ? (STANDARD_FRAMEWORKS.find((f) => f.id === id)?.perspectiveKey || 'gcp_standard')
                : 'byof_custom';
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold bg-white border border-blue-200 text-slate-800 shadow-2xs"
                >
                  <span>{name}</span>
                  {selectedReviewIds.length > 1 && (
                    <button
                      onClick={() => handleToggleReview(id, name, pKey)}
                      className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer p-0.5 rounded"
                      title={`Desmarcar ${name}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </span>
              );
            })}
          </div>
          <button
            onClick={handleSelectOnlyGcpStandard}
            className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer px-1"
          >
            Restablecer a solo GCP Estándar
          </button>
        </div>
      )}

      {/* Cognitive Progress Banner for Gemini 4.0 Hydrogen Analysis */}
      {isAnalyzingGemini && (
        <div className="p-4 rounded-2xl bg-blue-50/90 border border-blue-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#1A73E8] text-white shrink-0">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-900">
                  Ejecutando Revisión Normativa con Gemini 4.0 Hydrogen
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                  Fase {analysisStep} de 4
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">{analysisStepMessage}</p>
            </div>
          </div>
          <div className="text-xs font-mono font-semibold text-blue-700 bg-white px-3 py-1.5 rounded-xl border border-blue-200 shrink-0 flex items-center gap-1.5 shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-yellow-500" />
            <span>Modelo: <strong>gemini-4.0-hydrogen</strong></span>
          </div>
        </div>
      )}

      {/* Success Notification Banner */}
      {analysisSuccess && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs text-emerald-800 shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{analysisSuccess}</span>
          </div>
          <button
            onClick={() => setAnalysisSuccess(null)}
            className="text-emerald-600 hover:text-emerald-900 font-bold p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Error Notification Banner */}
      {analysisError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3 text-xs text-rose-800 shadow-2xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{analysisError}</span>
          </div>
          <button
            onClick={() => setAnalysisError(null)}
            className="text-rose-600 hover:text-rose-900 font-bold p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Institutional Banner: Declaración de Principios de Priorización */}
      <div className="p-4.5 bg-gradient-to-r from-slate-50 via-blue-50/40 to-slate-50 border border-slate-200/90 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
        <div className="text-sm font-normal text-slate-800 leading-relaxed">
          Evaluar la <span className="font-semibold text-blue-700 bg-blue-50 px-1 py-0.5 rounded">complejidad normativa y de ciberseguridad</span> antes de iniciar el ciclo de desarrollo para evitar bloqueos regulatorios durante la puesta en producción.
        </div>
        <div className="text-[11px] text-slate-500 font-medium shrink-0 flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          Google Cloud AI Governance & Architecture · AegisAI
        </div>
      </div>

      {/* 2. Executive KPI Summary Cards (Waves Breakdown) - Always Visible Cockpit */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Projects */}
        <div className="bg-slate-50/80 border border-slate-200/90 rounded-2xl p-4 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
            <span>Total Casos Delta</span>
            <Layers className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">
              {prioritizationResult.summary.totalProjects}
            </span>
            <span className="text-xs text-slate-500">proyectos analizados</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-600">
            Viabilidad Media: <strong className="text-blue-700">{prioritizationResult.summary.avgRegulatoryViability}%</strong>
          </div>
        </div>

        {/* Wave 1: Fast-Track */}
        <div className="bg-emerald-50/70 border border-emerald-200/90 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden shadow-2xs">
          <div className="flex items-center justify-between text-emerald-800 text-xs font-bold">
            <span>Ola 1: Fast-Track Inmediato</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-700">
              {prioritizationResult.summary.wave1Count}
            </span>
            <span className="text-xs text-emerald-800/80 font-medium">
              ({Math.round((prioritizationResult.summary.wave1Count / Math.max(1, prioritizationResult.summary.totalProjects)) * 100)}%)
            </span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-800/80 flex items-center gap-1 font-medium">
            <span>Despliegue &lt; 60 días • Mínima fricción</span>
          </div>
        </div>

        {/* Wave 2: Strategic with Hardening */}
        <div className="bg-amber-50/70 border border-amber-200/90 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden shadow-2xs">
          <div className="flex items-center justify-between text-amber-800 text-xs font-bold">
            <span>Ola 2: Hardening Requerido</span>
            <ShieldCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-amber-700">
              {prioritizationResult.summary.wave2Count}
            </span>
            <span className="text-xs text-amber-800/80 font-medium">
              ({Math.round((prioritizationResult.summary.wave2Count / Math.max(1, prioritizationResult.summary.totalProjects)) * 100)}%)
            </span>
          </div>
          <div className="mt-2 text-[11px] text-amber-800/80 flex items-center gap-1 font-medium">
            <span>Alto Valor • Requiere stack AegisAI</span>
          </div>
        </div>

        {/* Wave 3: Sandbox / High Risk */}
        <div className="bg-rose-50/70 border border-rose-200/90 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden shadow-2xs">
          <div className="flex items-center justify-between text-rose-800 text-xs font-bold">
            <span>Ola 3: Alto Riesgo / Sandbox</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-rose-700">
              {prioritizationResult.summary.wave3Count}
            </span>
            <span className="text-xs text-rose-800/80 font-medium">
              ({Math.round((prioritizationResult.summary.wave3Count / Math.max(1, prioritizationResult.summary.totalProjects)) * 100)}%)
            </span>
          </div>
          <div className="mt-2 text-[11px] text-rose-800/80 flex items-center gap-1 font-medium">
            <span>{prioritizationResult.summary.criticalRiskCount} Críticos • Bloqueo regulatorio potencial</span>
          </div>
        </div>
      </div>

      {/* 3. Segmented Navigation Pills Bar (Estilo Dashboard AegisAI) */}
      <div className="bg-slate-100/90 p-1.5 border border-slate-200/90 rounded-2xl flex flex-wrap items-center gap-1.5 shadow-2xs">
        <span className="text-xs font-bold text-slate-700 uppercase tracking-wider px-3 py-1 flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-[#1A73E8]" /> Vista:
        </span>

        <button
          onClick={() => setActiveTab('3D_SPACE')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all duration-200 flex items-center gap-2 cursor-pointer ${
            activeTab === '3D_SPACE'
              ? 'bg-white text-[#1A73E8] border border-slate-200/90 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 border border-transparent'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Espacio 3D (X/Y/Z)</span>
          <span className={`px-2 py-0.5 text-[10px] font-mono rounded-full ${activeTab === '3D_SPACE' ? 'bg-blue-50 text-[#1A73E8] border border-blue-200/80 font-bold' : 'bg-slate-200/80 text-slate-600'}`}>
            {prioritizationResult.projects.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('DELTA_2D')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all duration-200 flex items-center gap-2 cursor-pointer ${
            activeTab === 'DELTA_2D'
              ? 'bg-white text-[#1A73E8] border border-slate-200/90 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 border border-transparent'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Matriz 2D Delta</span>
          <span className={`px-2 py-0.5 text-[10px] font-mono rounded-full ${activeTab === 'DELTA_2D' ? 'bg-blue-50 text-[#1A73E8] border border-blue-200/80 font-bold' : 'bg-slate-200/80 text-slate-600'}`}>
            4 Cuadrantes
          </span>
        </button>

        <button
          onClick={() => setActiveTab('TABLE')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all duration-200 flex items-center gap-2 cursor-pointer ${
            activeTab === 'TABLE'
              ? 'bg-white text-[#1A73E8] border border-slate-200/90 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 border border-transparent'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>Tabla Comparativa & Desplazamiento</span>
          <span className={`px-2 py-0.5 text-[10px] font-mono rounded-full ${activeTab === 'TABLE' ? 'bg-blue-50 text-[#1A73E8] border border-blue-200/80 font-bold' : 'bg-slate-200/80 text-slate-600'}`}>
            {prioritizationResult.projects.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('ROADMAP')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all duration-200 flex items-center gap-2 cursor-pointer ${
            activeTab === 'ROADMAP'
              ? 'bg-white text-[#1A73E8] border border-slate-200/90 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 border border-transparent'
          }`}
        >
          <CheckCircle className="w-3.5 h-3.5" />
          <span>Roadmap de Olas</span>
          <span className={`px-2 py-0.5 text-[10px] font-mono rounded-full ${activeTab === 'ROADMAP' ? 'bg-blue-50 text-[#1A73E8] border border-blue-200/80 font-bold' : 'bg-slate-200/80 text-slate-600'}`}>
            Ola 1: {prioritizationResult.summary.wave1Count}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('CALIBRATION')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all duration-200 flex items-center gap-2 cursor-pointer ${
            activeTab === 'CALIBRATION'
              ? 'bg-white text-[#1A73E8] border border-slate-200/90 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 border border-transparent'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Calibración & Perspectivas</span>
        </button>

        <button
          onClick={() => setActiveTab('ALL')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all duration-200 flex items-center gap-2 ml-auto cursor-pointer ${
            activeTab === 'ALL'
              ? 'bg-white text-[#1A73E8] border border-slate-200/90 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 border border-transparent'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Vista Completa (Todas)</span>
        </button>
      </div>

      {/* VIEW: 3D SPACE */}
      {(activeTab === '3D_SPACE' || activeTab === 'ALL') && (
        <div className="space-y-4">
          {/* Quick Perspective bar above 3D Plot */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 border border-slate-200/90 rounded-2xl shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#1A73E8]" /> Perspectiva:
              </span>
              <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                {currentPerspective.name.split('(')[0]}
              </span>
              <span className="text-[11px] text-slate-500 hidden sm:inline">
                (Estrictez: <strong>{currentPerspective.regulatoryStrictness}</strong>)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {Object.values(ANALYTICAL_PERSPECTIVES).map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleToggleReview(p.id, p.name, p.id)}
                  className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all cursor-pointer ${
                    selectedPerspectiveIds.includes(p.id)
                      ? 'bg-[#1A73E8] text-white font-bold shadow-2xs'
                      : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
                  }`}
                  title={`Alternar ${p.name}`}
                >
                  {p.name.split('(')[0].trim()}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive 3D Scatter Space */}
          <Card className="border-slate-200/90 shadow-xs rounded-2xl bg-white overflow-hidden">
            <CardHeader className="p-4 md:p-5 border-b border-slate-100 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#1A73E8]" />
                  Espacio Tridimensional de Priorización (Ejes X / Y / Z)
                </CardTitle>
                <span className="text-xs text-slate-500 hidden sm:inline">
                  • Haz clic y arrastra para rotar en 360°, rueda del ratón para zoom, o selecciona un nodo para inspeccionar
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-2 md:p-4 bg-slate-50/50">
              <Prioritization3DPlot
                projects={prioritizationResult.projects}
                selectedProjectId={inspectedProject?.id}
                onSelectProject={(proj) => setInspectedProject(proj)}
                height={520}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {/* VIEW: DELTA 2D MATRIX */}
      {(activeTab === 'DELTA_2D' || activeTab === 'ALL') && (
        <Delta2DMatrix
          projects={prioritizationResult.projects}
          selectedProjectId={inspectedProject?.id}
          onSelectProject={(proj) => setInspectedProject(proj)}
        />
      )}

      {/* VIEW: CALIBRATION & PERSPECTIVES */}
      {(activeTab === 'CALIBRATION' || activeTab === 'ALL') && (
        <div className="space-y-6">
          {/* Analytical Perspective Selector Cards */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#1A73E8]" />
                Perspectiva Analítica de Evaluación (Lente de Priorización)
              </label>
              <span className="text-xs text-slate-500">
                Estrictez Regulatoria: <strong className="text-blue-700 font-semibold">{currentPerspective.regulatoryStrictness}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {Object.values(ANALYTICAL_PERSPECTIVES).map((p) => {
                const isSelected = selectedPerspectiveIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => handleToggleReview(p.id, p.name, p.id)}
                    className={`text-left p-4 rounded-2xl border transition-all relative flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/50 border-[#1A73E8] ring-2 ring-blue-500/20 shadow-xs'
                        : 'bg-white border-slate-200/90 hover:bg-slate-50 hover:border-slate-300 shadow-2xs'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <span className="text-xs font-bold text-slate-900 line-clamp-1">{p.name.split('(')[0]}</span>
                        {isSelected && <span className="w-2 h-2 rounded-full bg-[#1A73E8]" />}
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                        {p.shortDescription}
                      </p>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Normativa: <strong className="text-slate-700">{p.defaultWeights.regulatoryViability}%</strong></span>
                      <span className="text-[#1A73E8] font-mono font-semibold">{p.regulatoryStrictness}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sensitivity Sliders & Calibration Bar */}
          <Card className="border-slate-200/90 shadow-xs rounded-2xl bg-white">
            <CardContent className="p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-[#1A73E8]" />
                    Sliders de Sensibilidad Dinámica (Pesos del Score 3D)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ajusta los pesos para recalcular en tiempo real el Aegis Balanced Score, el desplazamiento de posiciones y el modelo 3D.
                  </p>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-500 mr-1 font-medium">Calibración rápida:</span>
                  <button
                    onClick={() => applyPresetWeights('delta_classic')}
                    title="Muestra el sesgo de talleres Delta tradicionales donde no se evalúa el esfuerzo regulatorio"
                    className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-[11px] text-amber-800 border border-amber-200 font-semibold cursor-pointer transition-colors"
                  >
                    Delta Tradicional (0% Normativa)
                  </button>
                  <button
                    onClick={() => applyPresetWeights('balanced')}
                    className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-[11px] text-slate-700 border border-slate-200 font-medium cursor-pointer transition-colors"
                  >
                    Equilibrado (40/30/30)
                  </button>
                  <button
                    onClick={() => applyPresetWeights('ciso')}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-[11px] text-rose-800 border border-rose-200 font-semibold cursor-pointer transition-colors"
                  >
                    CISO Estricto (50% Normativa)
                  </button>
                  <button
                    onClick={() => applyPresetWeights('speed')}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[11px] text-emerald-800 border border-emerald-200 font-semibold cursor-pointer transition-colors"
                  >
                    Time-to-Market (55/30/15)
                  </button>
                </div>
              </div>

              {/* 3 Range Sliders */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Slider 1: Business Impact */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                      Criterio 1: Impacto de Negocio (X)
                    </span>
                    <span className="font-mono font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                      {prioritizationResult.weights.businessImpact}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="70"
                    value={weights.businessImpact}
                    onChange={(e) =>
                      setWeights({ ...weights, businessImpact: Number(e.target.value) })
                    }
                    className="w-full accent-orange-500 bg-slate-100 rounded-lg h-2 cursor-pointer"
                  />
                  <p className="text-[10px] text-slate-500">
                    Valor estratégico, ingresos potenciales o reducción de OPEX declarados en el taller.
                  </p>
                </div>

                {/* Slider 2: Technical Feasibility */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      Criterio 2: Factibilidad Técnica (Y)
                    </span>
                    <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {prioritizationResult.weights.technicalFeasibility}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="70"
                    value={weights.technicalFeasibility}
                    onChange={(e) =>
                      setWeights({ ...weights, technicalFeasibility: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-500 bg-slate-100 rounded-lg h-2 cursor-pointer"
                  />
                  <p className="text-[10px] text-slate-500">
                    Disponibilidad de datos, APIs preexistentes, madurez de conectores y esfuerzo de ingeniería.
                  </p>
                </div>

                {/* Slider 3: Regulatory Viability */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#1A73E8]" />
                      Criterio 3: Viabilidad Normativa (Z)
                    </span>
                    <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {prioritizationResult.weights.regulatoryViability}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="70"
                    value={weights.regulatoryViability}
                    onChange={(e) =>
                      setWeights({ ...weights, regulatoryViability: Number(e.target.value) })
                    }
                    className="w-full accent-[#1A73E8] bg-slate-100 rounded-lg h-2 cursor-pointer"
                  />
                  <p className="text-[10px] text-slate-500">
                    Facilidad de cumplimiento ISO 42001, OWASP AI-SVS, ausencia de PII crítica y no-bloqueo legal.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* VIEW: TABLE */}
      {(activeTab === 'TABLE' || activeTab === 'ALL') && (
      <Card className="border-slate-200/90 shadow-xs rounded-2xl bg-white overflow-hidden">
        <div className="p-4 md:p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Award className="w-5 h-5 text-[#1A73E8]" />
              Tabla Comparativa de Priorización: Delta vs AegisAI
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Visualiza cómo la variable normativa y de ciberseguridad desplaza proyectos que el cliente consideraba sencillos o prioritarios.
            </p>
          </div>

          {/* Table Filters & Search */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Wave Filter Pills */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80 text-xs">
              <button
                onClick={() => setWaveFilter('ALL')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  waveFilter === 'ALL'
                    ? 'bg-white text-slate-900 font-bold shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Todos ({prioritizationResult.projects.length})
              </button>
              <button
                onClick={() => setWaveFilter('OLA1')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  waveFilter === 'OLA1'
                    ? 'bg-emerald-600 text-white font-bold shadow-2xs'
                    : 'text-slate-600 hover:text-emerald-700'
                }`}
              >
                Ola 1
              </button>
              <button
                onClick={() => setWaveFilter('OLA2')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  waveFilter === 'OLA2'
                    ? 'bg-amber-500 text-white font-bold shadow-2xs'
                    : 'text-slate-600 hover:text-amber-800'
                }`}
              >
                Ola 2
              </button>
              <button
                onClick={() => setWaveFilter('OLA3')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  waveFilter === 'OLA3'
                    ? 'bg-rose-600 text-white font-bold shadow-2xs'
                    : 'text-slate-600 hover:text-rose-700'
                }`}
              >
                Ola 3
              </button>
            </div>

            {/* Search Input */}
            <input
              type="text"
              placeholder="Buscar proyecto..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#1A73E8] focus:bg-white w-48 transition-all"
            />
          </div>
        </div>

        {/* Table Body */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-3 text-center font-bold">Rank Aegis</th>
                <th className="py-3 px-3 text-center font-bold">Desplazamiento</th>
                <th className="py-3 px-3 text-center font-bold">Rank Delta</th>
                <th className="py-3 px-4 font-bold">Proyecto & Unidad de Negocio</th>
                <th className="py-3 px-3 text-center font-bold">X: Negocio</th>
                <th className="py-3 px-3 text-center font-bold">Y: Técnica</th>
                <th className="py-3 px-3 text-center font-bold">Z: Normativa</th>
                <th className="py-3 px-3 text-center font-bold text-blue-700">Score 3D</th>
                <th className="py-3 px-3 text-center font-bold">Riesgo</th>
                <th className="py-3 px-3 text-center font-bold">Ola Asignada</th>
                <th className="py-3 px-4 text-right font-bold">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredProjects.map((proj) => {
                const isSelected = inspectedProject?.id === proj.id;
                return (
                  <tr
                    key={proj.id}
                    onClick={() => setInspectedProject(proj)}
                    className={`transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/70 border-l-4 border-l-[#1A73E8]'
                        : 'hover:bg-slate-50/80'
                    }`}
                  >
                    {/* Rank Aegis */}
                    <td className="py-3.5 px-3 text-center font-mono font-extrabold text-sm text-[#1A73E8]">
                      #{proj.aegisFinalRank}
                    </td>

                    {/* Desplazamiento */}
                    <td className="py-3.5 px-3 text-center">
                      {proj.rankShift > 0 && (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <ArrowUpRight className="w-3 h-3" />+{proj.rankShift}
                        </span>
                      )}
                      {proj.rankShift < 0 && (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          <ArrowDownRight className="w-3 h-3" />
                          {proj.rankShift}
                        </span>
                      )}
                      {proj.rankShift === 0 && (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-500">
                          <Minus className="w-3 h-3" /> 0
                        </span>
                      )}
                    </td>

                    {/* Rank Delta Original */}
                    <td className="py-3.5 px-3 text-center font-mono text-slate-400">
                      #{proj.deltaOriginalRank}
                    </td>

                    {/* Project Name, Unit & Mitigating Cloud Products */}
                    <td className="py-3.5 px-4 max-w-sm">
                      <div className="font-bold text-slate-900 text-sm line-clamp-1">{proj.name}</div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500 flex-wrap">
                        <span className="font-mono text-[#1A73E8] font-semibold">{proj.id}</span>
                        <span>•</span>
                        <span>{proj.direction ? `${proj.direction} (${proj.area || proj.businessUnit})` : proj.businessUnit}</span>
                        {proj.quadrant && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {proj.quadrant}
                          </span>
                        )}
                        {proj.userImpact !== undefined && proj.userEffort !== undefined && (
                          <span className="text-[10px] text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded font-mono">
                            I:{proj.userImpact} E:{proj.userEffort}
                          </span>
                        )}
                      </div>
                      {proj.googleCloudProducts && proj.googleCloudProducts.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {proj.googleCloudProducts.slice(0, 2).map((gcp, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-[#1A73E8] border border-blue-100"
                            >
                              <Cloud className="w-2.5 h-2.5" />
                              {gcp}
                            </span>
                          ))}
                          {proj.googleCloudProducts.length > 2 && (
                            <span className="text-[10px] text-slate-400 self-center">
                              +{proj.googleCloudProducts.length - 2}
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    {/* X: Business Impact */}
                    <td className="py-3.5 px-3 text-center font-mono text-orange-600 font-semibold">
                      {proj.businessImpact}%
                    </td>

                    {/* Y: Technical Feasibility */}
                    <td className="py-3.5 px-3 text-center font-mono text-emerald-600 font-semibold">
                      {proj.technicalFeasibility}%
                    </td>

                    {/* Z: Regulatory Viability */}
                    <td className="py-3.5 px-3 text-center font-mono text-blue-600 font-semibold">
                      {proj.regulatoryViability}%
                    </td>

                    {/* Final Aegis Score */}
                    <td className="py-3.5 px-3 text-center font-mono font-extrabold text-slate-900 text-sm">
                      {proj.aegisFinalScore}
                    </td>

                    {/* Risk Tier Badge */}
                    <td className="py-3.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          proj.riskTier === 'CRÍTICO'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : proj.riskTier === 'ALTO'
                            ? 'bg-orange-50 text-orange-700 border border-orange-200'
                            : proj.riskTier === 'MEDIO'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {proj.riskTier}
                      </span>
                    </td>

                    {/* Implementation Wave Badge */}
                    <td className="py-3.5 px-3 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          proj.implementationWave.includes('Ola 1')
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : proj.implementationWave.includes('Ola 2')
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            proj.implementationWave.includes('Ola 1')
                              ? 'bg-emerald-500'
                              : proj.implementationWave.includes('Ola 2')
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                        />
                        {proj.implementationWave.split(':')[0]}
                      </span>
                    </td>

                    {/* Actions: Ver Puntos a Cuidar */}
                    <td className="py-3.5 px-4 text-right">
                      <Button
                        variant="secondary"
                        onClick={(e) => {
                          e.stopPropagation();
                          setInspectedProject(proj);
                        }}
                        className="cursor-pointer px-3 py-1 text-xs border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 hover:border-slate-300 rounded-lg shadow-2xs inline-flex items-center gap-1 font-semibold"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[#1A73E8]" />
                        Puntos a Cuidar
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      )}

      {/* VIEW: ROADMAP */}
      {(activeTab === 'ROADMAP' || activeTab === 'ALL') && (
        <PrioritizationRoadmapView
          projects={prioritizationResult.projects}
          onSelectProject={(proj) => setInspectedProject(proj)}
        />
      )}

      {/* 7. Detailed Drawer / Modal: "Puntos Súper Precisos de lo que Hay que Cuidar" */}
      {inspectedProject && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 md:p-8 animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 md:p-6 bg-slate-50/80 border-b border-slate-200 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-blue-50 text-[#1A73E8] border border-blue-200">
                    {inspectedProject.id}
                  </span>
                  <span
                    className={`text-xs font-bold px-3 py-0.5 rounded-full ${
                      inspectedProject.implementationWave.includes('Ola 1')
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : inspectedProject.implementationWave.includes('Ola 2')
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}
                  >
                    {inspectedProject.implementationWave}
                  </span>
                  <span className="text-xs text-slate-500">
                    Semanas Estimadas de Compliance: <strong className="text-slate-800">~{inspectedProject.estimatedWeeksToCompliance} semanas</strong>
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{inspectedProject.name}</h3>
                <p className="text-xs text-slate-600">{inspectedProject.description}</p>
              </div>

              <button
                onClick={() => setInspectedProject(null)}
                className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 md:p-6 overflow-y-auto space-y-6">
              {/* Rationale & Diagnosis Box */}
              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200/80 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A73E8] flex items-center gap-2">
                  <Info className="w-4 h-4" />
                  Diagnóstico y Dictamen del Motor AegisAI
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed">{inspectedProject.rationale}</p>
                <div className="flex flex-wrap items-center gap-3 pt-2 text-[11px] text-slate-600 border-t border-blue-100">
                  <span>
                    Posición Original Delta: <strong className="text-slate-800">#{inspectedProject.deltaOriginalRank}</strong>
                  </span>
                  <span>➔</span>
                  <span>
                    Nueva Posición Aegis: <strong className="text-blue-700 font-bold">#{inspectedProject.aegisFinalRank}</strong>
                  </span>
                  <span>
                    (Desplazamiento: <strong className={inspectedProject.rankShift > 0 ? 'text-emerald-700' : inspectedProject.rankShift < 0 ? 'text-rose-700' : 'text-slate-600'}>
                      {inspectedProject.rankShift >= 0 ? `+${inspectedProject.rankShift}` : inspectedProject.rankShift}
                    </strong>)
                  </span>
                </div>
              </div>

              {/* Contexto del Taller / Justificación del Negocio */}
              {(inspectedProject.justification || inspectedProject.userImpact !== undefined || inspectedProject.direction || inspectedProject.quadrant) && (
                <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-950 flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                      Evaluación Original del Taller de Negocio
                    </h4>
                    {inspectedProject.quadrant && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                        Cuadrante: {inspectedProject.quadrant}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    {inspectedProject.direction && (
                      <div className="p-2.5 bg-white rounded-xl border border-indigo-100">
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Dirección</span>
                        <span className="font-semibold text-slate-800 truncate block">{inspectedProject.direction}</span>
                      </div>
                    )}
                    {inspectedProject.area && (
                      <div className="p-2.5 bg-white rounded-xl border border-indigo-100">
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Área</span>
                        <span className="font-semibold text-slate-800 truncate block">{inspectedProject.area}</span>
                      </div>
                    )}
                    {inspectedProject.userImpact !== undefined && (
                      <div className="p-2.5 bg-white rounded-xl border border-indigo-100">
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Impacto Usuario</span>
                        <span className="font-extrabold text-orange-600 text-sm">{inspectedProject.userImpact}/10</span>
                        <span className="text-[10px] text-slate-400 ml-1">({inspectedProject.businessImpact}%)</span>
                      </div>
                    )}
                    {inspectedProject.userEffort !== undefined && (
                      <div className="p-2.5 bg-white rounded-xl border border-indigo-100">
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Esfuerzo Usuario</span>
                        <span className="font-extrabold text-emerald-600 text-sm">{inspectedProject.userEffort}/10</span>
                        <span className="text-[10px] text-slate-400 ml-1">(Fact: {inspectedProject.technicalFeasibility}%)</span>
                      </div>
                    )}
                  </div>

                  {inspectedProject.owner && (
                    <div className="text-[11px] text-slate-600 flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-slate-700">Líder / Responsable:</span>
                      <span className="font-mono text-slate-800">{inspectedProject.owner}</span>
                      {inspectedProject.userScoreFormula !== undefined && (
                        <>
                          <span className="text-slate-300">•</span>
                          <span className="text-slate-500">Puntaje Taller: <strong className="text-slate-700">{inspectedProject.userScoreFormula}</strong></span>
                        </>
                      )}
                    </div>
                  )}

                  {inspectedProject.justification && (
                    <div className="pt-2 border-t border-indigo-100/80 text-xs">
                      <span className="font-semibold text-indigo-950 block mb-1">Justificación del Caso de Uso:</span>
                      <p className="text-slate-700 bg-white p-3 rounded-xl border border-indigo-100 leading-relaxed italic text-[12px]">
                        "{inspectedProject.justification}"
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* 3D Score Coordinates Breakdown */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">Eje X: Negocio</span>
                  <span className="text-xl font-extrabold text-orange-600 font-mono">
                    {inspectedProject.businessImpact}%
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">Eje Y: Factibilidad</span>
                  <span className="text-xl font-extrabold text-emerald-600 font-mono">
                    {inspectedProject.technicalFeasibility}%
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">Eje Z: Normativa</span>
                  <span className="text-xl font-extrabold text-blue-600 font-mono">
                    {inspectedProject.regulatoryViability}%
                  </span>
                </div>
              </div>

              {/* 🚨 Puntos Críticos Normativos (Generalidades de Riesgo - User Requirement 2) */}
              {inspectedProject.criticalPoints && inspectedProject.criticalPoints.length > 0 && (
                <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-200/80 space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-rose-800 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    Puntos Críticos Normativos (Generalidades de Riesgo)
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    Enfoque en los factores de mayor exposición y bloqueos normativos potenciales (sin desglose innecesario punto por punto).
                  </p>
                  <div className="space-y-1.5 pt-1">
                    {inspectedProject.criticalPoints.map((cp, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-rose-900 bg-white/90 p-2.5 rounded-xl border border-rose-100 shadow-2xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                        <span className="leading-relaxed">{cp}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 📋 Actividades a Realizarse (Remediación - User Requirement 3) */}
              {inspectedProject.remediationActivities && inspectedProject.remediationActivities.length > 0 && (
                <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-amber-600" />
                    Actividades a Realizarse para Subsanar Deficiencias
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    Plan de trabajo prescriptivo para mitigar riesgos antes del despliegue productivo.
                  </p>
                  <div className="space-y-1.5 pt-1">
                    {inspectedProject.remediationActivities.map((act, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-slate-800 bg-white/90 p-2.5 rounded-xl border border-amber-100 shadow-2xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                        <span className="leading-relaxed">{act}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ☁️ Productos Google Cloud Mitigadores (User Requirement 3) */}
              {inspectedProject.googleCloudProducts && inspectedProject.googleCloudProducts.length > 0 && (
                <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-800 flex items-center gap-2">
                    <Cloud className="w-4 h-4 text-[#1A73E8]" />
                    Productos Google Cloud Mitigadores (Defensa Tecnológica)
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    Servicios nativos de Google Cloud recomendados para subsanar los puntos críticos y acelerar el cumplimiento.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {inspectedProject.googleCloudProducts.map((prod, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-blue-200 text-xs font-bold text-blue-900 shadow-2xs"
                      >
                        <Cloud className="w-3.5 h-3.5 text-[#1A73E8]" />
                        {prod}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Prescriptive Guardrails Checklist (Puntos Súper Precisos a Cuidar) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Puntos Súper Precisos de lo que Hay que Cuidar (Checklist Técnico)
                  </h4>
                  <span className="text-xs text-slate-500">
                    {inspectedProject.guardrailsChecklist.length} controles aplicables
                  </span>
                </div>

                <div className="space-y-2.5">
                  {inspectedProject.guardrailsChecklist.map((g) => (
                    <div
                      key={g.id}
                      className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200 space-y-1.5 hover:border-slate-300 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[9px] font-bold px-2 py-0.5 rounded ${
                              g.priority === 'CRÍTICO'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : g.priority === 'ALTO'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {g.priority}
                          </span>
                          <span className="text-xs font-bold text-slate-900">{g.title}</span>
                        </div>
                        <span className="text-[10px] font-mono font-semibold text-blue-700">{g.frameworkClause}</span>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">{g.detail}</p>

                      <div className="flex items-center gap-1.5 pt-1 text-[11px] text-slate-700 font-mono">
                        <Cloud className="w-3.5 h-3.5 text-[#1A73E8]" />
                        <span>Control Prescriptivo GCP: <strong className="text-blue-700">{g.gcpControl}</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Applicable Frameworks List */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
                  Marcos y Estándares Activados para este Caso
                </span>
                <div className="flex flex-wrap gap-2">
                  {inspectedProject.frameworksTriggered.map((f, idx) => (
                    <span
                      key={idx}
                      className="text-xs px-2.5 py-1 rounded-lg bg-white text-slate-700 border border-slate-200 font-medium shadow-2xs"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50/80 border-t border-slate-200 flex items-center justify-between">
              {onAuditProject ? (
                <Button
                  variant="primary"
                  onClick={() => {
                    const proj = inspectedProject;
                    setInspectedProject(null);
                    onAuditProject(proj);
                  }}
                  className="cursor-pointer bg-[#1A73E8] hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 shadow-xs transition-all"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Auditar esta iniciativa en AegisAI
                </Button>
              ) : (
                <div />
              )}
              <Button
                variant="secondary"
                onClick={() => setInspectedProject(null)}
                className="cursor-pointer px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold"
              >
                Cerrar Ficha
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Upload Modal (CSV, TSV, JSON or Free-Text LLM Conversion) */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl p-6 space-y-4 shadow-2xl max-h-[90vh] flex flex-col text-slate-800">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 border border-blue-100 text-[#1A73E8]">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    Importar Proyectos del Taller Delta
                  </h3>
                  <p className="text-xs text-slate-500">
                    Sube un archivo CSV/JSON o redacta texto libre para que la IA extraiga y calibre las iniciativas automáticamente.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsUploadModalOpen(false);
                  setParsedPreview(null);
                  setUploadError(null);
                  setUploadSuccessMessage(null);
                }}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="flex items-center gap-2 p-1 bg-slate-100 border border-slate-200/80 rounded-xl">
              <button
                onClick={() => setUploadMode('text')}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  uploadMode === 'text'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Sparkles className="w-4 h-4 text-[#1A73E8]" />
                Texto Libre con IA (Gemini 3.8 Flash)
              </button>
              <button
                onClick={() => setUploadMode('file')}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  uploadMode === 'file'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                Subir Archivo (Excel / CSV / TSV / JSON)
              </button>
            </div>

            {/* Modal Body (Scrollable) */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {uploadMode === 'text' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <span>Notas, minutas o descripción libre de iniciativas:</span>
                    </label>
                    <button
                      type="button"
                      onClick={loadSampleFreeText}
                      className="text-[11px] text-[#1A73E8] hover:text-blue-700 font-semibold underline decoration-blue-200 cursor-pointer"
                    >
                      Cargar ejemplo de taller
                    </button>
                  </div>

                  <textarea
                    rows={7}
                    value={uploadText}
                    onChange={(e) => {
                      setUploadText(e.target.value);
                      if (parsedPreview) setParsedPreview(null);
                    }}
                    placeholder={`Escribe o pega aquí las iniciativas en lenguaje natural. Ejemplo:\n\n1. Chatbot de Atención a Clientes con WhatsApp y RAG sobre manuales. Unidad: Servicio al Cliente. Alto impacto de negocio, factibilidad media por integración con CRM Salesforce. Complejidad regulatoria moderada (LFPDPPP).\n\n2. Asistente de Auditoría de Facturas y CFDI contra el SAT. Unidad: Finanzas. Impacto: 85, Factibilidad: 80, Complejidad: 35.\n\n3. Predicción de Churn y Abandono de Carrito con BigQuery ML. Unidad: E-Commerce...`}
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 font-mono focus:outline-none focus:border-[#1A73E8] focus:bg-white leading-relaxed"
                  />

                  <div className="flex items-center justify-between gap-3">
                    <Button
                      variant="primary"
                      type="button"
                      onClick={handleConvertWithAi}
                      disabled={isConvertingAi || !uploadText.trim()}
                      className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#1A73E8] hover:bg-blue-700 text-white text-xs font-bold shadow-xs disabled:opacity-50 transition-all cursor-pointer"
                    >
                      {isConvertingAi ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-white" />
                          <span>Estructurando y calibrando con Gemini 3.8 Flash...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>✨ Convertir y Calibrar con IA (Gemini)</span>
                        </>
                      )}
                    </Button>

                    <Button
                      variant="secondary"
                      type="button"
                      onClick={handleProcessUpload}
                      disabled={isConvertingAi || !uploadText.trim()}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                      title="Intentar parseo directo como CSV o JSON sin llamar a la IA"
                    >
                      Parsear Directo
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-6 border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-xl bg-slate-50/50 flex flex-col items-center justify-center text-center space-y-2 transition-colors">
                    <FolderOpen className="w-8 h-8 text-[#1A73E8]" />
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        Selecciona o arrastra tu archivo Excel (.xlsx, .xls), CSV, TSV o JSON
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Detecta automáticamente hojas Excel, comas (,), punto y coma (;), tabulaciones (\t) y columnas en español o inglés.
                      </p>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls,.json,.csv,.tsv,.txt,.md,text/csv,text/plain,application/json,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                      onChange={handleFileUpload}
                      className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#1A73E8] file:text-white hover:file:bg-blue-700 cursor-pointer pt-2"
                    />
                  </div>


                  {excelAvailableSheets.length > 1 && (
                    <div className="p-3 bg-blue-50/70 border border-blue-200/90 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-[#1A73E8]" />
                          Hojas detectadas en el libro Excel ({excelAvailableSheets.length}):
                        </span>
                        <span className="text-[11px] text-slate-600 font-medium">
                          Activa: <strong className="text-blue-700">{excelSelectedSheet}</strong>
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {excelAvailableSheets.map((sheetName) => (
                          <button
                            key={sheetName}
                            type="button"
                            onClick={() => handleSelectExcelSheet(sheetName)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                              excelSelectedSheet === sheetName
                                ? 'bg-[#1A73E8] text-white shadow-xs'
                                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            📄 {sheetName}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {uploadFileName && (
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                      <span className="text-slate-700 font-mono truncate max-w-md">
                        Archivo: <strong>{uploadFileName}</strong>
                      </span>
                      <Button
                        variant="secondary"
                        type="button"
                        onClick={() => handleConvertWithAi()}
                        disabled={isConvertingAi || !uploadText.trim()}
                        className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#1A73E8] text-xs font-semibold disabled:opacity-50"
                      >
                        {isConvertingAi ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1A73E8]" />
                            <span>Calibrando con IA...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>✨ Re-calibrar con IA</span>
                          </>
                        )}
                      </Button>
                    </div>
                  )}

                  {isConvertingAi && (
                    <div className="flex items-center gap-2.5 p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium animate-pulse">
                      <Loader2 className="w-4 h-4 animate-spin text-[#1A73E8] shrink-0" />
                      <span>✨ Calibrando viabilidad normativa y justificaciones con Gemini IA en automático...</span>
                    </div>
                  )}
                </div>
              )}

              {/* Status and Feedback Messages */}
              {uploadError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Error de importación:</span> {uploadError}
                  </div>
                </div>
              )}

              {uploadSuccessMessage && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{uploadSuccessMessage}</span>
                </div>
              )}

              {aiSummary && (
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-slate-800 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#1A73E8]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Diagnóstico Ejecutivo de Gemini:</span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">{aiSummary}</p>
                </div>
              )}

              {/* Interactive Parsed Projects Preview */}
              {parsedPreview && parsedPreview.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Vista Previa de Iniciativas
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold border border-blue-200">
                        {parsedPreview.length} Proyectos
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="text-[11px] text-slate-500">Título del Portafolio:</label>
                      <input
                        type="text"
                        value={previewDatasetName}
                        onChange={(e) => setPreviewDatasetName(e.target.value)}
                        placeholder="Nombre de la sesión o portafolio"
                        className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1A73E8] font-semibold"
                      />
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden max-h-52 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 sticky top-0 z-10 border-b border-slate-200">
                        <tr>
                          <th className="p-2 font-bold">ID</th>
                          <th className="p-2 font-bold">Iniciativa</th>
                          <th className="p-2 font-bold">Área / BU</th>
                          <th className="p-2 text-center font-bold">Impacto (X)</th>
                          <th className="p-2 text-center font-bold">Factibilidad (Y)</th>
                          <th className="p-2 text-center font-bold">Complejidad</th>
                          <th className="p-2 text-center font-bold">Viabilidad (Z)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {parsedPreview.map((p, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="p-2 font-mono font-bold text-[#1A73E8]">{p.id}</td>
                            <td className="p-2 font-medium text-slate-800">
                              <div>{p.name}</div>
                              {p.description && (
                                <div className="text-[10px] text-slate-500 truncate max-w-xs">
                                  {p.description}
                                </div>
                              )}
                            </td>
                            <td className="p-2 text-slate-600">{p.businessUnit}</td>
                            <td className="p-2 text-center font-mono font-bold text-orange-600">
                              {p.businessImpact}
                            </td>
                            <td className="p-2 text-center font-mono font-bold text-emerald-600">
                              {p.technicalFeasibility}
                            </td>
                            <td className="p-2 text-center font-mono font-bold text-amber-600">
                              {p.regulatoryComplexity}
                            </td>
                            <td className="p-2 text-center font-mono font-bold text-blue-600">
                              {p.regulatoryViability}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <Button
                variant="secondary"
                type="button"
                onClick={() => {
                  setIsUploadModalOpen(false);
                  setParsedPreview(null);
                  setUploadError(null);
                  setUploadSuccessMessage(null);
                }}
                className="cursor-pointer px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold"
              >
                Cancelar
              </Button>

              <div className="flex items-center gap-2">
                {parsedPreview && parsedPreview.length > 0 ? (
                  <Button
                    variant="primary"
                    type="button"
                    onClick={handleProcessUpload}
                    disabled={isConvertingAi}
                    className="cursor-pointer flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all disabled:opacity-75 disabled:cursor-wait"
                  >
                    {isConvertingAi ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>Calibrando con IA...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Aplicar al Taller Delta ({parsedPreview.length} proyectos)</span>
                      </>
                    )}
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    type="button"
                    onClick={handleProcessUpload}
                    disabled={!uploadText.trim() || isConvertingAi}
                    className="cursor-pointer flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1A73E8] text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-50 shadow-xs"
                  >
                    {isConvertingAi ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>Calibrando con IA...</span>
                      </>
                    ) : (
                      <span>Procesar y Evaluar</span>
                    )}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InitialPrioritizationView;
