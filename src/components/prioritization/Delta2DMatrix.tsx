import React, { useState } from 'react';
import { DeltaProject } from '../../types';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { AlertTriangle, CheckCircle, Sparkles } from 'lucide-react';

interface Delta2DMatrixProps {
  projects: DeltaProject[];
  selectedProjectId?: string | null;
  onSelectProject: (project: DeltaProject) => void;
}

export const Delta2DMatrix: React.FC<Delta2DMatrixProps> = ({
  projects,
  selectedProjectId,
  onSelectProject,
}) => {
  const [hoveredProject, setHoveredProject] = useState<DeltaProject | null>(null);

  // Categorize projects into the 4 Delta quadrants
  const quadrants = {
    quickWins: projects.filter(p => p.businessImpact > 50 && p.technicalFeasibility > 50),
    strategic: projects.filter(p => p.businessImpact > 50 && p.technicalFeasibility <= 50),
    tactical: projects.filter(p => p.businessImpact <= 50 && p.technicalFeasibility > 50),
    rethink: projects.filter(p => p.businessImpact <= 50 && p.technicalFeasibility <= 50),
  };

  // Projects that Delta considers Quick Wins but Aegis marked as High Risk / Wave 3
  const hiddenRisksInQuickWins = quadrants.quickWins.filter(p => p.regulatoryViability < 50);

  return (
    <div className="space-y-6">
      {/* Informative Header / Insight Banner */}
      <div className="p-4 bg-gradient-to-r from-amber-50/60 via-blue-50/40 to-slate-50 border border-amber-200/80 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-amber-100 text-amber-800 shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4 text-amber-600" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
              Matriz Tradicional Delta 2D vs Realidad Regulatoria 3D
              {hiddenRisksInQuickWins.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  ⚠️ {hiddenRisksInQuickWins.length} Falsos Quick Wins detectados
                </span>
              )}
            </h4>
            <p className="text-xs text-slate-600 mt-0.5">
              En un taller Delta clásico solo se evalúan <strong>Impacto (X)</strong> y <strong>Factibilidad (Y)</strong>. AegisAI proyecta la tercera dimensión de <strong>Viabilidad Normativa (Z)</strong> mediante el color del nodo.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs shrink-0 self-end md:self-center">
          <span className="flex items-center gap-1.5 text-emerald-800 font-semibold bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-200">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-xs" /> Ola 1 (Viable)
          </span>
          <span className="flex items-center gap-1.5 text-blue-800 font-semibold bg-blue-50 px-2 py-1 rounded-lg border border-blue-200">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-xs" /> Ola 2 (Hardening)
          </span>
          <span className="flex items-center gap-1.5 text-rose-800 font-semibold bg-rose-50 px-2 py-1 rounded-lg border border-rose-200">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-xs" /> Ola 3 (Sandbox)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 2D Cartesian Interactive Canvas */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs relative">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Plano Cartesiano Delta (Impacto vs Factibilidad)
              </h3>
              <p className="text-xs text-slate-500">
                Haz clic en cualquier proyecto para ver sus puntos específicos a cuidar y normativa aplicable.
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-400 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
              Eje X: Negocio · Eje Y: Técnica
            </span>
          </div>

          {/* Quadrant Grid Container */}
          <div className="relative w-full aspect-square md:aspect-4/3 max-h-[520px] bg-slate-50/70 border-2 border-slate-200 rounded-xl overflow-hidden p-6 select-none">
            {/* Quadrant Background Colors */}
            <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
              {/* Q2: Tactical / Routine (Top-Left) */}
              <div className="bg-amber-50/20 border-r border-b border-dashed border-slate-300 p-3 flex flex-col justify-start">
                <span className="text-[11px] font-bold text-amber-800/80 uppercase tracking-wider">
                  Cuadrante II · Tácticos
                </span>
                <span className="text-[10px] text-slate-400">Bajo Impacto / Alta Factibilidad</span>
              </div>
              {/* Q1: Quick Wins (Top-Right) */}
              <div className="bg-emerald-50/30 border-b border-dashed border-slate-300 p-3 flex flex-col items-end justify-start">
                <span className="text-[11px] font-bold text-emerald-800/90 uppercase tracking-wider">
                  Cuadrante I · Quick Wins
                </span>
                <span className="text-[10px] text-slate-400">Alto Impacto / Alta Factibilidad</span>
              </div>
              {/* Q4: Rethink / Discard (Bottom-Left) */}
              <div className="bg-slate-100/30 border-r border-dashed border-slate-300 p-3 flex flex-col justify-end">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Cuadrante IV · Replantear
                </span>
                <span className="text-[10px] text-slate-400">Bajo Impacto / Baja Factibilidad</span>
              </div>
              {/* Q3: Strategic / Transformational (Bottom-Right) */}
              <div className="bg-blue-50/25 p-3 flex flex-col items-end justify-end">
                <span className="text-[11px] font-bold text-blue-800/80 uppercase tracking-wider">
                  Cuadrante III · Estratégicos
                </span>
                <span className="text-[10px] text-slate-400">Alto Impacto / Mayor Complejidad</span>
              </div>
            </div>

            {/* Axes Labels */}
            <div className="absolute bottom-2 right-4 text-[11px] font-bold text-slate-600 bg-white/90 px-2 py-0.5 rounded shadow-2xs border border-slate-200">
              Impacto de Negocio (X) → 100
            </div>
            <div className="absolute top-3 left-4 text-[11px] font-bold text-slate-600 bg-white/90 px-2 py-0.5 rounded shadow-2xs border border-slate-200">
              ↑ Factibilidad Técnica (Y) 100
            </div>

            {/* Interactive Project Nodes */}
            {projects.map((p) => {
              const xPercent = Math.min(Math.max(p.businessImpact, 5), 95);
              // Invert Y because SVG/CSS 0 is at top
              const yPercent = 100 - Math.min(Math.max(p.technicalFeasibility, 5), 95);

              // Determine color from regulatory viability (Wave)
              const isWave1 = p.implementationWave.includes('Ola 1');
              const isWave2 = p.implementationWave.includes('Ola 2');
              const isWave3 = p.implementationWave.includes('Ola 3');

              const isQuickWinFalsePositive = p.businessImpact > 50 && p.technicalFeasibility > 50 && isWave3;
              const isSelected = selectedProjectId === p.id;

              let nodeColor = 'bg-[#1A73E8] border-blue-600';
              if (isWave1) nodeColor = 'bg-emerald-500 border-emerald-700';
              else if (isWave2) nodeColor = 'bg-[#1A73E8] border-blue-700';
              else if (isWave3) nodeColor = 'bg-rose-500 border-rose-700';

              return (
                <div
                  key={p.id}
                  style={{
                    left: `${xPercent}%`,
                    top: `${yPercent}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className="absolute z-20 cursor-pointer group"
                  onClick={() => onSelectProject(p)}
                  onMouseEnter={() => setHoveredProject(p)}
                  onMouseLeave={() => setHoveredProject(null)}
                >
                  {/* Subtle Pulse for Hidden Risks */}
                  {isQuickWinFalsePositive && (
                    <span className="absolute -inset-2 rounded-full bg-rose-400/40 animate-ping pointer-events-none" />
                  )}

                  {/* Project Bubble */}
                  <div
                    className={`w-9 h-9 rounded-full ${nodeColor} text-white font-bold text-[10px] flex items-center justify-center shadow-md border-2 transition-transform duration-200 group-hover:scale-125 ${
                      isSelected ? 'ring-4 ring-blue-400 scale-125' : ''
                    }`}
                  >
                    {p.id.replace(/^PRJ-?|^PROJ-?/i, '') || p.name.substring(0, 3).toUpperCase()}
                  </div>

                  {/* Micro Tooltip */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-52 p-2.5 bg-white border border-slate-200/90 text-slate-800 rounded-xl text-left shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
                    <p className="text-xs font-bold text-slate-900 truncate">{p.name}</p>
                    <p className="text-[10px] text-slate-500 truncate">{p.businessUnit}</p>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-slate-600 border-t border-slate-100 pt-1 font-mono">
                      <span>X: {p.businessImpact} | Y: {p.technicalFeasibility}</span>
                      <span className="font-bold text-[#1A73E8]">Z: {p.regulatoryViability}</span>
                    </div>
                    {isQuickWinFalsePositive && (
                      <div className="mt-1 text-[9px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-rose-600" />
                        Bloqueado a Ola 3 por normativa
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quadrant Breakdown & False Positives Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="rounded-2xl border-slate-200 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-[#1A73E8]" />
                Distribución en Matriz 2D
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Q1 Card */}
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-900">Cuadrante I · Quick Wins</span>
                  <Badge variant="default" className="bg-emerald-600 text-white font-mono text-[10px]">
                    {quadrants.quickWins.length} casos
                  </Badge>
                </div>
                <p className="text-[11px] text-emerald-800 mt-1">
                  Alto Impacto y Alta Factibilidad.
                </p>
                {hiddenRisksInQuickWins.length > 0 && (
                  <div className="mt-2 p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-[10px] text-rose-800 font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>{hiddenRisksInQuickWins.length} requieren Ola 3 por LFPDPPP / AI-SVS</span>
                  </div>
                )}
              </div>

              {/* Q3 Card */}
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-900">Cuadrante III · Estratégicos</span>
                  <Badge variant="default" className="bg-[#1A73E8] text-white font-mono text-[10px]">
                    {quadrants.strategic.length} casos
                  </Badge>
                </div>
                <p className="text-[11px] text-blue-800 mt-1">
                  Alto Impacto de negocio pero requieren mayor inversión técnica.
                </p>
              </div>

              {/* Q2 Card */}
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900">Cuadrante II · Tácticos</span>
                  <Badge variant="outline" className="border-amber-300 text-amber-900 font-mono text-[10px]">
                    {quadrants.tactical.length} casos
                  </Badge>
                </div>
                <p className="text-[11px] text-amber-800 mt-1">
                  Fáciles de implementar con impacto de negocio moderado o acotado.
                </p>
              </div>

              {/* Q4 Card */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Cuadrante IV · Replantear</span>
                  <Badge variant="outline" className="border-slate-300 text-slate-600 font-mono text-[10px]">
                    {quadrants.rethink.length} casos
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Bajo impacto y alta fricción técnica. Candidatos a posponer.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Quick Inspector of Selected Project */}
          {hoveredProject && (
            <Card className="rounded-2xl border-blue-200 bg-blue-50/40 shadow-xs animate-in fade-in">
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-[#1A73E8]">{hoveredProject.id}</span>
                  <Badge variant="outline" className="text-[10px] bg-white">
                    {hoveredProject.implementationWave}
                  </Badge>
                </div>
                <h5 className="text-xs font-bold text-slate-900">{hoveredProject.name}</h5>
                <p className="text-[11px] text-slate-600 line-clamp-2">{hoveredProject.description}</p>
                <div className="flex items-center justify-between text-[11px] font-mono pt-1 border-t border-blue-100 text-slate-700">
                  <span>Score Aegis: <strong>{hoveredProject.aegisScore.toFixed(1)}</strong></span>
                  <span>Desplazamiento: <strong className={hoveredProject.rankShift > 0 ? 'text-emerald-600' : hoveredProject.rankShift < 0 ? 'text-rose-600' : 'text-slate-500'}>{hoveredProject.rankShift > 0 ? `+${hoveredProject.rankShift}` : hoveredProject.rankShift}</strong></span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
