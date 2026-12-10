import React, { useState, useMemo, useRef } from 'react';
import {
  AnalyticalPerspectiveId,
  DeltaProject,
  DeltaPrioritizationResult,
  RiskTier,
  ImplementationWave,
} from '../../types';
import {
  ANALYTICAL_PERSPECTIVES,
  SAMPLE_DELTA_RETAIL_PROJECTS,
  SAMPLE_DELTA_BANKING_PROJECTS,
  SAMPLE_DELTA_LOGISTICS_PROJECTS,
  calculateAegisPrioritization,
} from '../../lib/deltaPrioritizerEngine';
import { Prioritization3DPlot } from './Prioritization3DPlot';
import { exportPrioritizationPDF, exportPrioritizationCSV } from '../../lib/prioritizationPdfExport';
import {
  Sliders,
  Layers,
  ShieldCheck,
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  Upload,
  CheckCircle,
  XCircle,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Sparkles,
  Info,
  Maximize2,
  Minimize2,
  ChevronRight,
  Lock,
  Cloud,
  Eye,
  X,
  RefreshCw,
  Award,
} from 'lucide-react';

export const InitialPrioritizationView: React.FC = () => {
  // Current Perspective
  const [selectedPerspectiveId, setSelectedPerspectiveId] =
    useState<AnalyticalPerspectiveId>('delta_standard');

  // Active raw projects list (defaults to Retail)
  const [activeProjectsList, setActiveProjectsList] = useState(SAMPLE_DELTA_RETAIL_PROJECTS);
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
  const [uploadText, setUploadText] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  // Upload JSON or CSV parse
  const handleProcessUpload = () => {
    setUploadError(null);
    try {
      const parsed = JSON.parse(uploadText);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Validate required fields
        const valid = parsed.map((item, idx) => ({
          id: item.id || `PROJ-${idx + 1}`,
          name: item.name || `Proyecto ${idx + 1}`,
          description: item.description || '',
          businessUnit: item.businessUnit || 'General',
          dataTypes: Array.isArray(item.dataTypes) ? item.dataTypes : ['Datos Internos'],
          deploymentTarget: item.deploymentTarget || 'Cloud Run',
          businessImpact: Number(item.businessImpact) || 50,
          technicalFeasibility: Number(item.technicalFeasibility) || 50,
          regulatoryComplexity: Number(item.regulatoryComplexity) || 30,
          regulatoryViability: Number(item.regulatoryViability) || 70,
        }));
        setActiveProjectsList(valid);
        setActiveDatasetName('Dataset Personalizado');
        setIsUploadModalOpen(false);
        setUploadText('');
      } else {
        setUploadError('El JSON debe contener un arreglo de proyectos.');
      }
    } catch (e: any) {
      setUploadError(`Error de formato JSON: ${e.message}`);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (file.name.endsWith('.json')) {
        setUploadText(content);
      } else if (file.name.endsWith('.csv')) {
        // Simple CSV parse
        const lines = content.split('\n').filter((l) => l.trim().length > 0);
        if (lines.length > 1) {
          const rows = lines.slice(1).map((line, idx) => {
            const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());
            return {
              id: cols[0] || `CSV-${idx + 1}`,
              name: cols[1] || `Proyecto ${idx + 1}`,
              businessUnit: cols[2] || 'Operaciones',
              description: cols[3] || '',
              businessImpact: Number(cols[4]) || 50,
              technicalFeasibility: Number(cols[5]) || 50,
              regulatoryComplexity: Number(cols[6]) || 35,
              regulatoryViability: 100 - (Number(cols[6]) || 35),
              dataTypes: [cols[7] || 'Interno'],
            };
          });
          setActiveProjectsList(rows);
          setActiveDatasetName(file.name.replace(/\.[^/.]+$/, ''));
          setIsUploadModalOpen(false);
        }
      }
    };
    reader.readAsText(file);
  };

  const currentPerspective = ANALYTICAL_PERSPECTIVES[selectedPerspectiveId];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8 space-y-6">
      {/* 1. Header & Title Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-600 shadow-lg shadow-cyan-500/20 text-white">
              <Sliders className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
                  Priorización inicial
                </h1>
                <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                  Google Cloud Delta 3D
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-0.5">
                Re-priorización multidimensional que cruza los criterios del cliente con la Complejidad Normativa y Esfuerzo de Gobernanza (ISO 42001 & OWASP AI-SVS).
              </p>
            </div>
          </div>
        </div>

        {/* Global Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Dataset Loader Dropdown */}
          <div className="relative group">
            <button className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700/80 hover:bg-slate-800 text-slate-200 text-xs font-semibold shadow-sm transition-all">
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>Taller: <strong>{activeDatasetName}</strong></span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 rotate-90" />
            </button>
            <div className="absolute right-0 mt-1.5 w-60 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl py-1.5 z-40 hidden group-hover:block animate-in fade-in slide-in-from-top-1">
              <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                Cargar Taller Delta Demo
              </div>
              <button
                onClick={() => loadDataset('Retail & Omnicanal', SAMPLE_DELTA_RETAIL_PROJECTS)}
                className="w-full text-left px-3.5 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white flex items-center justify-between"
              >
                <span>🛒 Retail & Omnicanal</span>
                <span className="text-[10px] text-slate-500">8 casos</span>
              </button>
              <button
                onClick={() => loadDataset('Banca & Finanzas CNBV', SAMPLE_DELTA_BANKING_PROJECTS)}
                className="w-full text-left px-3.5 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white flex items-center justify-between"
              >
                <span>🏦 Banca & Finanzas (CNBV)</span>
                <span className="text-[10px] text-slate-500">8 casos</span>
              </button>
              <button
                onClick={() => loadDataset('Cadena de Suministro', SAMPLE_DELTA_LOGISTICS_PROJECTS)}
                className="w-full text-left px-3.5 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white flex items-center justify-between"
              >
                <span>🚚 Cadena de Suministro</span>
                <span className="text-[10px] text-slate-500">8 casos</span>
              </button>
            </div>
          </div>

          {/* Upload Projects Button */}
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700/80 hover:bg-slate-800 text-slate-200 text-xs font-semibold shadow-sm transition-all"
          >
            <Upload className="w-3.5 h-3.5 text-blue-400" />
            Subir Taller (CSV/JSON)
          </button>

          {/* CSV Export */}
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700/80 hover:bg-slate-800 text-slate-200 text-xs font-semibold shadow-sm transition-all"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            Exportar CSV
          </button>

          {/* PDF Executive Export */}
          <button
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-cyan-500/20 transition-all disabled:opacity-50"
          >
            <FileText className="w-4 h-4" />
            {isExportingPdf ? 'Generando PDF...' : 'Informe Ejecutivo PDF'}
          </button>
        </div>
      </div>

      {/* 2. Analytical Perspective Selector Cards */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            Perspectiva Analítica de Evaluación (Lente de Priorización)
          </label>
          <span className="text-xs text-slate-400">
            Estrictez Regulatoria: <strong className="text-cyan-300">{currentPerspective.regulatoryStrictness}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {Object.values(ANALYTICAL_PERSPECTIVES).map((p) => {
            const isSelected = selectedPerspectiveId === p.id;
            return (
              <button
                key={p.id}
                onClick={() => handlePerspectiveChange(p.id)}
                className={`text-left p-3.5 rounded-xl border transition-all relative flex flex-col justify-between ${
                  isSelected
                    ? 'bg-slate-900/95 border-cyan-500/80 ring-2 ring-cyan-500/30 shadow-lg shadow-cyan-500/10'
                    : 'bg-slate-900/40 border-slate-800/80 hover:bg-slate-900/80 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-xs font-bold text-white line-clamp-1">{p.name.split('(')[0]}</span>
                    {isSelected && <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />}
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                    {p.shortDescription}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Normativa: <strong>{p.defaultWeights.regulatoryViability}%</strong></span>
                  <span className="text-cyan-400 font-mono font-bold">{p.regulatoryStrictness}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Sensitivity Sliders & Calibration Bar */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 md:p-5 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              Sliders de Sensibilidad Dinámica (Pesos del Score 3D)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Ajusta los pesos para recalcular en tiempo real el Aegis Balanced Score, el desplazamiento de posiciones y el modelo 3D.
            </p>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-400 mr-1">Calibración rápida:</span>
            <button
              onClick={() => applyPresetWeights('delta_classic')}
              title="Muestra el sesgo de talleres Delta tradicionales donde no se evalúa el esfuerzo regulatorio"
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-amber-300 border border-amber-500/30 font-medium"
            >
              Delta Tradicional (0% Normativa)
            </button>
            <button
              onClick={() => applyPresetWeights('balanced')}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 border border-slate-700"
            >
              Equilibrado (40/30/30)
            </button>
            <button
              onClick={() => applyPresetWeights('ciso')}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-rose-300 border border-rose-500/30"
            >
              CISO Estricto (50% Normativa)
            </button>
            <button
              onClick={() => applyPresetWeights('speed')}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-emerald-300 border border-emerald-500/30"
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
              <span className="font-semibold text-orange-300 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                Criterio 1: Impacto de Negocio (X)
              </span>
              <span className="font-mono font-bold text-orange-400 bg-orange-950/40 px-2 py-0.5 rounded border border-orange-800/40">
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
              className="w-full accent-orange-500 bg-slate-800 rounded-lg h-2 cursor-pointer"
            />
            <p className="text-[10px] text-slate-400">
              Valor estratégico, ingresos potenciales o reducción de OPEX declarados en el taller.
            </p>
          </div>

          {/* Slider 2: Technical Feasibility */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Criterio 2: Factibilidad Técnica (Y)
              </span>
              <span className="font-mono font-bold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40">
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
              className="w-full accent-emerald-500 bg-slate-800 rounded-lg h-2 cursor-pointer"
            />
            <p className="text-[10px] text-slate-400">
              Disponibilidad de datos, APIs preexistentes, madurez de conectores y esfuerzo de ingeniería.
            </p>
          </div>

          {/* Slider 3: Regulatory Viability */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-sky-300 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                Criterio 3: Viabilidad Normativa (Z)
              </span>
              <span className="font-mono font-bold text-sky-400 bg-sky-950/40 px-2 py-0.5 rounded border border-sky-800/40">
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
              className="w-full accent-sky-400 bg-slate-800 rounded-lg h-2 cursor-pointer"
            />
            <p className="text-[10px] text-slate-400">
              Facilidad de cumplimiento ISO 42001, OWASP AI-SVS, ausencia de PII crítica y no-bloqueo legal.
            </p>
          </div>
        </div>
      </div>

      {/* 4. Executive KPI Summary Cards (Waves Breakdown) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Projects */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Total Casos Delta</span>
            <Layers className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">
              {prioritizationResult.summary.totalProjects}
            </span>
            <span className="text-xs text-slate-400">proyectos analizados</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            Viabilidad Media: <strong className="text-cyan-300">{prioritizationResult.summary.avgRegulatoryViability}%</strong>
          </div>
        </div>

        {/* Wave 1: Fast-Track */}
        <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between text-emerald-300 text-xs font-bold">
            <span>Ola 1: Fast-Track Inmediato</span>
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-400">
              {prioritizationResult.summary.wave1Count}
            </span>
            <span className="text-xs text-emerald-300/80">
              ({Math.round((prioritizationResult.summary.wave1Count / Math.max(1, prioritizationResult.summary.totalProjects)) * 100)}%)
            </span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-300/80 flex items-center gap-1">
            <span>Despliegue &lt; 60 días • Mínima fricción</span>
          </div>
        </div>

        {/* Wave 2: Strategic with Hardening */}
        <div className="bg-amber-950/20 border border-amber-500/30 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between text-amber-300 text-xs font-bold">
            <span>Ola 2: Hardening Requerido</span>
            <ShieldCheck className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-amber-400">
              {prioritizationResult.summary.wave2Count}
            </span>
            <span className="text-xs text-amber-300/80">
              ({Math.round((prioritizationResult.summary.wave2Count / Math.max(1, prioritizationResult.summary.totalProjects)) * 100)}%)
            </span>
          </div>
          <div className="mt-2 text-[11px] text-amber-300/80 flex items-center gap-1">
            <span>Alto Valor • Requiere stack AegisAI</span>
          </div>
        </div>

        {/* Wave 3: Sandbox / High Risk */}
        <div className="bg-rose-950/20 border border-rose-500/30 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between text-rose-300 text-xs font-bold">
            <span>Ola 3: Alto Riesgo / Sandbox</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-rose-400">
              {prioritizationResult.summary.wave3Count}
            </span>
            <span className="text-xs text-rose-300/80">
              ({Math.round((prioritizationResult.summary.wave3Count / Math.max(1, prioritizationResult.summary.totalProjects)) * 100)}%)
            </span>
          </div>
          <div className="mt-2 text-[11px] text-rose-300/80 flex items-center gap-1">
            <span>{prioritizationResult.summary.criticalRiskCount} Críticos • Bloqueo regulatorio potencial</span>
          </div>
        </div>
      </div>

      {/* 5. Interactive 3D Scatter Space */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-cyan-400" />
              Espacio Tridimensional de Priorización (Ejes X / Y / Z)
            </h2>
            <span className="text-xs text-slate-400 hidden sm:inline">
              (Haz clic y arrastra para rotar en 360°, rueda del ratón para zoom, o haz clic en un nodo para inspeccionar)
            </span>
          </div>
        </div>

        <Prioritization3DPlot
          projects={prioritizationResult.projects}
          selectedProjectId={inspectedProject?.id}
          onSelectProject={(proj) => setInspectedProject(proj)}
          height={520}
        />
      </div>

      {/* 6. Comparative Table (Delta Original vs AegisAI) */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 md:p-6 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-cyan-400" />
              Tabla Comparativa de Priorización: Delta vs AegisAI
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Visualiza cómo la variable normativa y de ciberseguridad desplaza proyectos que el cliente consideraba sencillos o prioritarios.
            </p>
          </div>

          {/* Table Filters & Search */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Wave Filter Pills */}
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                onClick={() => setWaveFilter('ALL')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  waveFilter === 'ALL'
                    ? 'bg-slate-800 text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Todos ({prioritizationResult.projects.length})
              </button>
              <button
                onClick={() => setWaveFilter('OLA1')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  waveFilter === 'OLA1'
                    ? 'bg-emerald-900/50 text-emerald-300 font-semibold border border-emerald-500/40'
                    : 'text-slate-400 hover:text-emerald-300'
                }`}
              >
                Ola 1
              </button>
              <button
                onClick={() => setWaveFilter('OLA2')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  waveFilter === 'OLA2'
                    ? 'bg-amber-900/50 text-amber-300 font-semibold border border-amber-500/40'
                    : 'text-slate-400 hover:text-amber-300'
                }`}
              >
                Ola 2
              </button>
              <button
                onClick={() => setWaveFilter('OLA3')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  waveFilter === 'OLA3'
                    ? 'bg-rose-900/50 text-rose-300 font-semibold border border-rose-500/40'
                    : 'text-slate-400 hover:text-rose-300'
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
              className="px-3.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-44"
            />
          </div>
        </div>

        {/* Table Body */}
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-3 text-center">Rank Aegis</th>
                <th className="py-3 px-3 text-center">Desplazamiento</th>
                <th className="py-3 px-3 text-center">Rank Delta</th>
                <th className="py-3 px-4">Proyecto & Unidad de Negocio</th>
                <th className="py-3 px-3 text-center">X: Negocio</th>
                <th className="py-3 px-3 text-center">Y: Técnica</th>
                <th className="py-3 px-3 text-center">Z: Normativa</th>
                <th className="py-3 px-3 text-center font-bold text-cyan-300">Score 3D</th>
                <th className="py-3 px-3 text-center">Riesgo</th>
                <th className="py-3 px-3 text-center">Ola Asignada</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 bg-slate-900/30">
              {filteredProjects.map((proj) => {
                const isSelected = inspectedProject?.id === proj.id;
                return (
                  <tr
                    key={proj.id}
                    onClick={() => setInspectedProject(proj)}
                    className={`transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-950/30 border-l-4 border-l-cyan-400'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    {/* Rank Aegis */}
                    <td className="py-3.5 px-3 text-center font-mono font-extrabold text-sm text-cyan-400">
                      #{proj.aegisFinalRank}
                    </td>

                    {/* Desplazamiento */}
                    <td className="py-3.5 px-3 text-center">
                      {proj.rankShift > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          <ArrowUpRight className="w-3 h-3" />+{proj.rankShift}
                        </span>
                      )}
                      {proj.rankShift < 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                          <ArrowDownRight className="w-3 h-3" />
                          {proj.rankShift}
                        </span>
                      )}
                      {proj.rankShift === 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-800 text-slate-400">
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
                      <div className="font-bold text-white text-sm line-clamp-1">{proj.name}</div>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                        <span className="font-mono text-cyan-400 font-semibold">{proj.id}</span>
                        <span>•</span>
                        <span>{proj.businessUnit}</span>
                      </div>
                    </td>

                    {/* X: Business Impact */}
                    <td className="py-3.5 px-3 text-center font-mono text-orange-400 font-semibold">
                      {proj.businessImpact}%
                    </td>

                    {/* Y: Technical Feasibility */}
                    <td className="py-3.5 px-3 text-center font-mono text-emerald-400 font-semibold">
                      {proj.technicalFeasibility}%
                    </td>

                    {/* Z: Regulatory Viability */}
                    <td className="py-3.5 px-3 text-center font-mono text-sky-400 font-semibold">
                      {proj.regulatoryViability}%
                    </td>

                    {/* Final Aegis Score */}
                    <td className="py-3.5 px-3 text-center font-mono font-extrabold text-white text-sm">
                      {proj.aegisFinalScore}
                    </td>

                    {/* Risk Tier Badge */}
                    <td className="py-3.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          proj.riskTier === 'CRÍTICO'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : proj.riskTier === 'ALTO'
                            ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                            : proj.riskTier === 'MEDIO'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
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
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                            : proj.implementationWave.includes('Ola 2')
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            proj.implementationWave.includes('Ola 1')
                              ? 'bg-emerald-400'
                              : proj.implementationWave.includes('Ola 2')
                              ? 'bg-amber-400'
                              : 'bg-rose-400'
                          }`}
                        />
                        {proj.implementationWave.split(':')[0]}
                      </span>
                    </td>

                    {/* Actions: Ver Puntos a Cuidar */}
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setInspectedProject(proj);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 text-xs font-semibold border border-cyan-500/40 transition-colors inline-flex items-center gap-1"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Puntos a Cuidar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 7. Detailed Drawer / Modal: "Puntos Súper Precisos de lo que Hay que Cuidar" */}
      {inspectedProject && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 md:p-8 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 md:p-6 bg-slate-950 border-b border-slate-800 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800/60">
                    {inspectedProject.id}
                  </span>
                  <span
                    className={`text-xs font-bold px-3 py-0.5 rounded-full ${
                      inspectedProject.implementationWave.includes('Ola 1')
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : inspectedProject.implementationWave.includes('Ola 2')
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    }`}
                  >
                    {inspectedProject.implementationWave}
                  </span>
                  <span className="text-xs text-slate-400">
                    Semanas Estimadas de Compliance: <strong className="text-white">~{inspectedProject.estimatedWeeksToCompliance} semanas</strong>
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white mt-1">{inspectedProject.name}</h3>
                <p className="text-xs text-slate-400">{inspectedProject.description}</p>
              </div>

              <button
                onClick={() => setInspectedProject(null)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 md:p-6 overflow-y-auto space-y-6">
              {/* Rationale & Diagnosis Box */}
              <div className="p-4 rounded-2xl bg-cyan-950/30 border border-cyan-800/40 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                  <Info className="w-4 h-4" />
                  Diagnóstico y Dictamen del Motor AegisAI
                </h4>
                <p className="text-xs text-slate-200 leading-relaxed">{inspectedProject.rationale}</p>
                <div className="flex flex-wrap items-center gap-3 pt-2 text-[11px] text-slate-400">
                  <span>
                    Posición Original Delta: <strong className="text-white">#{inspectedProject.deltaOriginalRank}</strong>
                  </span>
                  <span>➔</span>
                  <span>
                    Nueva Posición Aegis: <strong className="text-cyan-300">#{inspectedProject.aegisFinalRank}</strong>
                  </span>
                  <span>
                    (Desplazamiento: <strong>{inspectedProject.rankShift >= 0 ? `+${inspectedProject.rankShift}` : inspectedProject.rankShift}</strong>)
                  </span>
                </div>
              </div>

              {/* 3D Score Coordinates Breakdown */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">Eje X: Negocio</span>
                  <span className="text-xl font-extrabold text-orange-400 font-mono">
                    {inspectedProject.businessImpact}%
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">Eje Y: Factibilidad</span>
                  <span className="text-xl font-extrabold text-emerald-400 font-mono">
                    {inspectedProject.technicalFeasibility}%
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">Eje Z: Normativa</span>
                  <span className="text-xl font-extrabold text-sky-400 font-mono">
                    {inspectedProject.regulatoryViability}%
                  </span>
                </div>
              </div>

              {/* Prescriptive Guardrails Checklist (Puntos Súper Precisos a Cuidar) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Puntos Súper Precisos de lo que Hay que Cuidar (Checklist Técnico)
                  </h4>
                  <span className="text-xs text-slate-400">
                    {inspectedProject.guardrailsChecklist.length} controles aplicables
                  </span>
                </div>

                <div className="space-y-2.5">
                  {inspectedProject.guardrailsChecklist.map((g) => (
                    <div
                      key={g.id}
                      className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80 space-y-1.5 hover:border-slate-700 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[9px] font-bold px-2 py-0.5 rounded ${
                              g.priority === 'CRÍTICO'
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                : g.priority === 'ALTO'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            }`}
                          >
                            {g.priority}
                          </span>
                          <span className="text-xs font-bold text-white">{g.title}</span>
                        </div>
                        <span className="text-[10px] font-mono text-cyan-400">{g.frameworkClause}</span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">{g.detail}</p>

                      <div className="flex items-center gap-1.5 pt-1 text-[11px] text-cyan-300/90 font-mono">
                        <Cloud className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Control Prescriptivo GCP: <strong>{g.gcpControl}</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Applicable Frameworks List */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                  Marcos y Estándares Activados para este Caso
                </span>
                <div className="flex flex-wrap gap-2">
                  {inspectedProject.frameworksTriggered.map((f, idx) => (
                    <span
                      key={idx}
                      className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 border border-slate-700"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-end">
              <button
                onClick={() => setInspectedProject(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
              >
                Cerrar Ficha
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Upload Modal (CSV or JSON) */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Upload className="w-5 h-5 text-cyan-400" />
                Subir Lista de Proyectos del Taller Delta
              </h3>
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Sube un archivo CSV o pega un arreglo JSON con los proyectos identificados en el taller Delta.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Subir archivo (CSV o JSON):
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.csv"
                  onChange={handleFileUpload}
                  className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-cyan-600 file:text-white hover:file:bg-cyan-500 cursor-pointer"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  O pegar JSON de proyectos:
                </label>
                <textarea
                  rows={6}
                  value={uploadText}
                  onChange={(e) => setUploadText(e.target.value)}
                  placeholder={`[\n  {\n    "id": "PRJ-01",\n    "name": "Asistente Virtual",\n    "businessImpact": 80,\n    "technicalFeasibility": 70,\n    "regulatoryComplexity": 30,\n    "businessUnit": "Ventas"\n  }\n]`}
                  className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>

              {uploadError && (
                <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-800/50 text-rose-300 text-xs">
                  {uploadError}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
              >
                Cancelar
              </button>
              <button
                onClick={handleProcessUpload}
                disabled={!uploadText.trim()}
                className="px-4 py-2 rounded-xl bg-cyan-600 text-white text-xs font-bold hover:bg-cyan-500 disabled:opacity-50"
              >
                Procesar y Evaluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InitialPrioritizationView;
