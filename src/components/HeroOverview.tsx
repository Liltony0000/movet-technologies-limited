import { ArrowRight, Building2, Cctv, Home } from 'lucide-react';
import type { SystemProduct } from '../types';
import { formatNaira } from '../utils/currency';
import { AssetPreview } from './AssetPreview';
import {
  FacebookIcon,
  MOVET_FACEBOOK_URL,
  MOVET_WHATSAPP_DISPLAY,
  MOVET_WHATSAPP_URL,
  WhatsAppIcon,
} from './SocialLinks';

interface HeroOverviewProps {
  systems: SystemProduct[];
  onExploreSystems: (category?: string) => void;
  onStartFinder: () => void;
  onRequestCustomBuild: () => void;
}

export function HeroOverview({
  systems,
  onExploreSystems,
  onStartFinder,
  onRequestCustomBuild,
}: HeroOverviewProps) {
  const solarMin = systems
    .filter((s) => s.category === 'Residential Hybrid' || s.category === 'Solar Panels & Arrays')
    .reduce((min, s) => (s.price < min ? s.price : min), 2150000);
  const cctvMin = systems
    .filter((s) => s.category === 'CCTV & Surveillance')
    .reduce((min, s) => (s.price < min ? s.price : min), 320000);
  const commercialMin = systems
    .filter((s) => s.category === 'Commercial Dual-Array' || s.category === 'Custom Engineering')
    .reduce((min, s) => (s.price < min ? s.price : min), 5250000);

  const categoryGateways = [
    {
      icon: Home,
      category: 'Residential Hybrid',
      title: 'Solar & Inverter Power Systems',
      range: '3.5kVA – 8kVA · 5kWh – 15kWh LiFePO4',
      summary:
        'Clean hybrid solar and battery backup sized specifically for your home or office appliances—from lighting and fridges to inverter ACs.',
      fromPrice: formatNaira(solarMin),
      image: '/src/assets/images/solar_lithium_battery_setup_1796510644633.jpg',
    },
    {
      icon: Cctv,
      category: 'CCTV & Surveillance',
      title: 'CCTV Security & Surveillance',
      range: '4G Solar PTZ · 4MP – 4K PoE NVR',
      summary:
        'Indoor and outdoor IP cameras, structured Cat6 trunking, NVR recording, and UPS backup so your cameras stay active 24/7.',
      fromPrice: formatNaira(cctvMin),
      image: '/src/assets/images/cctv_commercial_nvr_rack_1796509864510.jpg',
    },
    {
      icon: Building2,
      category: 'Commercial Dual-Array',
      title: 'Commercial & Custom Builds',
      range: '10kVA – 60kVA+ · Combined Solar + CCTV',
      summary:
        'Built around what your project requires—dual parallel inverters, three-phase arrays, or combined solar power and perimeter security.',
      fromPrice: formatNaira(commercialMin),
      image: '/src/assets/images/solar_rooftop_panel_array_1796510643109.jpg',
    },
  ];

  const howItWorksSteps = [
    {
      number: '01.',
      title: 'Tell us what you want powered or secured',
      summary:
        'Pick a ready-made Solar or CCTV package, use our System Finder, or message us on WhatsApp with your exact appliances and camera points.',
    },
    {
      number: '02.',
      title: 'Transparent Naira quote & 100% full payment',
      summary:
        'We run straight 100% full payment with zero hidden markups—pay cleanly via Bank Transfer, Card, or POS.',
    },
    {
      number: '03.',
      title: 'Neat installation & full handover testing',
      summary:
        'Our technicians wire your inverters, lithium batteries, AC/DC breakers, or CCTV PoE racks inside clean PVC trunking and test everything on-site.',
    },
  ];

  return (
    <section id="overview" className="bg-white">
      {/* Royal Blue & White Hero Banner */}
      <div className="bg-gradient-to-br from-[#00236E] via-[#0038A8] to-[#004BE0] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs sm:text-sm font-medium text-blue-100 tracking-wide mb-3">
                Movet Technologies Limited · Solar Power, Inverters &amp; CCTV Installations
              </p>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight leading-[1.1] [text-wrap:balance]">
                Power and security systems built around what you actually need.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-blue-100 leading-relaxed max-w-2xl">
                We work directly with every homeowner and business to design, supply, and
                install reliable hybrid solar inverters, LiFePO4 battery banks, and HD/4K
                CCTV surveillance—transparent Naira pricing with 100% full payment.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onStartFinder}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#00236E] bg-white hover:bg-blue-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>Build or Match Your System</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onExploreSystems('All')}
                  className="inline-flex items-center px-5 py-3.5 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Explore Solar &amp; CCTV Pricing
                </button>
              </div>

              {/* Direct WhatsApp & Facebook Channels */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={MOVET_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#128C7E] hover:bg-[#0F7669] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>WhatsApp: {MOVET_WHATSAPP_DISPLAY}</span>
                </a>
                <a
                  href={MOVET_FACEBOOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <FacebookIcon className="w-4 h-4 shrink-0" />
                  <span>Follow Movet on Facebook</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="grid grid-rows-2 gap-4 h-full min-h-[340px]">
                <div className="relative rounded-xl overflow-hidden border border-white/20 bg-slate-950 min-h-[165px]">
                  <AssetPreview
                    src="/assets/aistudio/Screenshot_20261205-122611_WhatsAppBusiness_02cd7709.jpg"
                    alt="Twin-MPPT hybrid solar inverter installation by Movet Technologies Limited"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <p className="text-[11px] font-medium text-blue-200">
                      Solar &amp; Hybrid Inverter Builds
                    </p>
                    <p className="text-sm font-semibold">
                      Complete kits starting from {formatNaira(solarMin)}
                    </p>
                  </div>
                </div>

                <div className="relative rounded-xl overflow-hidden border border-white/20 bg-slate-950 min-h-[165px]">
                  <AssetPreview
                    src="/src/assets/images/cctv_monitoring_workstation_1796510645495.jpg"
                    alt="HD multi-camera CCTV monitoring station by Movet Technologies Limited"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <p className="text-[11px] font-medium text-blue-200">
                      CCTV Surveillance &amp; Remote View
                    </p>
                    <p className="text-sm font-semibold">
                      CCTV packages starting from {formatNaira(cctvMin)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4-Column Trust & Value Bar */}
      <div className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="font-mono-tabular text-xl sm:text-2xl font-bold text-slate-950">
              Custom-Engineered
            </p>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              Tailored strictly to your appliances, rooms, and camera coverage
            </p>
          </div>
          <div>
            <p className="font-mono-tabular text-xl sm:text-2xl font-bold text-slate-950">
              Solar + CCTV
            </p>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              One engineering team for uninterrupted power and 24/7 security
            </p>
          </div>
          <div>
            <p className="font-mono-tabular text-xl sm:text-2xl font-bold text-slate-950">
              100% Full Payment
            </p>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              Direct bank transfer, Paystack/card, or POS with transparent Naira pricing
            </p>
          </div>
          <div>
            <p className="font-mono-tabular text-xl sm:text-2xl font-bold text-slate-950">
              2 – 10 Year Warranty
            </p>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              Protected OEM equipment, surge arrestors &amp; neat trunking
            </p>
          </div>
        </div>
      </div>

      {/* 3 Category Gateways (Solar, CCTV, Commercial/Custom) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-18 border-b border-slate-200">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#0038A8] tracking-wide mb-2">
              What We Build &amp; Install
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 [text-wrap:balance]">
              Power and surveillance solutions tailored to your site
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Pick a category to inspect specs and Naira pricing, or tell us your exact needs
              for a custom-scoped build.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequestCustomBuild}
            className="self-start md:self-auto px-4 py-2.5 text-xs font-semibold text-[#0038A8] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            Request a Custom Specification
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {categoryGateways.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.category}
                className="flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-blue-300 transition-colors"
              >
                <div className="aspect-[16/10] bg-slate-100 border-b border-slate-200 overflow-hidden relative">
                  <AssetPreview
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      <Icon className="w-4 h-4 text-blue-200" />
                      {item.range}
                    </span>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="font-display text-xl font-bold text-slate-950">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed flex-1">
                    {item.summary}
                  </p>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-slate-500">Installed packages from</p>
                      <p className="font-mono-tabular text-base font-bold text-slate-950">
                        {item.fromPrice}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onExploreSystems(item.category)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>View Packages</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* How Movet Works & Payment Setup */}
      <div id="how-it-works" className="bg-slate-50 border-b border-slate-200 py-14 lg:py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#0038A8] tracking-wide mb-2">
              Project &amp; Payment Workflow
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 [text-wrap:balance]">
              How we deliver custom Solar and CCTV systems
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {howItWorksSteps.map((step) => (
              <div
                key={step.number}
                className="p-6 rounded-xl bg-white border border-slate-200"
              >
                <p className="font-mono-tabular text-lg font-bold text-[#0038A8]">
                  {step.number}
                </p>
                <h3 className="mt-2 font-display text-lg font-bold text-slate-950">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{step.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
