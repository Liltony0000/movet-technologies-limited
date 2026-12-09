import {
  ArrowLeft,
  Check,
  CreditCard,
  Edit3,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type {
  AdminAuthStatus,
  AdminCustomerAccount,
  BudgetTier,
  CustomerInquiry,
  InquiryStatus,
  PaymentSettings,
  PaymentStatus,
  SystemProduct,
} from '../types';
import { formatNaira } from '../utils/currency';
import { MOVET_LOGO_PATH } from './Header';

interface AdminDashboardProps {
  token: string | null;
  onSetToken: (token: string | null) => void;
  onCatalogUpdated: () => void;
  onPaymentSettingsUpdated: () => void;
  onExitAdmin: () => void;
}

const REFERENCE_ASSET_OPTIONS = [
  {
    label: 'Split-Array Twin MPPT Solar (JPG)',
    value: '/assets/aistudio/Screenshot_20261205-122611_WhatsAppBusiness_02cd7709.jpg',
  },
  {
    label: 'Dual-Inverter Commercial 10kVA (PDF)',
    value: '/assets/aistudio/Screenshot_20251208-212848_WhatsApp_c264bb22.PDF',
  },
  {
    label: 'Compact Residential 5kVA (PDF)',
    value: '/assets/aistudio/Screenshot_20260405-183401_WhatsAppBusiness_e16eff29.PDF',
  },
  {
    label: 'CCTV Commercial NVR & PoE Rack (JPG)',
    value: '/src/assets/images/cctv_commercial_nvr_rack_1796509864510.jpg',
  },
  {
    label: 'CCTV Outdoor Bullet & Dome Cameras (JPG)',
    value: '/src/assets/images/cctv_outdoor_bullet_dome_1796509865660.jpg',
  },
  {
    label: 'CCTV 4G Solar Pole PTZ Camera (JPG)',
    value: '/src/assets/images/cctv_solar_ptz_camera_1796510644408.jpg',
  },
  {
    label: 'CCTV Office Monitoring Workstation (JPG)',
    value: '/src/assets/images/cctv_monitoring_workstation_1796510645495.jpg',
  },
  {
    label: 'Rooftop Monocrystalline Solar Array (JPG)',
    value: '/src/assets/images/solar_rooftop_panel_array_1796510643109.jpg',
  },
  {
    label: 'Indoor LiFePO4 Lithium & Inverter Wall (JPG)',
    value: '/src/assets/images/solar_lithium_battery_setup_1796510644633.jpg',
  },
];

const STATUS_OPTIONS: InquiryStatus[] = ['Pending', 'Reviewed', 'In Progress', 'Completed'];
const PAYMENT_STATUS_OPTIONS: PaymentStatus[] = ['Awaiting Payment', 'Paid in Full'];

interface SystemFormState {
  id?: number;
  name: string;
  category: string;
  price: string;
  capacity: string;
  setupTime: string;
  warranty: string;
  idealUseCase: string;
  description: string;
  featuresText: string;
  propertyTypes: string[];
  goals: string[];
  budgetTier: BudgetTier;
  referenceAsset: string;
  featured: boolean;
  active: boolean;
}

const EMPTY_FORM: SystemFormState = {
  name: '',
  category: 'Residential Hybrid',
  price: '',
  capacity: '',
  setupTime: '2–3 Business Days',
  warranty: '2 Years Installation + OEM Warranty',
  idealUseCase: '',
  description: '',
  featuresText: '',
  propertyTypes: ['home', 'office'],
  goals: ['essential_backup'],
  budgetTier: 'mid_range',
  referenceAsset: REFERENCE_ASSET_OPTIONS[0].value,
  featured: false,
  active: true,
};

function statusLabelClass(status: InquiryStatus): string {
  switch (status) {
    case 'Pending':
      return 'text-amber-700 bg-amber-50 border-amber-200';
    case 'Reviewed':
      return 'text-blue-800 bg-blue-50 border-blue-200';
    case 'In Progress':
      return 'text-indigo-800 bg-indigo-50 border-indigo-200';
    case 'Completed':
      return 'text-emerald-800 bg-emerald-50 border-emerald-200';
  }
}

export function AdminDashboard({
  token,
  onSetToken,
  onCatalogUpdated,
  onPaymentSettingsUpdated,
  onExitAdmin,
}: AdminDashboardProps) {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<
    'inquiries' | 'customers' | 'systems' | 'payment'
  >('inquiries');
  const [inquiries, setInquiries] = useState<CustomerInquiry[]>([]);
  const [customers, setCustomers] = useState<AdminCustomerAccount[]>([]);
  const [adminSystems, setAdminSystems] = useState<SystemProduct[]>([]);
  const [paymentForm, setPaymentForm] = useState<Omit<PaymentSettings, 'updatedAt'>>({
    bankName: '',
    accountName: '',
    accountNumber: '',
    paymentLinkUrl: '',
    paymentInstructions: '',
  });
  const [paymentSaving, setPaymentSaving] = useState(false);

  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [savingInquiryId, setSavingInquiryId] = useState<number | null>(null);
  const [inquiryDrafts, setInquiryDrafts] = useState<
    Record<
      number,
      { status: InquiryStatus; paymentStatus: PaymentStatus; adminNotes: string }
    >
  >({});

  const [editingForm, setEditingForm] = useState<SystemFormState | null>(null);
  const [systemSaving, setSystemSaving] = useState(false);
  const [systemFormError, setSystemFormError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [pendingResetCustomerId, setPendingResetCustomerId] = useState<number | null>(null);
  const [resettingCustomerId, setResettingCustomerId] = useState<number | null>(null);
  const [temporaryPassword, setTemporaryPassword] = useState<{
    customerName: string;
    email: string;
    password: string;
  } | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then((res) => res.json())
      .then((data: AdminAuthStatus) => setAuthStatus(data))
      .catch(() => setAuthStatus({ envConfigured: false, claimed: false }));
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!token) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [inqRes, customerRes, sysRes, payRes] = await Promise.all([
        fetch('/api/admin/inquiries', { headers }),
        fetch('/api/admin/customers', { headers }),
        fetch('/api/admin/systems', { headers }),
        fetch('/api/payment-settings'),
      ]);

      if (inqRes.status === 401 || customerRes.status === 401 || sysRes.status === 401) {
        onSetToken(null);
        setAuthError('Your admin session expired. Please sign in again.');
        return;
      }

      const inqJson = (await inqRes.json()) as {
        inquiries?: CustomerInquiry[];
        error?: string;
      };
      const customerJson = (await customerRes.json()) as {
        customers?: AdminCustomerAccount[];
        error?: string;
      };
      const sysJson = (await sysRes.json()) as {
        systems?: SystemProduct[];
        error?: string;
      };
      const payJson = (await payRes.json()) as { settings?: PaymentSettings };

      if (!inqRes.ok || !customerRes.ok || !sysRes.ok) {
        setDataError(
          inqJson.error ||
            customerJson.error ||
            sysJson.error ||
            'Failed to load admin data.'
        );
        return;
      }

      const loadedInquiries = inqJson.inquiries || [];
      setInquiries(loadedInquiries);
      setCustomers(customerJson.customers || []);
      setAdminSystems(sysJson.systems || []);

      if (payJson.settings) {
        setPaymentForm({
          bankName: payJson.settings.bankName,
          accountName: payJson.settings.accountName,
          accountNumber: payJson.settings.accountNumber,
          paymentLinkUrl: payJson.settings.paymentLinkUrl,
          paymentInstructions: payJson.settings.paymentInstructions,
        });
      }

      const nextDrafts: Record<
        number,
        { status: InquiryStatus; paymentStatus: PaymentStatus; adminNotes: string }
      > = {};
      for (const inq of loadedInquiries) {
        nextDrafts[inq.id] = {
          status: inq.status,
          paymentStatus: inq.paymentStatus,
          adminNotes: inq.adminNotes,
        };
      }
      setInquiryDrafts(nextDrafts);
    } catch {
      setDataError('Unable to reach server.');
    } finally {
      setDataLoading(false);
    }
  }, [token, onSetToken]);

  useEffect(() => {
    if (token) {
      void loadAdminData();
    }
  }, [token, loadAdminData]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const isClaimFlow = authStatus && !authStatus.envConfigured && !authStatus.claimed;

    if (isClaimFlow) {
      if (passcode.trim().length < 6) {
        setAuthError('Passcode must be at least 6 characters.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setAuthError('Passcodes do not match.');
        return;
      }
    } else if (!passcode) {
      setAuthError('Please enter your admin passcode.');
      return;
    }

    setAuthLoading(true);
    try {
      const endpoint = isClaimFlow ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setPasscode('');
      setConfirmPasscode('');
      onSetToken(data.token);
      if (isClaimFlow) {
        setAuthStatus({ envConfigured: false, claimed: true });
      }
    } catch {
      setAuthError('Network error during authentication.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveInquiry = async (id: number) => {
    if (!token) return;
    const draft = inquiryDrafts[id];
    if (!draft) return;

    setSavingInquiryId(id);
    try {
      const res = await fetch(`/api/admin/inquiries/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });
      if (res.status === 401) {
        onSetToken(null);
        return;
      }
      const data = (await res.json()) as { inquiry?: CustomerInquiry; error?: string };
      if (!res.ok || !data.inquiry) {
        setDataError(data.error || 'Could not update inquiry.');
        return;
      }
      setInquiries((prev) => prev.map((item) => (item.id === id ? data.inquiry! : item)));
      showToast(
        `Updated ${data.inquiry.referenceCode} (${data.inquiry.status} · ${data.inquiry.paymentStatus})`
      );
    } catch {
      setDataError('Failed to save inquiry update.');
    } finally {
      setSavingInquiryId(null);
    }
  };

  const handleSavePaymentSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setDataError(null);
    setPaymentSaving(true);
    try {
      const res = await fetch('/api/admin/payment-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(paymentForm),
      });
      if (res.status === 401) {
        onSetToken(null);
        return;
      }
      const data = (await res.json()) as { settings?: PaymentSettings; error?: string };
      if (!res.ok || !data.settings) {
        setDataError(data.error || 'Failed to update payment setup.');
        return;
      }
      onPaymentSettingsUpdated();
      showToast('Company Payment Setup updated and live on checkout.');
    } catch {
      setDataError('Network error saving payment setup.');
    } finally {
      setPaymentSaving(false);
    }
  };

  const handleOpenEditSystem = (sys: SystemProduct) => {
    setSystemFormError(null);
    setEditingForm({
      id: sys.id,
      name: sys.name,
      category: sys.category,
      price: String(sys.price),
      capacity: sys.capacity,
      setupTime: sys.setupTime,
      warranty: sys.warranty,
      idealUseCase: sys.idealUseCase,
      description: sys.description,
      featuresText: sys.features.join('\n'),
      propertyTypes: sys.propertyTypes,
      goals: sys.goals,
      budgetTier: sys.budgetTier,
      referenceAsset: sys.referenceAsset,
      featured: sys.featured,
      active: sys.active,
    });
  };

  const handleSaveSystem = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingForm) return;
    setSystemFormError(null);

    const priceNum = Number(editingForm.price);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setSystemFormError('Price must be a valid non-negative number.');
      return;
    }

    const features = editingForm.featuresText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setSystemSaving(true);
    try {
      const isEdit = Boolean(editingForm.id);
      const url = isEdit ? `/api/admin/systems/${editingForm.id}` : '/api/admin/systems';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editingForm.name,
          category: editingForm.category,
          price: priceNum,
          capacity: editingForm.capacity,
          setupTime: editingForm.setupTime,
          warranty: editingForm.warranty,
          idealUseCase: editingForm.idealUseCase,
          description: editingForm.description || editingForm.idealUseCase,
          features,
          propertyTypes: editingForm.propertyTypes,
          goals: editingForm.goals,
          budgetTier: editingForm.budgetTier,
          referenceAsset: editingForm.referenceAsset,
          featured: editingForm.featured,
          active: editingForm.active,
        }),
      });

      if (res.status === 401) {
        onSetToken(null);
        return;
      }

      const data = (await res.json()) as { system?: SystemProduct; error?: string };
      if (!res.ok || !data.system) {
        setSystemFormError(data.error || 'Could not save system.');
        return;
      }

      setEditingForm(null);
      await loadAdminData();
      onCatalogUpdated();
      showToast(isEdit ? `Updated ${data.system.name}` : `Added ${data.system.name}`);
    } catch {
      setSystemFormError('Network error while saving system.');
    } finally {
      setSystemSaving(false);
    }
  };

  const handleDeleteSystem = async (id: number) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/systems/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onSetToken(null);
        return;
      }
      if (res.ok) {
        setPendingDeleteId(null);
        await loadAdminData();
        onCatalogUpdated();
        showToast('System removed from catalog.');
      }
    } catch {
      setDataError('Could not delete system.');
    }
  };

  const handleResetCustomerPassword = async (customer: AdminCustomerAccount) => {
    if (!token || pendingResetCustomerId !== customer.id) return;
    setDataError(null);
    setTemporaryPassword(null);
    setPendingResetCustomerId(null);
    setResettingCustomerId(customer.id);
    try {
      const res = await fetch(`/api/admin/customers/${customer.id}/reset-password`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onSetToken(null);
        return;
      }
      const data = (await res.json()) as { temporaryPassword?: string; error?: string };
      if (!res.ok || !data.temporaryPassword) {
        setDataError(data.error || 'Could not reset customer password.');
        return;
      }
      setTemporaryPassword({
        customerName: customer.fullName,
        email: customer.email,
        password: data.temporaryPassword,
      });
    } catch {
      setDataError('Network error resetting customer password.');
    } finally {
      setResettingCustomerId(null);
    }
  };

  const filteredInquiries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return inquiries.filter((inq) => {
      if (statusFilter !== 'All' && inq.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inq.referenceCode.toLowerCase().includes(q) ||
        inq.customerName.toLowerCase().includes(q) ||
        inq.customerEmail.toLowerCase().includes(q) ||
        inq.location.toLowerCase().includes(q)
      );
    });
  }, [inquiries, statusFilter, searchTerm]);

  if (!token) {
    const isClaimFlow = authStatus && !authStatus.envConfigured && !authStatus.claimed;

    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between px-4 py-8">
        <div className="max-w-md w-full mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Public Website</span>
          </button>
          <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-blue-300">
            Staff Portal · /admin
          </span>
        </div>

        <div className="w-full max-w-md mx-auto my-8 bg-white text-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center gap-3 pb-5 border-b border-slate-200 mb-6">
            <img
              src={MOVET_LOGO_PATH}
              alt="Movet logo"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-lg object-cover border border-blue-900/20 shrink-0"
            />
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#0038A8]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Restricted Staff Access</span>
              </div>
              <h1 className="font-display text-lg font-bold text-slate-950">
                Movet Admin Console
              </h1>
            </div>
          </div>

          <p className="text-sm text-slate-600 mb-5 leading-relaxed">
            {isClaimFlow
              ? 'No administrator passcode is configured yet. Set the initial staff passcode below to unlock system pricing, customer order review, and company bank settings.'
              : 'Dedicated staff sign-in for Movet Technologies Limited. Customer accounts cannot access this portal—sign in with your administrator passcode.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-passcode"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {isClaimFlow ? 'Create Admin Passcode (min 6 characters)' : 'Administrator Passcode'}
              </label>
              <input
                id="admin-passcode"
                type="password"
                required
                autoFocus
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter staff passcode"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0038A8]"
              />
            </div>

            {isClaimFlow && (
              <div>
                <label
                  htmlFor="admin-passcode-confirm"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Confirm Admin Passcode
                </label>
                <input
                  id="admin-passcode-confirm"
                  type="password"
                  required
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  placeholder="Re-enter staff passcode"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0038A8]"
                />
              </div>
            )}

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
              disabled={authLoading || authStatus === null}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-white bg-slate-950 hover:bg-[#0038A8] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>
                {authLoading
                  ? 'Verifying...'
                  : isClaimFlow
                    ? 'Claim Staff Admin Access'
                    : 'Sign In to Admin Console'}
              </span>
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-slate-500">
          Movet Technologies Limited · Internal Operations &amp; Dispatch Desk
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Standalone Admin Top Bar */}
      <header className="sticky top-0 z-40 bg-slate-950 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={MOVET_LOGO_PATH}
              alt="Movet logo"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-md object-cover border border-white/20 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-300">
                Movet Staff Admin Console
              </p>
              <h1 className="font-display text-sm sm:text-base font-bold text-white truncate">
                Orders, Systems &amp; Payment Setup
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void loadAdminData()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-slate-900 border border-slate-700 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-slate-900 border border-slate-700 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Public Site</span>
            </button>
            <button
              type="button"
              onClick={() => onSetToken(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] rounded-lg cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <section className="flex-1 py-8 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Summary Metrics */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Customer Orders</p>
            <p className="mt-1 font-mono-tabular text-2xl font-bold text-slate-950">
              {inquiries.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Pending Review</p>
            <p className="mt-1 font-mono-tabular text-2xl font-bold text-amber-700">
              {inquiries.filter((i) => i.status === 'Pending').length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Paid in Full</p>
            <p className="mt-1 font-mono-tabular text-2xl font-bold text-emerald-700">
              {inquiries.filter((i) => i.paymentStatus === 'Paid in Full').length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Solar &amp; CCTV Catalog</p>
            <p className="mt-1 font-mono-tabular text-2xl font-bold text-[#0038A8]">
              {adminSystems.length}
            </p>
          </div>
        </div>

        {toastMsg && (
          <div className="mt-4 px-4 py-3 rounded-lg bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-900 flex items-center gap-2">
            <Check className="w-4 h-4 text-[#0038A8]" />
            <span>{toastMsg}</span>
          </div>
        )}

        {dataError && (
          <div className="mt-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {dataError}
          </div>
        )}

        {/* Workspace Tab Switch */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-lg gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('inquiries')}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'inquiries'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Customer Orders ({inquiries.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('customers')}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'customers'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Customer Accounts ({customers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('systems')}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'systems'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Systems &amp; Pricing ({adminSystems.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('payment')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'payment'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Payment Setup</span>
            </button>
          </div>

          {activeTab === 'systems' && (
            <button
              type="button"
              onClick={() => {
                setSystemFormError(null);
                setEditingForm({ ...EMPTY_FORM });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New System</span>
            </button>
          )}
        </div>

        {/* TAB 1: Customer Inquiries & Payment Tracking */}
        {activeTab === 'inquiries' && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {['All', ...STATUS_OPTIONS].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      statusFilter === status
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search customer, ref code, location..."
                className="px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-lg sm:w-64 focus:outline-none focus:border-[#0038A8]"
              />
            </div>

            {dataLoading ? (
              <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">
                Loading inquiries...
              </div>
            ) : filteredInquiries.length === 0 ? (
              <div className="p-10 bg-white border border-slate-200 rounded-xl text-center">
                <p className="text-sm font-semibold text-slate-900">
                  No customer orders or inquiries match this view yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Submissions from the Order &amp; Payment Setup drawer appear here immediately.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredInquiries.map((inq) => {
                  const draft = inquiryDrafts[inq.id] || {
                    status: inq.status,
                    paymentStatus: inq.paymentStatus,
                    adminNotes: inq.adminNotes,
                  };

                  return (
                    <div
                      key={inq.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono-tabular font-bold text-slate-950">
                              {inq.referenceCode}
                            </span>
                            <span>·</span>
                            <span>{inq.createdAt}</span>
                            <span>·</span>
                            <span
                              className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${statusLabelClass(
                                inq.status
                              )}`}
                            >
                              {inq.status}
                            </span>
                            <span>·</span>
                            <span className="font-semibold text-slate-800">
                              {inq.paymentStatus}
                            </span>
                          </div>
                          <h3 className="font-display text-base font-bold text-slate-950">
                            {inq.customerName} — {inq.propertyType}
                          </h3>
                          <p className="text-xs text-slate-600">
                            {inq.customerPhone} · {inq.customerEmail} · {inq.location}
                          </p>
                        </div>

                        <div className="text-left md:text-right shrink-0">
                          <p className="text-xs text-slate-500">
                            {inq.paymentPlan} · {inq.paymentMethod}
                          </p>
                          <p className="font-mono-tabular text-lg font-bold text-slate-950">
                            {inq.estimatedTotal > 0
                              ? formatNaira(inq.estimatedTotal)
                              : 'Custom Quote'}
                          </p>
                        </div>
                      </div>

                      {inq.selectedSystems.length > 0 && (
                        <div className="border-t border-slate-100 pt-3">
                          <p className="text-xs font-semibold text-slate-700 mb-1.5">
                            Selected Systems
                          </p>
                          <ul className="space-y-1 text-xs text-slate-700">
                            {inq.selectedSystems.map((sys, idx) => (
                              <li
                                key={`${inq.id}-${sys.systemId}-${idx}`}
                                className="font-mono-tabular"
                              >
                                {sys.quantity}x {sys.name} ({formatNaira(sys.unitPrice)})
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {(inq.requirementNotes || inq.referenceCaseStudy) && (
                        <div className="border-t border-slate-100 pt-3 text-xs text-slate-700 space-y-1">
                          {inq.referenceCaseStudy && (
                            <p>
                              <span className="font-semibold">Reference Build:</span>{' '}
                              {inq.referenceCaseStudy}
                            </p>
                          )}
                          {inq.requirementNotes && (
                            <p>
                              <span className="font-semibold">Customer Request:</span>{' '}
                              {inq.requirementNotes}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="border-t border-slate-100 pt-3 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Project Status
                          </label>
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setInquiryDrafts((prev) => ({
                                ...prev,
                                [inq.id]: {
                                  ...draft,
                                  status: e.target.value as InquiryStatus,
                                },
                              }))
                            }
                            className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            {STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-3">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Payment Status
                          </label>
                          <select
                            value={draft.paymentStatus}
                            onChange={(e) =>
                              setInquiryDrafts((prev) => ({
                                ...prev,
                                [inq.id]: {
                                  ...draft,
                                  paymentStatus: e.target.value as PaymentStatus,
                                },
                              }))
                            }
                            className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            {PAYMENT_STATUS_OPTIONS.map((ps) => (
                              <option key={ps} value={ps}>
                                {ps}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-5">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Engineer / Dispatch Notes
                          </label>
                          <input
                            type="text"
                            value={draft.adminNotes}
                            onChange={(e) =>
                              setInquiryDrafts((prev) => ({
                                ...prev,
                                [inq.id]: {
                                  ...draft,
                                  adminNotes: e.target.value,
                                },
                              }))
                            }
                            placeholder="Site survey date, payment confirmed, technician assigned..."
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <button
                            type="button"
                            disabled={savingInquiryId === inq.id}
                            onClick={() => void handleSaveInquiry(inq.id)}
                            className="w-full py-2 text-xs font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] disabled:opacity-60 rounded-lg cursor-pointer"
                          >
                            {savingInquiryId === inq.id ? 'Saving...' : 'Save Update'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'customers' && (
          <div className="mt-6 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="font-display text-lg font-bold text-slate-950">
                Customer Accounts
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                View registered customer details and last sign-in. Passwords and password
                hashes are never shown.
              </p>
            </div>

            {temporaryPassword && (
              <div className="flex items-start justify-between gap-4 rounded-xl border border-emerald-300 bg-emerald-50 p-4">
                <div>
                  <p className="text-sm font-bold text-emerald-900">
                    Temporary password for {temporaryPassword.customerName}
                  </p>
                  <p className="mt-1 text-xs text-emerald-800">{temporaryPassword.email}</p>
                  <code className="mt-3 inline-block rounded-md border border-emerald-200 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-950 select-all">
                    {temporaryPassword.password}
                  </code>
                  <p className="mt-2 text-xs text-emerald-800">
                    Share this securely. It cannot be retrieved after you dismiss this
                    message.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss temporary password"
                  onClick={() => setTemporaryPassword(null)}
                  className="rounded-md p-1 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3">Last Login</th>
                    <th className="px-4 py-3 text-right">Password</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {customers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-950">{customer.fullName}</p>
                        <p className="mt-0.5 text-xs text-slate-600">{customer.email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">{customer.phone}</td>
                      <td className="px-4 py-3 text-xs text-slate-700">{customer.location}</td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {new Date(customer.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {customer.lastLoginAt
                          ? new Date(customer.lastLoginAt).toLocaleString()
                          : 'Never'}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {pendingResetCustomerId === customer.id ? (
                          <span className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={resettingCustomerId === customer.id}
                              onClick={() => void handleResetCustomerPassword(customer)}
                              className="rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                            >
                              {resettingCustomerId === customer.id ? 'Resetting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingResetCustomerId(null)}
                              className="px-2 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setTemporaryPassword(null);
                              setPendingResetCustomerId(customer.id);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Reset password
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {customers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                        No customer accounts have registered yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: Systems & Pricing Manager */}
        {activeTab === 'systems' && (
          <div className="mt-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">System Name</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Capacity</th>
                    <th className="py-3 px-4 text-right">Price</th>
                    <th className="py-3 px-4">State</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {adminSystems.map((sys) => (
                    <tr key={sys.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-medium text-slate-950">{sys.name}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{sys.category}</td>
                      <td className="py-3 px-4 text-xs font-mono-tabular text-slate-700">
                        {sys.capacity}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-slate-950">
                        {formatNaira(sys.price)}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {sys.active ? (
                          <span className="text-emerald-700 font-semibold">Active</span>
                        ) : (
                          <span className="text-slate-500 font-medium">Hidden</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEditSystem(sys)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-100 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          {pendingDeleteId === sys.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void handleDeleteSystem(sys.id)}
                                className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(null)}
                                className="px-2 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Delete ${sys.name}`}
                              onClick={() => setPendingDeleteId(sys.id)}
                              className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: Company Payment Setup */}
        {activeTab === 'payment' && (
          <div className="mt-6 max-w-2xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <h2 className="font-display text-lg font-bold text-slate-950">
              Company Payment Setup (100% Full Payment)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Configure the corporate bank account and optional Paystack/checkout link
              displayed to customers on order confirmation receipts.
            </p>

            <form onSubmit={handleSavePaymentSettings} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bank Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={paymentForm.bankName}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, bankName: e.target.value })
                    }
                    placeholder="e.g. Zenith Bank / GTBank"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Account Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={paymentForm.accountNumber}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, accountNumber: e.target.value })
                    }
                    placeholder="10-digit NUBAN"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Account Name *
                </label>
                <input
                  type="text"
                  required
                  value={paymentForm.accountName}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, accountName: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Online Payment Link (Paystack / Flutterwave / Checkout URL — optional)
                </label>
                <input
                  type="url"
                  value={paymentForm.paymentLinkUrl}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, paymentLinkUrl: e.target.value })
                  }
                  placeholder="https://paystack.com/pay/movet-technologies"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Customer Payment Instructions
                </label>
                <textarea
                  rows={3}
                  value={paymentForm.paymentInstructions}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, paymentInstructions: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={paymentSaving}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {paymentSaving ? 'Saving Payment Setup...' : 'Save Payment Setup'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Add / Edit System Modal */}
      {editingForm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4"
          onClick={() => setEditingForm(null)}
        >
          <div
            className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-950">
                {editingForm.id ? 'Edit System & Pricing' : 'Add New System to Catalog'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingForm(null)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSystem} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    System Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingForm.name}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, name: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={editingForm.category}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, category: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Residential Hybrid">Residential Hybrid</option>
                    <option value="Solar Panels & Arrays">Solar Panels &amp; Arrays</option>
                    <option value="Commercial Dual-Array">Commercial Dual-Array</option>
                    <option value="CCTV & Surveillance">CCTV &amp; Surveillance</option>
                    <option value="Battery & Storage">Battery &amp; Storage</option>
                    <option value="Custom Engineering">Custom Engineering</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Installed Price (₦ NGN) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    required
                    value={editingForm.price}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, price: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Capacity / Camera Spec *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingForm.capacity}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, capacity: e.target.value })
                    }
                    placeholder="e.g. 8x 4K IP Cameras or 5kVA"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Setup Time
                  </label>
                  <input
                    type="text"
                    value={editingForm.setupTime}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, setupTime: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Budget Tier (for System Finder)
                  </label>
                  <select
                    value={editingForm.budgetTier}
                    onChange={(e) =>
                      setEditingForm({
                        ...editingForm,
                        budgetTier: e.target.value as BudgetTier,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="under_1m">Under ₦1M (CCTV Kits)</option>
                    <option value="economy">₦1M – ₦3.5M</option>
                    <option value="mid_range">₦3.5M – ₦7.5M</option>
                    <option value="commercial">₦7.5M – ₦12M</option>
                    <option value="custom">₦12M+ / Custom</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Reference Installation Image
                  </label>
                  <select
                    value={editingForm.referenceAsset}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, referenceAsset: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {REFERENCE_ASSET_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ideal Use Case *
                </label>
                <textarea
                  rows={2}
                  required
                  value={editingForm.idealUseCase}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, idealUseCase: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Key Features (one per line)
                </label>
                <textarea
                  rows={4}
                  value={editingForm.featuresText}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, featuresText: e.target.value })
                  }
                  placeholder="4x 4MP IP cameras&#10;1TB NVR recorder"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingForm.active}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, active: e.target.checked })
                    }
                    className="rounded border-slate-300 text-[#0038A8]"
                  />
                  <span>Visible in Public Catalog</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingForm.featured}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, featured: e.target.checked })
                    }
                    className="rounded border-slate-300 text-[#0038A8]"
                  />
                  <span>Prioritize in System Finder</span>
                </label>
              </div>

              {systemFormError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {systemFormError}
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingForm(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={systemSaving}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {systemSaving ? 'Saving...' : 'Save System'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </section>
    </div>
  );
}
