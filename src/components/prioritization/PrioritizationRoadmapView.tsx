import React from 'react';
import { DeltaProject } from '../../types';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import {
  Rocket,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Cloud,
  ChevronRight,
  Sparkles,
  Lock,
  FileCheck,
} from 'lucide-react';

interface PrioritizationRoadmapViewProps {
  projects: DeltaProject[];
  onSelectProject: (project: DeltaProject) => void;
}

export const PrioritizationRoadmapView: React.FC<PrioritizationRoadmapViewProps> = ({
  projects,
  onSelectProject,
}) => {
  const wave1Projects = projects.filter((p) => p.implementationWave.includes('Ola 1'));
  const wave2Projects = projects.filter((p) => p.implementationWave.includes('Ola 2'));
  const wave3Projects = projects.filter((p) => p.implementationWave.includes('Ola 3'));

  return (
    <div className="space-y-6">
      {/* Executive Roadmap Timeline Header */}
      <div className="p-4.5 bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-slate-50 border border-blue-200/90 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
        <div>
          <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#1A73E8]" />
            Roadmap Estratégico de Implementación en Olas (Google Cloud AI)
          </h4>
          <p className="text-xs text-slate-600 mt-0.5">
            Secuencia ejecutiva de despliegue basada en la viabilidad técnica y normativa calculada por AegisAI.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-slate-600">
          <span className="px-2.5 py-1 rounded-xl bg-white border border-slate-200 shadow-2xs font-bold">
            Total: {projects.length} iniciativas
          </span>
        </div>
      </div>

      {/* 3 Wave Columns / Timelines */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        {/* Wave 1 Column */}
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-emerald-50/80 border-2 border-emerald-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-600 text-white shadow-2xs">
                <Rocket className="w-3.5 h-3.5" /> Ola 1 · Fast-Track
              </span>
              <span className="text-xs font-mono font-bold text-emerald-900">
                {wave1Projects.length} proyectos
              </span>
            </div>
            <h4 className="text-sm font-bold text-emerald-950 mt-2.5">
              Despliegue Inmediato
            </h4>
            <p className="text-xs text-emerald-800 mt-0.5">
              Horizonte: <strong>0 – 60 días</strong>. Alto impacto, baja fricción regulatoria, listos para arquitectura serverless en Google Cloud.
            </p>
          </div>

          <div className="space-y-3">
            {wave1Projects.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                No hay proyectos clasificados en la Ola 1 con la calibración actual.
              </div>
            ) : (
              wave1Projects.map((p) => (
                <Card
                  key={p.id}
                  onClick={() => onSelectProject(p)}
                  className="rounded-2xl border-slate-200 hover:border-emerald-400 hover:shadow-md transition-all cursor-pointer group bg-white"
                >
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-[#1A73E8] group-hover:text-emerald-600 transition-colors">
                        {p.id}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        Score {p.aegisScore.toFixed(1)}
                      </span>
                    </div>

                    <h5 className="text-xs font-bold text-slate-900 group-hover:text-emerald-900 transition-colors">
                      {p.name}
                    </h5>

                    <p className="text-[11px] text-slate-600 line-clamp-2">
                      {p.description}
                    </p>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                      <span className="flex items-center gap-1 text-slate-600">
                        <Cloud className="w-3 h-3 text-[#1A73E8]" />
                        {p.deploymentTarget || 'Cloud Run / Vertex AI'}
                      </span>
                      <span className="text-emerald-700 font-semibold flex items-center gap-0.5">
                        Ver detalles <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* Wave 2 Column */}
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-blue-50/80 border-2 border-blue-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#1A73E8] text-white shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5" /> Ola 2 · Hardening
              </span>
              <span className="text-xs font-mono font-bold text-blue-900">
                {wave2Projects.length} proyectos
              </span>
            </div>
            <h4 className="text-sm font-bold text-blue-950 mt-2.5">
              Estratégicos con Blindaje
            </h4>
            <p className="text-xs text-blue-800 mt-0.5">
              Horizonte: <strong>60 – 180 días</strong>. Alto valor pero requieren controles ISO 42001 y OWASP AI-SVS antes de producción.
            </p>
          </div>

          <div className="space-y-3">
            {wave2Projects.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                No hay proyectos clasificados en la Ola 2.
              </div>
            ) : (
              wave2Projects.map((p) => (
                <Card
                  key={p.id}
                  onClick={() => onSelectProject(p)}
                  className="rounded-2xl border-slate-200 hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group bg-white"
                >
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-[#1A73E8]">
                        {p.id}
                      </span>
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                        Score {p.aegisScore.toFixed(1)}
                      </span>
                    </div>

                    <h5 className="text-xs font-bold text-slate-900 group-hover:text-blue-900 transition-colors">
                      {p.name}
                    </h5>

                    <p className="text-[11px] text-slate-600 line-clamp-2">
                      {p.description}
                    </p>

                    <div className="p-2 bg-blue-50/60 rounded-xl border border-blue-100 text-[10px] text-blue-900">
                      <strong>Guardrail requerido:</strong> {p.prescriptiveGuardrails?.[0]?.title || 'Controles de seguridad y privacidad'}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                      <span className="flex items-center gap-1 text-slate-600">
                        <Lock className="w-3 h-3 text-blue-600" />
                        Hardening en marcha
                      </span>
                      <span className="text-[#1A73E8] font-semibold flex items-center gap-0.5">
                        Ver controles <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* Wave 3 Column */}
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-rose-50/80 border-2 border-rose-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-600 text-white shadow-2xs">
                <AlertTriangle className="w-3.5 h-3.5" /> Ola 3 · Sandbox
              </span>
              <span className="text-xs font-mono font-bold text-rose-900">
                {wave3Projects.length} proyectos
              </span>
            </div>
            <h4 className="text-sm font-bold text-rose-950 mt-2.5">
              Alto Riesgo Regulatorio
            </h4>
            <p className="text-xs text-rose-800 mt-0.5">
              Horizonte: <strong>180+ días</strong>. Complejidad alta (LFPDPPP, CNBV o Biometría). Deben incubarse en Sandbox con datos sintéticos.
            </p>
          </div>

          <div className="space-y-3">
            {wave3Projects.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                No hay proyectos clasificados en la Ola 3.
              </div>
            ) : (
              wave3Projects.map((p) => (
                <Card
                  key={p.id}
                  onClick={() => onSelectProject(p)}
                  className="rounded-2xl border-slate-200 hover:border-rose-400 hover:shadow-md transition-all cursor-pointer group bg-white"
                >
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-[#1A73E8]">
                        {p.id}
                      </span>
                      <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                        Score {p.aegisScore.toFixed(1)}
                      </span>
                    </div>

                    <h5 className="text-xs font-bold text-slate-900 group-hover:text-rose-900 transition-colors">
                      {p.name}
                    </h5>

                    <p className="text-[11px] text-slate-600 line-clamp-2">
                      {p.description}
                    </p>

                    <div className="p-2 bg-rose-50 rounded-xl border border-rose-200 text-[10px] text-rose-900">
                      <strong>Riesgo crítico:</strong> {p.diagnosis || 'Restricciones regulatorias severas.'}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                      <span className="flex items-center gap-1 text-rose-600 font-semibold">
                        <FileCheck className="w-3 h-3 text-rose-600" />
                        Requiere Sandbox & Dictamen
                      </span>
                      <span className="text-rose-700 font-semibold flex items-center gap-0.5">
                        Ver mitigación <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
