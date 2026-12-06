import { MOVET_LOGO_PATH, type ActiveView } from './Header';
import {
  FacebookIcon,
  MOVET_FACEBOOK_URL,
  MOVET_WHATSAPP_DISPLAY,
  MOVET_WHATSAPP_URL,
  WhatsAppIcon,
} from './SocialLinks';

interface FooterProps {
  onNavigateView: (view: ActiveView, sectionId?: string) => void;
  onOpenQuote: () => void;
}

export function Footer({ onNavigateView, onOpenQuote }: FooterProps) {
  return (
    <footer className="bg-slate-950 text-slate-300 py-14 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={MOVET_LOGO_PATH}
                alt="Movet Technologies Limited official logo"
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-lg object-cover border border-white/20 shrink-0"
              />
              <div>
                <p className="font-display text-base font-bold text-white">
                  Movet Technologies Limited
                </p>
                <p className="text-xs text-slate-400">
                  Custom Solar Power, Inverters &amp; CCTV Systems
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-md">
              Engineering dependable hybrid solar, lithium storage, and HD/4K CCTV security
              installations built around what each client needs—transparent Naira pricing on
              100% full payment.
            </p>

            {/* Direct WhatsApp & Facebook Links */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <a
                href={MOVET_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#128C7E] hover:bg-[#0F7669] rounded-lg transition-colors whitespace-nowrap"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>WhatsApp: {MOVET_WHATSAPP_DISPLAY}</span>
              </a>
              <a
                href={MOVET_FACEBOOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#1877F2] hover:bg-[#1465D1] rounded-lg transition-colors whitespace-nowrap"
              >
                <FacebookIcon className="w-4 h-4 shrink-0" />
                <span>Facebook Page</span>
              </a>
            </div>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm">
            <p className="text-xs font-semibold text-white">Customer Links</p>
            <ul className="space-y-2 text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('storefront', 'overview')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Company Overview
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('storefront', 'portfolio')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Proven Customer Systems
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('storefront', 'finder')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Interactive System Finder
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('storefront', 'systems')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Systems &amp; Pricing Catalog
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('portal')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Customer Login &amp; Payments
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3 text-sm">
            <p className="text-xs font-semibold text-white">Start a Project</p>
            <p className="text-slate-400 text-xs leading-relaxed">
              Need help sizing your inverter, battery bank, solar panels, or CCTV cameras?
              Request a quote or chat directly with our team on WhatsApp.
            </p>
            <button
              type="button"
              onClick={onOpenQuote}
              className="px-4 py-2.5 text-xs font-semibold text-white bg-[#0038A8] hover:bg-[#004BE0] rounded-lg transition-colors cursor-pointer"
            >
              Request Custom Quote
            </button>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            &copy; {new Date().getFullYear()} Movet Technologies Limited. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <span>Engineered for safety, clarity, and uninterrupted power.</span>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigateView('admin');
              }}
              className="text-slate-500 hover:text-slate-300 underline underline-offset-4 transition-colors"
            >
              Staff Admin
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
