import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Clock, Loader2, RefreshCw } from 'lucide-react';
import type { CareerRecommendation, CareerRoadmap } from '../types/career.ts';

interface RoadmapViewProps {
  selectedCareer: string;
  recommendations: CareerRecommendation[];
  roadmap: CareerRoadmap | null;
  onGenerateRoadmap: (careerTitle: string) => Promise<void>;
  onToggleTask: (taskId: string) => Promise<void>;
}

export function RoadmapView({
  selectedCareer,
  recommendations,
  roadmap,
  onGenerateRoadmap,
  onToggleTask,
}: RoadmapViewProps) {
  const [careerInput, setCareerInput] = useState(
    selectedCareer || recommendations[0]?.title || 'Full-Stack AI Product Engineer'
  );
  const [stageFilter, setStageFilter] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>(
    'All'
  );
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedCareer) {
      setCareerInput(selectedCareer);
    }
  }, [selectedCareer]);

  async function handleGenerate(e?: React.FormEvent) {
    e?.preventDefault();
    if (!careerInput.trim()) {
      setError('Please enter or select a target career title first.');
      return;
    }
    setError(null);
    setGenerating(true);
    try {
      await onGenerateRoadmap(careerInput.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate roadmap.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleToggle(taskId: string) {
    setError(null);
    try {
      await onToggleTask(taskId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update milestone status.');
    }
  }

  const allTasks = roadmap?.stages.flatMap((s) => s.tasks) ?? [];
  const completedTasks = allTasks.filter((t) => t.completed).length;
  const pct = allTasks.length > 0 ? Math.round((completedTasks / allTasks.length) * 100) : 0;

  const visibleStages =
    roadmap?.stages.filter((s) => stageFilter === 'All' || s.stage === stageFilter) ?? [];

  return (
    <div className="space-y-6">
      {/* Career Selector & Generator */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex-1 space-y-2">
            <h2 className="font-display text-xl font-bold text-[#0B1426]">
              Personalized Career Roadmap
            </h2>
            <p className="text-sm text-slate-600">
              Generate a Beginner-to-Advanced curriculum tailored to your current skills and target
              role, and mark milestones complete as you progress.
            </p>
          </div>

          <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-2.5 lg:w-auto w-full">
            <input
              type="text"
              value={careerInput}
              onChange={(e) => setCareerInput(e.target.value)}
              list="recommended-career-options"
              placeholder="Target career title"
              className="px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 w-full sm:min-w-[260px] focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <datalist id="recommended-career-options">
              {recommendations.map((rec) => (
                <option key={rec.id} value={rec.title} />
              ))}
            </datalist>
            <button
              type="submit"
              disabled={generating}
              className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#0B1426] via-blue-800 to-indigo-700 text-white text-xs font-semibold hover:opacity-95 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{generating ? 'Generating Roadmap...' : 'Generate AI Roadmap'}</span>
            </button>
          </form>
        </div>

        {recommendations.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3 text-xs">
            <span className="text-slate-500">Recommended options:</span>
            {recommendations.map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => setCareerInput(rec.title)}
                className={`font-medium underline underline-offset-4 cursor-pointer ${
                  careerInput === rec.title
                    ? 'text-blue-700 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {rec.title}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </div>
        )}
      </section>

      {roadmap ? (
        <>
          {/* Progress & Stage Tabs */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 flex-1">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0B1426]">
                    {roadmap.careerTitle}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    Estimated Duration: {roadmap.totalDuration} · {completedTasks}/{allTasks.length}{' '}
                    milestones completed
                  </p>
                </div>
                <span className="font-mono text-lg font-bold text-blue-700 tabular-nums">
                  {pct}%
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 self-start md:self-center">
              {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((stage) => (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setStageFilter(stage)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    stageFilter === stage
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {stage}
                </button>
              ))}
            </div>
          </section>

          {/* Stages */}
          <div className="space-y-6">
            {visibleStages.map((stage) => {
              const stageDone = stage.tasks.filter((t) => t.completed).length;
              return (
                <section
                  key={stage.stage}
                  className="rounded-xl border border-slate-200 bg-white overflow-hidden"
                >
                  <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-blue-700">
                        {stage.stage} Stage · {stage.duration}
                      </p>
                      <h4 className="font-display text-base font-bold text-[#0B1426] mt-0.5">
                        {stage.focus}
                      </h4>
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                      {stageDone}/{stage.tasks.length} completed
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {stage.tasks.map((task) => (
                      <div key={task.id} className="p-6 flex items-start gap-4">
                        <button
                          type="button"
                          onClick={() => void handleToggle(task.id)}
                          aria-label={`Toggle completion for ${task.title}`}
                          className="mt-0.5 text-slate-400 hover:text-blue-700 transition-colors cursor-pointer shrink-0"
                        >
                          {task.completed ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <h5
                              className={`text-sm font-bold ${
                                task.completed ? 'line-through text-slate-400' : 'text-[#0B1426]'
                              }`}
                            >
                              {task.title}
                            </h5>
                            <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-500 tabular-nums shrink-0">
                              <Clock className="w-3.5 h-3.5" />
                              {task.estimatedHours} hrs
                            </span>
                          </div>
                          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                            {task.description}
                          </p>
                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                            <span>
                              <strong className="text-slate-700 font-medium">Course:</strong>{' '}
                              {task.course}
                            </span>
                            <span>
                              <strong className="text-slate-700 font-medium">Skills:</strong>{' '}
                              {task.skills.join(' · ')}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            Enter or select a target career above and click &ldquo;Generate AI Roadmap&rdquo; to
            create your personalized 3-stage plan.
          </p>
        </div>
      )}
    </div>
  );
}
