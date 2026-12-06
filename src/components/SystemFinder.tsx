import { Check, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { BudgetTier, SystemProduct } from '../types';
import { formatNaira } from '../utils/currency';
import { AssetPreview } from './AssetPreview';

interface SystemFinderProps {
  systems: SystemProduct[];
  selectedIds: number[];
  onToggleSelect: (system: SystemProduct) => void;
  onAddCustomRequest: (summaryNote: string) => void;
}

const PROPERTY_OPTIONS = [
  { id: 'home', label: 'Home / Apartment' },
  { id: 'office', label: 'Office / Studio' },
  { id: 'commercial', label: 'Commercial / Retail' },
  { id: 'custom', label: 'Industrial / Multi-Site' },
];

const GOAL_OPTIONS = [
  { id: 'cctv_security', label: 'CCTV Cameras, NVR & Remote Phone View' },
  { id: 'solar_plus_cctv', label: 'Combined Solar Power + CCTV Security' },
  { id: 'essential_backup', label: 'Lights, Wi-Fi, TV & Office Backup' },
  { id: 'full_home_solar', label: '24/7 Home Solar + Fridge & Fans' },
  { id: 'heavy_appliances', label: 'Inverter ACs, Pumps & Heavy Equipment' },
];

const BUDGET_OPTIONS: Array<{ id: BudgetTier | 'any'; label: string }> = [
  { id: 'any', label: 'Show All Budgets' },
  { id: 'under_1m', label: 'Under ₦1M (CCTV Kits)' },
  { id: 'economy', label: '₦1M – ₦3.5M' },
  { id: 'mid_range', label: '₦3.5M – ₦7.5M' },
  { id: 'commercial', label: '₦7.5M – ₦12M' },
  { id: 'custom', label: '₦12M+ / Custom' },
];

export function SystemFinder({
  systems,
  selectedIds,
  onToggleSelect,
  onAddCustomRequest,
}: SystemFinderProps) {
  const [propertyType, setPropertyType] = useState<string>('home');
  const [goal, setGoal] = useState<string>('solar_plus_cctv');
  const [budget, setBudget] = useState<BudgetTier | 'any'>('any');

  const recommendations = useMemo(() => {
    const scored = systems.map((sys) => {
      let score = 0;
      const reasons: string[] = [];

      if (sys.propertyTypes.includes(propertyType)) {
        score += 3;
        const propLabel = PROPERTY_OPTIONS.find((p) => p.id === propertyType)?.label;
        if (propLabel) reasons.push(`Sized for ${propLabel}`);
      }

      if (sys.goals.includes(goal)) {
        score += 4;
        const goalLabel = GOAL_OPTIONS.find((g) => g.id === goal)?.label;
        if (goalLabel) reasons.push(`Built for ${goalLabel}`);
      }

      if (budget === 'any') {
        score += 1;
      } else if (sys.budgetTier === budget) {
        score += 3;
        reasons.push('Matches target budget');
      } else if (
        (budget === 'under_1m' && sys.price < 1000000) ||
        (budget === 'economy' && sys.price >= 1000000 && sys.price <= 3500000) ||
        (budget === 'mid_range' && sys.price >= 3500000 && sys.price <= 7500000) ||
        (budget === 'commercial' && sys.price >= 7500000 && sys.price <= 12500000) ||
        (budget === 'custom' && sys.price >= 12000000)
      ) {
        score += 1;
      }

      if (sys.featured) {
        score += 0.5;
      }

      return { system: sys, score, reasons };
    });

    return scored
      .sort((a, b) => b.score - a.score || a.system.price - b.system.price)
      .slice(0, 3);
  }, [systems, propertyType, goal, budget]);

  const handleRequestCustomMatch = () => {
    const propLabel = PROPERTY_OPTIONS.find((p) => p.id === propertyType)?.label ?? propertyType;
    const goalLabel = GOAL_OPTIONS.find((g) => g.id === goal)?.label ?? goal;
    const budgetLabel = BUDGET_OPTIONS.find((b) => b.id === budget)?.label ?? budget;
    onAddCustomRequest(
      `Custom Build Request — Property: ${propLabel}; Need: ${goalLabel}; Budget: ${budgetLabel}.`
    );
  };

  return (
    <section id="finder" className="bg-white border-b border-slate-200 py-14 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#0038A8] tracking-wide mb-2">
            Interactive System Finder
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 [text-wrap:balance]">
            Match your site with the right Solar or CCTV build
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Tell us what you want to power or protect and we will match the closest packages
            from our catalog—or send your exact requirements for a custom build.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Guided Filter Controls */}
          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <SlidersHorizontal className="w-4 h-4 text-[#0038A8]" />
              <span>Configure What You Want</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                1. Site / Property Type
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PROPERTY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPropertyType(opt.id)}
                    className={`px-3 py-2.5 text-left text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      propertyType === opt.id
                        ? 'bg-[#0038A8] text-white border-[#0038A8]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                2. Primary Goal (Power, CCTV, or Both)
              </label>
              <div className="space-y-2">
                {GOAL_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGoal(opt.id)}
                    className={`w-full px-3.5 py-2.5 text-left text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      goal === opt.id
                        ? 'bg-[#0038A8] text-white border-[#0038A8]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                3. Project Budget Bracket
              </label>
              <div className="flex flex-wrap gap-2">
                {BUDGET_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBudget(opt.id)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      budget === opt.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
              <p className="text-xs text-slate-600">Want something 100% custom?</p>
              <button
                type="button"
                onClick={handleRequestCustomMatch}
                className="text-xs font-semibold text-[#0038A8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Send Custom Spec to Engineers
              </button>
            </div>
          </div>

          {/* Recommended Matches */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-950">
                Top System Matches ({recommendations.length})
              </h3>
              <span className="text-xs text-slate-500">
                Installed Naira prices · 100% full payment
              </span>
            </div>

            {recommendations.length === 0 ? (
              <div className="p-8 rounded-xl border border-slate-200 bg-slate-50 text-center text-sm text-slate-600">
                Loading recommended systems...
              </div>
            ) : (
              recommendations.map(({ system, reasons }, idx) => {
                const isSelected = selectedIds.includes(system.id);

                return (
                  <div
                    key={system.id}
                    className={`p-5 rounded-xl border transition-colors ${
                      idx === 0
                        ? 'bg-blue-50/40 border-blue-200'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row gap-5">
                      <div className="w-full sm:w-36 h-28 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                        <AssetPreview
                          src={system.referenceAsset}
                          alt={system.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <span className="text-xs font-medium text-[#0038A8]">
                            {idx === 0 ? 'Best Fit Recommendation' : system.category}
                            {' · '}
                            <span className="font-mono-tabular text-slate-600">
                              {system.capacity}
                            </span>
                          </span>
                          <div className="text-right">
                            <p className="font-mono-tabular text-lg font-bold text-slate-950">
                              {formatNaira(system.price)}
                            </p>
                            <p className="text-[11px] font-medium text-[#0038A8]">
                              100% Full Payment
                            </p>
                          </div>
                        </div>

                        <h4 className="mt-1 font-display text-lg font-bold text-slate-950">
                          {system.name}
                        </h4>

                        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                          {system.idealUseCase}
                        </p>

                        {reasons.length > 0 && (
                          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700">
                            {reasons.map((reason) => (
                              <span key={reason} className="inline-flex items-center gap-1">
                                <Check className="w-3.5 h-3.5 text-[#0038A8]" />
                                {reason}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                          <span className="text-xs text-slate-500">
                            Setup: {system.setupTime} · {system.warranty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onToggleSelect(system)}
                            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              isSelected
                                ? 'bg-slate-900 text-white hover:bg-slate-800'
                                : 'bg-[#0038A8] text-white hover:bg-[#00297D]'
                            }`}
                          >
                            {isSelected ? 'Selected' : 'Select & Pay / Quote'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
