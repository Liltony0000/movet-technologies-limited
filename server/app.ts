import { randomBytes } from 'node:crypto';
import express from 'express';
import type { Request, Response } from 'express';
import type {
  BudgetTier,
  InquiryStatus,
  PaymentMethod,
  PaymentPlan,
  PaymentStatus,
} from '../src/types.ts';
import {
  claimFirstRunPasscode,
  createPasswordRecord,
  extractOptionalCustomer,
  getAdminAuthStatus,
  issueAdminToken,
  issueCustomerToken,
  requireAdminAuth,
  requireCustomerAuth,
  verifyAdminPasscode,
  verifyPasswordRecord,
  type AuthenticatedCustomerRequest,
} from './auth.ts';
import {
  CustomerAccountExistsError,
  claimGuestOrderForCustomer,
  createCustomerAccount,
  createInquiry,
  createSystem,
  deleteSystem,
  getCustomerAuthByEmail,
  getCustomerCart,
  getPaymentSettings,
  listAdminCustomerAccounts,
  listCustomerInquiries,
  listInquiries,
  listSystems,
  recordCustomerLogin,
  saveCustomerCart,
  resetCustomerPassword,
  updateCustomerProfile,
  updateInquiryStatus,
  updatePaymentSettings,
  updateSystem,
} from './db.ts';
import { PORTFOLIO_CASE_STUDIES } from './portfolioData.ts';

const VALID_STATUSES: InquiryStatus[] = ['Pending', 'Reviewed', 'In Progress', 'Completed'];
const VALID_TIERS: BudgetTier[] = [
  'under_1m',
  'economy',
  'mid_range',
  'commercial',
  'custom',
];
const VALID_PAYMENT_PLANS: PaymentPlan[] = [
  'Full Payment (100%)',
  'Custom Engineer Quote',
];
const VALID_PAYMENT_METHODS: PaymentMethod[] = [
  'Bank Transfer',
  'Online Card / Paystack',
  'POS / On-Site',
];
const VALID_PAYMENT_STATUSES: PaymentStatus[] = ['Awaiting Payment', 'Paid in Full'];

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidHttpUrl(raw: string): boolean {
  if (!raw) return true;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function asyncRoute<T extends Request = Request>(
  handler: (req: T, res: Response) => Promise<void>
): express.RequestHandler {
  return (req, res) => {
    void Promise.resolve()
      .then(() => handler(req as T, res))
      .catch((error: unknown) => {
        console.error('Unhandled API route error:', error);
        if (!res.headersSent) {
          res.status(500).json({ error: 'An unexpected server error occurred.' });
        }
      });
  };
}

function validateSystemPayload(body: Record<string, unknown>) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const price = Number(body.price);
  const capacity = typeof body.capacity === 'string' ? body.capacity.trim() : '';
  const setupTime = typeof body.setupTime === 'string' ? body.setupTime.trim() : '';
  const warranty = typeof body.warranty === 'string' ? body.warranty.trim() : '';
  const idealUseCase = typeof body.idealUseCase === 'string' ? body.idealUseCase.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const referenceAsset =
    typeof body.referenceAsset === 'string' && body.referenceAsset.trim().length > 0
      ? body.referenceAsset.trim()
      : '/assets/aistudio/Screenshot_20261205-122611_WhatsAppBusiness_02cd7709.jpg';

  const features = Array.isArray(body.features)
    ? body.features.map((item) => String(item).trim()).filter(Boolean)
    : [];
  const propertyTypes = Array.isArray(body.propertyTypes)
    ? body.propertyTypes.map((item) => String(item).trim()).filter(Boolean)
    : ['home', 'office'];
  const goals = Array.isArray(body.goals)
    ? body.goals.map((item) => String(item).trim()).filter(Boolean)
    : ['essential_backup'];
  const budgetTier = VALID_TIERS.includes(body.budgetTier as BudgetTier)
    ? (body.budgetTier as BudgetTier)
    : 'mid_range';

  if (!name || !category || !capacity || !idealUseCase) {
    return { error: 'Name, category, capacity, and ideal use case are required.' };
  }
  if (!Number.isFinite(price) || price < 0) {
    return { error: 'Price must be a valid non-negative number.' };
  }
  if (
    !referenceAsset.startsWith('/assets/aistudio/') &&
    !referenceAsset.startsWith('/src/assets/images/') &&
    !referenceAsset.startsWith('https://')
  ) {
    return { error: 'Invalid reference asset path.' };
  }

  return {
    data: {
      name,
      category,
      price,
      capacity,
      setupTime: setupTime || '2–4 Business Days',
      warranty: warranty || '2 Years Installation + OEM Warranty',
      idealUseCase,
      description: description || idealUseCase,
      features,
      propertyTypes,
      goals,
      budgetTier,
      referenceAsset,
      featured: Boolean(body.featured),
      active: body.active !== undefined ? Boolean(body.active) : true,
    },
  };
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'movet-technologies-api' });
  });

  app.get('/api/portfolio', (_req, res) => {
    res.json({ items: PORTFOLIO_CASE_STUDIES });
  });

  app.get('/api/systems', async (_req, res) => {
    try {
      const systems = await listSystems(false);
      res.json({ systems });
    } catch (err) {
      console.error('Failed to list systems:', err);
      res.status(500).json({ error: 'Unable to load systems catalog.' });
    }
  });

  app.get('/api/payment-settings', async (_req, res) => {
    try {
      res.json({ settings: await getPaymentSettings() });
    } catch (err) {
      console.error('Failed to load payment settings:', err);
      res.status(500).json({ error: 'Unable to load payment settings.' });
    }
  });

  app.post('/api/inquiries', async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const customerName =
        typeof body.customerName === 'string' ? body.customerName.trim() : '';
      const customerEmail =
        typeof body.customerEmail === 'string' ? body.customerEmail.trim() : '';
      const customerPhone =
        typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
      const location = typeof body.location === 'string' ? body.location.trim() : '';
      const propertyType =
        typeof body.propertyType === 'string' ? body.propertyType.trim() : 'Residential';
      const paymentPlan = VALID_PAYMENT_PLANS.includes(body.paymentPlan as PaymentPlan)
        ? (body.paymentPlan as PaymentPlan)
        : 'Full Payment (100%)';
      const paymentMethod = VALID_PAYMENT_METHODS.includes(
        body.paymentMethod as PaymentMethod
      )
        ? (body.paymentMethod as PaymentMethod)
        : 'Bank Transfer';
      const requirementNotes =
        typeof body.requirementNotes === 'string' ? body.requirementNotes.trim() : '';
      const referenceCaseStudy =
        typeof body.referenceCaseStudy === 'string' ? body.referenceCaseStudy.trim() : '';
      const selectedSystems = Array.isArray(body.selectedSystems) ? body.selectedSystems : [];

      if (customerName.length < 2 || customerName.length > 120) {
        res.status(400).json({ error: 'Please provide your full name.' });
        return;
      }
      if (!isValidEmail(customerEmail) || customerEmail.length > 160) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (customerPhone.length < 6 || customerPhone.length > 40) {
        res.status(400).json({ error: 'Please enter a valid contact phone number.' });
        return;
      }
      if (location.length < 2 || location.length > 180) {
        res.status(400).json({ error: 'Please specify your city or installation location.' });
        return;
      }
      if (selectedSystems.length === 0 && requirementNotes.length < 10) {
        res.status(400).json({
          error:
            'Please select at least one system or describe what you want us to build.',
        });
        return;
      }
      if (requirementNotes.length > 2000) {
        res.status(400).json({ error: 'Requirement notes cannot exceed 2,000 characters.' });
        return;
      }

      const authCustomer = await extractOptionalCustomer(req);
      const inquiry = await createInquiry({
        customerId: authCustomer?.id ?? null,
        customerName,
        customerEmail,
        customerPhone,
        location,
        propertyType,
        paymentPlan,
        paymentMethod,
        selectedSystems,
        requirementNotes,
        referenceCaseStudy,
      });

      res.status(201).json({ inquiry, paymentSettings: await getPaymentSettings() });
    } catch (err) {
      console.error('Failed to create inquiry:', err);
      res.status(500).json({ error: 'Could not save your request. Please try again.' });
    }
  });

  // Customer Portal Auth & Account Routes (strictly isolated from Admin auth)
  app.post('/api/customer/register', async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const location = typeof body.location === 'string' ? body.location.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const initialCart = Array.isArray(body.initialCart) ? body.initialCart : [];

      if (fullName.length < 2 || fullName.length > 120) {
        res.status(400).json({ error: 'Please enter your full name.' });
        return;
      }
      if (!isValidEmail(email) || email.length > 160) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (phone.length < 6 || phone.length > 40) {
        res.status(400).json({ error: 'Please enter a valid phone or WhatsApp number.' });
        return;
      }
      if (location.length < 2 || location.length > 180) {
        res.status(400).json({ error: 'Please enter your city or installation address.' });
        return;
      }
      if (password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'Password must be at least 6 characters long.' });
        return;
      }

      if (await getCustomerAuthByEmail(email)) {
        res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
        return;
      }

      const { salt, hash } = createPasswordRecord(password);
      const profile = await createCustomerAccount({
        fullName,
        email,
        phone,
        location,
        salt,
        passwordHash: hash,
      });

      await recordCustomerLogin(profile.id);
      const cart =
        initialCart.length > 0 ? await saveCustomerCart(profile.id, initialCart) : [];
      const session = issueCustomerToken(profile);
      res.status(201).json({
        token: session.token,
        expiresAt: session.expiresAt,
        customer: profile,
        cart,
      });
    } catch (err) {
      if (err instanceof CustomerAccountExistsError) {
        res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
        return;
      }
      console.error('Customer registration error:', err);
      res.status(500).json({ error: 'Could not create customer account.' });
    }
  });

  app.post('/api/customer/login', async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const authRecord = await getCustomerAuthByEmail(email);
      if (
        !authRecord ||
        !verifyPasswordRecord(password, authRecord.salt, authRecord.passwordHash)
      ) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      await recordCustomerLogin(authRecord.profile.id);
      const session = issueCustomerToken(authRecord.profile, authRecord.sessionVersion);
      const cart = await getCustomerCart(authRecord.profile.id);
      res.json({
        token: session.token,
        expiresAt: session.expiresAt,
        customer: authRecord.profile,
        cart,
      });
    } catch (err) {
      console.error('Customer login error:', err);
      res.status(500).json({ error: 'Unable to sign in right now.' });
    }
  });

  app.get(
    '/api/customer/me',
    requireCustomerAuth,
    asyncRoute<AuthenticatedCustomerRequest>(async (req, res) => {
      const customer = req.customer!;
      const [cart, orders, paymentSettings] = await Promise.all([
        getCustomerCart(customer.id),
        listCustomerInquiries(customer.id),
        getPaymentSettings(),
      ]);
      res.json({ customer, cart, orders, paymentSettings });
    })
  );

  app.patch(
    '/api/customer/profile',
    requireCustomerAuth,
    asyncRoute<AuthenticatedCustomerRequest>(async (req, res) => {
      const customer = req.customer!;
      const body = (req.body || {}) as Record<string, unknown>;
      const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const location = typeof body.location === 'string' ? body.location.trim() : '';

      if (fullName.length < 2 || phone.length < 6 || location.length < 2) {
        res.status(400).json({ error: 'Full name, phone number, and location are required.' });
        return;
      }

      const updated = await updateCustomerProfile(customer.id, { fullName, phone, location });
      res.json({ customer: updated });
    })
  );

  app.put(
    '/api/customer/cart',
    requireCustomerAuth,
    asyncRoute<AuthenticatedCustomerRequest>(async (req, res) => {
      const customer = req.customer!;
      const body = (req.body || {}) as Record<string, unknown>;
      const items = Array.isArray(body.items) ? body.items : [];
      const saved = await saveCustomerCart(customer.id, items);
      res.json({ cart: saved });
    })
  );

  app.get(
    '/api/customer/orders',
    requireCustomerAuth,
    asyncRoute<AuthenticatedCustomerRequest>(async (req, res) => {
      const customer = req.customer!;
      const [orders, paymentSettings] = await Promise.all([
        listCustomerInquiries(customer.id),
        getPaymentSettings(),
      ]);
      res.json({ orders, paymentSettings });
    })
  );

  app.post(
    '/api/customer/claim-order',
    requireCustomerAuth,
    asyncRoute<AuthenticatedCustomerRequest>(async (req, res) => {
      const customer = req.customer!;
      const body = (req.body || {}) as Record<string, unknown>;
      const referenceCode =
        typeof body.referenceCode === 'string' ? body.referenceCode.trim() : '';

      if (referenceCode.length < 4) {
        res.status(400).json({ error: 'Please enter a valid Order Reference Code (e.g. MOV-...).' });
        return;
      }

      const claimed = await claimGuestOrderForCustomer(
        customer.id,
        customer.email,
        referenceCode
      );
      if (!claimed) {
        res.status(404).json({
          error:
            'No unclaimed order matched that Reference Code and your account email address.',
        });
        return;
      }

      res.json({ order: claimed });
    })
  );

  app.get(
    '/api/admin/auth-status',
    asyncRoute(async (_req, res) => {
      res.json(await getAdminAuthStatus());
    })
  );

  app.post(
    '/api/admin/claim',
    asyncRoute(async (req, res) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const passcode = typeof body.passcode === 'string' ? body.passcode : '';
      if (passcode.trim().length < 6) {
        res.status(400).json({ error: 'Passcode must be at least 6 characters long.' });
        return;
      }

      const status = await getAdminAuthStatus();
      if (status.envConfigured || status.claimed) {
        res.status(409).json({
          error: 'Admin passcode is already configured. Please sign in with your passcode.',
        });
        return;
      }

      const ok = await claimFirstRunPasscode(passcode);
      if (!ok) {
        res.status(409).json({ error: 'Admin passcode could not be claimed.' });
        return;
      }

      res.status(201).json(issueAdminToken());
    })
  );

  app.post(
    '/api/admin/login',
    asyncRoute(async (req, res) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const passcode = typeof body.passcode === 'string' ? body.passcode : '';
      if (!passcode) {
        res.status(400).json({ error: 'Passcode is required.' });
        return;
      }

      const status = await getAdminAuthStatus();
      if (!status.envConfigured && !status.claimed) {
        res.status(400).json({
          error: 'No admin passcode has been configured yet. Create your first-run passcode.',
        });
        return;
      }

      if (!(await verifyAdminPasscode(passcode))) {
        res.status(401).json({ error: 'Invalid admin passcode.' });
        return;
      }

      res.json(issueAdminToken());
    })
  );

  app.get(
    '/api/admin/customers',
    requireAdminAuth,
    asyncRoute(async (_req, res) => {
      res.json({ customers: await listAdminCustomerAccounts() });
    })
  );

  app.post(
    '/api/admin/customers/:id/reset-password',
    requireAdminAuth,
    asyncRoute(async (req, res) => {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid customer ID.' });
        return;
      }

      const temporaryPassword = randomBytes(12).toString('base64url');
      const { salt, hash } = createPasswordRecord(temporaryPassword);
      const reset = await resetCustomerPassword(id, salt, hash);
      if (!reset) {
        res.status(404).json({ error: 'Customer account not found.' });
        return;
      }
      res.json({ temporaryPassword });
    })
  );

  app.get(
    '/api/admin/inquiries',
    requireAdminAuth,
    asyncRoute(async (_req, res) => {
      res.json({ inquiries: await listInquiries() });
    })
  );

  app.patch(
    '/api/admin/inquiries/:id',
    requireAdminAuth,
    asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid inquiry ID.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const status = body.status as InquiryStatus;
    if (!VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid status value.' });
      return;
    }

    const paymentStatus =
      body.paymentStatus !== undefined ? (body.paymentStatus as PaymentStatus) : undefined;
    if (paymentStatus !== undefined && !VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
      res.status(400).json({ error: 'Invalid payment status value.' });
      return;
    }

    const adminNotes = typeof body.adminNotes === 'string' ? body.adminNotes : undefined;
    if (adminNotes !== undefined && adminNotes.length > 2000) {
      res.status(400).json({ error: 'Admin notes cannot exceed 2,000 characters.' });
      return;
    }

    const updated = await updateInquiryStatus(id, status, paymentStatus, adminNotes);
    if (!updated) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }

      res.json({ inquiry: updated });
    })
  );

  app.get('/api/admin/systems', requireAdminAuth, async (_req, res) => {
    try {
      const systems = await listSystems(true);
      res.json({ systems });
    } catch (err) {
      console.error('Failed to list admin systems:', err);
      res.status(500).json({ error: 'Unable to load systems.' });
    }
  });

  app.post('/api/admin/systems', requireAdminAuth, async (req, res) => {
    const parsed = validateSystemPayload((req.body || {}) as Record<string, unknown>);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    try {
      const system = await createSystem(parsed.data);
      res.status(201).json({ system });
    } catch (err) {
      console.error('Failed to create system:', err);
      res.status(500).json({ error: 'Unable to create system.' });
    }
  });

  app.put('/api/admin/systems/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid system ID.' });
      return;
    }

    const parsed = validateSystemPayload((req.body || {}) as Record<string, unknown>);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    try {
      const updated = await updateSystem(id, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'System not found.' });
        return;
      }
      res.json({ system: updated });
    } catch (err) {
      console.error('Failed to update system:', err);
      res.status(500).json({ error: 'Unable to update system.' });
    }
  });

  app.delete(
    '/api/admin/systems/:id',
    requireAdminAuth,
    asyncRoute(async (req, res) => {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid system ID.' });
        return;
      }

      const removed = await deleteSystem(id);
      if (!removed) {
        res.status(404).json({ error: 'System not found.' });
        return;
      }
      res.json({ deleted: true });
    })
  );

  app.put('/api/admin/payment-settings', requireAdminAuth, async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const bankName = typeof body.bankName === 'string' ? body.bankName.trim() : '';
    const accountName = typeof body.accountName === 'string' ? body.accountName.trim() : '';
    const accountNumber =
      typeof body.accountNumber === 'string' ? body.accountNumber.trim() : '';
    const paymentLinkUrl =
      typeof body.paymentLinkUrl === 'string' ? body.paymentLinkUrl.trim() : '';
    const paymentInstructions =
      typeof body.paymentInstructions === 'string' ? body.paymentInstructions.trim() : '';

    if (!bankName || !accountName || !accountNumber) {
      res
        .status(400)
        .json({ error: 'Bank name, account name, and account number are required.' });
      return;
    }
    if (!isValidHttpUrl(paymentLinkUrl)) {
      res
        .status(400)
        .json({ error: 'Payment link URL must start with https:// or http://.' });
      return;
    }

    try {
      const updated = await updatePaymentSettings({
        bankName,
        accountName,
        accountNumber,
        paymentLinkUrl,
        paymentInstructions:
          paymentInstructions ||
          'We run 100% full payment upfront. Include your Inquiry Reference Code as transfer narration.',
      });
      res.json({ settings: updated });
    } catch (err) {
      console.error('Failed to update payment settings:', err);
      res.status(500).json({ error: 'Unable to update payment settings.' });
    }
  });

  return app;
}
