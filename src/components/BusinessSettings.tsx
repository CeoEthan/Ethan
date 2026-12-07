import { useState } from 'react';
import { Save, Loader2, Building2, Clock, Wrench, HelpCircle } from 'lucide-react';
import type { Business, BusinessHour, BusinessService, BusinessFaq } from '@/lib/types';

interface BusinessSettingsProps {
  business: Business;
  onSave: (updates: Partial<Business>) => Promise<void>;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function BusinessSettings({ business, onSave }: BusinessSettingsProps) {
  const [name, setName] = useState(business.name);
  const [greeting, setGreeting] = useState(business.greeting);
  const [summary, setSummary] = useState(business.summary);
  const [phone, setPhone] = useState(business.phone);
  const [email, setEmail] = useState(business.email);
  const [hours, setHours] = useState<BusinessHour[]>(business.hours);
  const [services, setServices] = useState<BusinessService[]>(business.services);
  const [faqs, setFaqs] = useState<BusinessFaq[]>(business.faqs);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  async function handleSave() {
    setSaving(true);
    await onSave({ name, greeting, summary, phone, email, hours, services, faqs });
    setSaving(false);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  }

  const inputCls =
    'w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent';

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h2 className="text-lg font-bold text-white">Business Information</h2>
        <p className="text-xs text-slate-400">
          This is what your AI receptionist knows. Changes take effect on the next call.
        </p>
      </div>

      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 text-teal-400 font-medium text-sm">
          <Building2 className="w-4 h-4" /> Basics
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Business name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            Greeting (first thing the receptionist says)
          </label>
          <textarea
            value={greeting}
            onChange={(e) => setGreeting(e.target.value)}
            rows={2}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Short summary</label>
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={2}
            className={inputCls}
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Demo phone number</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Owner email</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
          </div>
        </div>
      </section>

      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 text-teal-400 font-medium text-sm">
          <Clock className="w-4 h-4" /> Hours
        </div>
        {hours.map((h, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="text-sm text-slate-300 w-24 shrink-0">{h.day}</span>
            <input
              type="time"
              value={h.open}
              disabled={h.closed}
              onChange={(e) => {
                const next = [...hours];
                next[i] = { ...h, open: e.target.value };
                setHours(next);
              }}
              className={`${inputCls} flex-1 disabled:opacity-40`}
            />
            <input
              type="time"
              value={h.close}
              disabled={h.closed}
              onChange={(e) => {
                const next = [...hours];
                next[i] = { ...h, close: e.target.value };
                setHours(next);
              }}
              className={`${inputCls} flex-1 disabled:opacity-40`}
            />
            <label className="flex items-center gap-1.5 text-xs text-slate-400 shrink-0 cursor-pointer">
              <input
                type="checkbox"
                checked={h.closed}
                onChange={(e) => {
                  const next = [...hours];
                  next[i] = { ...h, closed: e.target.checked };
                  setHours(next);
                }}
                className="accent-teal-500"
              />
              Closed
            </label>
          </div>
        ))}
      </section>

      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-teal-400 font-medium text-sm">
            <Wrench className="w-4 h-4" /> Services
          </div>
          <button
            onClick={() => setServices([...services, { name: '', price: '', note: '' }])}
            className="text-xs font-medium text-teal-400 hover:text-teal-300"
          >
            + Add service
          </button>
        </div>
        {services.map((s, i) => (
          <div key={i} className="grid sm:grid-cols-[1fr_auto] gap-2">
            <div className="grid sm:grid-cols-2 gap-2">
              <input
                placeholder="Service name"
                value={s.name}
                onChange={(e) => {
                  const next = [...services];
                  next[i] = { ...s, name: e.target.value };
                  setServices(next);
                }}
                className={inputCls}
              />
              <input
                placeholder="Price (e.g. From $129)"
                value={s.price}
                onChange={(e) => {
                  const next = [...services];
                  next[i] = { ...s, price: e.target.value };
                  setServices(next);
                }}
                className={inputCls}
              />
            </div>
            <div className="flex gap-2">
              <input
                placeholder="Details"
                value={s.note}
                onChange={(e) => {
                  const next = [...services];
                  next[i] = { ...s, note: e.target.value };
                  setServices(next);
                }}
                className={`${inputCls} flex-1`}
              />
              <button
                onClick={() => setServices(services.filter((_, j) => j !== i))}
                className="text-slate-500 hover:text-red-400 px-2"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </section>

      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-teal-400 font-medium text-sm">
            <HelpCircle className="w-4 h-4" /> FAQs
          </div>
          <button
            onClick={() => setFaqs([...faqs, { question: '', answer: '' }])}
            className="text-xs font-medium text-teal-400 hover:text-teal-300"
          >
            + Add FAQ
          </button>
        </div>
        {faqs.map((f, i) => (
          <div key={i} className="space-y-2">
            <div className="flex gap-2">
              <input
                placeholder="Question"
                value={f.question}
                onChange={(e) => {
                  const next = [...faqs];
                  next[i] = { ...f, question: e.target.value };
                  setFaqs(next);
                }}
                className={inputCls}
              />
              <button
                onClick={() => setFaqs(faqs.filter((_, j) => j !== i))}
                className="text-slate-500 hover:text-red-400 px-2 shrink-0"
              >
                Remove
              </button>
            </div>
            <textarea
              placeholder="Answer the receptionist should give"
              value={f.answer}
              rows={2}
              onChange={(e) => {
                const next = [...faqs];
                next[i] = { ...f, answer: e.target.value };
                setFaqs(next);
              }}
              className={inputCls}
            />
          </div>
        ))}
      </section>

      <div className="sticky bottom-4 flex items-center gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 font-semibold px-6 py-3 rounded-xl transition-colors flex items-center gap-2 shadow-lg shadow-teal-500/20"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
        {savedMsg && (
          <span className="text-sm text-teal-400 font-medium">Saved — live on next call.</span>
        )}
      </div>
    </div>
  );
}
