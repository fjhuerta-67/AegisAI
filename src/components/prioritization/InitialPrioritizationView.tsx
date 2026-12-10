import React, { useState, useMemo, useRef } from 'react';
import {
  AnalyticalPerspectiveId,
  DeltaProject,
  RawDeltaProject,
  DeltaPrioritizationResult,
} from '../../types';
import {
  ANALYTICAL_PERSPECTIVES,
  SAMPLE_DELTA_RETAIL_PROJECTS,
  SAMPLE_DELTA_BANKING_PROJECTS,
  SAMPLE_DELTA_LOGISTICS_PROJECTS,
  calculateAegisPrioritization,
} from '../../lib/deltaPrioritizerEngine';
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

export const InitialPrioritizationView: React.FC<InitialPrioritizationViewProps> = ({
  onAuditProject,
}) => {
  const { t } = useLanguage();

  // Active Tab View (Pills Metálicas Modernas)
  const [activeTab, setActiveTab] = useState<PrioritizationTabType>('3D_SPACE');

  // Current Perspective
  const [selectedPerspectiveId, setSelectedPerspectiveId] =
    useState<AnalyticalPerspectiveId>('delta_standard');

  // Active raw projects list (defaults to Retail)
  const [activeProjectsList, setActiveProjectsList] = useState<RawDeltaProject[]>(SAMPLE_DELTA_RETAIL_PROJECTS);
  const [activeDatasetName, setActiveDatasetName] = useState('Retail & Omnicanal');

  // Sensitivity Sliders State (defaults match perspective)
  const [weights, setWeights] = useState({
    businessImpact: ANALYTICAL_PERSPECTIVES.delta_standard.defaultWeights.businessImpact,
    technicalFeasibility: ANALYTICAL_PERSPECTIVES.delta_standard.defaultWeights.technicalFeasibility,
    regulatoryViability: ANALYTICAL_PERSPECTIVES.delta_standard.defaultWeights.regulatoryViability,
  });

  // Selected project for detail inspection drawer
  const [inspectedProject, setInspectedProject] = useState<DeltaProject | null>(null);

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

  // Recalculate prioritization whenever projects, perspective, or weights change
  const prioritizationResult: DeltaPrioritizationResult = useMemo(() => {
    return calculateAegisPrioritization(activeProjectsList, selectedPerspectiveId, weights);
  }, [activeProjectsList, selectedPerspectiveId, weights]);

  // Handle changing perspective and setting default weights
  const handlePerspectiveChange = (id: AnalyticalPerspectiveId) => {
    setSelectedPerspectiveId(id);
    const pConfig = ANALYTICAL_PERSPECTIVES[id];
    setWeights(pConfig.defaultWeights);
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

  // Preloaded dataset loaders
  const loadDataset = (name: string, dataset: typeof SAMPLE_DELTA_RETAIL_PROJECTS) => {
    setActiveDatasetName(name);
    setActiveProjectsList(dataset);
    setInspectedProject(null);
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
    setUploadSuccessMessage(null);
    setParsedPreview(null);
    setPreviewDatasetName('Taller Delta Banca & Retail');
  };

  // Convert free-text or messy file using LLM
  const handleConvertWithAi = async () => {
    const textToProcess = uploadText.trim();
    if (!textToProcess || textToProcess.length < 10) {
      setUploadError('Por favor ingresa o sube texto con la descripción de al menos un proyecto o taller.');
      return;
    }

    try {
      setIsConvertingAi(true);
      setUploadError(null);
      setUploadSuccessMessage(null);

      const response = await fetch('/api/prioritization/convert-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToProcess,
          perspective: selectedPerspectiveId,
          datasetName: previewDatasetName || uploadFileName.replace(/\.[^/.]+$/, '') || 'Iniciativas IA Delta'
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Error al estructurar iniciativas con IA.');
      }

      setParsedPreview(data.projects);
      setPreviewDatasetName(data.datasetName || 'Taller Delta IA');
      setAiSummary(data.summary || null);
      setUploadSuccessMessage(`✨ Gemini estructuró y calibró ${data.projects.length} iniciativas con éxito.`);
    } catch (err: any) {
      console.error('Error converting with AI:', err);
      setUploadError(err.message || 'Error al comunicarse con el servicio de IA.');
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
      if (excelResult.success && excelResult.projects.length > 0) {
        setParsedPreview(excelResult.projects);
        setUploadSuccessMessage(
          `✅ Se cargaron ${excelResult.projects.length} iniciativas de la hoja "${sheetName}".`
        );
      } else {
        setUploadError(
          `La hoja "${sheetName}" no tiene columnas tabulares estándar. Haz clic en "✨ Convertir con IA" para interpretarla.`
        );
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

          if (excelResult.success && excelResult.projects.length > 0) {
            setParsedPreview(excelResult.projects);
            setUploadSuccessMessage(
              `✅ Se detectaron ${excelResult.projects.length} iniciativas en la hoja "${excelResult.selectedSheet}" del archivo Excel.`
            );
            const previewText = excelResult.projects
              .map(
                (p, idx) =>
                  `${idx + 1}. ${p.name} (Unidad: ${p.businessUnit}): ${p.description}. Impacto: ${p.businessImpact}, Factibilidad: ${p.technicalFeasibility}, Viabilidad Normativa: ${p.regulatoryViability}.`
              )
              .join('\n\n');
            setUploadText(previewText);
          } else {
            // Excel parsed but couldn't map canonical columns: convert sheet to raw CSV text for Gemini
            try {
              const workbook = XLSX.read(buffer, { type: 'array' });
              const sheetName = excelResult.selectedSheet || workbook.SheetNames[0];
              const worksheet = workbook.Sheets[sheetName];
              const rawCsv = worksheet ? XLSX.utils.sheet_to_csv(worksheet) : '';
              setUploadText(rawCsv);
            } catch {}

            setUploadError(
              excelResult.error
                ? `${excelResult.error} — Haz clic en "✨ Convertir con IA" para que Gemini estructure automáticamente los proyectos de este archivo Excel.`
                : 'El archivo Excel no contiene columnas estándar. Haz clic en "✨ Convertir con IA" para que Gemini lo interprete.'
            );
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
              dataTypes: Array.isArray(item.dataTypes) ? item.dataTypes : ['Datos Internos'],
              deploymentTarget: item.deploymentTarget || 'Cloud Run',
              businessImpact: Number(item.businessImpact) || 50,
              technicalFeasibility: Number(item.technicalFeasibility) || 50,
              regulatoryComplexity: Number(item.regulatoryComplexity) || 35,
              regulatoryViability: Number(item.regulatoryViability) || 65,
            }));
            setParsedPreview(valid);
            setUploadSuccessMessage(`✅ Se detectaron ${valid.length} proyectos en el archivo JSON.`);
          } else {
            setUploadError('El archivo JSON no contiene un arreglo de proyectos válido.');
          }
        } catch (jsonErr: any) {
          setUploadError(`Error de sintaxis JSON: ${jsonErr.message}. Puedes usar "✨ Convertir con IA" para interpretarlo.`);
        }
        return;
      }

      // If CSV, TSV or TXT file
      if (lowerName.endsWith('.csv') || lowerName.endsWith('.tsv') || lowerName.endsWith('.txt') || lowerName.endsWith('.md')) {
        const csvResult = parseDeltaCsv(content);
        if (csvResult.success && csvResult.projects.length > 0) {
          setParsedPreview(csvResult.projects);
          setUploadSuccessMessage(`✅ Se detectaron ${csvResult.projects.length} proyectos en CSV (delimitador: "${csvResult.detectedDelimiter === '\t' ? 'TAB' : csvResult.detectedDelimiter}").`);
        } else {
          // If CSV parse failed or unstructured text, invite user to use AI
          setUploadError(
            csvResult.error
              ? `${csvResult.error} — Haz clic en "✨ Convertir con IA" para que Gemini extraiga automáticamente los proyectos.`
              : 'El archivo no tiene un formato tabular estricto. Haz clic en "✨ Convertir con IA" para procesarlo con el LLM.'
          );
        }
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

  const currentPerspective = ANALYTICAL_PERSPECTIVES[selectedPerspectiveId];

  return (
    <div className="p-6 md:p-8 flex-1 overflow-y-auto bg-white font-sans max-w-7xl mx-auto w-full space-y-6">
      {/* 1. Official DivisionHeader */}
      <DivisionHeader
        title={t('Priorización Inicial')}
        subtitle="Evaluación multidimensional pre-auditoría: cruce de impacto de negocio, factibilidad técnica y viabilidad normativa (ISO/IEC 42001 & OWASP AI-SVS)."
        badge={
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-[#1A73E8] border border-blue-200 shadow-2xs">
            <Cloud size={12} className="text-[#1A73E8]" /> Google Cloud Delta 3D
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* Dataset Loader Dropdown */}
            <div className="relative group">
              <Button
                variant="secondary"
                className="cursor-pointer font-bold px-3 py-2 text-xs border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 transition-all rounded-xl shadow-2xs flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5 text-[#1A73E8]" />
                <span>Taller: <strong>{activeDatasetName}</strong></span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 rotate-90" />
              </Button>
              <div className="absolute right-0 mt-1.5 w-64 rounded-2xl bg-white border border-slate-200 shadow-xl py-2 z-40 hidden group-hover:block animate-in fade-in slide-in-from-top-1">
                <div className="px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                  Cargar Taller Delta Demo
                </div>
                <button
                  onClick={() => loadDataset('Retail & Omnicanal', SAMPLE_DELTA_RETAIL_PROJECTS)}
                  className="w-full text-left px-3.5 py-2.5 text-xs text-slate-700 hover:bg-blue-50/60 hover:text-[#1A73E8] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="font-medium">🛒 Retail & Omnicanal</span>
                  <span className="text-[10px] text-slate-400">8 casos</span>
                </button>
                <button
                  onClick={() => loadDataset('Banca & Finanzas CNBV', SAMPLE_DELTA_BANKING_PROJECTS)}
                  className="w-full text-left px-3.5 py-2.5 text-xs text-slate-700 hover:bg-blue-50/60 hover:text-[#1A73E8] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="font-medium">🏦 Banca & Finanzas (CNBV)</span>
                  <span className="text-[10px] text-slate-400">8 casos</span>
                </button>
                <button
                  onClick={() => loadDataset('Cadena de Suministro', SAMPLE_DELTA_LOGISTICS_PROJECTS)}
                  className="w-full text-left px-3.5 py-2.5 text-xs text-slate-700 hover:bg-blue-50/60 hover:text-[#1A73E8] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="font-medium">🚚 Cadena de Suministro</span>
                  <span className="text-[10px] text-slate-400">8 casos</span>
                </button>
              </div>
            </div>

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
                  onClick={() => handlePerspectiveChange(p.id)}
                  className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all cursor-pointer ${
                    selectedPerspectiveId === p.id
                      ? 'bg-[#1A73E8] text-white font-bold shadow-2xs'
                      : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
                  }`}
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
                const isSelected = selectedPerspectiveId === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => handlePerspectiveChange(p.id)}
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

                    {/* Project Name & Unit */}
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-bold text-slate-900 text-sm line-clamp-1">{proj.name}</div>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                        <span className="font-mono text-[#1A73E8] font-semibold">{proj.id}</span>
                        <span>•</span>
                        <span>{proj.businessUnit}</span>
                      </div>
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
                        onClick={handleConvertWithAi}
                        disabled={isConvertingAi || !uploadText.trim()}
                        className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#1A73E8] text-xs font-semibold"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {isConvertingAi ? 'Analizando...' : '✨ Re-calibrar con IA'}
                      </Button>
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
                    className="cursor-pointer flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all"
                  >
                    <Check className="w-4 h-4" />
                    <span>Aplicar al Taller Delta ({parsedPreview.length} proyectos)</span>
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    type="button"
                    onClick={handleProcessUpload}
                    disabled={!uploadText.trim()}
                    className="cursor-pointer px-4 py-2 rounded-xl bg-[#1A73E8] text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-50 shadow-xs"
                  >
                    Procesar y Evaluar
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
