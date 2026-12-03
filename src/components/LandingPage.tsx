import React, { useState } from 'react';
import {
  ArrowRight,
  Compass,
  Map,
  BarChart3,
  BookOpen,
  FolderGit2,
  Calendar,
  Bot,
  CheckCircle2,
} from 'lucide-react';

interface LandingPageProps {
  onGetStarted: () => void | Promise<void>;
  onExploreDemo: (initialTab?: 'discovery' | 'dashboard') => Promise<void>;
  onOpenAuth?: () => void;
}

export function LandingPage({ onGetStarted, onExploreDemo, onOpenAuth }: LandingPageProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const [featureImgError, setFeatureImgError] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [loadingStart, setLoadingStart] = useState(false);
  const [navError, setNavError] = useState<string | null>(null);

  async function handleDemoLaunch(tab: 'discovery' | 'dashboard') {
    setNavError(null);
    setLoadingDemo(true);
    try {
      await onExploreDemo(tab);
    } catch (err) {
      setNavError(err instanceof Error ? err.message : 'Unable to open demo workspace.');
    } finally {
      setLoadingDemo(false);
    }
  }

  async function handleGetStartedClick() {
    setNavError(null);
    setLoadingStart(true);
    try {
      await onGetStarted();
    } catch (err) {
      setNavError(err instanceof Error ? err.message : 'Unable to open student dashboard.');
    } finally {
      setLoadingStart(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-extrabold tracking-tight text-[#0B1426] whitespace-nowrap shrink-0"
          >
            CareerOS
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#how-it-works"
              className="hover:text-[#0B1426] transition-colors whitespace-nowrap shrink-0"
            >
              How it Works
            </a>
            <a
              href="#modules"
              className="hover:text-[#0B1426] transition-colors whitespace-nowrap shrink-0"
            >
              Modules
            </a>
            <a
              href="#careers-preview"
              className="hover:text-[#0B1426] transition-colors whitespace-nowrap shrink-0"
            >
              Explore Careers
            </a>
            <button
              type="button"
              onClick={() => handleDemoLaunch('dashboard')}
              className="hover:text-[#0B1426] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Demo Workspace
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => void handleGetStartedClick()}
              disabled={loadingStart}
              className="px-4 py-2 rounded-lg bg-[#0B1426] text-white text-sm font-semibold hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {loadingStart ? 'Opening...' : 'Get Started'}
            </button>
          </div>
        </div>
      </header>

      {navError && (
        <div className="bg-red-50 border-b border-red-200 px-6 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 text-xs font-medium text-red-700">
            <span>{navError}</span>
            <button
              type="button"
              onClick={() => setNavError(null)}
              className="underline font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-slate-200 bg-gradient-to-b from-slate-50/70 to-white">
          <div className="max-w-7xl mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-blue-700 mb-4">
                CareerOS · From Career Confusion to Career Clarity
              </p>
              <h1
                className="font-display font-extrabold text-[#0B1426] tracking-tight leading-[1.08] mb-6"
                style={{ fontSize: 'clamp(2.5rem, 4.2vw, 3.85rem)', textWrap: 'balance' }}
              >
                Your Career. Your Future.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
                A structured personal career operating system for college and final-year students.
                Discover high-fit career tracks, measure skill gaps against real role expectations,
                and follow an AI-tailored roadmap from coursework to job readiness.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => void handleGetStartedClick()}
                  disabled={loadingStart}
                  className="px-6 py-3 rounded-lg bg-gradient-to-r from-[#0B1426] via-blue-800 to-indigo-700 text-white text-sm font-semibold hover:opacity-95 transition-opacity inline-flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <span>{loadingStart ? 'Opening Dashboard...' : 'Get Started'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLaunch('discovery')}
                  disabled={loadingDemo}
                  className="px-6 py-3 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  {loadingDemo ? 'Loading Demo...' : 'Explore Careers'}
                </button>
              </div>

              <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-3 gap-6 max-w-lg">
                <div>
                  <p className="font-mono text-2xl font-bold text-[#0B1426] tabular-nums">10</p>
                  <p className="text-xs text-slate-500 mt-1">Assessment dimensions</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-[#0B1426] tabular-nums">3 Stages</p>
                  <p className="text-xs text-slate-500 mt-1">Beginner to Advanced</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-[#0B1426] tabular-nums">1-on-1</p>
                  <p className="text-xs text-slate-500 mt-1">Context-aware AI agent</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-[#0B1426] relative min-h-[340px]">
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/hero_careeros_workspace_1796227099399.jpg"
                    alt="University students collaborating on career projects in a bright studio"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0B1426] via-blue-950 to-indigo-900 p-10 flex flex-col justify-end text-white">
                    <p className="font-display text-2xl font-bold">
                      Structured Student Career Execution
                    </p>
                    <p className="text-sm text-slate-300 mt-2">
                      Assessment, skill gap mapping, roadmaps, and guided portfolio builds in one workspace.
                    </p>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B1426]/90 via-[#0B1426]/45 to-transparent p-6 text-white">
                  <p className="text-xs text-blue-200 font-medium">
                    Built for B.Tech, B.S., and Final-Year Graduates
                  </p>
                  <p className="text-sm font-semibold mt-1">
                    Turn scattered tutorials into a measurable weekly career plan.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How CareerOS Works */}
        <section id="how-it-works" className="py-20 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-14">
              <p className="text-xs font-semibold text-blue-700 mb-2">Workflow</p>
              <h2 className="font-display text-3xl font-bold text-[#0B1426] tracking-tight">
                How CareerOS turns uncertainty into weekly execution
              </h2>
              <p className="text-slate-600 mt-3 leading-relaxed">
                Every student starts with different coursework and strengths. CareerOS connects your
                academic background directly to target roles, concrete gaps, and buildable proof.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                {
                  step: '01. Student Profile',
                  title: 'Capture your baseline',
                  body: 'Record your college, degree, branch, existing technical and soft skills, and weekly study hours.',
                },
                {
                  step: '02. Career Discovery',
                  title: 'Take the 10-question diagnostic',
                  body: 'Gemini analyzes your subjects, strengths, and work preferences to recommend 3 fitting careers.',
                },
                {
                  step: '03. Gap & Roadmap',
                  title: 'Close high-priority skill gaps',
                  body: 'Compare current skills against role expectations and check off Beginner, Intermediate, and Advanced milestones.',
                },
                {
                  step: '04. Projects & AI Mentor',
                  title: 'Ship proof and prepare weekly',
                  body: 'Build guided portfolio projects, track verified opportunities, and plan weekly sprints with your AI Career Agent.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="p-6 rounded-xl border border-slate-200 bg-white flex flex-col justify-between"
                >
                  <div>
                    <p className="font-mono text-xs font-semibold text-blue-700 mb-3">
                      {item.step}
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#0B1426] mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Core Modules Asymmetric Bento */}
        <section id="modules" className="py-20 bg-slate-50 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-blue-700 mb-2">Platform Capabilities</p>
                <h2 className="font-display text-3xl font-bold text-[#0B1426] tracking-tight">
                  Nine integrated modules built for student clarity
                </h2>
              </div>
              <button
                type="button"
                onClick={() => handleDemoLaunch('dashboard')}
                className="px-5 py-2.5 rounded-lg bg-[#0B1426] text-white text-sm font-semibold hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Demo Dashboard
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden grid grid-cols-1 sm:grid-cols-2">
                <div className="p-8 flex flex-col justify-between">
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-5">
                      <Map className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#0B1426] mb-3">
                      Personalized 3-Stage Career Roadmaps
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Select any recommended role to generate Beginner, Intermediate, and Advanced
                      milestones with courses, estimated study hours, and live completion tracking.
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 mt-6">
                    Beginner · Intermediate · Advanced · Saved Progress
                  </p>
                </div>
                <div className="min-h-[240px] bg-slate-100">
                  {!featureImgError ? (
                    <img
                      src="/src/assets/images/feature_roadmap_visual_1796227098886.jpg"
                      alt="Structured career planning notebook and laptop on minimalist desk"
                      referrerPolicy="no-referrer"
                      onError={() => setFeatureImgError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-950 to-indigo-900 p-6 flex items-end text-white">
                      <span className="text-sm font-medium">3-Stage Curriculum View</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-[#0B1426] text-white p-8 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-blue-600/20 text-blue-300 flex items-center justify-center mb-5">
                    <Bot className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-xl font-bold mb-3">
                    Context-Aware AI Career Agent
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Unlike generic chatbots, your CareerOS Agent reads your saved profile, target
                    career, missing skills, and completed milestones to generate actionable weekly
                    plans and answer technical prep questions.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-slate-800 space-y-2 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
                    <span>Knows your branch, graduation year, and current stack</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
                    <span>Remembers saved weekly goals and roadmap progress</span>
                  </div>
                </div>
              </div>

              {[
                {
                  icon: Compass,
                  title: '10-Question Career Discovery',
                  desc: 'Evaluate interests, favourite college subjects, and strengths with Gemini explanations for top 3 career matches.',
                },
                {
                  icon: BarChart3,
                  title: 'Visual Skill Gap Analysis',
                  desc: 'Compare learned vs. required competencies using clear charts, readiness bars, and prioritized next steps.',
                },
                {
                  icon: BookOpen,
                  title: 'Learning & Coding Challenges',
                  desc: 'Curated courses paired with Monday-Saturday study blocks and practical coding deliverables.',
                },
                {
                  icon: FolderGit2,
                  title: 'Portfolio Project Builder',
                  desc: 'Step-by-step project guides matched to your target career and missing skills so every build strengthens your resume.',
                },
                {
                  icon: Calendar,
                  title: 'Verified Opportunities Tracker',
                  desc: 'Browse clearly labeled sample events and add verified hackathons, internships, workshops, and competitions.',
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6"
                  >
                    <div className="w-9 h-9 rounded-lg bg-slate-100 text-[#0B1426] flex items-center justify-center mb-4">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0B1426] mb-2">
                      {card.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{card.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Explore Careers CTA */}
        <section id="careers-preview" className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-6">
            <div className="rounded-2xl bg-gradient-to-r from-[#0B1426] via-[#132447] to-[#28266E] text-white p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-blue-300 mb-2">
                  Ready for Clarity Before Graduation
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  Start with your own student profile or inspect the full Demo Workspace.
                </h2>
                <p className="text-sm text-slate-300 mt-3 leading-relaxed">
                  Register a persistent student account in seconds, or explore Maya Lin’s final-year
                  demo workspace with pre-loaded assessments, skill charts, and AI roadmaps.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenAuth) {
                      onOpenAuth();
                    } else {
                      void handleGetStartedClick();
                    }
                  }}
                  className="px-6 py-3 rounded-lg bg-white text-[#0B1426] text-sm font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Create Student Account
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLaunch('discovery')}
                  className="px-6 py-3 rounded-lg border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Try Career Discovery
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p className="font-display font-bold text-[#0B1426]">
            CareerOS – From Career Confusion to Career Clarity
          </p>
          <p>Built for college and final-year students · AI-powered career architecture</p>
        </div>
      </footer>
    </div>
  );
}
