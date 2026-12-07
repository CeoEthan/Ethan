import { Phone, Mail, Clock, AlertTriangle, StickyNote, Wrench, User } from 'lucide-react';
import type { Lead, Call, Business } from '@/lib/types';

interface DemoInboxProps {
  leads: Lead[];
  calls: Call[];
  business: Business | null;
}

function urgencyStyle(urgency: string) {
  const u = urgency.toLowerCase();
  if (u.includes('emergency') || u.includes('urgent') || u.includes('asap') || u.includes('now'))
    return 'bg-red-500/15 text-red-400 border-red-500/30';
  if (u.includes('week') || u.includes('soon') || u.includes('day'))
    return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  return 'bg-slate-500/15 text-slate-400 border-slate-500/30';
}

export default function DemoInbox({ leads, calls, business }: DemoInboxProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative">
          <Mail className="w-6 h-6 text-teal-400" />
          <span className="absolute -top-1 -right-1 bg-amber-500/90 text-amber-950 text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase">
            Simulated
          </span>
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">Owner Notifications</h2>
          <p className="text-xs text-slate-400">
            What {business?.name ?? 'the business owner'} would receive by SMS or email after each call.
          </p>
        </div>
      </div>

      {leads.length === 0 && (
        <div className="text-center py-16 text-slate-500">
          <Mail className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">No notifications yet. Complete a simulated call to see one here.</p>
        </div>
      )}

      {leads.map((lead) => {
        const call = calls.find((c) => c.id === lead.call_id);
        return (
          <div
            key={lead.id}
            className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 transition-colors"
          >
            <div className="bg-slate-800/50 px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm">
                <span className="text-slate-400">From:</span>{' '}
                <span className="text-slate-200 font-medium">AI Receptionist</span>{' '}
                <span className="text-slate-500">&lt;receptionist@newwave.demo&gt;</span>
              </div>
              <div className="text-xs text-slate-500">
                {new Date(lead.created_at).toLocaleString('en-CA', {
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <p className="font-semibold text-white mb-1">
                New lead: {lead.caller_name} — {lead.service_requested}
              </p>
              <p className="text-xs text-slate-500 mb-4">
                Call received at {business?.phone}. Details below.
              </p>

              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2 text-slate-300">
                  <User className="w-4 h-4 text-teal-400 shrink-0" />
                  {lead.caller_name || '—'}
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <Phone className="w-4 h-4 text-teal-400 shrink-0" />
                  {lead.caller_phone || '—'}
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <Wrench className="w-4 h-4 text-teal-400 shrink-0" />
                  {lead.service_requested || '—'}
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <Clock className="w-4 h-4 text-teal-400 shrink-0" />
                  <span className={`text-xs font-medium px-2 py-0.5 rounded border ${urgencyStyle(lead.urgency)}`}>
                    {lead.urgency || 'not stated'}
                  </span>
                </div>
              </div>

              {lead.job_details && (
                <div className="flex items-start gap-2 mt-3 text-sm text-slate-300 bg-slate-800/40 rounded-lg p-3">
                  <StickyNote className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                  {lead.job_details}
                </div>
              )}

              {call && call.transcript.length > 0 && (
                <details className="mt-4 group">
                  <summary className="text-xs font-medium text-teal-400 cursor-pointer hover:text-teal-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3 h-3" />
                    View full call transcript ({call.transcript.length} messages)
                  </summary>
                  <div className="mt-3 space-y-2 border-l-2 border-slate-800 pl-3">
                    {call.transcript.map((msg, i) => (
                      <div key={i} className="text-xs">
                        <span className={msg.role === 'caller' ? 'text-teal-400 font-semibold' : 'text-slate-400 font-semibold'}>
                          {msg.role === 'caller' ? 'Caller' : 'Receptionist'}:
                        </span>{' '}
                        <span className="text-slate-300">{msg.text}</span>
                      </div>
                    ))}
                  </div>
                </details>
              )}

              <div className="mt-4 pt-3 border-t border-slate-800 flex items-center gap-1.5 text-[10px] text-amber-500/80">
                <AlertTriangle className="w-3 h-3" />
                Simulated notification — no real SMS or email was sent.
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
