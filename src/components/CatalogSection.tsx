import { Check, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { SystemProduct } from '../types';
import { formatNaira } from '../utils/currency';
import { AssetPreview } from './AssetPreview';

interface CatalogSectionProps {
  systems: SystemProduct[];
  loading: boolean;
  error: string | null;
  selectedIds: number[];
  activeCategory: string;
  onChangeCategory: (category: string) => void;
  onToggleSelect: (system: SystemProduct) => void;
  onRetry: () => void;
}

export function CatalogSection({
  systems,
  loading,
  error,
  selectedIds,
  activeCategory,
  onChangeCategory,
  onToggleSelect,
  onRetry,
}: CatalogSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [compareIds, setCompareIds] = useState<number[]>([]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(systems.map((s) => s.category)));
    return ['All', ...unique];
  }, [systems]);

  const filteredSystems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return systems.filter((sys) => {
      const matchesCat = activeCategory === 'All' || sys.category === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      const haystack = [
        sys.name,
        sys.category,
        sys.capacity,
        sys.idealUseCase,
        sys.description,
        ...sys.features,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [systems, activeCategory, searchQuery]);

  const comparedSystems = useMemo(
    () => systems.filter((s) => compareIds.includes(s.id)),
    [systems, compareIds]
  );

  const toggleCompare = (id: number) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  return (
    <section id="systems" className="bg-slate-50 border-b border-slate-200 py-14 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#0038A8] tracking-wide mb-2">
              Solar, Battery &amp; CCTV Catalog
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 [text-wrap:balance]">
              Transparent Naira pricing built around your project
            </h2>
            <p className="mt-3 text-base text-slate-600">
              All listed prices cover complete hardware, protection switchgear or PoE cabling,
              and on-site installation on a straightforward 100% full-payment basis.
            </p>
          </div>

          <div className="w-full lg:w-80 shrink-0">
            <label htmlFor="catalog-search" className="sr-only">
              Search systems
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="catalog-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search CCTV, 4G camera, 5kVA, solar..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0038A8]"
              />
            </div>
          </div>
        </div>

        {/* Interactive Category Tabs */}
        <div className="mt-8 flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onChangeCategory(cat)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeCategory === cat
                  ? 'bg-[#0038A8] text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:border-blue-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Comparison Matrix when >= 2 systems selected */}
        {comparedSystems.length >= 2 && (
          <div className="mt-8 bg-white border border-blue-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 bg-blue-50/70 border-b border-blue-200 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-bold text-slate-950">
                  Side-by-Side System Comparison ({comparedSystems.length} selected)
                </h3>
                <p className="text-xs text-slate-600">
                  Comparing total Naira full-payment price, capacity, turnaround, and warranty
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-950 cursor-pointer"
              >
                <X className="w-4 h-4" />
                Clear Comparison
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/50">
                    <th className="py-3 px-6 text-xs font-semibold text-slate-600 w-44">
                      Specification
                    </th>
                    {comparedSystems.map((sys) => (
                      <th key={sys.id} className="py-3 px-6 font-display font-bold text-slate-950">
                        {sys.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="py-3 px-6 text-xs font-medium text-slate-500">
                      Full Installed Price
                    </td>
                    {comparedSystems.map((sys) => (
                      <td
                        key={sys.id}
                        className="py-3 px-6 font-mono-tabular font-bold text-slate-950"
                      >
                        {formatNaira(sys.price)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-6 text-xs font-medium text-slate-500">
                      Payment Term
                    </td>
                    {comparedSystems.map((sys) => (
                      <td key={sys.id} className="py-3 px-6 text-xs font-medium text-[#0038A8]">
                        100% Full Payment
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-6 text-xs font-medium text-slate-500">Capacity</td>
                    {comparedSystems.map((sys) => (
                      <td key={sys.id} className="py-3 px-6 font-mono-tabular text-slate-700">
                        {sys.capacity}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-6 text-xs font-medium text-slate-500">
                      Setup Turnaround
                    </td>
                    {comparedSystems.map((sys) => (
                      <td key={sys.id} className="py-3 px-6 text-slate-700">
                        {sys.setupTime}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-6 text-xs font-medium text-slate-500">Warranty</td>
                    {comparedSystems.map((sys) => (
                      <td key={sys.id} className="py-3 px-6 text-slate-700">
                        {sys.warranty}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-6 text-xs font-medium text-slate-500">Action</td>
                    {comparedSystems.map((sys) => {
                      const isSel = selectedIds.includes(sys.id);
                      return (
                        <td key={sys.id} className="py-3 px-6">
                          <button
                            type="button"
                            onClick={() => onToggleSelect(sys)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                              isSel
                                ? 'bg-slate-900 text-white'
                                : 'bg-[#0038A8] text-white hover:bg-[#00297D]'
                            }`}
                          >
                            {isSel ? 'Selected' : 'Select System'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Loading / Error / Grid */}
        {loading ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-[480px] rounded-xl bg-white border border-slate-200 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mt-8 p-8 rounded-xl bg-white border border-red-200 text-center">
            <p className="text-sm font-medium text-red-700">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#0038A8] rounded-lg cursor-pointer"
            >
              Retry Loading Systems
            </button>
          </div>
        ) : filteredSystems.length === 0 ? (
          <div className="mt-8 p-12 rounded-xl bg-white border border-slate-200 text-center">
            <p className="text-base font-semibold text-slate-900">
              No systems match your current search or filter
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Reset your search filter or send us your custom project specification.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onChangeCategory('All');
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#0038A8] rounded-lg cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSystems.map((sys) => {
              const isSelected = selectedIds.includes(sys.id);
              const isCompared = compareIds.includes(sys.id);

              return (
                <article
                  key={sys.id}
                  className={`flex flex-col bg-white rounded-xl border transition-colors ${
                    isSelected ? 'border-[#0038A8]' : 'border-slate-200'
                  }`}
                >
                  <div className="aspect-[16/10] bg-slate-100 border-b border-slate-200 overflow-hidden rounded-t-xl relative">
                    <AssetPreview
                      src={sys.referenceAsset}
                      alt={sys.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/75 to-transparent pointer-events-none" />
                    <div className="absolute bottom-2.5 left-4 right-4 flex items-center justify-between text-xs text-white">
                      <span className="font-medium truncate">{sys.category}</span>
                      <span className="font-mono-tabular shrink-0">{sys.setupTime}</span>
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col">
                    <div>
                      <p className="text-xs font-mono-tabular text-[#0038A8] font-medium">
                        {sys.capacity}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold text-slate-950 leading-snug">
                        {sys.name}
                      </h3>
                    </div>

                    {/* Full Payment Naira Price Box */}
                    <div className="mt-4 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs text-slate-500">Full Installed Price</span>
                        <span className="font-mono-tabular text-xl font-bold text-slate-950">
                          {formatNaira(sys.price)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#0038A8] font-medium">
                        100% Full Payment · Hardware + Installation Included
                      </p>
                    </div>

                    <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                      {sys.idealUseCase}
                    </p>

                    <ul className="mt-4 space-y-1.5">
                      {sys.features.slice(0, 4).map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2 text-xs sm:text-sm text-slate-700"
                        >
                          <Check className="w-4 h-4 text-[#0038A8] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-auto pt-5 flex items-center justify-between gap-3 border-t border-slate-100">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none min-h-[36px]">
                        <input
                          type="checkbox"
                          checked={isCompared}
                          onChange={() => toggleCompare(sys.id)}
                          className="rounded border-slate-300 text-[#0038A8] focus:ring-[#0038A8]"
                        />
                        <span>Compare</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => onToggleSelect(sys)}
                        className={`px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          isSelected
                            ? 'bg-slate-900 text-white hover:bg-slate-800'
                            : 'bg-[#0038A8] text-white hover:bg-[#00297D]'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Select & Pay / Quote'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
