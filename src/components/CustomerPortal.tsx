import {
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Link2,
  LogOut,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  User,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type {
  CustomerInquiry,
  CustomerProfile,
  PaymentSettings,
  SelectedSystemItem,
} from '../types';
import { formatNaira } from '../utils/currency';
import { MOVET_LOGO_PATH } from './Header';
import {
  buildWhatsAppLink,
  MOVET_WHATSAPP_DISPLAY,
  MOVET_WHATSAPP_URL,
  WhatsAppIcon,
} from './SocialLinks';

interface CustomerPortalProps {
  token: string | null;
  customer: CustomerProfile | null;
  cartItems: SelectedSystemItem[];
  paymentSettings: PaymentSettings;
  onAuthenticated: (data: {
    token: string;
    customer: CustomerProfile;
    cart: SelectedSystemItem[];
  }) => void;
  onUpdateProfileState: (profile: CustomerProfile) => void;
  onSignOut: () => void;
  onUpdateCartQuantity: (systemId: number, delta: number) => void;
  onRemoveCartItem: (systemId: number) => void;
  onOpenCheckout: () => void;
  onBrowseCatalog: () => void;
  refreshSignal: number;
}

export function CustomerPortal({
  token,
  customer,
  cartItems,
  paymentSettings,
  onAuthenticated,
  onUpdateProfileState,
  onSignOut,
  onUpdateCartQuantity,
  onRemoveCartItem,
  onOpenCheckout,
  onBrowseCatalog,
  refreshSignal,
}: CustomerPortalProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<'orders' | 'cart' | 'profile'>('orders');
  const [orders, setOrders] = useState<CustomerInquiry[]>([]);
  const [liveSettings, setLiveSettings] = useState<PaymentSettings>(paymentSettings);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [portalError, setPortalError] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  const [claimRefCode, setClaimRefCode] = useState('');
  const [claimMsg, setClaimMsg] = useState<string | null>(null);
  const [claimErr, setClaimErr] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  const [profileName, setProfileName] = useState(customer?.fullName || '');
  const [profilePhone, setProfilePhone] = useState(customer?.phone || '');
  const [profileLocation, setProfileLocation] = useState(customer?.location || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (customer) {
      setProfileName(customer.fullName);
      setProfilePhone(customer.phone);
      setProfileLocation(customer.location);
    }
  }, [customer]);

  const loadAccountData = useCallback(async () => {
    if (!token) return;
    setOrdersLoading(true);
    setPortalError(null);
    try {
      const res = await fetch('/api/customer/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onSignOut();
        setAuthError('Your customer session expired. Please sign in again.');
        return;
      }
      const data = (await res.json()) as {
        orders?: CustomerInquiry[];
        paymentSettings?: PaymentSettings;
        error?: string;
      };
      if (!res.ok) {
        setPortalError(data.error || 'Could not load your orders.');
        return;
      }
      setOrders(data.orders || []);
      if (data.paymentSettings) {
        setLiveSettings(data.paymentSettings);
      }
    } catch {
      setPortalError('Network error while loading your customer account.');
    } finally {
      setOrdersLoading(false);
    }
  }, [token, onSignOut]);

  useEffect(() => {
    if (token) {
      void loadAccountData();
    }
  }, [token, refreshSignal, loadAccountData]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    if (authMode === 'register') {
      if (fullName.trim().length < 2) {
        setAuthError('Please enter your full name.');
        return;
      }
      if (phone.trim().length < 6) {
        setAuthError('Please enter your phone or WhatsApp number.');
        return;
      }
      if (location.trim().length < 2) {
        setAuthError('Please enter your city or site location.');
        return;
      }
    }

    setAuthLoading(true);
    try {
      const endpoint =
        authMode === 'register' ? '/api/customer/register' : '/api/customer/login';
      const payloadBody =
        authMode === 'register'
          ? {
              fullName: fullName.trim(),
              email: email.trim(),
              phone: phone.trim(),
              location: location.trim(),
              password,
              initialCart: cartItems,
            }
          : {
              email: email.trim(),
              password,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody),
      });

      const data = (await res.json()) as {
        token?: string;
        customer?: CustomerProfile;
        cart?: SelectedSystemItem[];
        error?: string;
      };

      if (!res.ok || !data.token || !data.customer) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }

      // Merge any items selected before sign-in with saved account cart
      const serverCart = data.cart || [];
      const mergedMap = new Map<number, SelectedSystemItem>();
      for (const item of serverCart) {
        mergedMap.set(item.systemId, { ...item });
      }
      for (const localItem of cartItems) {
        if (!mergedMap.has(localItem.systemId)) {
          mergedMap.set(localItem.systemId, { ...localItem });
        }
      }
      const mergedCart = Array.from(mergedMap.values());

      if (authMode === 'login' && cartItems.length > 0) {
        await fetch('/api/customer/cart', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${data.token}`,
          },
          body: JSON.stringify({ items: mergedCart }),
        }).catch(() => {});
      }

      setPassword('');
      onAuthenticated({
        token: data.token,
        customer: data.customer,
        cart: mergedCart,
      });
    } catch {
      setAuthError('Network error while connecting to server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleClaimOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setClaimMsg(null);
    setClaimErr(null);
    setClaiming(true);
    try {
      const res = await fetch('/api/customer/claim-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ referenceCode: claimRefCode.trim() }),
      });
      const data = (await res.json()) as { order?: CustomerInquiry; error?: string };
      if (!res.ok || !data.order) {
        setClaimErr(data.error || 'Order could not be linked.');
        return;
      }
      setClaimRefCode('');
      setClaimMsg(`Order ${data.order.referenceCode} linked to your account.`);
      await loadAccountData();
    } catch {
      setClaimErr('Network error while linking order.');
    } finally {
      setClaiming(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setProfileSavedMsg(null);
    setPortalError(null);
    setProfileSaving(true);
    try {
      const res = await fetch('/api/customer/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: profileName,
          phone: profilePhone,
          location: profileLocation,
        }),
      });
      const data = (await res.json()) as { customer?: CustomerProfile; error?: string };
      if (!res.ok || !data.customer) {
        setPortalError(data.error || 'Could not update profile.');
        return;
      }
      onUpdateProfileState(data.customer);
      setProfileSavedMsg('Your profile details have been updated.');
    } catch {
      setPortalError('Network error updating profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedRef(key);
      setTimeout(() => setCopiedRef(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const cartTotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cartItems]
  );

  const paidTotal = useMemo(
    () =>
      orders
        .filter((o) => o.paymentStatus === 'Paid in Full')
        .reduce((sum, o) => sum + o.estimatedTotal, 0),
    [orders]
  );

  const awaitingTotal = useMemo(
    () =>
      orders
        .filter((o) => o.paymentStatus === 'Awaiting Payment' && o.estimatedTotal > 0)
        .reduce((sum, o) => sum + o.estimatedTotal, 0),
    [orders]
  );

  // Customer Login / Registration Screen (Clean Royal Blue & White Customer Styling)
  if (!token || !customer) {
    return (
      <section className="min-h-[78vh] bg-slate-50 py-12 px-4 flex items-center justify-center">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="lg:col-span-5 bg-gradient-to-br from-[#00236E] to-[#0038A8] text-white p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3">
                <img
                  src={MOVET_LOGO_PATH}
                  alt="Movet logo"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg object-cover border border-white/25"
                />
                <div>
                  <p className="font-display text-base font-bold">Movet Customer Portal</p>
                  <p className="text-xs text-blue-200">Client Account &amp; Order Desk</p>
                </div>
              </div>

              <h1 className="mt-8 font-display text-2xl font-bold leading-snug">
                Track your payments, saved deals, and installation progress.
              </h1>
              <p className="mt-3 text-sm text-blue-100 leading-relaxed">
                Sign in to view your full-payment invoices, bank transfer details, saved Solar
                and CCTV packages in your cart, and engineer updates in one place.
              </p>

              <ul className="mt-6 space-y-2.5 text-xs text-blue-100">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                  <span>View all past and active full-payment orders</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                  <span>Keep carted Solar &amp; CCTV deals saved across visits</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                  <span>Access corporate bank details &amp; Paystack links anytime</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-6 border-t border-white/15">
              <a
                href={MOVET_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold text-white hover:text-blue-200"
              >
                <WhatsAppIcon className="w-4 h-4" />
                <span>Need help? WhatsApp {MOVET_WHATSAPP_DISPLAY}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 p-8 sm:p-10">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError(null);
                }}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  authMode === 'login'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Customer Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError(null);
                }}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  authMode === 'register'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create Account
              </button>
            </div>

            {cartItems.length > 0 && (
              <div className="mt-4 p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-[#0038A8] font-medium">
                You currently have {cartItems.reduce((s, i) => s + i.quantity, 0)} carted
                deal(s) ({formatNaira(cartTotal)})—sign in or register to save them to your
                account.
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
              {authMode === 'register' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Chinedu Okafor"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0038A8]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Phone / WhatsApp *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+234 803 000 0000"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0038A8]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      City &amp; Site Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Lagos, Abuja, Port Harcourt..."
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0038A8]"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0038A8]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    authMode === 'register' ? 'Minimum 6 characters' : 'Enter your password'
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0038A8]"
                />
              </div>

              {authError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                >
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 text-sm font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {authLoading
                  ? 'Please wait...'
                  : authMode === 'register'
                    ? 'Create Customer Account'
                    : 'Sign In to My Account'}
              </button>
            </form>
          </div>
        </div>
      </section>
    );
  }

  // Authenticated Customer Dashboard
  return (
    <section className="min-h-[80vh] bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-[#0038A8]">
              Customer Account / {customer.email}
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-950">
              Welcome back, {customer.fullName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="px-3.5 py-2 text-xs font-semibold text-[#0038A8] bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg cursor-pointer"
            >
              Browse Solar &amp; CCTV Deals
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Account Summary Metrics */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Carted Deals</p>
            <p className="mt-1 font-mono-tabular text-xl sm:text-2xl font-bold text-[#0038A8]">
              {cartItems.reduce((s, i) => s + i.quantity, 0)} · {formatNaira(cartTotal)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Submitted Orders</p>
            <p className="mt-1 font-mono-tabular text-xl sm:text-2xl font-bold text-slate-950">
              {orders.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Total Paid in Full</p>
            <p className="mt-1 font-mono-tabular text-xl sm:text-2xl font-bold text-emerald-700">
              {formatNaira(paidTotal)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Awaiting Payment</p>
            <p className="mt-1 font-mono-tabular text-xl sm:text-2xl font-bold text-amber-700">
              {formatNaira(awaitingTotal)}
            </p>
          </div>
        </div>

        {portalError && (
          <div className="mt-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {portalError}
          </div>
        )}

        {/* Portal Tabs */}
        <div className="mt-6 inline-flex flex-wrap p-1 bg-slate-200/70 rounded-lg gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'orders'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>My Payments &amp; Orders ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cart')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'cart'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Carted Deals ({cartItems.reduce((s, i) => s + i.quantity, 0)})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'profile'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Profile &amp; Site Info</span>
          </button>
        </div>

        {/* TAB 1: Payments & Order Tracking */}
        {activeTab === 'orders' && (
          <div className="mt-6 space-y-6">
            {/* Link Guest Order by Reference Code */}
            <form
              onSubmit={handleClaimOrder}
              className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="text-xs text-slate-600">
                <p className="font-semibold text-slate-900">
                  Placed an order before creating your account?
                </p>
                <p>
                  Enter your Order Reference Code (submitted with {customer.email}) to link it
                  here.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="text"
                  value={claimRefCode}
                  onChange={(e) => setClaimRefCode(e.target.value)}
                  placeholder="MOV-XXXXXX"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono-tabular uppercase w-36"
                />
                <button
                  type="submit"
                  disabled={claiming}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] rounded-lg cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>{claiming ? 'Linking...' : 'Link Order'}</span>
                </button>
              </div>
            </form>

            {claimMsg && (
              <div className="px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                {claimMsg}
              </div>
            )}
            {claimErr && (
              <div className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {claimErr}
              </div>
            )}

            {ordersLoading ? (
              <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">
                Loading your orders and payments...
              </div>
            ) : orders.length === 0 ? (
              <div className="p-10 bg-white border border-slate-200 rounded-xl text-center space-y-3">
                <Package className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-base font-semibold text-slate-900">
                  No orders or payment invoices yet
                </p>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Select Solar or CCTV deals from the catalog to save them to your cart or
                  confirm a full-payment installation order.
                </p>
                <button
                  type="button"
                  onClick={onBrowseCatalog}
                  className="px-4 py-2.5 text-xs font-semibold text-white bg-[#0038A8] rounded-lg cursor-pointer"
                >
                  Explore Systems Catalog
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono-tabular font-bold text-slate-950">
                            {ord.referenceCode}
                          </span>
                          <span>·</span>
                          <span>{ord.createdAt}</span>
                          <span>·</span>
                          <span className="font-semibold text-[#0038A8]">
                            Project: {ord.status}
                          </span>
                          <span>·</span>
                          <span
                            className={`font-semibold ${
                              ord.paymentStatus === 'Paid in Full'
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {ord.paymentStatus}
                          </span>
                        </div>
                        <h3 className="mt-1 font-display text-base font-bold text-slate-950">
                          {ord.propertyType} — {ord.location}
                        </h3>
                      </div>

                      <div className="text-left md:text-right shrink-0">
                        <p className="text-xs text-slate-500">
                          {ord.paymentPlan} · {ord.paymentMethod}
                        </p>
                        <p className="font-mono-tabular text-xl font-bold text-slate-950">
                          {ord.estimatedTotal > 0
                            ? formatNaira(ord.estimatedTotal)
                            : 'Custom Engineer Quote'}
                        </p>
                      </div>
                    </div>

                    {ord.selectedSystems.length > 0 && (
                      <div className="border-t border-slate-100 pt-3">
                        <p className="text-xs font-semibold text-slate-700 mb-1.5">
                          Systems Included
                        </p>
                        <ul className="space-y-1 text-xs text-slate-700">
                          {ord.selectedSystems.map((sys, idx) => (
                            <li
                              key={`${ord.id}-${sys.systemId}-${idx}`}
                              className="font-mono-tabular"
                            >
                              {sys.quantity}x {sys.name} ({formatNaira(sys.unitPrice)})
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {ord.adminNotes && (
                      <div className="p-3.5 rounded-lg bg-blue-50/70 border border-blue-200 text-xs text-slate-800">
                        <span className="font-semibold text-[#0038A8]">
                          Movet Engineer Update:
                        </span>{' '}
                        {ord.adminNotes}
                      </div>
                    )}

                    {ord.paymentStatus === 'Awaiting Payment' &&
                      ord.paymentPlan !== 'Custom Engineer Quote' && (
                        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-slate-950">
                              Full Payment Settlement Details ({formatNaira(ord.estimatedTotal)})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopy(
                                  liveSettings.accountNumber,
                                  `acct-${ord.id}`
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-300 rounded font-medium hover:bg-slate-100 cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              <span>
                                {copiedRef === `acct-${ord.id}`
                                  ? 'Account Copied'
                                  : `Copy ${liveSettings.accountNumber}`}
                              </span>
                            </button>
                          </div>
                          <p className="text-slate-700">
                            {liveSettings.bankName} · {liveSettings.accountName} ·{' '}
                            <span className="font-mono-tabular font-semibold">
                              {liveSettings.accountNumber}
                            </span>
                          </p>
                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            {liveSettings.paymentLinkUrl && (
                              <a
                                href={liveSettings.paymentLinkUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] rounded-md"
                              >
                                <span>Pay Online Now</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            <a
                              href={buildWhatsAppLink(
                                `Hello Movet Technologies Limited, I am confirming full payment for Order Ref ${ord.referenceCode}.`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-white bg-[#128C7E] hover:bg-[#0F7669] rounded-md"
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5" />
                              <span>Send Payment Proof on WhatsApp</span>
                            </a>
                          </div>
                        </div>
                      )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Saved Carted Deals */}
        {activeTab === 'cart' && (
          <div className="mt-6 bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-950">
                  Your Saved Carted Deals
                </h2>
                <p className="text-xs text-slate-600">
                  Saved automatically to your Movet account until you check out.
                </p>
              </div>
              {cartItems.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenCheckout}
                  className="px-4 py-2.5 text-xs font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] rounded-lg cursor-pointer"
                >
                  Checkout Full Payment ({formatNaira(cartTotal)})
                </button>
              )}
            </div>

            {cartItems.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <ShoppingBag className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-sm font-semibold text-slate-900">
                  Your cart is currently empty
                </p>
                <p className="text-xs text-slate-600">
                  Browse our Solar, Inverter, and CCTV catalog to select deals.
                </p>
                <button
                  type="button"
                  onClick={onBrowseCatalog}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0038A8] rounded-lg cursor-pointer"
                >
                  Browse Packages
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {cartItems.map((item) => (
                  <div
                    key={item.systemId}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-display text-sm font-bold text-slate-950">
                        {item.name}
                      </p>
                      <p className="text-xs font-mono-tabular text-slate-600">
                        {formatNaira(item.unitPrice)} each · Subtotal:{' '}
                        <span className="font-semibold text-slate-950">
                          {formatNaira(item.unitPrice * item.quantity)}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateCartQuantity(item.systemId, -1)}
                        className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono-tabular text-xs font-semibold w-6 text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateCartQuantity(item.systemId, 1)}
                        className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveCartItem(item.systemId)}
                        className="p-1.5 rounded text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer ml-2"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Customer Profile & Direct Contact */}
        {activeTab === 'profile' && (
          <div className="mt-6 max-w-2xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <h2 className="font-display text-lg font-bold text-slate-950">
              Your Account &amp; Installation Site Details
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              These details automatically pre-fill whenever you submit a new Solar or CCTV
              order.
            </p>

            <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Account Email
                </label>
                <input
                  type="email"
                  disabled
                  value={customer.email}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 bg-slate-100 text-slate-500 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Default City &amp; Site Address *
                </label>
                <input
                  type="text"
                  required
                  value={profileLocation}
                  onChange={(e) => setProfileLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {profileSavedMsg && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                  {profileSavedMsg}
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <a
                  href={MOVET_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#128C7E] hover:underline"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>Chat with Engineering Desk ({MOVET_WHATSAPP_DISPLAY})</span>
                </a>
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {profileSaving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
