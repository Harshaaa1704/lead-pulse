import React, { useState, useEffect } from 'react';
import {
  X,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Loader2,
  Send,
} from 'lucide-react';
import { STAGES } from './KanbanBoard';

export default function LeadModal({
  lead,
  onClose,
  onUpdateLead,
  onDeleteLead,
  isSaving,
}) {
  const [subjectLine, setSubjectLine] = useState('');
  const [coldEmail, setColdEmail] = useState('');
  const [stage, setStage] = useState('New Lead');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (lead) {
      setSubjectLine(lead.subjectLine || '');
      setColdEmail(lead.coldEmail || '');
      setStage(lead.stage || 'New Lead');
      setCopied(false);
    }
  }, [lead]);

  if (!lead) return null;

  const handleCopy = async () => {
    const fullEmail = `Subject: ${subjectLine}\n\n${coldEmail}`;
    await navigator.clipboard.writeText(fullEmail);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const mailtoHref = `mailto:?subject=${encodeURIComponent(
    subjectLine
  )}&body=${encodeURIComponent(coldEmail)}`;

  const handleSave = () => {
    onUpdateLead({
      ...lead,
      subjectLine,
      coldEmail,
      stage,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-lg font-bold text-white">
                {lead.companyName}
              </h3>
              <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
                {lead.industry}
              </span>
              <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                Fit: {lead.fitScore}/10
              </span>
            </div>
            <a
              href={lead.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-indigo-400 mt-1"
            >
              {lead.url}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-50 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4 max-h-[75vh] overflow-y-auto">
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5">
            <p className="text-xs font-medium text-slate-400 mb-1">
              Company Summary
            </p>
            <p className="text-sm text-slate-200">{lead.summary}</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-300">
              CRM Stage
            </label>
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              disabled={isSaving}
              className="rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-300">
              Subject Line
            </label>
            <input
              type="text"
              value={subjectLine}
              onChange={(e) => setSubjectLine(e.target.value)}
              disabled={isSaving}
              className="rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-300">
                Cold Email
              </label>
              <div className="flex items-center gap-2">
                <a
                  href={mailtoHref}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 transition"
                >
                  <Send className="h-3.5 w-3.5" />
                  Open in Email App
                </a>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Email
                    </>
                  )}
                </button>
              </div>
            </div>
            <textarea
              rows={8}
              value={coldEmail}
              onChange={(e) => setColdEmail(e.target.value)}
              disabled={isSaving}
              className="rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 resize-y"
            />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between gap-3 bg-slate-900/90">
          <button
            type="button"
            onClick={() => onDeleteLead(lead.id)}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-500/15 border border-rose-500/30 disabled:opacity-50 transition"
          >
            <Trash2 className="h-4 w-4" />
            Delete Lead
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-50 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
