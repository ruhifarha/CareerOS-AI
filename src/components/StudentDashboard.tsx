import React from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Circle,
  Compass,
  FolderGit2,
  Map,
  Calendar,
  TrendingUp,
} from 'lucide-react';
import type { AppPage, Opportunity, StudentWorkspace } from '../types/career.ts';

interface StudentDashboardProps {
  workspace: StudentWorkspace;
  opportunities: Opportunity[];
  onNavigate: (page: AppPage) => void;
  onToggleWeeklyGoal: (goalId: string) => Promise<void>;
  onToggleRoadmapTask: (taskId: string) => Promise<void>;
}

export function StudentDashboard({
  workspace,
  opportunities,
  onNavigate,
  onToggleWeeklyGoal,
  onToggleRoadmapTask,
}: StudentDashboardProps) {
  const { profile, selectedCareer, roadmap, skillGap, learningPlan, projects } = workspace;

  const allRoadmapTasks = roadmap?.stages.flatMap((s) => s.tasks) ?? [];
  const completedTasksCount = allRoadmapTasks.filter((t) => t.completed).length;
  const roadmapCompletionPct =
    allRoadmapTasks.length > 0
      ? Math.round((completedTasksCount / allRoadmapTasks.length) * 100)
      : 0;

  const learnedSkillsCount = skillGap?.learnedSkills.length ?? profile.technicalSkills.length;
  const missingSkillsCount = skillGap?.missingSkills.length ?? 0;

  const baseReadiness = skillGap?.readinessScore ?? (profile.technicalSkills.length > 0 ? 35 : 15);
  const blendedReadiness = Math.min(
    100,
    Math.round(baseReadiness * 0.75 + roadmapCompletionPct * 0.25)
  );

  const weeklyGoals = learningPlan?.weeklyGoals ?? [];
  const upcomingOpportunities = opportunities.slice(0, 3);
  const nextTasks = allRoadmapTasks.filter((t) => !t.completed).slice(0, 3);

  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (blendedReadiness / 100) * ringCircumference;

  return (
    <div className="space-y-6">
      {/* Welcome & Readiness Banner */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          {profile.isDemo && (
            <p className="text-xs font-semibold text-blue-700">
              Demo Data Preview · Changes you make here are saved to the demo workspace
            </p>
          )}
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1426] tracking-tight">
            Welcome back, {profile.name.split(' ')[0]}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {profile.degree} in {profile.branch} · {profile.year}
            {profile.college ? ` · ${profile.college}` : ''}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <span className="text-xs text-slate-500">Selected Career Track:</span>
            <span className="text-sm font-bold text-[#0B1426]">
              {selectedCareer || 'No career selected yet'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('discovery')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 underline underline-offset-4 cursor-pointer"
            >
              {selectedCareer ? 'Change or Re-assess' : 'Take 10-Question Discovery'}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-5 p-4 rounded-xl bg-slate-50 border border-slate-200 shrink-0">
          <div className="relative w-24 h-24 flex items-center justify-center">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
              <circle
                cx="48"
                cy="48"
                r={ringRadius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="8"
              />
              <circle
                cx="48"
                cy="48"
                r={ringRadius}
                fill="none"
                stroke="url(#readinessGrad)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
              <defs>
                <linearGradient id="readinessGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#1D4ED8" />
                  <stop offset="100%" stopColor="#6D28D9" />
                </linearGradient>
              </defs>
            </svg>
            <span className="absolute font-mono text-lg font-bold text-[#0B1426] tabular-nums">
              {blendedReadiness}%
            </span>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Career Readiness</p>
            <p className="font-display text-base font-bold text-[#0B1426] mt-0.5">
              {blendedReadiness >= 75
                ? 'Interview Ready'
                : blendedReadiness >= 45
                ? 'Building Momentum'
                : 'Foundation Phase'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('skill-gap')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 mt-1.5 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Inspect Skill Gap</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </section>

      {/* 4 Key Metrics Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('skill-gap')}
          className="text-left rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Skills Completed</span>
            <TrendingUp className="w-4 h-4 text-blue-700" />
          </div>
          <p className="font-mono text-2xl font-bold text-[#0B1426] tabular-nums">
            {learnedSkillsCount}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {missingSkillsCount > 0
              ? `${missingSkillsCount} priority gaps identified`
              : `${profile.technicalSkills.length} technical skills logged`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('roadmap')}
          className="text-left rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Roadmap Progress</span>
            <Map className="w-4 h-4 text-indigo-700" />
          </div>
          <p className="font-mono text-2xl font-bold text-[#0B1426] tabular-nums">
            {completedTasksCount}/{allRoadmapTasks.length}
          </p>
          <div className="mt-2 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full"
              style={{ width: `${roadmapCompletionPct}%` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('learning')}
          className="text-left rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Weekly Study Capacity</span>
            <Compass className="w-4 h-4 text-blue-700" />
          </div>
          <p className="font-mono text-2xl font-bold text-[#0B1426] tabular-nums">
            {profile.weeklyHoursAvailable} hrs
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {weeklyGoals.filter((g) => g.completed).length}/{weeklyGoals.length} weekly goals done
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('projects')}
          className="text-left rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Portfolio Projects</span>
            <FolderGit2 className="w-4 h-4 text-indigo-700" />
          </div>
          <p className="font-mono text-2xl font-bold text-[#0B1426] tabular-nums">
            {projects.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {projects.length > 0 ? 'Guided builds ready' : 'Generate tailored projects'}
          </p>
        </button>
      </section>

      {/* Main 2-column Grid: Roadmap + Weekly Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Current Roadmap Milestones */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0B1426]">
                  Current Roadmap Milestones
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {roadmap
                    ? `${roadmap.careerTitle} · ${roadmap.totalDuration}`
                    : 'Generate a personalized 3-stage roadmap for your career'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap cursor-pointer"
              >
                Full Roadmap
              </button>
            </div>

            {nextTasks.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {nextTasks.map((task) => (
                  <div key={task.id} className="py-3.5 flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleRoadmapTask(task.id)}
                      aria-label={`Mark ${task.title} complete`}
                      className="mt-0.5 text-slate-400 hover:text-blue-700 transition-colors cursor-pointer shrink-0"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900">{task.title}</p>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{task.description}</p>
                      <p className="text-[11px] text-slate-400 mt-1.5 font-mono tabular-nums">
                        {task.estimatedHours}h · {task.course}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg">
                <p className="text-sm font-medium text-slate-700">
                  {roadmap
                    ? 'All current roadmap milestones are completed!'
                    : 'No roadmap generated yet.'}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('roadmap')}
                  className="mt-3 px-4 py-2 rounded-lg bg-[#0B1426] text-white text-xs font-semibold hover:bg-blue-900 cursor-pointer"
                >
                  Open Career Roadmap
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Weekly Goals & AI Career Agent Shortcut */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0B1426]">Weekly Goals</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Check off sprint targets as you study
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('learning')}
                className="text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap cursor-pointer"
              >
                Learning Plan
              </button>
            </div>

            {weeklyGoals.length > 0 ? (
              <div className="space-y-2.5">
                {weeklyGoals.map((goal) => (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => onToggleWeeklyGoal(goal.id)}
                    className="w-full text-left p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors flex items-start gap-3 cursor-pointer"
                  >
                    {goal.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium ${
                          goal.completed ? 'line-through text-slate-400' : 'text-slate-800'
                        }`}
                      >
                        {goal.title}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5 tabular-nums">
                        Target: {goal.targetHours} hrs
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center border border-dashed border-slate-200 rounded-lg">
                <p className="text-xs text-slate-500 mb-3">No weekly study plan created yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('learning')}
                  className="px-4 py-2 rounded-lg bg-[#0B1426] text-white text-xs font-semibold hover:bg-blue-900 cursor-pointer"
                >
                  Generate Learning Plan
                </button>
              </div>
            )}
          </section>

          {/* AI Career Agent Shortcut */}
          <section className="rounded-xl bg-gradient-to-br from-[#0B1426] via-[#132447] to-[#312E81] text-white p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-blue-300 mb-1">AI Career Agent</p>
                <h3 className="font-display text-lg font-bold">
                  Need a custom weekly plan or skill check?
                </h3>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  Your Gemini mentor knows your saved profile, target role, and remaining tasks.
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-blue-200" />
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('agent')}
              className="mt-5 w-full py-2.5 px-4 rounded-lg bg-white text-[#0B1426] text-xs font-bold hover:bg-slate-100 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Open AI Career Agent</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </section>
        </div>
      </div>

      {/* Bottom 2-column Row: Recommended Projects & Upcoming Opportunities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h3 className="font-display text-lg font-bold text-[#0B1426]">Recommended Projects</h3>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
            >
              View All
            </button>
          </div>
          {projects.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {projects.slice(0, 3).map((proj) => {
                const doneSteps = proj.steps.filter((s) => s.completed).length;
                return (
                  <div key={proj.id} className="py-3.5 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{proj.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {proj.difficulty} · {proj.technologies.slice(0, 4).join(' / ')}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-slate-500 shrink-0 tabular-nums">
                      {doneSteps}/{proj.steps.length} steps
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center border border-dashed border-slate-200 rounded-lg">
              <p className="text-xs text-slate-500 mb-3">No project recommendations yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="px-4 py-2 rounded-lg bg-[#0B1426] text-white text-xs font-semibold cursor-pointer"
              >
                Generate Projects
              </button>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-700" />
              <h3 className="font-display text-lg font-bold text-[#0B1426]">
                Upcoming Opportunities
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('opportunities')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
            >
              Manage & Add
            </button>
          </div>
          {upcomingOpportunities.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {upcomingOpportunities.map((opp) => {
                const appStatus = workspace.applications.find(
                  (a) => a.opportunityId === opp.id
                )?.status;
                return (
                  <div key={opp.id} className="py-3.5 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{opp.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {opp.category} · {opp.organizer} ·{' '}
                        <span
                          className={
                            opp.isSample ? 'text-amber-700 font-medium' : 'text-emerald-700 font-medium'
                          }
                        >
                          {opp.isSample ? 'Sample Data' : 'Verified Entry'}
                        </span>
                        {appStatus ? ` · ${appStatus}` : ''}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-slate-600 shrink-0 tabular-nums">
                      {opp.deadline}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center border border-dashed border-slate-200 rounded-lg">
              <p className="text-xs text-slate-500 mb-3">No opportunities tracked yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('opportunities')}
                className="px-4 py-2 rounded-lg bg-[#0B1426] text-white text-xs font-semibold cursor-pointer"
              >
                Explore & Add Opportunities
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
