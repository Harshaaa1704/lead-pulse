import React, { useState } from 'react';
import LeadCard from './LeadCard';

export const STAGES = [
  'New Lead',
  'Email Sent',
  'Replied',
  'Meeting Booked',
];

const STAGE_STYLES = {
  'New Lead': 'bg-indigo-500',
  'Email Sent': 'bg-sky-500',
  Replied: 'bg-amber-500',
  'Meeting Booked': 'bg-emerald-500',
};

export default function KanbanBoard({ leads, onSelectLead, onMoveLead }) {
  const [dragOverStage, setDragOverStage] = useState(null);

  const handleDrop = (e, targetStage) => {
    e.preventDefault();
    setDragOverStage(null);
    const leadId = e.dataTransfer.getData('text/plain');
    if (leadId) {
      onMoveLead?.(leadId, targetStage);
    }
  };

  return (
    <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
      {STAGES.map((stage) => {
        const stageLeads = leads.filter((lead) => lead.stage === stage);
        const isDragOver = dragOverStage === stage;

        return (
          <div
            key={stage}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (dragOverStage !== stage) setDragOverStage(stage);
            }}
            onDragLeave={() => {
              if (dragOverStage === stage) setDragOverStage(null);
            }}
            onDrop={(e) => handleDrop(e, stage)}
            className={`bg-slate-900/60 border rounded-2xl p-3.5 min-h-[420px] flex flex-col gap-3 transition ${
              isDragOver
                ? 'border-indigo-500 bg-indigo-950/20 ring-1 ring-indigo-500/40'
                : 'border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${STAGE_STYLES[stage]}`}
                />
                <h3 className="text-sm font-semibold text-slate-200">
                  {stage}
                </h3>
              </div>
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                {stageLeads.length}
              </span>
            </div>

            <div className="flex flex-col gap-2.5 flex-1">
              {stageLeads.length === 0 ? (
                <div className="flex-1 flex items-center justify-center border border-dashed border-slate-800 rounded-xl p-4 text-center">
                  <p className="text-xs text-slate-500">
                    {isDragOver ? `Drop to move to ${stage}` : `No leads in ${stage}`}
                  </p>
                </div>
              ) : (
                stageLeads.map((lead) => (
                  <LeadCard
                    key={lead.id}
                    lead={lead}
                    onSelect={onSelectLead}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
