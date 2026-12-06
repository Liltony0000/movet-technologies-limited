import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Minus,
  Plus,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type {
  CustomerInquiry,
  CustomerProfile,
  PaymentMethod,
  PaymentPlan,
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

interface QuoteDrawerProps {
  open: boolean;
  onClose: () => void;
  selectedItems: SelectedSystemItem[];
  paymentSettings: PaymentSettings;
  referenceCaseStudy: string;
  initialNotes: string;
  customerToken: string | null;
  customer: CustomerProfile | null;
  onOpenCustomerPortal: () => void;
  onUpdateQuantity: (systemId: number, delta: number) => void;
  onRemoveItem: (systemId: number) => void;
  onClearReference: () => void;
  onSubmitted: (inquiry: CustomerInquiry) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  'Bank Transfer',
  'Online Card / Paystack',
  'POS / On-Site',
];

const PAYMENT_PLANS: Array<{ id: PaymentPlan; label: string; desc: string }> = [
  {
    id: 'Full Payment (100%)',
    label: 'Full Payment (100%)',
    desc: 'Direct full settlement before dispatch & installation',
  },
  {
    id: 'Custom Engineer Quote',
    label: 'Custom Site Quote',
    desc: 'For custom builds: scope & Naira pricing confirmed before full payment',
  },
];

export function QuoteDrawer({
  open,
  onClose,
  selectedItems,
  paymentSettings,
  referenceCaseStudy,
  initialNotes,
  customerToken,
  customer,
  onOpenCustomerPortal,
  onUpdateQuantity,
  onRemoveItem,
  onClearReference,
  onSubmitted,
}: QuoteDrawerProps) {
  const [customerName, setCustomerName] = useState(customer?.fullName || '');
  const [customerEmail, setCustomerEmail] = useState(customer?.email || '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone || '');
  const [location, setLocation] = useState(customer?.location || '');
  const [propertyType, setPropertyType] = useState('Residential Home');
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlan>('Full Payment (100%)');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [requirementNotes, setRequirementNotes] = useState(initialNotes);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedReceipt, setSubmittedReceipt] = useState<CustomerInquiry | null>(null);
  const [receiptSettings, setReceiptSettings] = useState<PaymentSettings>(paymentSettings);
  const [copiedAccount, setCopiedAccount] = useState(false);

  useEffect(() => {
    if (!open || submittedReceipt) return;
    if (initialNotes && !requirementNotes) {
      setRequirementNotes(initialNotes);
    }
    if (customer) {
      setCustomerName((prev) => prev || customer.fullName);
      setCustomerEmail((prev) => prev || customer.email);
      setCustomerPhone((prev) => prev || customer.phone);
      setLocation((prev) => prev || customer.location);
    }
  }, [open, initialNotes, requirementNotes, submittedReceipt, customer]);

  if (!open) return null;

  const estimatedTotal = selectedItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  const amountDueNow =
    paymentPlan === 'Full Payment (100%)' ? estimatedTotal : 0;

  const handleCopyAccount = async (acct: string) => {
    try {
      await navigator.clipboard.writeText(acct);
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (customerName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (customerPhone.trim().length < 6) {
      setErrorMsg('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (location.trim().length < 2) {
      setErrorMsg('Please enter your city or installation address.');
      return;
    }
    if (selectedItems.length === 0 && requirementNotes.trim().length < 10) {
      setErrorMsg(
        'Please select at least one Solar or CCTV system, or describe what you want us to build (at least 10 characters).'
      );
      return;
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerToken) {
        headers.Authorization = `Bearer ${customerToken}`;
      }

      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          location: location.trim(),
          propertyType,
          paymentPlan,
          paymentMethod,
          selectedSystems: selectedItems,
          requirementNotes: requirementNotes.trim(),
          referenceCaseStudy,
        }),
      });

      const payload = (await response.json()) as {
        inquiry?: CustomerInquiry;
        paymentSettings?: PaymentSettings;
        error?: string;
      };

      if (!response.ok || !payload.inquiry) {
        setErrorMsg(payload.error || 'Could not submit your request. Please try again.');
        return;
      }

      if (payload.paymentSettings) {
        setReceiptSettings(payload.paymentSettings);
      }
      setSubmittedReceipt(payload.inquiry);
      onSubmitted(payload.inquiry);
      if (!customer) {
        setCustomerName('');
        setCustomerEmail('');
        setCustomerPhone('');
        setLocation('');
      }
      setRequirementNotes('');
    } catch {
      setErrorMsg('Network error while submitting your request. Please check your connection.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setSubmittedReceipt(null);
    setErrorMsg(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="System Order, Custom Build & Full Payment Setup"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
      onClick={handleResetAndClose}
    >
      <div
        className="w-full max-w-xl bg-white h-full overflow-y-auto border-l border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={MOVET_LOGO_PATH}
              alt="Movet logo"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded object-cover border border-blue-900/20 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-slate-950 truncate">
                Order, Custom Spec &amp; Payment Setup
              </h2>
              <p className="text-xs text-slate-500">
                Movet Technologies Limited · 100% Full Payment Desk
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close quote drawer"
            onClick={handleResetAndClose}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex-1">
          {submittedReceipt ? (
            <div className="py-4 space-y-6">
              <div className="p-6 rounded-xl bg-blue-50/60 border border-blue-200">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-7 h-7 text-[#0038A8] shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-blue-800">
                      Order &amp; Payment Reference Created
                    </p>
                    <h3 className="font-display text-xl font-bold text-slate-950">
                      Ref: {submittedReceipt.referenceCode}
                    </h3>
                  </div>
                </div>
                <p className="mt-3 text-sm text-slate-700 leading-relaxed">
                  Thank you, <span className="font-semibold">{submittedReceipt.customerName}</span>.
                  Our engineering desk has logged your request and will reach out via{' '}
                  <span className="font-medium">{submittedReceipt.customerPhone}</span>.
                </p>
              </div>

              {/* Full Payment Breakdown */}
              <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 text-sm">
                <div className="px-4 py-3 flex justify-between">
                  <span className="text-slate-500">Settlement Policy</span>
                  <span className="font-semibold text-slate-950">
                    {submittedReceipt.paymentPlan}
                  </span>
                </div>
                <div className="px-4 py-3 flex justify-between">
                  <span className="text-slate-500">Payment Method</span>
                  <span className="font-medium text-slate-900">
                    {submittedReceipt.paymentMethod}
                  </span>
                </div>
                <div className="px-4 py-3 flex justify-between">
                  <span className="text-slate-500">Total Project Value</span>
                  <span className="font-mono-tabular font-semibold text-slate-950">
                    {submittedReceipt.estimatedTotal > 0
                      ? formatNaira(submittedReceipt.estimatedTotal)
                      : 'Custom Engineer Quote'}
                  </span>
                </div>
                {submittedReceipt.amountDueNow > 0 && (
                  <div className="px-4 py-3 flex justify-between bg-blue-50/50">
                    <span className="font-semibold text-[#0038A8]">Full Amount Payable (100%)</span>
                    <span className="font-mono-tabular font-bold text-[#0038A8]">
                      {formatNaira(submittedReceipt.amountDueNow)}
                    </span>
                  </div>
                )}
              </div>

              {/* Payment Setup Instructions Card */}
              {submittedReceipt.paymentPlan !== 'Custom Engineer Quote' && (
                <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <h4 className="font-display text-sm font-bold text-slate-950">
                    Payment Setup &amp; Bank Details
                  </h4>
                  <div className="text-xs space-y-1.5 text-slate-700">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Bank:</span>
                      <span className="font-semibold text-slate-900">
                        {receiptSettings.bankName}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Account Name:</span>
                      <span className="font-semibold text-slate-900">
                        {receiptSettings.accountName}
                      </span>
                    </div>
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-slate-500">Account Number:</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular font-bold text-slate-950">
                          {receiptSettings.accountNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopyAccount(receiptSettings.accountNumber)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>{copiedAccount ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed pt-2 border-t border-slate-200">
                    {receiptSettings.paymentInstructions}
                  </p>

                  {receiptSettings.paymentLinkUrl && (
                    <a
                      href={receiptSettings.paymentLinkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 w-full inline-flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] rounded-lg"
                    >
                      <span>Proceed to Online Payment Link</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}

              <a
                href={buildWhatsAppLink(
                  `Hello Movet Technologies Limited, I just submitted Order Ref ${submittedReceipt.referenceCode} (${submittedReceipt.customerName}).`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-semibold text-white bg-[#128C7E] hover:bg-[#0F7669] rounded-lg transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4" />
                <span>Send Order Ref {submittedReceipt.referenceCode} on WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  handleResetAndClose();
                  onOpenCustomerPortal();
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-semibold text-[#0038A8] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span>
                  {customer
                    ? 'View in My Payments & Orders'
                    : 'Track Order in Customer Portal'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleResetAndClose}
                className="w-full py-3 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Return to Movet Website
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {/* Selected Systems Summary */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-950">
                    Selected Systems ({selectedItems.length})
                  </h3>
                  {estimatedTotal > 0 && (
                    <span className="font-mono-tabular text-sm font-bold text-[#0038A8]">
                      Total: {formatNaira(estimatedTotal)}
                    </span>
                  )}
                </div>

                {selectedItems.length === 0 ? (
                  <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                    No fixed package selected yet. Describe what you want powered or secured
                    with CCTV below and our engineers will build to your specification.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {selectedItems.map((item) => (
                      <div
                        key={item.systemId}
                        className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-950 truncate">
                            {item.name}
                          </p>
                          <p className="text-xs font-mono-tabular text-slate-600">
                            {formatNaira(item.unitPrice)} each
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            aria-label={`Decrease quantity of ${item.name}`}
                            onClick={() => onUpdateQuantity(item.systemId, -1)}
                            className="p-1.5 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono-tabular text-xs font-semibold w-5 text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase quantity of ${item.name}`}
                            onClick={() => onUpdateQuantity(item.systemId, 1)}
                            className="p-1.5 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${item.name}`}
                            onClick={() => onRemoveItem(item.systemId)}
                            className="p-1.5 rounded text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer ml-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {referenceCaseStudy && (
                  <div className="mt-3 p-3 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-between gap-2 text-xs text-blue-900">
                    <span>
                      Reference Build: <strong>{referenceCaseStudy}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={onClearReference}
                      className="text-blue-800 hover:underline shrink-0 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              {/* Full Payment & Method Setup */}
              <div className="pt-4 border-t border-slate-200 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Payment Setup (Full Payment Policy)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PAYMENT_PLANS.map((plan) => (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setPaymentPlan(plan.id)}
                        className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                          paymentPlan === plan.id
                            ? 'bg-blue-50 border-[#0038A8] text-slate-950'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <p className="text-xs font-bold">{plan.label}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{plan.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {paymentPlan !== 'Custom Engineer Quote' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-2">
                      Preferred Payment Method
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {PAYMENT_METHODS.map((method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            paymentMethod === method
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {method}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {estimatedTotal > 0 && paymentPlan === 'Full Payment (100%)' && (
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex justify-between font-semibold text-slate-900">
                    <span>Full Amount Payable (100%):</span>
                    <span className="font-mono-tabular text-[#0038A8]">
                      {formatNaira(amountDueNow)}
                    </span>
                  </div>
                )}
              </div>

              {/* Customer Contact & Custom Build Details */}
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-950">
                    Your Contact &amp; Site Details
                  </h3>
                  <a
                    href={MOVET_WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#128C7E] hover:underline"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5" />
                    <span>WhatsApp {MOVET_WHATSAPP_DISPLAY}</span>
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="quote-name"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Full Name *
                    </label>
                    <input
                      id="quote-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Chinedu Okafor"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0038A8]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quote-phone"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Phone / WhatsApp *
                    </label>
                    <input
                      id="quote-phone"
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+234 803 000 0000"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0038A8]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="quote-email"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Email Address *
                    </label>
                    <input
                      id="quote-email"
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0038A8]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quote-property"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Property Type
                    </label>
                    <select
                      id="quote-property"
                      value={propertyType}
                      onChange={(e) => setPropertyType(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0038A8]"
                    >
                      <option value="Residential Home">Residential Home</option>
                      <option value="Apartment / Studio">Apartment / Studio</option>
                      <option value="Office / Clinic">Office / Clinic</option>
                      <option value="Commercial / Retail">Commercial / Retail</option>
                      <option value="Industrial / Estate">Industrial / Estate</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="quote-location"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    City &amp; Site Location *
                  </label>
                  <input
                    id="quote-location"
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Lagos, Abuja, Port Harcourt, or site address"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0038A8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="quote-notes"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    What Do You Want Built? (Appliances, Rooms, or CCTV Camera Count)
                  </label>
                  <textarea
                    id="quote-notes"
                    rows={4}
                    value={requirementNotes}
                    onChange={(e) => setRequirementNotes(e.target.value)}
                    placeholder="Describe exactly what you want—e.g. 6 outdoor + 2 indoor CCTV cameras with remote phone access, or 5kVA solar powering 2 inverter ACs and deep freezer..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0038A8]"
                  />
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                >
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 text-sm font-semibold text-white bg-[#0038A8] hover:bg-[#00297D] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Confirming Request...'
                  : paymentPlan === 'Custom Engineer Quote'
                    ? 'Submit Custom Build Request'
                    : 'Confirm Order & Show Full Payment Setup'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
