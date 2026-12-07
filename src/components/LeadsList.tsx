import { Phone, Wrench, Clock, StickyNote, Trash2, CircleCheck } from 'lucide-react';
import type { Lead } from '@/lib/types';

interface LeadsListProps {
  leads: Lead[];
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: string) => void;
}

const STATUSES = ['new', 'contacted', 'booked', 'archived'];

export default function LeadsList({ leads, onDelete, onStatusChange }: LeadsListProps) {
  const sorted = [...leads].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-white">Captured Leads</h2>
        <p className="text-xs text-slate-400">
          Saved securely to your account — they stay here even after closing the app.
        </p>
      </div>

      {sorted.length === 0 && (
        <div className="text-center py-16 text-slate-500">
          <Phone className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">No leads yet. Complete a simulated call to capture one.</p>
        </div>
      )}

      {sorted.map((lead) => (
        <div
          key={lead.id}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 hover:border-slate-700 transition-colors"
        >
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <p className="font-semibold text-white">{lead.caller_name || 'Unnamed caller'}</p>
              <p className="text-xs text-slate-500">
                {new Date(lead.created_at).toLocaleString('en-CA', {
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={lead.status}
                onChange={(e) => onStatusChange(lead.id, e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-300 px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-500 capitalize"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                onClick={() => onDelete(lead.id)}
                title="Delete lead"
                className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-2 text-sm text-slate-300">
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-teal-400 shrink-0" />
              {lead.caller_phone || '—'}
            </div>
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-teal-400 shrink-0" />
              {lead.service_requested || '—'}
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-400 shrink-0" />
              <span className="capitalize">{lead.urgency || 'not stated'}</span>
            </div>
            {lead.status !== 'new' && (
              <div className="flex items-center gap-2 text-teal-400">
                <CircleCheck className="w-4 h-4 shrink-0" />
                <span className="capitalize">{lead.status}</span>
              </div>
            )}
          </div>

          {lead.job_details && (
            <div className="flex items-start gap-2 mt-3 text-sm text-slate-300 bg-slate-800/40 rounded-lg p-3">
              <StickyNote className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              {lead.job_details}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
