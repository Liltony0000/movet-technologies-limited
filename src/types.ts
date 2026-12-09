export type InquiryStatus = 'Pending' | 'Reviewed' | 'In Progress' | 'Completed';

export type BudgetTier = 'under_1m' | 'economy' | 'mid_range' | 'commercial' | 'custom';

export type PaymentPlan = 'Full Payment (100%)' | 'Custom Engineer Quote';

export type PaymentMethod = 'Bank Transfer' | 'Online Card / Paystack' | 'POS / On-Site';

export type PaymentStatus = 'Awaiting Payment' | 'Paid in Full';

export interface SystemProduct {
  id: number;
  slug: string;
  name: string;
  category: string;
  price: number;
  capacity: string;
  setupTime: string;
  warranty: string;
  idealUseCase: string;
  description: string;
  features: string[];
  propertyTypes: string[];
  goals: string[];
  budgetTier: BudgetTier;
  referenceAsset: string;
  featured: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PortfolioCaseStudy {
  id: string;
  title: string;
  clientType: string;
  locationLabel: string;
  capacitySummary: string;
  problemSolved: string;
  outcomeSummary: string;
  keyFeatures: string[];
  assetPath: string;
  assetType: 'pdf' | 'image';
  recommendedSystemSlug: string;
}

export interface SelectedSystemItem {
  systemId: number;
  slug: string;
  name: string;
  unitPrice: number;
  quantity: number;
}

export interface CustomerInquiry {
  id: number;
  referenceCode: string;
  customerId: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  location: string;
  propertyType: string;
  paymentPlan: PaymentPlan;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  amountDueNow: number;
  selectedSystems: SelectedSystemItem[];
  estimatedTotal: number;
  requirementNotes: string;
  referenceCaseStudy: string;
  status: InquiryStatus;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerProfile {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  createdAt: string;
}

export interface AdminCustomerAccount extends CustomerProfile {
  lastLoginAt: string | null;
}

export interface PaymentSettings {
  bankName: string;
  accountName: string;
  accountNumber: string;
  paymentLinkUrl: string;
  paymentInstructions: string;
  updatedAt: string;
}

export interface AdminAuthStatus {
  envConfigured: boolean;
  claimed: boolean;
}
