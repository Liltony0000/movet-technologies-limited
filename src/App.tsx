import { ArrowRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { CatalogSection } from './components/CatalogSection';
import { CustomerPortal } from './components/CustomerPortal';
import { Footer } from './components/Footer';
import { Header, type ActiveView } from './components/Header';
import { HeroOverview } from './components/HeroOverview';
import { PortfolioSection } from './components/PortfolioSection';
import { QuoteDrawer } from './components/QuoteDrawer';
import {
  FacebookIcon,
  MOVET_FACEBOOK_URL,
  MOVET_WHATSAPP_URL,
  WhatsAppIcon,
} from './components/SocialLinks';
import { SystemFinder } from './components/SystemFinder';
import type {
  CustomerInquiry,
  CustomerProfile,
  PaymentSettings,
  PortfolioCaseStudy,
  SelectedSystemItem,
  SystemProduct,
} from './types';
import { formatNaira } from './utils/currency';

const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  bankName: 'Configure in Admin -> Payment Setup',
  accountName: 'Movet Technologies Limited',
  accountNumber: '0000000000',
  paymentLinkUrl: '',
  paymentInstructions:
    'Movet Technologies Limited operates 100% Full Payment upfront prior to hardware dispatch and installation scheduling. Include your Inquiry Reference Code as transfer narration.',
  updatedAt: '',
};

function resolveViewFromPath(pathname: string): ActiveView {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/admin') return 'admin';
  if (clean === '/portal') return 'portal';
  return 'storefront';
}

function pathForView(view: ActiveView): string {
  if (view === 'admin') return '/admin';
  if (view === 'portal') return '/portal';
  return '/';
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>(() =>
    resolveViewFromPath(window.location.pathname)
  );
  const [systems, setSystems] = useState<SystemProduct[]>([]);
  const [systemsLoading, setSystemsLoading] = useState(true);
  const [systemsError, setSystemsError] = useState<string | null>(null);

  const [portfolio, setPortfolio] = useState<PortfolioCaseStudy[]>([]);
  const [portfolioLoading, setPortfolioLoading] = useState(true);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(
    DEFAULT_PAYMENT_SETTINGS
  );

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [selectedItems, setSelectedItems] = useState<SelectedSystemItem[]>([]);
  const [referenceCaseStudy, setReferenceCaseStudy] = useState('');
  const [drawerNotes, setDrawerNotes] = useState('');
  const [quoteDrawerOpen, setQuoteDrawerOpen] = useState(false);

  // Separate session Bearer tokens kept strictly in React memory (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);
  const [portalRefreshSignal, setPortalRefreshSignal] = useState(0);

  useEffect(() => {
    const onPopState = () => {
      setActiveView(resolveViewFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const fetchSystems = useCallback(async () => {
    setSystemsLoading(true);
    setSystemsError(null);
    try {
      const res = await fetch('/api/systems');
      const data = (await res.json()) as { systems?: SystemProduct[]; error?: string };
      if (!res.ok || !data.systems) {
        setSystemsError(data.error || 'Could not load systems catalog.');
        return;
      }
      setSystems(data.systems);
    } catch {
      setSystemsError('Network error loading systems catalog.');
    } finally {
      setSystemsLoading(false);
    }
  }, []);

  const fetchPortfolio = useCallback(async () => {
    setPortfolioLoading(true);
    try {
      const res = await fetch('/api/portfolio');
      const data = (await res.json()) as { items?: PortfolioCaseStudy[] };
      if (res.ok && data.items) {
        setPortfolio(data.items);
      }
    } catch {
      // Keep empty portfolio gracefully if offline
    } finally {
      setPortfolioLoading(false);
    }
  }, []);

  const fetchPaymentSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/payment-settings');
      const data = (await res.json()) as { settings?: PaymentSettings };
      if (res.ok && data.settings) {
        setPaymentSettings(data.settings);
      }
    } catch {
      // Keep defaults gracefully
    }
  }, []);

  useEffect(() => {
    void fetchSystems();
    void fetchPortfolio();
    void fetchPaymentSettings();
  }, [fetchSystems, fetchPortfolio, fetchPaymentSettings]);

  const syncCartWithServer = useCallback(
    async (items: SelectedSystemItem[], tokenOverride?: string | null) => {
      const tokenToUse = tokenOverride !== undefined ? tokenOverride : customerToken;
      if (!tokenToUse) return;
      try {
        const res = await fetch('/api/customer/cart', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokenToUse}`,
          },
          body: JSON.stringify({ items }),
        });
        if (res.status === 401) {
          setCustomerToken(null);
          setCustomerProfile(null);
        }
      } catch {
        // Keep local memory cart responsive if offline
      }
    },
    [customerToken]
  );

  const updateSelectedItems = useCallback(
    (updater: (prev: SelectedSystemItem[]) => SelectedSystemItem[]) => {
      setSelectedItems((prev) => {
        const next = updater(prev);
        void syncCartWithServer(next);
        return next;
      });
    },
    [syncCartWithServer]
  );

  const handleNavigateView = (view: ActiveView, sectionId?: string) => {
    const targetPath = pathForView(view);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setActiveView(view);

    if (view === 'storefront' && sectionId) {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCustomerAuthenticated = (data: {
    token: string;
    customer: CustomerProfile;
    cart: SelectedSystemItem[];
  }) => {
    setCustomerToken(data.token);
    setCustomerProfile(data.customer);

    // Merge any unsaved local carted deals with saved database carted deals
    if (selectedItems.length > 0) {
      const mergedMap = new Map<number, SelectedSystemItem>();
      for (const item of data.cart) {
        mergedMap.set(item.systemId, { ...item });
      }
      for (const localItem of selectedItems) {
        const existing = mergedMap.get(localItem.systemId);
        if (existing) {
          mergedMap.set(localItem.systemId, {
            ...existing,
            quantity: Math.min(50, Math.max(existing.quantity, localItem.quantity)),
          });
        } else {
          mergedMap.set(localItem.systemId, { ...localItem });
        }
      }
      const merged = Array.from(mergedMap.values());
      setSelectedItems(merged);
      void syncCartWithServer(merged, data.token);
    } else {
      setSelectedItems(data.cart);
    }
  };

  const handleCustomerSignOut = () => {
    setCustomerToken(null);
    setCustomerProfile(null);
    setSelectedItems([]);
  };

  const handleExploreSystems = (category?: string) => {
    if (category) {
      setActiveCategory(category);
    }
    handleNavigateView('storefront', 'systems');
  };

  const handleToggleSelectSystem = (system: SystemProduct) => {
    updateSelectedItems((prev) => {
      const exists = prev.some((item) => item.systemId === system.id);
      if (exists) {
        return prev.filter((item) => item.systemId !== system.id);
      }
      return [
        ...prev,
        {
          systemId: system.id,
          slug: system.slug,
          name: system.name,
          unitPrice: system.price,
          quantity: 1,
        },
      ];
    });
  };

  const handleUpdateQuantity = (systemId: number, delta: number) => {
    updateSelectedItems((prev) =>
      prev
        .map((item) =>
          item.systemId === systemId
            ? { ...item, quantity: Math.max(0, Math.min(50, item.quantity + delta)) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (systemId: number) => {
    updateSelectedItems((prev) => prev.filter((item) => item.systemId !== systemId));
  };

  const handleUsePortfolioReference = (caseStudy: PortfolioCaseStudy) => {
    setReferenceCaseStudy(caseStudy.title);
    const matchingSystem = systems.find((s) => s.slug === caseStudy.recommendedSystemSlug);
    if (matchingSystem) {
      updateSelectedItems((prev) => {
        if (prev.some((i) => i.systemId === matchingSystem.id)) return prev;
        return [
          ...prev,
          {
            systemId: matchingSystem.id,
            slug: matchingSystem.slug,
            name: matchingSystem.name,
            unitPrice: matchingSystem.price,
            quantity: 1,
          },
        ];
      });
    }
    setDrawerNotes(`Interested in a build similar to: ${caseStudy.title}.`);
    setQuoteDrawerOpen(true);
  };

  const handleCustomFinderRequest = (summaryNote: string) => {
    setDrawerNotes(summaryNote);
    setQuoteDrawerOpen(true);
  };

  const handleInquirySubmitted = (_inquiry: CustomerInquiry) => {
    setSelectedItems([]);
    setReferenceCaseStudy('');
    setDrawerNotes('');
    setPortalRefreshSignal((n) => n + 1);
  };

  // Dedicated standalone Admin route (/admin) — completely isolated from customer storefront & customer login
  if (activeView === 'admin') {
    return (
      <AdminDashboard
        token={adminToken}
        onSetToken={setAdminToken}
        onCatalogUpdated={() => void fetchSystems()}
        onPaymentSettingsUpdated={() => void fetchPaymentSettings()}
        onExitAdmin={() => handleNavigateView('storefront', 'overview')}
      />
    );
  }

  const selectedIds = selectedItems.map((i) => i.systemId);
  const totalSelectedCount = selectedItems.reduce((sum, i) => sum + i.quantity, 0);
  const estimatedQuoteTotal = selectedItems.reduce(
    (sum, i) => sum + i.unitPrice * i.quantity,
    0
  );

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 overflow-x-hidden">
      <Header
        activeView={activeView}
        customer={customerProfile}
        onNavigateView={handleNavigateView}
        quoteCount={totalSelectedCount}
        onOpenQuote={() => setQuoteDrawerOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'portal' ? (
          <CustomerPortal
            token={customerToken}
            customer={customerProfile}
            cartItems={selectedItems}
            paymentSettings={paymentSettings}
            onAuthenticated={handleCustomerAuthenticated}
            onUpdateProfileState={setCustomerProfile}
            onSignOut={handleCustomerSignOut}
            onUpdateCartQuantity={handleUpdateQuantity}
            onRemoveCartItem={handleRemoveItem}
            onOpenCheckout={() => setQuoteDrawerOpen(true)}
            onBrowseCatalog={() => handleNavigateView('storefront', 'systems')}
            refreshSignal={portalRefreshSignal}
          />
        ) : (
          <>
            <HeroOverview
              systems={systems}
              onExploreSystems={handleExploreSystems}
              onStartFinder={() => handleNavigateView('storefront', 'finder')}
              onRequestCustomBuild={() => {
                setDrawerNotes(
                  'Custom Specification Request — Please design a system around these requirements:'
                );
                setQuoteDrawerOpen(true);
              }}
            />

            <CatalogSection
              systems={systems}
              loading={systemsLoading}
              error={systemsError}
              selectedIds={selectedIds}
              activeCategory={activeCategory}
              onChangeCategory={setActiveCategory}
              onToggleSelect={handleToggleSelectSystem}
              onRetry={() => void fetchSystems()}
            />

            <SystemFinder
              systems={systems}
              selectedIds={selectedIds}
              onToggleSelect={handleToggleSelectSystem}
              onAddCustomRequest={handleCustomFinderRequest}
            />

            <PortfolioSection
              items={portfolio}
              loading={portfolioLoading}
              onUseAsReference={handleUsePortfolioReference}
            />

            {/* Direct Conversion Band */}
            <section className="bg-white py-14 sm:py-16">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="rounded-2xl bg-[#00236E] text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                  <div className="max-w-2xl">
                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
                      Need a custom Solar, Inverter, or CCTV build?
                    </h2>
                    <p className="mt-3 text-sm sm:text-base text-blue-100 leading-relaxed">
                      Tell us exactly what you want powered or monitored. We run transparent
                      Naira pricing with 100% full payment via Bank Transfer, Paystack/Card, or
                      POS.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQuoteDrawerOpen(true)}
                      className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#00236E] bg-white hover:bg-blue-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>
                        {totalSelectedCount > 0
                          ? `Review Selection & Payment (${totalSelectedCount})`
                          : 'Request a Custom Build'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <a
                      href={MOVET_WHATSAPP_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-3.5 text-sm font-semibold text-white bg-[#128C7E] hover:bg-[#0F7669] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </a>
                    <a
                      href={MOVET_FACEBOOK_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Movet Technologies Limited on Facebook"
                      className="inline-flex items-center gap-2 px-4 py-3.5 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <FacebookIcon className="w-4 h-4" />
                      <span>Facebook</span>
                    </a>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <Footer
        onNavigateView={handleNavigateView}
        onOpenQuote={() => setQuoteDrawerOpen(true)}
      />

      <QuoteDrawer
        open={quoteDrawerOpen}
        onClose={() => setQuoteDrawerOpen(false)}
        selectedItems={selectedItems}
        paymentSettings={paymentSettings}
        referenceCaseStudy={referenceCaseStudy}
        initialNotes={drawerNotes}
        customerToken={customerToken}
        customer={customerProfile}
        onOpenCustomerPortal={() => handleNavigateView('portal')}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearReference={() => setReferenceCaseStudy('')}
        onSubmitted={handleInquirySubmitted}
      />

      {activeView === 'storefront' && totalSelectedCount > 0 && !quoteDrawerOpen && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-slate-950 text-white border-t border-slate-800 px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-blue-200">
              {totalSelectedCount} {totalSelectedCount === 1 ? 'system' : 'systems'} selected
            </p>
            <p className="font-mono-tabular text-sm font-bold truncate">
              {formatNaira(estimatedQuoteTotal)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setQuoteDrawerOpen(true)}
            className="px-4 py-2 text-xs font-semibold text-[#00236E] bg-white rounded-lg shrink-0 cursor-pointer"
          >
            Review &amp; Pay
          </button>
        </div>
      )}
    </div>
  );
}
