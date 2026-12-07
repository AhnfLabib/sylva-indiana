import React, { useEffect, useState } from 'react';
import { Download, X, ExternalLink, Check } from 'lucide-react';
import {
  DATA_SOURCES,
  RegionId,
  getRegionById,
} from '../data/indianaForestData';
import {
  SimulationParams,
  generateRegionalCsvReport,
} from '../utils/networkEngine';

interface SourcesModalProps {
  isOpen: boolean;
  regionId: RegionId;
  params: SimulationParams;
  onClose: () => void;
}

export const SourcesModal: React.FC<SourcesModalProps> = ({
  isOpen,
  regionId,
  params,
  onClose,
}) => {
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const region = getRegionById(regionId);
  const csvContent = generateRegionalCsvReport(regionId, params);

  const handleDownloadCsv = () => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `sylva-indiana-${regionId}-stand-data.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2500);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sources-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[86vh] overflow-y-auto bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded-lg shadow-lg p-6 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--color-hairline)]">
          <div className="space-y-1">
            <h2
              id="sources-modal-title"
              className="text-xl font-medium text-[var(--color-ink)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Empirical Data Sources &amp; Dataset Export
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              All canopy density metrics, species distributions, and fungal nutrient models derive
              from public Indiana forestry and university ecological studies.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close sources and export modal"
            onClick={onClose}
            className="p-2 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded-md hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Authoritative Source List */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold text-[var(--color-ink)]">
            Primary Ecological &amp; Inventory References
          </h3>
          <ul className="divide-y divide-[var(--color-hairline)] border border-[var(--color-hairline)] rounded-md">
            {DATA_SOURCES.map((src) => (
              <li key={src.id} className="p-3.5 space-y-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="text-xs font-semibold text-[var(--color-ink)]">{src.title}</div>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-ecm)] hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>Source</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
                <div className="text-[11px] text-[var(--color-ink-faint)]">
                  {src.institution} · {src.year}
                </div>
                <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed">{src.scope}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Export Active Regional Stand CSV */}
        <section className="space-y-3 pt-2 border-t border-[var(--color-hairline)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                Export Active Stand Data ({region.name})
              </h3>
              <p className="text-xs text-[var(--color-ink-muted)]">
                Includes FIA unit baselines, current simulation parameters, and per-tree nutrient
                flux metrics.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[var(--color-ecm)] rounded-md hover:bg-[#154b3b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {downloaded ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>CSV Downloaded</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download CSV</span>
                </>
              )}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
