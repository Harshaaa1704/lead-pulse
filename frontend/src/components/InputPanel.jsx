import React, { useRef, useState } from 'react';
import { Sparkles, Loader2, AlertCircle, Upload } from 'lucide-react';

function extractUrlsFromCsv(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const extracted = [];
  for (const line of lines) {
    const cells = line.split(',').map((c) => c.trim().replace(/^["']|["']$/g, ''));
    for (const cell of cells) {
      if (
        /^https?:\/\/\S+/i.test(cell) ||
        (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(cell) &&
          !cell.toLowerCase().includes('url'))
      ) {
        extracted.push(cell);
        break;
      }
    }
  }

  return Array.from(new Set(extracted)).slice(0, 10);
}

export default function InputPanel({
  pitch,
  setPitch,
  urlsText,
  setUrlsText,
  onGenerate,
  isLoading,
  error,
}) {
  const fileInputRef = useRef(null);
  const [csvMessage, setCsvMessage] = useState('');

  const urlCount = urlsText
    .split('\n')
    .map((u) => u.trim())
    .filter(Boolean).length;

  const handleCsvUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setCsvMessage('');
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = String(e.target?.result || '');
      const urls = extractUrlsFromCsv(text);
      if (urls.length === 0) {
        setCsvMessage('No valid URLs found in the uploaded CSV.');
      } else {
        setUrlsText(urls.join('\n'));
        setCsvMessage(`Loaded ${urls.length} URL${urls.length > 1 ? 's' : ''} from ${file.name}`);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  return (
    <aside className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col gap-5 h-fit">
      <div>
        <h2 className="text-base font-semibold text-white">
          Prospecting Setup
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Enter your pitch and up to 10 target company URLs (or upload a CSV) to
          enrich leads with Gemini and save to Supabase.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label
          htmlFor="pitch-input"
          className="text-xs font-medium text-slate-300"
        >
          Your Product/Service Pitch
        </label>
        <textarea
          id="pitch-input"
          rows={5}
          value={pitch}
          onChange={(e) => setPitch(e.target.value)}
          placeholder="Describe your product, value proposition, and who you help..."
          className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500 resize-y"
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="urls-input"
            className="text-xs font-medium text-slate-300"
          >
            Target Company URLs (1–10)
          </label>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            >
              <Upload className="h-3 w-3" />
              Upload .csv
            </button>
            <span
              className={`text-xs font-medium ${
                urlCount > 10 ? 'text-rose-400' : 'text-slate-400'
              }`}
            >
              {urlCount}/10
            </span>
          </div>
        </div>
        <textarea
          id="urls-input"
          rows={6}
          value={urlsText}
          onChange={(e) => setUrlsText(e.target.value)}
          placeholder="https://stripe.com&#10;https://linear.app"
          className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500 font-mono resize-y"
        />
        {csvMessage && (
          <p className="text-[11px] text-indigo-300">{csvMessage}</p>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2.5 text-xs text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="button"
        onClick={onGenerate}
        disabled={isLoading || urlCount === 0 || urlCount > 10 || !pitch.trim()}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Enriching & Saving Leads...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Generate Leads & Emails
          </>
        )}
      </button>
    </aside>
  );
}
