import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  Loader2,
  RefreshCw,
  Code2,
} from 'lucide-react';
import type { LearningPlan } from '../types/career.ts';

interface LearningViewProps {
  selectedCareer: string;
  learningPlan: LearningPlan | null;
  onGenerateLearningPlan: (careerTitle: string) => Promise<void>;
  onUpdateLearningPlan: (updated: LearningPlan) => Promise<void>;
}

export function LearningView({
  selectedCareer,
  learningPlan,
  onGenerateLearningPlan,
  onUpdateLearningPlan,
}: LearningViewProps) {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    if (!selectedCareer) {
      setError('Select a target career first to generate a tailored learning plan.');
      return;
    }
    setError(null);
    setGenerating(true);
    try {
      await onGenerateLearningPlan(selectedCareer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate learning plan.');
    } finally {
      setGenerating(false);
    }
  }

  async function toggleResource(id: string) {
    if (!learningPlan) return;
    setError(null);
    try {
      await onUpdateLearningPlan({
        ...learningPlan,
        resources: learningPlan.resources.map((r) =>
          r.id === id ? { ...r, completed: !r.completed } : r
        ),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update resource progress.');
    }
  }

  async function toggleGoal(id: string) {
    if (!learningPlan) return;
    setError(null);
    try {
      await onUpdateLearningPlan({
        ...learningPlan,
        weeklyGoals: learningPlan.weeklyGoals.map((g) =>
          g.id === id ? { ...g, completed: !g.completed } : g
        ),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update weekly goal.');
    }
  }

  async function toggleChallenge(id: string) {
    if (!learningPlan) return;
    setError(null);
    try {
      await onUpdateLearningPlan({
        ...learningPlan,
        challenges: learningPlan.challenges.map((c) =>
          c.id === id ? { ...c, completed: !c.completed } : c
        ),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update challenge status.');
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0B1426]">
            Learning & Upskilling Plan
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Curated courses, structured daily/weekly study blocks, and coding challenges for{' '}
            <strong className="text-[#0B1426]">
              {selectedCareer || 'your target career'}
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
          <span>{generating ? 'Building Plan...' : 'Generate Learning Plan'}</span>
        </button>
      </section>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {learningPlan ? (
        <>
          {/* Recommended Courses & Resources */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-display text-lg font-bold text-[#0B1426] mb-4">
              Recommended Resources & Courses
            </h3>
            <div className="divide-y divide-slate-100">
              {learningPlan.resources.map((res) => (
                <div
                  key={res.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleResource(res.id)}
                      aria-label={`Mark ${res.title} completed`}
                      className="mt-0.5 text-slate-400 hover:text-blue-700 cursor-pointer shrink-0"
                    >
                      {res.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          res.completed ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {res.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {res.provider} · {res.type} · {res.duration} · Target: {res.targetSkill}
                      </p>
                    </div>
                  </div>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 shrink-0"
                  >
                    <span>Open Resource</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ))}
            </div>
          </section>

          {/* Daily & Weekly Plan */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="font-display text-lg font-bold text-[#0B1426] mb-4">
                Daily Study Schedule
              </h3>
              <div className="divide-y divide-slate-100">
                {learningPlan.dailySchedule.map((slot) => (
                  <div key={slot.day} className="py-3.5 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-blue-700">
                        {slot.day} · {slot.focus}
                      </p>
                      <p className="text-sm text-slate-700 mt-1">{slot.task}</p>
                    </div>
                    <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                      {slot.durationMinutes} min
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="font-display text-lg font-bold text-[#0B1426] mb-4">
                Weekly Action Goals
              </h3>
              <div className="space-y-3">
                {learningPlan.weeklyGoals.map((goal) => (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => toggleGoal(goal.id)}
                    className="w-full text-left p-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-start gap-3 cursor-pointer"
                  >
                    {goal.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    )}
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          goal.completed ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {goal.title}
                      </p>
                      <p className="font-mono text-xs text-slate-500 mt-0.5 tabular-nums">
                        {goal.targetHours} hrs / week
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Practical Assignments & Coding Challenges */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 mb-4">
              <Code2 className="w-4 h-4 text-indigo-700" />
              <h3 className="font-display text-lg font-bold text-[#0B1426]">
                Practical Assignments & Coding Challenges
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {learningPlan.challenges.map((ch) => (
                <div
                  key={ch.id}
                  className="p-5 rounded-xl border border-slate-200 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <h4 className="font-display text-base font-bold text-[#0B1426]">
                        {ch.title}
                      </h4>
                      <span className="text-xs font-semibold text-blue-700 shrink-0">
                        {ch.difficulty}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mb-3">Target Skill: {ch.skill}</p>
                    <p className="text-sm text-slate-600 leading-relaxed">{ch.prompt}</p>
                    <p className="text-xs text-slate-700 mt-3 pt-3 border-t border-slate-100">
                      <strong>Deliverable:</strong> {ch.deliverable}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleChallenge(ch.id)}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
                      ch.completed
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {ch.completed ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Challenge Completed</span>
                      </>
                    ) : (
                      <span>Mark Assignment Completed</span>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            Click &ldquo;Generate Learning Plan&rdquo; to create courses, daily study blocks, and
            coding assignments tailored to your weekly schedule.
          </p>
        </div>
      )}
    </div>
  );
}
