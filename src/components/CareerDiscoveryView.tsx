import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { ASSESSMENT_QUESTIONS } from '../data/demoData.ts';
import type { CareerRecommendation } from '../types/career.ts';

interface CareerDiscoveryViewProps {
  initialAnswers: Record<string, string>;
  recommendations: CareerRecommendation[];
  selectedCareer: string;
  onAnalyzeAnswers: (answers: Record<string, string>) => Promise<void>;
  onSelectCareerAndBuildRoadmap: (careerTitle: string) => Promise<void>;
}

export function CareerDiscoveryView({
  initialAnswers,
  recommendations,
  selectedCareer,
  onAnalyzeAnswers,
  onSelectCareerAndBuildRoadmap,
}: CareerDiscoveryViewProps) {
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'wizard' | 'all'>('wizard');
  const [analyzing, setAnalyzing] = useState(false);
  const [selectingCareer, setSelectingCareer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAnswers(initialAnswers);
  }, [initialAnswers]);

  const answeredCount = ASSESSMENT_QUESTIONS.filter((q) => Boolean(answers[q.id])).length;
  const currentQuestion = ASSESSMENT_QUESTIONS[currentIndex];

  async function handleRunAnalysis() {
    if (answeredCount < ASSESSMENT_QUESTIONS.length) {
      setError(`Please answer all 10 questions (${answeredCount}/10 completed).`);
      return;
    }
    setError(null);
    setAnalyzing(true);
    try {
      await onAnalyzeAnswers(answers);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze assessment.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSelect(careerTitle: string) {
    setError(null);
    setSelectingCareer(careerTitle);
    try {
      await onSelectCareerAndBuildRoadmap(careerTitle);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to select career.');
    } finally {
      setSelectingCareer(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Assessment Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0B1426]">
              10-Question Career Discovery Assessment
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Gemini evaluates your academic interests, favourite subjects, and natural strengths to
              recommend 3 optimal career tracks.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('wizard')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'wizard'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Step-by-Step
            </button>
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              View All 10
            </button>
          </div>
        </div>

        {/* Progress strip */}
        <div className="py-4 flex items-center justify-between gap-4">
          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full transition-all"
              style={{ width: `${(answeredCount / ASSESSMENT_QUESTIONS.length) * 100}%` }}
            />
          </div>
          <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums shrink-0">
            {answeredCount} / 10 Answered
          </span>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {viewMode === 'wizard' ? (
          <div className="mt-2 space-y-6">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold text-blue-700">
                Question {currentIndex + 1} of 10 · {currentQuestion.category}
              </span>
              <div className="flex items-center gap-1.5">
                {ASSESSMENT_QUESTIONS.map((q, idx) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Jump to question ${idx + 1}`}
                    className={`w-6 h-6 rounded text-[11px] font-mono tabular-nums transition-colors cursor-pointer ${
                      idx === currentIndex
                        ? 'bg-[#0B1426] text-white font-bold'
                        : answers[q.id]
                        ? 'bg-blue-100 text-blue-800 font-semibold'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <h3 className="font-display text-lg font-bold text-[#0B1426]">
              {currentQuestion.prompt}
            </h3>

            <div className="space-y-2.5">
              {currentQuestion.options.map((opt) => {
                const selected = answers[currentQuestion.id] === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }));
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition-colors flex items-center justify-between gap-4 cursor-pointer ${
                      selected
                        ? 'border-blue-600 bg-blue-50/70 text-[#0B1426]'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className="text-sm font-medium">{opt}</span>
                    {selected && <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>

              {currentIndex < ASSESSMENT_QUESTIONS.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((i) => Math.min(ASSESSMENT_QUESTIONS.length - 1, i + 1))
                  }
                  className="px-5 py-2 rounded-lg bg-[#0B1426] text-white text-xs font-semibold hover:bg-blue-900 cursor-pointer"
                >
                  Next Question
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRunAnalysis}
                  disabled={analyzing}
                  className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-[#0B1426] via-blue-800 to-indigo-700 text-white text-xs font-semibold hover:opacity-95 inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {analyzing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {analyzing ? 'Analyzing with Gemini...' : 'Analyze Answers with Gemini AI'}
                  </span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-6">
            {ASSESSMENT_QUESTIONS.map((q, idx) => (
              <div key={q.id} className="pb-5 border-b border-slate-100 last:border-b-0">
                <p className="text-xs font-semibold text-blue-700 mb-1">
                  {idx + 1}. {q.category}
                </p>
                <p className="text-sm font-bold text-[#0B1426] mb-3">{q.prompt}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt) => {
                    const selected = answers[q.id] === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className={`text-left p-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                          selected
                            ? 'border-blue-600 bg-blue-50 text-[#0B1426]'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleRunAnalysis}
                disabled={analyzing}
                className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-[#0B1426] via-blue-800 to-indigo-700 text-white text-sm font-semibold hover:opacity-95 inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {analyzing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>
                  {analyzing ? 'Analyzing with Gemini...' : 'Analyze Answers with Gemini AI'}
                </span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Recommended Career Paths */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0B1426]">
              Top 3 Recommended Career Paths
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a recommended career to generate your personalized 3-stage roadmap.
            </p>
          </div>
        </div>

        {recommendations.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {recommendations.map((rec) => {
              const isSelected = selectedCareer === rec.title;
              const isSelecting = selectingCareer === rec.title;
              return (
                <div
                  key={rec.id}
                  className={`rounded-xl border p-6 flex flex-col justify-between bg-white ${
                    isSelected ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="font-display text-lg font-bold text-[#0B1426]">
                        {rec.title}
                      </h4>
                      <span className="font-mono text-sm font-bold text-blue-700 tabular-nums shrink-0">
                        {rec.matchPercentage}% fit
                      </span>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">{rec.summary}</p>

                    <div className="pt-3 border-t border-slate-100">
                      <p className="text-xs font-semibold text-slate-900 mb-1">
                        Why this fits your profile
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed">{rec.whyRecommended}</p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-900 mb-1">Core Skills</p>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {rec.requiredSkills.join(' · ')}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-900 mb-1">Entry Roles</p>
                      <p className="text-xs text-slate-500">{rec.entryRoles.join(' · ')}</p>
                    </div>
                  </div>

                  <div className="pt-5 mt-5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleSelect(rec.title)}
                      disabled={isSelecting}
                      className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                          : 'bg-[#0B1426] text-white hover:bg-blue-900'
                      }`}
                    >
                      {isSelecting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <>
                          <span>
                            {isSelected
                              ? 'Selected · Build / View Roadmap'
                              : 'Select Career & Build Roadmap'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              Complete the 10-question assessment above and click &ldquo;Analyze Answers with Gemini AI&rdquo; to unlock your 3 tailored career recommendations.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
