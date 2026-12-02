import React, { useState } from 'react';
import { Bookmark, CheckCircle2, ExternalLink, Loader2, Plus, Trash2 } from 'lucide-react';
import type { ApplicationRecord, ApplicationStatus, Opportunity } from '../types/career.ts';

interface OpportunitiesViewProps {
  opportunities: Opportunity[];
  applications: ApplicationRecord[];
  onAddOpportunity: (payload: {
    title: string;
    category: Opportunity['category'];
    organizer: string;
    eligibility: string;
    deadline: string;
    applicationUrl: string;
  }) => Promise<void>;
  onToggleSave: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onUpsertApplication: (application: ApplicationRecord) => Promise<void>;
  onDeleteApplication: (opportunityId: string) => Promise<void>;
}

const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Planned',
  'Applied',
  'Interviewing',
  'Offer',
  'Rejected',
];

function getStatusColor(status: ApplicationStatus): string {
  switch (status) {
    case 'Offer':
      return 'text-emerald-700';
    case 'Interviewing':
      return 'text-indigo-700';
    case 'Applied':
      return 'text-blue-700';
    case 'Rejected':
      return 'text-red-700';
    default:
      return 'text-slate-600';
  }
}

export function OpportunitiesView({
  opportunities,
  applications,
  onAddOpportunity,
  onToggleSave,
  onDelete,
  onUpsertApplication,
  onDeleteApplication,
}: OpportunitiesViewProps) {
  const [filter, setFilter] = useState<
    'All' | Opportunity['category'] | 'Saved' | 'Applications'
  >('All');
  const [showAddForm, setShowAddForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Opportunity['category']>('Hackathon');
  const [organizer, setOrganizer] = useState('');
  const [eligibility, setEligibility] = useState('');
  const [deadline, setDeadline] = useState('');
  const [applicationUrl, setApplicationUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingAppId, setSavingAppId] = useState<string | null>(null);

  const applicationByOppId = new Map(applications.map((a) => [a.opportunityId, a]));

  const filtered = opportunities.filter((opp) => {
    if (filter === 'All') return true;
    if (filter === 'Saved') return opp.saved;
    if (filter === 'Applications') return false;
    return opp.category === filter;
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onAddOpportunity({
        title,
        category,
        organizer,
        eligibility,
        deadline,
        applicationUrl,
      });
      setTitle('');
      setOrganizer('');
      setEligibility('');
      setDeadline('');
      setApplicationUrl('');
      setShowAddForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save opportunity.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTrackOrChangeStatus(opp: Opportunity, nextStatus: ApplicationStatus) {
    setError(null);
    setSavingAppId(opp.id);
    try {
      const existing = applicationByOppId.get(opp.id);
      const today = new Date().toISOString().slice(0, 10);
      await onUpsertApplication({
        id: existing?.id || `app-${opp.id}`,
        opportunityId: opp.id,
        opportunityTitle: opp.title,
        organizer: opp.organizer,
        category: opp.category,
        status: nextStatus,
        notes: existing?.notes || '',
        appliedDate: existing?.appliedDate || (nextStatus === 'Applied' ? today : ''),
        applicationUrl: opp.applicationUrl,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update application status.');
    } finally {
      setSavingAppId(null);
    }
  }

  async function handleSaveApplicationNotes(app: ApplicationRecord) {
    setError(null);
    setSavingAppId(app.opportunityId);
    try {
      await onUpsertApplication({
        ...app,
        notes: noteDraft.trim(),
        updatedAt: new Date().toISOString(),
      });
      setEditingNoteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save application notes.');
    } finally {
      setSavingAppId(null);
    }
  }

  async function handleStatusChange(app: ApplicationRecord, nextStatus: ApplicationStatus) {
    setError(null);
    setSavingAppId(app.opportunityId);
    try {
      await onUpsertApplication({
        ...app,
        status: nextStatus,
        appliedDate:
          app.appliedDate || (nextStatus === 'Applied' ? new Date().toISOString().slice(0, 10) : ''),
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update application status.');
    } finally {
      setSavingAppId(null);
    }
  }

  async function handleRemoveApplication(opportunityId: string) {
    setError(null);
    setSavingAppId(opportunityId);
    try {
      await onDeleteApplication(opportunityId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove application entry.');
    } finally {
      setSavingAppId(null);
    }
  }

  async function handleToggleBookmark(id: string) {
    setError(null);
    try {
      await onToggleSave(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update saved state.');
    }
  }

  async function handleDeleteOpportunityCard(id: string) {
    setError(null);
    try {
      await onDelete(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete opportunity.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Filter Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0B1426]">
              Opportunities & Applications Tracker
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Pre-loaded items are clearly marked as <strong className="text-amber-700">Sample Data</strong>. Add verified opportunities and track your application pipeline.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-[#0B1426] via-blue-800 to-indigo-700 text-white text-xs font-semibold hover:opacity-95 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{showAddForm ? 'Close Form' : 'Add Verified Opportunity'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit max-w-full">
          {(
            ['All', 'Hackathon', 'Internship', 'Workshop', 'Competition', 'Saved', 'Applications'] as const
          ).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'Applications' ? `Applications (${applications.length})` : tab}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Add Verified Opportunity Form */}
      {showAddForm && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="font-display text-base font-bold text-[#0B1426] mb-4">
            Add Verified Opportunity
          </h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Campus Summer Software Engineering Fellowship"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Opportunity['category'])}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Hackathon">Hackathon</option>
                <option value="Internship">Internship</option>
                <option value="Workshop">Workshop</option>
                <option value="Competition">Competition</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Organizer
              </label>
              <input
                type="text"
                required
                value={organizer}
                onChange={(e) => setOrganizer(e.target.value)}
                placeholder="e.g. University Career Center / Official Host"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Application Deadline
              </label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Eligibility
              </label>
              <input
                type="text"
                required
                value={eligibility}
                onChange={(e) => setEligibility(e.target.value)}
                placeholder="e.g. 3rd and Final Year CS/IT students"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Official Application Link
              </label>
              <input
                type="url"
                required
                value={applicationUrl}
                onChange={(e) => setApplicationUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-2 flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-lg bg-[#0B1426] text-white text-xs font-semibold hover:bg-blue-900 inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Verified Opportunity</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Applications Tab vs Opportunities Grid */}
      {filter === 'Applications' ? (
        <section className="space-y-4">
          {applications.length > 0 ? (
            applications.map((app) => {
              const isEditing = editingNoteId === app.opportunityId;
              const isSaving = savingAppId === app.opportunityId;
              return (
                <article
                  key={app.opportunityId}
                  className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">
                        {app.category} ·{' '}
                        <span className={getStatusColor(app.status)}>{app.status}</span>
                        {app.appliedDate ? ` · Date: ${app.appliedDate}` : ''}
                      </p>
                      <h3 className="font-display text-lg font-bold text-[#0B1426] mt-1">
                        {app.opportunityTitle}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">{app.organizer}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={app.status}
                        disabled={isSaving}
                        onChange={(e) =>
                          void handleStatusChange(app, e.target.value as ApplicationStatus)
                        }
                        aria-label={`Application status for ${app.opportunityTitle}`}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        {APPLICATION_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleRemoveApplication(app.opportunityId)}
                        aria-label="Remove application entry"
                        className="p-2 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <textarea
                        rows={2}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="Add resume version, referral contact, or next interview step..."
                        className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(null)}
                          className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleSaveApplicationNotes(app)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#0B1426] text-white text-xs font-semibold hover:bg-blue-900 cursor-pointer disabled:opacity-60"
                        >
                          {isSaving ? 'Saving...' : 'Save Note'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-slate-600">
                        {app.notes || 'No application notes added yet.'}
                      </p>
                      <div className="flex items-center gap-4 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(app.opportunityId);
                            setNoteDraft(app.notes);
                          }}
                          className="text-xs font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
                        >
                          {app.notes ? 'Edit Note' : 'Add Note'}
                        </button>
                        <a
                          href={app.applicationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#0B1426]"
                        >
                          <span>Portal</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No tracked applications yet. Click &ldquo;Track Application&rdquo; on any opportunity card to log your progress.
            </div>
          )}
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.length > 0 ? (
            filtered.map((opp) => {
              const tracked = applicationByOppId.get(opp.id);
              const isSaving = savingAppId === opp.id;
              return (
                <div
                  key={opp.id}
                  className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-xs font-semibold text-slate-500">
                        {opp.category} ·{' '}
                        <span className={opp.isSample ? 'text-amber-700' : 'text-emerald-700'}>
                          {opp.isSample ? 'Sample Data' : 'Verified Opportunity'}
                        </span>
                      </p>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleToggleBookmark(opp.id)}
                          aria-label={opp.saved ? 'Remove bookmark' : 'Save opportunity'}
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                            opp.saved
                              ? 'border-blue-200 bg-blue-50 text-blue-700'
                              : 'border-slate-200 text-slate-400 hover:text-slate-700'
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                        </button>
                        {!opp.isSample && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteOpportunityCard(opp.id)}
                            aria-label="Delete verified opportunity"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#0B1426]">{opp.title}</h3>
                    <p className="text-xs text-slate-600">
                      <strong className="text-slate-800">Organizer:</strong> {opp.organizer}
                    </p>
                    <p className="text-xs text-slate-600">
                      <strong className="text-slate-800">Eligibility:</strong> {opp.eligibility}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      Deadline: {opp.deadline}
                    </span>
                    <div className="flex items-center gap-3">
                      {tracked ? (
                        <button
                          type="button"
                          onClick={() => setFilter('Applications')}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{tracked.status}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleTrackOrChangeStatus(opp, 'Applied')}
                          className="px-2.5 py-1 rounded-md border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                        >
                          {isSaving ? 'Saving...' : 'Track Application'}
                        </button>
                      )}
                      <a
                        href={opp.applicationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
                      >
                        <span>Apply / Details</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="md:col-span-2 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No opportunities match the current filter.
            </div>
          )}
        </section>
      )}
    </div>
  );
}
