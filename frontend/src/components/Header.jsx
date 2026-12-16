import React from 'react';
import { Sparkles, Download, Users, Mail, TrendingUp, RefreshCw } from 'lucide-react';

export default function Header({
  onExportCsv,
  onRefresh,
  isFetchingLeads,
  metrics,
  hasLeads,
}) {
  return (
    <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-20">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                LeadPulse
              </h1>
              <p className="text-xs text-slate-400">
                AI Lead Enrichment & Cold Outreach CRM
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isFetchingLeads}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 disabled:opacity-50 transition"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isFetchingLeads ? 'animate-spin' : ''}`}
              />
              Sync
            </button>
            <button
              type="button"
              onClick={onExportCsv}
              disabled={!hasLeads}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5 flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Total Leads
              </p>
              <p className="text-lg font-semibold text-white">
                {metrics.totalLeads}
              </p>
            </div>
          </div>

          <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5 flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center">
              <Mail className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Emails Sent
              </p>
              <p className="text-lg font-semibold text-white">
                {metrics.emailsSent}
              </p>
            </div>
          </div>

          <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5 flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Reply Rate
              </p>
              <p className="text-lg font-semibold text-white">
                {metrics.replyRate}%
              </p>
            </div>
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-3">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isFetchingLeads}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 disabled:opacity-50 transition"
          >
            <RefreshCw
              className={`h-4 w-4 ${isFetchingLeads ? 'animate-spin' : ''}`}
            />
            Refresh Leads
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={!hasLeads}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>
    </header>
  );
}
