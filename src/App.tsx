import { useState, useEffect } from 'react';
import {
  Waves,
  PhoneCall,
  Users,
  Inbox,
  Settings,
  LogOut,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import AuthScreen from '@/components/AuthScreen';
import CallScreen from '@/components/CallScreen';
import LeadsList from '@/components/LeadsList';
import DemoInbox from '@/components/DemoInbox';
import BusinessSettings from '@/components/BusinessSettings';
import type { Business, Call, Lead } from '@/lib/types';

type Tab = 'call' | 'leads' | 'inbox' | 'settings';

const TABS: { id: Tab; label: string; icon: typeof PhoneCall }[] = [
  { id: 'call', label: 'Call', icon: PhoneCall },
  { id: 'leads', label: 'Leads', icon: Users },
  { id: 'inbox', label: 'Inbox', icon: Inbox },
  { id: 'settings', label: 'Business', icon: Settings },
];

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [business, setBusiness] = useState<Business | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [calls, setCalls] = useState<Call[]>([]);
  const [tab, setTab] = useState<Tab>('call');
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) {
      loadAll();
    } else {
      setBusiness(null);
      setLeads([]);
      setCalls([]);
    }
  }, [session]);

  async function loadAll() {
    setDataError(null);
    const uid = (await supabase.auth.getSession()).data.session?.user.id;
    if (!uid) return;

    const [bizRes, leadsRes, callsRes] = await Promise.all([
      supabase.from('businesses').select('*').eq('user_id', uid).maybeSingle(),
      supabase.from('leads').select('*').eq('user_id', uid),
      supabase.from('calls').select('*').eq('user_id', uid),
    ]);

    if (bizRes.error || leadsRes.error || callsRes.error) {
      setDataError('Could not load your data. Try signing out and back in.');
      return;
    }

    setBusiness(bizRes.data);
    setLeads(leadsRes.data ?? []);
    setCalls(callsRes.data ?? []);
  }

  async function saveBusiness(updates: Partial<Business>) {
    if (!business) return;
    const { data, error } = await supabase
      .from('businesses')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', business.id)
      .select()
      .maybeSingle();
    if (!error && data) setBusiness(data);
  }

  async function deleteLead(id: string) {
    await supabase.from('leads').delete().eq('id', id);
    setLeads((prev) => prev.filter((l) => l.id !== id));
  }

  async function updateLeadStatus(id: string, status: string) {
    await supabase.from('leads').update({ status }).eq('id', id);
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-teal-400 animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  const newLeadCount = leads.filter((l) => l.status === 'new').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="bg-slate-900/80 backdrop-blur border-b border-slate-800 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Waves className="w-6 h-6 text-teal-400" />
            <span className="font-bold text-lg tracking-tight">NewWave</span>
            <span className="bg-amber-500/15 text-amber-400 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide border border-amber-500/30">
              Demo
            </span>
          </div>
          <button
            onClick={() => supabase.auth.signOut()}
            className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-5 pb-24 sm:pb-8">
        {dataError && (
          <div className="mb-4 flex items-start gap-2 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
            <AlertTriangle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
            <p className="text-sm text-red-300">{dataError}</p>
          </div>
        )}

        {tab === 'call' && business && session && (
          <div className="h-[calc(100vh-10rem)] sm:h-[calc(100vh-9rem)]">
            <CallScreen
              business={business}
              userId={session.user.id}
              onCallSaved={loadAll}
            />
          </div>
        )}

        {tab === 'leads' && (
          <LeadsList leads={leads} onDelete={deleteLead} onStatusChange={updateLeadStatus} />
        )}

        {tab === 'inbox' && <DemoInbox leads={leads} calls={calls} business={business} />}

        {tab === 'settings' && business && (
          <BusinessSettings business={business} onSave={saveBusiness} />
        )}
      </main>

      <nav className="sm:hidden fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur border-t border-slate-800 z-10">
        <div className="grid grid-cols-4">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex flex-col items-center py-2.5 gap-0.5 text-[11px] transition-colors relative ${
                tab === id ? 'text-teal-400' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              {label}
              {id === 'leads' && newLeadCount > 0 && (
                <span className="absolute top-1.5 right-1/2 translate-x-4 bg-teal-500 text-slate-950 text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {newLeadCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </nav>

      <nav className="hidden sm:flex fixed top-14 left-0 right-0 bg-slate-900/60 backdrop-blur border-b border-slate-800 z-10">
        <div className="max-w-4xl mx-auto px-4 flex gap-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                tab === id
                  ? 'border-teal-400 text-teal-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
              {id === 'leads' && newLeadCount > 0 && (
                <span className="bg-teal-500 text-slate-950 text-[10px] font-bold px-1.5 rounded-full">
                  {newLeadCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
