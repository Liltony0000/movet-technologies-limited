import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { CustomerProfile } from '../types';

export type ActiveView = 'storefront' | 'portal' | 'admin';

interface HeaderProps {
  activeView: ActiveView;
  customer: CustomerProfile | null;
  onNavigateView: (view: ActiveView, sectionId?: string) => void;
  quoteCount: number;
  onOpenQuote: () => void;
}

export const MOVET_LOGO_PATH = '/assets/aistudio/1796470853248_ccd300c4.jpg';

export function Header({
  activeView,
  customer,
  onNavigateView,
  quoteCount,
  onOpenQuote,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (view: ActiveView, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigateView(view, sectionId);
  };

  const customerLabel = customer
    ? `Hi, ${customer.fullName.split(' ')[0]}`
    : 'Customer Login';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 md:gap-8">
        {/* Zone 1: Brand Lockup */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('storefront', 'overview');
          }}
          className="flex items-center gap-2.5 sm:gap-3 min-w-0 shrink focus-visible:outline-2 focus-visible:outline-blue-700 rounded-md"
        >
          <img
            src={MOVET_LOGO_PATH}
            alt="Movet Technologies Limited logo"
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-md object-cover border border-blue-900/20 shrink-0"
          />
          <span className="font-display text-sm sm:text-lg font-bold tracking-tight text-slate-900 truncate whitespace-nowrap">
            Movet Technologies Limited
          </span>
        </a>

        {/* Zone 2: Concise Customer Navigation Links (Admin strictly excluded from public navbar) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#systems"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('storefront', 'systems');
            }}
            className="hover:text-[#0038A8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Products
          </a>
          <a
            href="#how-it-works"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('storefront', 'how-it-works');
            }}
            className="hover:text-[#0038A8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            How It Works
          </a>
          <a
            href="#portfolio"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('storefront', 'portfolio');
            }}
            className="hover:text-[#0038A8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Installations
          </a>
          <a
            href="#finder"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('storefront', 'finder');
            }}
            className="hover:text-[#0038A8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            System Finder
          </a>
          <a
            href="/portal"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('portal');
            }}
            className={`hover:text-[#0038A8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1 max-w-[140px] truncate ${
              activeView === 'portal' ? 'text-[#0038A8] font-semibold underline' : ''
            }`}
          >
            {customerLabel}
          </a>
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenQuote}
            className="px-3 sm:px-4 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <span className="sm:hidden">{quoteCount > 0 ? `Cart (${quoteCount})` : 'Quote'}</span>
            <span className="hidden sm:inline">
              {quoteCount > 0 ? `Cart & Checkout (${quoteCount})` : 'Get a Quote'}
            </span>
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          <button
            type="button"
            onClick={() => handleNavClick('storefront', 'systems')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            Products &amp; Pricing
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('storefront', 'how-it-works')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('storefront', 'portfolio')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            Real Installations
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('storefront', 'finder')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            System Finder
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('portal')}
            className="block w-full text-left px-3 py-2.5 text-sm font-semibold text-[#0038A8] hover:bg-blue-50 rounded-lg cursor-pointer"
          >
            {customer ? `My Account (${customer.fullName})` : 'Customer Login & Payments'}
          </button>
        </div>
      )}
    </header>
  );
}
