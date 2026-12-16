import React from 'react';
import { ExternalLink, GripVertical } from 'lucide-react';

export default function LeadCard({ lead, onSelect, onDragStart }) {
  const scoreColor =
    lead.fitScore >= 8
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : lead.fitScore >= 5
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
      : 'bg-slate-700/40 text-slate-300 border-slate-600/40';

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', String(lead.id));
        e.dataTransfer.effectAllowed = 'move';
        onDragStart?.(lead);
      }}
      onClick={() => onSelect(lead)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(lead);
        }
      }}
      className="w-full text-left bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-indigo-500/50 rounded-xl p-3.5 transition group shadow-sm cursor-pointer active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex items-start gap-1.5">
          <GripVertical className="h-4 w-4 text-slate-600 group-hover:text-slate-400 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-white truncate group-hover:text-indigo-300 transition">
              {lead.companyName}
            </h4>
            <span className="inline-block mt-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
              {lead.industry}
            </span>
          </div>
        </div>

        <span
          className={`shrink-0 px-2 py-0.5 rounded-md text-xs font-semibold border ${scoreColor}`}
        >
          {lead.fitScore}/10
        </span>
      </div>

      <p className="mt-2.5 text-xs text-slate-400 line-clamp-2 leading-relaxed">
        {lead.summary}
      </p>

      <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
        <span className="truncate max-w-[160px]">{lead.url}</span>
        <ExternalLink className="h-3 w-3 shrink-0 opacity-60 group-hover:opacity-100" />
      </div>
    </div>
  );
}
