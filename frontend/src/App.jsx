import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  AlertCircle,
  Loader2,
  Search,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';
import Header from './components/Header';
import InputPanel from './components/InputPanel';
import KanbanBoard from './components/KanbanBoard';
import LeadModal from './components/LeadModal';

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/$/, '');

const DEFAULT_PITCH =
  'We build AI-powered customer support automation that resolves 65% of Tier-1 tickets in under 10 seconds, helping fast-growing SaaS teams scale without adding headcount.';

const DEFAULT_URLS = `https://linear.app
https://vercel.com
https://stripe.com`;

export default function App() {
  const [pitch, setPitch] = useState(DEFAULT_PITCH);
  const [urlsText, setUrlsText] = useState(DEFAULT_URLS);
  const [leads, setLeads] = useState([]);
  const [selectedLead, setSelectedLead] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [minFitScore, setMinFitScore] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isFetchingLeads, setIsFetchingLeads] = useState(true);
  const [isSavingLead, setIsSavingLead] = useState(false);
  const [generateError, setGenerateError] = useState('');
  const [boardError, setBoardError] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 3500);
  }, []);

  const fetchLeads = useCallback(async () => {
    setIsFetchingLeads(true);
    setBoardError('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/leads`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to load leads from server.');
      }
      setLeads(data.leads || []);
    } catch (err) {
      setBoardError(err.message || 'Unable to connect to backend.');
    } finally {
      setIsFetchingLeads(false);
    }
  }, []);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      if (minFitScore > 0 && (lead.fitScore || 0) < minFitScore) {
        return false;
      }
      if (!q) return true;
      return (
        lead.companyName?.toLowerCase().includes(q) ||
        lead.industry?.toLowerCase().includes(q) ||
        lead.summary?.toLowerCase().includes(q) ||
        lead.url?.toLowerCase().includes(q)
      );
    });
  }, [leads, searchQuery, minFitScore]);

  const metrics = useMemo(() => {
    const totalLeads = leads.length;
    const emailsSent = leads.filter((l) => l.stage !== 'New Lead').length;
    const repliedOrBooked = leads.filter(
      (l) => l.stage === 'Replied' || l.stage === 'Meeting Booked'
    ).length;
    const replyRate =
      emailsSent > 0 ? Math.round((repliedOrBooked / emailsSent) * 100) : 0;

    return { totalLeads, emailsSent, replyRate };
  }, [leads]);

  const handleGenerate = async () => {
    setGenerateError('');
    setBoardError('');
    const urls = urlsText
      .split('\n')
      .map((u) => u.trim())
      .filter(Boolean)
      .slice(0, 10);

    if (urls.length === 0) {
      setGenerateError('Please enter at least 1 company URL.');
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/enrich`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pitch, urls }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to enrich leads.');
      }

      const addedCount = (data.leads || []).length;
      setLeads((prev) => [...(data.leads || []), ...prev]);
      showToast(
        `Enriched and saved ${addedCount} lead${addedCount === 1 ? '' : 's'}.`
      );
      if (data.warnings?.length) {
        setGenerateError(`Partial warning: ${data.warnings.join('; ')}`);
      }
    } catch (err) {
      setGenerateError(
        err.message || 'Something went wrong while enriching leads.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleMoveLead = async (leadId, targetStage) => {
    const existing = leads.find((l) => String(l.id) === String(leadId));
    if (!existing || existing.stage === targetStage) return;

    const previousStage = existing.stage;
    setLeads((prev) =>
      prev.map((l) =>
        String(l.id) === String(leadId) ? { ...l, stage: targetStage } : l
      )
    );
    setBoardError('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: targetStage }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to move lead.');
      }
      setLeads((prev) =>
        prev.map((l) => (String(l.id) === String(leadId) ? data.lead : l))
      );
      showToast(`Moved ${existing.companyName} to ${targetStage}`);
    } catch (err) {
      setLeads((prev) =>
        prev.map((l) =>
          String(l.id) === String(leadId) ? { ...l, stage: previousStage } : l
        )
      );
      setBoardError(err.message || 'Failed to update lead stage.');
    }
  };

  const handleUpdateLead = async (updatedLead) => {
    setIsSavingLead(true);
    setBoardError('');
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/leads/${updatedLead.id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            stage: updatedLead.stage,
            subjectLine: updatedLead.subjectLine,
            coldEmail: updatedLead.coldEmail,
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update lead.');
      }

      setLeads((prev) =>
        prev.map((l) => (l.id === data.lead.id ? data.lead : l))
      );
      setSelectedLead(null);
      showToast(`Saved changes for ${data.lead.companyName}`);
    } catch (err) {
      setBoardError(err.message || 'Failed to save lead changes.');
    } finally {
      setIsSavingLead(false);
    }
  };

  const handleDeleteLead = async (leadId) => {
    setIsSavingLead(true);
    setBoardError('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/leads/${leadId}`, {
        method: 'DELETE',
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete lead.');
      }

      setLeads((prev) => prev.filter((l) => l.id !== leadId));
      setSelectedLead(null);
      showToast('Lead deleted.');
    } catch (err) {
      setBoardError(err.message || 'Failed to delete lead.');
    } finally {
      setIsSavingLead(false);
    }
  };

  const handleExportCsv = () => {
    if (leads.length === 0) return;

    const headers = [
      'Company Name',
      'Industry',
      'Fit Score',
      'Stage',
      'URL',
      'Summary',
      'Subject Line',
      'Cold Email',
    ];

    const escapeCsv = (value) => {
      const str = String(value ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = leads.map((lead) =>
      [
        lead.companyName,
        lead.industry,
        lead.fitScore,
        lead.stage,
        lead.url,
        lead.summary,
        lead.subjectLine,
        lead.coldEmail,
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'leadpulse-leads.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Header
        onExportCsv={handleExportCsv}
        onRefresh={fetchLeads}
        isFetchingLeads={isFetchingLeads}
        metrics={metrics}
        hasLeads={leads.length > 0}
      />

      <main className="max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6 flex-1">
        <InputPanel
          pitch={pitch}
          setPitch={setPitch}
          urlsText={urlsText}
          setUrlsText={setUrlsText}
          onGenerate={handleGenerate}
          isLoading={isGenerating}
          error={generateError}
        />

        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-2.5">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by company, industry, or URL..."
                className="w-full rounded-lg bg-slate-950 border border-slate-800 pl-9 pr-3 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Min Fit Score:</span>
              <select
                value={minFitScore}
                onChange={(e) => setMinFitScore(Number(e.target.value))}
                className="rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
              >
                <option value={0}>All</option>
                <option value={6}>6+</option>
                <option value={7}>7+</option>
                <option value={8}>8+</option>
                <option value={9}>9+</option>
              </select>
            </div>
          </div>

          {boardError && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{boardError}</span>
            </div>
          )}

          {isFetchingLeads && leads.length === 0 ? (
            <div className="flex-1 min-h-[420px] flex items-center justify-center bg-slate-900/40 border border-slate-800 rounded-2xl">
              <div className="flex items-center gap-2.5 text-sm text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
                Loading saved leads from Supabase...
              </div>
            </div>
          ) : (
            <KanbanBoard
              leads={filteredLeads}
              onSelectLead={setSelectedLead}
              onMoveLead={handleMoveLead}
            />
          )}
        </div>
      </main>

      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-950/90 border border-emerald-500/40 px-4 py-2.5 text-sm text-emerald-200 shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <LeadModal
        lead={selectedLead}
        onClose={() => setSelectedLead(null)}
        onUpdateLead={handleUpdateLead}
        onDeleteLead={handleDeleteLead}
        isSaving={isSavingLead}
      />
    </div>
  );
}
