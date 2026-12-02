import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2, RefreshCw, AlertCircle } from 'lucide-react';
import type { AppPage, SkillGapAnalysis } from '../types/career.ts';

interface SkillGapViewProps {
  selectedCareer: string;
  currentSkills: string[];
  skillGap: SkillGapAnalysis | null;
  onAnalyzeSkillGap: (careerTitle: string) => Promise<void>;
  onNavigate: (page: AppPage) => void;
}

export function SkillGapView({
  selectedCareer,
  currentSkills,
  skillGap,
  onAnalyzeSkillGap,
  onNavigate,
}: SkillGapViewProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRunAnalysis() {
    if (!selectedCareer) {
      setError('Please select a target career in Career Discovery or Roadmap first.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await onAnalyzeSkillGap(selectedCareer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze skill gaps.');
    } finally {
      setLoading(false);
    }
  }

  const combinedChartItems = skillGap
    ? [
        ...skillGap.learnedSkills.map((s) => ({
          label: s.skill,
          current: s.currentLevel,
          target: s.requiredLevel,
          status: 'Learned' as const,
        })),
        ...skillGap.missingSkills.map((m) => ({
          label: m.skill,
          current: m.currentLevel,
          target: m.targetLevel,
          status: 'Gap' as const,
        })),
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Header Control */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0B1426]">Skill Gap Analysis</h2>
          <p className="text-sm text-slate-600 mt-1">
            Comparing your {currentSkills.length} listed technical skills against requirements for{' '}
            <strong className="text-[#0B1426]">
              {selectedCareer || 'your target career'}
            </strong>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={handleRunAnalysis}
          disabled={loading}
          className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#0B1426] via-blue-800 to-indigo-700 text-white text-xs font-semibold hover:opacity-95 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          <span>{loading ? 'Analyzing Skills...' : 'Run Gemini Skill Gap Analysis'}</span>
        </button>
      </section>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {skillGap ? (
        <>
          {/* Readiness & Comparison Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-blue-700 mb-1">Overall Match</p>
                <h3 className="font-display text-lg font-bold text-[#0B1426]">
                  Role Readiness Score
                </h3>
                <div className="mt-6 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-extrabold text-[#0B1426] tabular-nums">
                    {skillGap.readinessScore}%
                  </span>
                  <span className="text-xs text-slate-500">entry-level benchmark</span>
                </div>
                <div className="mt-4 h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full"
                    style={{ width: `${skillGap.readinessScore}%` }}
                  />
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100 space-y-2.5">
                <p className="text-xs font-bold text-[#0B1426]">What to Learn Next</p>
                <ol className="space-y-2 text-xs text-slate-600">
                  {skillGap.nextToLearn.map((item, idx) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="font-mono font-bold text-blue-700 tabular-nums">
                        0{idx + 1}.
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
                <button
                  type="button"
                  onClick={() => onNavigate('learning')}
                  className="mt-3 w-full py-2.5 px-4 rounded-lg bg-[#0B1426] text-white text-xs font-semibold hover:bg-blue-900 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Build Study Plan for Gaps</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>

            {/* Visual Proficiency Chart */}
            <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0B1426]">
                    Current Proficiency vs. Target Requirement
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Solid gradient shows your current level; outline shows required benchmark
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500 shrink-0">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-2 rounded-xs bg-blue-700 inline-block" />
                    Current
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-2 rounded-xs bg-slate-300 inline-block" />
                    Required
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                {combinedChartItems.map((row) => (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{row.label}</span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {row.current}% / {row.target}%
                      </span>
                    </div>
                    <div className="relative h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-slate-300/70 rounded-full"
                        style={{ width: `${row.target}%` }}
                      />
                      <div
                        className={`relative h-full rounded-full ${
                          row.status === 'Learned'
                            ? 'bg-gradient-to-r from-blue-600 to-indigo-600'
                            : 'bg-amber-500'
                        }`}
                        style={{ width: `${row.current}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Learned vs Missing Detailed Lists */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <h3 className="font-display text-lg font-bold text-[#0B1426]">
                  Learned Skills ({skillGap.learnedSkills.length})
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {skillGap.learnedSkills.map((item) => (
                  <div key={item.skill} className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.skill}</p>
                      <p className="text-xs text-slate-500">{item.category}</p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                      {item.currentLevel}% ready
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 mb-4">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <h3 className="font-display text-lg font-bold text-[#0B1426]">
                  Missing Skills & Gaps ({skillGap.missingSkills.length})
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {skillGap.missingSkills.map((item) => (
                  <div key={item.skill} className="py-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-4">
                      <p className="text-sm font-semibold text-slate-900">{item.skill}</p>
                      <span
                        className={`text-xs font-semibold tabular-nums ${
                          item.priority === 'High'
                            ? 'text-red-700'
                            : item.priority === 'Medium'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {item.priority} Priority · Target {item.targetLevel}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.reason}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            Click &ldquo;Run Gemini Skill Gap Analysis&rdquo; to compare your profile skills against{' '}
            {selectedCareer || 'your target career'}.
          </p>
        </div>
      )}
    </div>
  );
}
