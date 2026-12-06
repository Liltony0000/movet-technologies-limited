import { Check, ExternalLink, Maximize2, X } from 'lucide-react';
import { useState } from 'react';
import type { PortfolioCaseStudy } from '../types';
import { AssetPreview } from './AssetPreview';
import { MOVET_LOGO_PATH } from './Header';

interface PortfolioSectionProps {
  items: PortfolioCaseStudy[];
  loading: boolean;
  onUseAsReference: (caseStudy: PortfolioCaseStudy) => void;
}

export function PortfolioSection({
  items,
  loading,
  onUseAsReference,
}: PortfolioSectionProps) {
  const [selectedPreview, setSelectedPreview] = useState<PortfolioCaseStudy | null>(null);

  return (
    <section id="portfolio" className="bg-slate-50 border-b border-slate-200 py-16 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-blue-800 tracking-wide mb-2">
              Proven Customer Systems
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 [text-wrap:balance]">
              Real client installations delivered by Movet Technologies Limited
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every project below is an actual system built for our clients—complete with
              clean electrical routing, dedicated protection panels, and verifiable capacity.
              Select any installation as a reference template for your own quote.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-[520px] rounded-xl bg-white border border-slate-200 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
            {items.map((item) => (
              <article
                key={item.id}
                className="flex flex-col bg-white rounded-xl border border-slate-200 overflow-hidden"
              >
                {/* Visual Preview */}
                <div className="relative aspect-[4/3] bg-slate-100 border-b border-slate-200 overflow-hidden group">
                  <AssetPreview
                    src={item.assetPath}
                    alt={`${item.title} — ${item.locationLabel}`}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent pointer-events-none" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={MOVET_LOGO_PATH}
                        alt="Movet badge"
                        referrerPolicy="no-referrer"
                        className="w-6 h-6 rounded object-cover border border-white/40 shrink-0"
                      />
                      <span className="text-xs font-medium text-white truncate">
                        Delivered by Movet Technologies Limited
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPreview(item)}
                      aria-label={`Inspect ${item.title}`}
                      className="p-1.5 rounded-md bg-white/90 text-slate-900 hover:bg-white transition-colors shrink-0 cursor-pointer"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Details */}
                <div className="p-6 flex-1 flex flex-col">
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-medium text-blue-800">{item.clientType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{item.capacitySummary}</span>
                  </div>

                  <h3 className="mt-2 font-display text-lg font-bold text-slate-950 leading-snug">
                    {item.title}
                  </h3>

                  <div className="mt-4">
                    <p className="text-xs font-semibold text-slate-800">
                      Problem Solved for Client
                    </p>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                      {item.problemSolved}
                    </p>
                  </div>

                  <div className="mt-4">
                    <p className="text-xs font-semibold text-slate-800">
                      Key Engineering Features
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {item.keyFeatures.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2 text-sm text-slate-600"
                        >
                          <Check className="w-4 h-4 text-[#0038A8] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-auto pt-6 flex items-center justify-between gap-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onUseAsReference(item)}
                      className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Use as Reference Template
                    </button>
                    <a
                      href={item.assetPath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-800 whitespace-nowrap shrink-0"
                    >
                      <span>Original File</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Full Preview Lightbox Modal */}
      {selectedPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedPreview.title}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedPreview(null)}
        >
          <div
            className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200">
              <div className="min-w-0">
                <p className="text-xs font-medium text-blue-800">
                  {selectedPreview.locationLabel}
                </p>
                <h3 className="font-display text-lg font-bold text-slate-950 truncate">
                  {selectedPreview.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setSelectedPreview(null)}
                className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-7 bg-slate-900 min-h-[360px] flex items-center justify-center p-2">
                <AssetPreview
                  src={selectedPreview.assetPath}
                  alt={selectedPreview.title}
                  fit="contain"
                  className="max-h-[65vh] w-full object-contain"
                />
              </div>
              <div className="md:col-span-5 p-6 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="text-xs text-slate-500">
                    <span>{selectedPreview.clientType}</span>
                    <span className="mx-2">·</span>
                    <span className="font-mono-tabular">
                      {selectedPreview.capacitySummary}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-900">Problem Solved</h4>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                      {selectedPreview.problemSolved}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-900">Outcome</h4>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                      {selectedPreview.outcomeSummary}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-900">Key Features</h4>
                    <ul className="mt-2 space-y-1.5">
                      {selectedPreview.keyFeatures.map((feat) => (
                        <li key={feat} className="flex items-start gap-2 text-sm text-slate-600">
                          <Check className="w-4 h-4 text-[#0038A8] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onUseAsReference(selectedPreview);
                      setSelectedPreview(null);
                    }}
                    className="px-4 py-2.5 text-sm font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] rounded-lg cursor-pointer"
                  >
                    Build Quote From This Build
                  </button>
                  <a
                    href={selectedPreview.assetPath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-blue-800 hover:underline"
                  >
                    Open Source File
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
