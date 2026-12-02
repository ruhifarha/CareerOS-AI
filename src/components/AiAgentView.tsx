import React, { useEffect, useRef, useState } from 'react';
import { Bot, Loader2, Send } from 'lucide-react';
import type { StudentWorkspace } from '../types/career.ts';

interface AiAgentViewProps {
  workspace: StudentWorkspace;
  onSendMessage: (message: string) => Promise<void>;
}

const QUICK_PROMPTS = [
  'What should I learn next based on my current skill gaps?',
  'Generate a personalized 7-day action plan for my target career',
  'Which portfolio project will help me most in final-year interviews?',
  'Review my saved goals and tell me where I stand right now',
];

function FormattedAgentText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={index} className="h-1" />;
        }
        const parts = trimmed.split(/(\*\*.*?\*\*)/g);
        return (
          <p key={index}>
            {parts.map((part, pIdx) =>
              part.startsWith('**') && part.endsWith('**') ? (
                <strong key={pIdx} className="font-semibold text-[#0B1426]">
                  {part.slice(2, -2)}
                </strong>
              ) : (
                <React.Fragment key={pIdx}>{part}</React.Fragment>
              )
            )}
          </p>
        );
      })}
    </div>
  );
}

export function AiAgentView({ workspace, onSendMessage }: AiAgentViewProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const allTasks = workspace.roadmap?.stages.flatMap((s) => s.tasks) ?? [];
  const completedCount = allTasks.filter((t) => t.completed).length;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [workspace.agentMessages.length, sending]);

  async function submitPrompt(promptText: string) {
    if (sending) return;
    const trimmed = promptText.trim();
    if (trimmed.length < 2) {
      setError('Please enter a career question or request (at least 2 characters).');
      return;
    }
    setError(null);
    setSending(true);
    try {
      await onSendMessage(trimmed);
      setInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Career Agent.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:h-[calc(100vh-148px)] min-h-[580px]">
      {/* Context Sidebar */}
      <aside className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between lg:overflow-y-auto">
        <div className="space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
            <div className="w-10 h-10 rounded-lg bg-[#0B1426] text-white flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1426]">
                CareerOS AI Agent
              </h2>
              <p className="text-xs text-slate-500">Grounded in your saved workspace</p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <p className="text-slate-500">Student</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {workspace.profile.name} · {workspace.profile.year}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Selected Career</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {workspace.selectedCareer || 'Not selected yet'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Roadmap Progress</p>
              <p className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                {completedCount}/{allTasks.length} milestones completed
              </p>
            </div>
            <div>
              <p className="text-slate-500">Readiness Score</p>
              <p className="font-mono font-semibold text-blue-700 mt-0.5 tabular-nums">
                {workspace.skillGap ? `${workspace.skillGap.readinessScore}%` : 'Pending analysis'}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-2">
            <p className="text-xs font-bold text-[#0B1426]">Suggested Prompts</p>
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={sending}
                onClick={() => submitPrompt(prompt)}
                className="w-full text-left p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs text-slate-700 font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Conversation Stream */}
      <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white flex flex-col overflow-hidden min-h-[460px] lg:min-h-0">
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {workspace.agentMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3.5 ${
                  msg.role === 'user'
                    ? 'bg-[#0B1426] text-white'
                    : 'bg-slate-50 border border-slate-200 text-slate-800'
                }`}
              >
                <p
                  className={`text-[11px] font-semibold mb-1.5 ${
                    msg.role === 'user' ? 'text-blue-200' : 'text-blue-700'
                  }`}
                >
                  {msg.role === 'user' ? workspace.profile.name : 'CareerOS AI Agent'}
                </p>
                {msg.role === 'user' ? (
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <FormattedAgentText text={msg.content} />
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="rounded-xl px-4 py-3 bg-slate-50 border border-slate-200 text-slate-600 text-xs flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
                <span>Reviewing your profile and crafting a personalized response...</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="mx-6 mb-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPrompt(input);
          }}
          className="p-4 border-t border-slate-200 bg-slate-50 flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about next skills, weekly action plans, interview prep, or projects..."
            className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-[#0B1426] via-blue-800 to-indigo-700 text-white text-xs font-semibold hover:opacity-95 inline-flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </section>
    </div>
  );
}
