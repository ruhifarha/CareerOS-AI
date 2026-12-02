import React, { useState } from 'react';
import { CheckCircle2, Circle, Loader2, RefreshCw } from 'lucide-react';
import type { ProjectRecommendation } from '../types/career.ts';

interface ProjectsViewProps {
  selectedCareer: string;
  projects: ProjectRecommendation[];
  onGenerateProjects: (careerTitle: string) => Promise<void>;
  onUpdateProjects: (projects: ProjectRecommendation[]) => Promise<void>;
}

export function ProjectsView({
  selectedCareer,
  projects,
  onGenerateProjects,
  onUpdateProjects,
}: ProjectsViewProps) {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    if (!selectedCareer) {
      setError('Select a target career first so projects match your role.');
      return;
    }
    setError(null);
    setGenerating(true);
    try {
      await onGenerateProjects(selectedCareer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate project recommendations.');
    } finally {
      setGenerating(false);
    }
  }

  async function toggleStep(projectId: string, stepId: string) {
    setError(null);
    const updated = projects.map((proj) =>
      proj.id !== projectId
        ? proj
        : {
            ...proj,
            steps: proj.steps.map((s) =>
              s.id === stepId ? { ...s, completed: !s.completed } : s
            ),
          }
    );
    try {
      await onUpdateProjects(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save project step progress.');
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0B1426]">
            Portfolio Project Recommendations
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Resume-ready projects matched to your current skills and target track:{' '}
            <strong className="text-[#0B1426]">
              {selectedCareer || 'Select a target career'}
            </strong>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={generating}
          className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#0B1426] via-blue-800 to-indigo-700 text-white text-xs font-semibold hover:opacity-95 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {generating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          <span>{generating ? 'Generating Projects...' : 'Recommend Projects'}</span>
        </button>
      </section>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {projects.length > 0 ? (
        <div className="space-y-6">
          {projects.map((proj) => {
            const doneSteps = proj.steps.filter((s) => s.completed).length;
            const pct = proj.steps.length
              ? Math.round((doneSteps / proj.steps.length) * 100)
              : 0;
            return (
              <article
                key={proj.id}
                className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-slate-100">
                  <div className="space-y-2 max-w-3xl">
                    <p className="text-xs font-semibold text-blue-700">
                      {proj.difficulty} · {proj.technologies.join(' · ')}
                    </p>
                    <h3 className="font-display text-xl font-bold text-[#0B1426]">
                      {proj.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{proj.summary}</p>
                  </div>

                  <div className="md:text-right shrink-0">
                    <p className="font-mono text-sm font-bold text-[#0B1426] tabular-nums">
                      {doneSteps}/{proj.steps.length} steps ({pct}%)
                    </p>
                    <div className="mt-1.5 w-32 h-1.5 bg-slate-100 rounded-full overflow-hidden md:ml-auto">
                      <div
                        className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-4 space-y-2">
                    <h4 className="text-xs font-bold text-slate-900">Expected Outcomes</h4>
                    <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                      {proj.expectedOutcomes.map((outcome) => (
                        <li key={outcome} className="flex items-start gap-2">
                          <span className="text-blue-700 font-bold">·</span>
                          <span>{outcome}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="lg:col-span-8 space-y-2.5">
                    <h4 className="text-xs font-bold text-slate-900">
                      Step-by-Step Build Guidance
                    </h4>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                      {proj.steps.map((step, idx) => (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() => toggleStep(proj.id, step.id)}
                          className="w-full text-left p-4 hover:bg-slate-50 transition-colors flex items-start gap-3 cursor-pointer"
                        >
                          {step.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                          )}
                          <div>
                            <p
                              className={`text-sm font-semibold ${
                                step.completed ? 'line-through text-slate-400' : 'text-slate-900'
                              }`}
                            >
                              Step {idx + 1}: {step.title}
                            </p>
                            <p className="text-xs text-slate-600 mt-0.5">{step.detail}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            Click &ldquo;Recommend Projects&rdquo; to generate 3 tailored portfolio projects with
            step-by-step build instructions.
          </p>
        </div>
      )}
    </div>
  );
}
