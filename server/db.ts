import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import postgres from 'postgres';
import type {
  BudgetTier,
  AdminCustomerAccount,
  CustomerInquiry,
  CustomerProfile,
  InquiryStatus,
  PaymentMethod,
  PaymentPlan,
  PaymentSettings,
  PaymentStatus,
  SelectedSystemItem,
  SystemProduct,
} from '../src/types.ts';

type QueryValue = string | number | null;

const isVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
const postgresUrl = (
  process.env.POSTGRES_URL ||
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  ''
).trim();

if (isVercel && !postgresUrl) {
  throw new Error(
    'Persistent storage is required on Vercel. Configure POSTGRES_URL or DATABASE_URL.'
  );
}

const postgresClient = postgresUrl
  ? postgres(postgresUrl, { max: 1, prepare: false, ssl: 'require', connect_timeout: 10 })
  : null;
let sqliteDb: DatabaseSync | null = null;

function resolveWritableDataDir(): string {
  const explicitDir = (process.env.DATA_DIR || '').trim();
  if (explicitDir) {
    if (!fs.existsSync(explicitDir)) {
      fs.mkdirSync(explicitDir, { recursive: true });
    }
    return explicitDir;
  }

  const localDir = path.resolve(process.cwd(), 'data');
  if (!fs.existsSync(localDir)) {
    fs.mkdirSync(localDir, { recursive: true });
  }
  fs.accessSync(localDir, fs.constants.W_OK);
  return localDir;
}

const SQLITE_SCHEMA = `
  CREATE TABLE IF NOT EXISTS systems (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL,
    capacity TEXT NOT NULL,
    setup_time TEXT NOT NULL,
    warranty TEXT NOT NULL,
    ideal_use_case TEXT NOT NULL,
    description TEXT NOT NULL,
    features_json TEXT NOT NULL,
    property_types_json TEXT NOT NULL,
    goals_json TEXT NOT NULL,
    budget_tier TEXT NOT NULL,
    reference_asset TEXT NOT NULL,
    featured INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS payment_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    bank_name TEXT NOT NULL,
    account_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    payment_link_url TEXT NOT NULL DEFAULT '',
    mobilization_percent INTEGER NOT NULL DEFAULT 100,
    payment_instructions TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS admin_credentials (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    claimed_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    location TEXT NOT NULL,
    salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    last_login_at TEXT,
    session_version INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS customer_carts (
    customer_id INTEGER PRIMARY KEY REFERENCES customers(id) ON DELETE CASCADE,
    items_json TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference_code TEXT UNIQUE NOT NULL,
    customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    location TEXT NOT NULL,
    property_type TEXT NOT NULL,
    payment_plan TEXT NOT NULL DEFAULT 'Full Payment (100%)',
    payment_method TEXT NOT NULL DEFAULT 'Bank Transfer',
    payment_status TEXT NOT NULL DEFAULT 'Awaiting Payment',
    amount_due_now REAL NOT NULL DEFAULT 0,
    selected_systems_json TEXT NOT NULL,
    estimated_total REAL NOT NULL,
    requirement_notes TEXT NOT NULL,
    reference_case_study TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Pending',
    admin_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`;

const POSTGRES_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS systems (
    id SERIAL PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price DOUBLE PRECISION NOT NULL,
    capacity TEXT NOT NULL,
    setup_time TEXT NOT NULL,
    warranty TEXT NOT NULL,
    ideal_use_case TEXT NOT NULL,
    description TEXT NOT NULL,
    features_json TEXT NOT NULL,
    property_types_json TEXT NOT NULL,
    goals_json TEXT NOT NULL,
    budget_tier TEXT NOT NULL,
    reference_asset TEXT NOT NULL,
    featured INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP::text),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP::text)
  )`,
  `CREATE TABLE IF NOT EXISTS payment_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    bank_name TEXT NOT NULL,
    account_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    payment_link_url TEXT NOT NULL DEFAULT '',
    mobilization_percent INTEGER NOT NULL DEFAULT 100,
    payment_instructions TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP::text)
  )`,
  `CREATE TABLE IF NOT EXISTS admin_credentials (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    claimed_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP::text)
  )`,
  `CREATE TABLE IF NOT EXISTS customers (
    id SERIAL PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    location TEXT NOT NULL,
    salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    last_login_at TEXT,
    session_version INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP::text),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP::text)
  )`,
  `CREATE TABLE IF NOT EXISTS customer_carts (
    customer_id INTEGER PRIMARY KEY REFERENCES customers(id) ON DELETE CASCADE,
    items_json TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP::text)
  )`,
  `CREATE TABLE IF NOT EXISTS inquiries (
    id SERIAL PRIMARY KEY,
    reference_code TEXT UNIQUE NOT NULL,
    customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    location TEXT NOT NULL,
    property_type TEXT NOT NULL,
    payment_plan TEXT NOT NULL DEFAULT 'Full Payment (100%)',
    payment_method TEXT NOT NULL DEFAULT 'Bank Transfer',
    payment_status TEXT NOT NULL DEFAULT 'Awaiting Payment',
    amount_due_now DOUBLE PRECISION NOT NULL DEFAULT 0,
    selected_systems_json TEXT NOT NULL,
    estimated_total DOUBLE PRECISION NOT NULL,
    requirement_notes TEXT NOT NULL,
    reference_case_study TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Pending',
    admin_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP::text),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP::text)
  )`,
];

function postgresStatement(statement: string, returnInsertedId = false): string {
  const ignoredInsert = /^\s*INSERT\s+OR\s+IGNORE\s+INTO/i.test(statement);
  let converted = statement
    .replace(/INSERT\s+OR\s+IGNORE\s+INTO/i, 'INSERT INTO')
    .replace(/datetime\('now'\)/gi, 'CURRENT_TIMESTAMP::text')
    .replace(/datetime\((created_at)\)/gi, '$1')
    .trim()
    .replace(/;$/, '');

  if (ignoredInsert && !/\bON\s+CONFLICT\b/i.test(converted)) {
    converted += ' ON CONFLICT DO NOTHING';
  }

  const insertedTable = /^\s*INSERT\s+INTO\s+([a-z_]+)/i.exec(converted)?.[1]?.toLowerCase();
  if (
    returnInsertedId &&
    insertedTable &&
    ['systems', 'inquiries', 'customers'].includes(insertedTable) &&
    !/\bRETURNING\b/i.test(converted)
  ) {
    converted += ' RETURNING id';
  }

  let parameterIndex = 0;
  return converted.replace(/\?/g, () => `$${++parameterIndex}`);
}

const db = {
  prepare(statement: string) {
    return {
      async get<T = unknown>(...params: QueryValue[]): Promise<T | undefined> {
        if (postgresClient) {
          const rows = await postgresClient.unsafe(postgresStatement(statement), params);
          return rows[0] as T | undefined;
        }
        return sqliteDb!.prepare(statement).get(...params) as T | undefined;
      },
      async all<T = unknown>(...params: QueryValue[]): Promise<T[]> {
        if (postgresClient) {
          return (await postgresClient.unsafe(postgresStatement(statement), params)) as T[];
        }
        return sqliteDb!.prepare(statement).all(...params) as T[];
      },
      async run(...params: QueryValue[]): Promise<{ changes: number; lastInsertRowid: number }> {
        if (postgresClient) {
          const rows = await postgresClient.unsafe(postgresStatement(statement, true), params);
          return {
            changes: Number(rows.count ?? rows.length),
            lastInsertRowid: Number(rows[0]?.id ?? 0),
          };
        }
        const result = sqliteDb!.prepare(statement).run(...params);
        return {
          changes: Number(result.changes),
          lastInsertRowid: Number(result.lastInsertRowid),
        };
      },
    };
  },
};

async function initializeDatabase(): Promise<void> {
  if (postgresClient) {
    for (const statement of POSTGRES_SCHEMA) {
      await postgresClient.unsafe(statement);
    }
    await postgresClient.unsafe(
      'ALTER TABLE customers ADD COLUMN IF NOT EXISTS last_login_at TEXT'
    );
    await postgresClient.unsafe(
      'ALTER TABLE customers ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 0'
    );
    await postgresClient.unsafe(
      'ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL'
    );
    return;
  }

  const dbPath = path.join(resolveWritableDataDir(), 'movet.db');
  sqliteDb = new DatabaseSync(dbPath);
  sqliteDb.exec(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; ${SQLITE_SCHEMA}`);
  ensureColumn('inquiries', 'payment_plan', "TEXT NOT NULL DEFAULT 'Full Payment (100%)'");
  ensureColumn('inquiries', 'payment_method', "TEXT NOT NULL DEFAULT 'Bank Transfer'");
  ensureColumn('inquiries', 'payment_status', "TEXT NOT NULL DEFAULT 'Awaiting Payment'");
  ensureColumn('inquiries', 'amount_due_now', 'REAL NOT NULL DEFAULT 0');
  ensureColumn('inquiries', 'customer_id', 'INTEGER REFERENCES customers(id) ON DELETE SET NULL');
  ensureColumn('customers', 'last_login_at', 'TEXT');
  ensureColumn('customers', 'session_version', 'INTEGER NOT NULL DEFAULT 0');
}

function ensureColumn(table: string, column: string, definition: string): void {
  const cols = sqliteDb!.prepare(`PRAGMA table_info(${table})`).all() as unknown as Array<{name: string}>;
  if (!cols.some((c) => c.name === column)) {
    sqliteDb!.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

interface SystemRow {
  id: number;
  slug: string;
  name: string;
  category: string;
  price: number;
  capacity: string;
  setup_time: string;
  warranty: string;
  ideal_use_case: string;
  description: string;
  features_json: string;
  property_types_json: string;
  goals_json: string;
  budget_tier: string;
  reference_asset: string;
  featured: number;
  active: number;
  created_at: string;
  updated_at: string;
}

interface InquiryRow {
  id: number;
  reference_code: string;
  customer_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  location: string;
  property_type: string;
  payment_plan: string;
  payment_method: string;
  payment_status: string;
  amount_due_now: number;
  selected_systems_json: string;
  estimated_total: number;
  requirement_notes: string;
  reference_case_study: string;
  status: string;
  admin_notes: string;
  created_at: string;
  updated_at: string;
}

interface CustomerProfileRow {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  location: string;
  created_at: string;
}

interface CustomerRow extends CustomerProfileRow {
  salt: string;
  password_hash: string;
  last_login_at: string | null;
  session_version: number;
}

interface PaymentSettingsRow {
  bank_name: string;
  account_name: string;
  account_number: string;
  payment_link_url: string;
  payment_instructions: string;
  updated_at: string;
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapSystemRow(row: SystemRow): SystemProduct {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    price: row.price,
    capacity: row.capacity,
    setupTime: row.setup_time,
    warranty: row.warranty,
    idealUseCase: row.ideal_use_case,
    description: row.description,
    features: safeJsonParse<string[]>(row.features_json, []),
    propertyTypes: safeJsonParse<string[]>(row.property_types_json, []),
    goals: safeJsonParse<string[]>(row.goals_json, []),
    budgetTier: row.budget_tier as BudgetTier,
    referenceAsset: row.reference_asset,
    featured: row.featured === 1,
    active: row.active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapInquiryRow(row: InquiryRow): CustomerInquiry {
  const normalizedPlan: PaymentPlan =
    row.payment_plan === 'Custom Engineer Quote'
      ? 'Custom Engineer Quote'
      : 'Full Payment (100%)';

  const normalizedMethod: PaymentMethod =
    row.payment_method === 'Online Card / Paystack' || row.payment_method === 'POS / On-Site'
      ? row.payment_method
      : 'Bank Transfer';

  const normalizedPaymentStatus: PaymentStatus =
    row.payment_status === 'Paid in Full' ? 'Paid in Full' : 'Awaiting Payment';

  const normalizedStatus: InquiryStatus =
    row.status === 'Reviewed' || row.status === 'In Progress' || row.status === 'Completed'
      ? row.status
      : 'Pending';

  const fullAmount =
    normalizedPlan === 'Custom Engineer Quote' ? 0 : row.estimated_total;

  return {
    id: row.id,
    referenceCode: row.reference_code,
    customerId: row.customer_id ?? null,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    location: row.location,
    propertyType: row.property_type,
    paymentPlan: normalizedPlan,
    paymentMethod: normalizedMethod,
    paymentStatus: normalizedPaymentStatus,
    amountDueNow: fullAmount,
    selectedSystems: safeJsonParse<SelectedSystemItem[]>(row.selected_systems_json, []),
    estimatedTotal: row.estimated_total,
    requirementNotes: row.requirement_notes,
    referenceCaseStudy: row.reference_case_study,
    status: normalizedStatus,
    adminNotes: row.admin_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const seedSystems: Array<Omit<SystemProduct, 'id' | 'createdAt' | 'updatedAt'>> = [
  {
    slug: 'cctv-solar-4g-ptz',
    name: 'Movet 4G Solar Standalone PTZ Security Camera',
    category: 'CCTV & Surveillance',
    price: 320000,
    capacity: '4MP 360° PTZ · Solar + Battery · 4G SIM',
    setupTime: 'Same Day / 1 Day',
    warranty: '18 Months Hardware + Installation Warranty',
    idealUseCase:
      'Gates, perimeter walls, farms, uncompleted buildings, and parking lots without grid power or Wi-Fi cabling.',
    description:
      'Self-powered outdoor 4G PTZ camera with solar panel, built-in lithium battery, two-way audio, and live smartphone control.',
    features: [
      '360° pan-tilt-zoom 4MP full-color night vision lens',
      'Built-in monocrystalline solar panel + lithium reserve',
      'Works anywhere with a standard 4G data SIM card',
      'Galvanized pole or exterior wall bracket installation',
    ],
    propertyTypes: ['home', 'office', 'commercial', 'custom'],
    goals: ['cctv_security'],
    budgetTier: 'under_1m',
    referenceAsset: '/src/assets/images/cctv_solar_ptz_camera_1796510644408.jpg',
    featured: false,
    active: true,
  },
  {
    slug: 'cctv-4cam-ip-kit',
    name: 'Movet 4-Camera 4MP IP CCTV & NVR Security Kit',
    category: 'CCTV & Surveillance',
    price: 480000,
    capacity: '4x 4MP IP Cameras · 1TB NVR · PoE',
    setupTime: '1 Business Day',
    warranty: '2 Years Hardware + Installation Warranty',
    idealUseCase:
      'Homes, retail shops, pharmacies, and apartments requiring sharp day/night coverage and live phone viewing.',
    description:
      'Complete 4-camera Power-over-Ethernet surveillance package wired neatly in enclosed conduit with remote mobile app monitoring.',
    features: [
      '4x weatherproof 4MP color night-vision IP cameras',
      '4-channel NVR with 1TB surveillance-grade HDD',
      'Pure copper Cat6 cabling inside neat PVC trunking',
      'Mobile app & PC remote live view configuration',
      'Dedicated DC backup UPS for uninterrupted recording',
    ],
    propertyTypes: ['home', 'office', 'commercial'],
    goals: ['cctv_security'],
    budgetTier: 'under_1m',
    referenceAsset: '/src/assets/images/cctv_outdoor_bullet_dome_1796509865660.jpg',
    featured: true,
    active: true,
  },
  {
    slug: 'cctv-6cam-colorvu-ups',
    name: 'Movet 6-Camera Color Night-Vision CCTV + Control Display',
    category: 'CCTV & Surveillance',
    price: 840000,
    capacity: '6x 4MP Color IP · 2TB NVR · Locked Rack',
    setupTime: '1–2 Business Days',
    warranty: '2 Years Hardware + Installation Warranty',
    idealUseCase:
      'Duplexes, boutiques, restaurants, and offices wanting a locked NVR cabinet, crisp low-light color footage, and guard-room monitor output.',
    description:
      'Six weatherproof ColorVu IP cameras paired with an 8-channel NVR inside a locked wall rack and multi-view office monitor.',
    features: [
      '6x 4MP full-color night-vision bullet & dome cameras',
      '8-channel NVR with 2TB continuous surveillance storage',
      'Lockable steel network cabinet with neat vertical trunking',
      'Live multi-camera HDMI monitor output & phone viewing',
    ],
    propertyTypes: ['home', 'office', 'commercial'],
    goals: ['cctv_security'],
    budgetTier: 'under_1m',
    referenceAsset: '/src/assets/images/cctv_monitoring_workstation_1796510645495.jpg',
    featured: false,
    active: true,
  },
  {
    slug: 'cctv-8cam-solar-pro',
    name: 'Movet 8-Camera 4K PoE CCTV & Backup Power System',
    category: 'CCTV & Surveillance',
    price: 1250000,
    capacity: '8x 4K IP Cameras · 4TB NVR · UPS Backup',
    setupTime: '2 Business Days',
    warranty: '2 Years Commercial Support + OEM',
    idealUseCase:
      'Offices, duplexes, warehouses, and estates needing zero-blind-spot perimeter monitoring with uninterrupted recording.',
    description:
      'Built like our flagship NVR rack deployments with managed Gigabit PoE switching, 4TB continuous recording, and dedicated UPS protection.',
    features: [
      '8x 4K ultra-HD bullet & dome IP cameras (indoor/outdoor)',
      '16-channel expandable NVR + managed PoE rack switch',
      '4TB continuous recording + smart motion alerts',
      'Dedicated CCTV backup power so cameras never go dark',
      'Clean PVC trunking & wall-mounted monitor setup option',
    ],
    propertyTypes: ['home', 'office', 'commercial'],
    goals: ['cctv_security'],
    budgetTier: 'economy',
    referenceAsset: '/src/assets/images/cctv_commercial_nvr_rack_1796509864510.jpg',
    featured: true,
    active: true,
  },
  {
    slug: 'solar-panel-array-6kwp',
    name: 'Movet 12-Panel 6.6kWp Rooftop Solar Array Package',
    category: 'Solar Panels & Arrays',
    price: 2150000,
    capacity: '12x 550W Monocrystalline · Aluminum Rails',
    setupTime: '1–2 Business Days',
    warranty: '10 Years Panel Output + 2 Years Installation',
    idealUseCase:
      'Inverter owners adding full rooftop solar harvesting to charge lithium batteries every day without fuel or NEPA reliance.',
    description:
      'Complete 6.6kWp Tier-1 monocrystalline solar array with anodized aluminum mounting rails, MC4 connectors, DC SPD surge arresters, and isolator.',
    features: [
      '12x 550W half-cut monocrystalline solar panels',
      'Heavy-duty anodized aluminum roof rails & stainless clamps',
      'UV-resistant 6mm² DC solar cables + weatherproof conduit',
      'Dedicated DC surge protection device & rotary PV isolator',
    ],
    propertyTypes: ['home', 'office', 'commercial'],
    goals: ['full_home_solar', 'off_grid'],
    budgetTier: 'economy',
    referenceAsset: '/src/assets/images/solar_rooftop_panel_array_1796510643109.jpg',
    featured: false,
    active: true,
  },
  {
    slug: 'essential-backup-3kva',
    name: 'Movet Essential 3.5kVA Inverter & Lithium Kit',
    category: 'Residential Hybrid',
    price: 2450000,
    capacity: '3.5kVA / 5.12kWh LiFePO4',
    setupTime: '1–2 Business Days',
    warranty: '2 Years Installation + OEM Warranty',
    idealUseCase:
      'Apartments, home offices, and small retail suites needing silent automatic failover for routers, laptops, lighting, and TVs.',
    description:
      'A ready-to-deploy backup package engineered for uninterrupted productivity and home comfort without fuel generator noise.',
    features: [
      '3.5kVA pure sine wave hybrid inverter',
      '5.12kWh LiFePO4 battery module (6,000+ cycles)',
      'AC/DC surge protection & manual bypass switch',
      'Clean surface PVC trunking installation',
      'Full commissioning and load testing',
    ],
    propertyTypes: ['home', 'office'],
    goals: ['essential_backup'],
    budgetTier: 'economy',
    referenceAsset: '/src/assets/images/solar_lithium_battery_setup_1796510644633.jpg',
    featured: false,
    active: true,
  },
  {
    slug: 'storage-expansion-15kwh',
    name: 'Movet LiFePO4 15kWh Storage & Protection Retrofit',
    category: 'Battery & Storage',
    price: 3600000,
    capacity: '15kWh 51.2V 300Ah LiFePO4',
    setupTime: '1 Business Day',
    warranty: '5 Years Battery OEM + 2 Years Labor',
    idealUseCase:
      'Existing solar or inverter owners upgrading short-lived lead-acid batteries to safe, long-cycle lithium storage.',
    description:
      'Drop-in lithium storage upgrade complete with DC circuit breakers, busbar isolation, and inverter BMS parameter calibration.',
    features: [
      '15kWh 51.2V Smart BMS LiFePO4 battery module',
      'Dedicated DC MCCB & labeled (+/-) polarity blocks',
      'Inverter charging curve & BMS communication setup',
      'Old battery bank safe decommissioning & wiring audit',
    ],
    propertyTypes: ['home', 'office', 'commercial'],
    goals: ['essential_backup', 'full_home_solar', 'off_grid'],
    budgetTier: 'mid_range',
    referenceAsset: '/assets/aistudio/Screenshot_20261205-122611_WhatsAppBusiness_02cd7709.jpg',
    featured: false,
    active: true,
  },
  {
    slug: 'residential-compact-5kva',
    name: 'Movet HomePro 5kVA Compact All-in-One Solar System',
    category: 'Residential Hybrid',
    price: 4450000,
    capacity: '5kVA / 10kWh LiFePO4 · 4.4kWp Solar',
    setupTime: '2–3 Business Days',
    warranty: '3 Years Installation + 5 Years Battery OEM',
    idealUseCase:
      '3–4 bedroom homes seeking 24/7 clean electricity for refrigerators, lighting, security systems, fans, and home workstations.',
    description:
      'Modelled after our flagship compact wall-mounted residential deployments, combining sleek circular telemetry with enclosed NG/SOLAR protection.',
    features: [
      '5kVA wall-mounted Felicity Solar hybrid inverter',
      '10kWh floor-standing LiFePO4 lithium battery pack',
      '8x 550W monocrystalline solar panels with mounting rails',
      'Clearly labeled NG/SOLAR breaker & changeover enclosure',
      'Architectural PVC trunking for a neat indoor finish',
    ],
    propertyTypes: ['home', 'office'],
    goals: ['essential_backup', 'full_home_solar'],
    budgetTier: 'mid_range',
    referenceAsset: '/assets/aistudio/Screenshot_20260405-183401_WhatsAppBusiness_e16eff29.PDF',
    featured: true,
    active: true,
  },
  {
    slug: 'custom-solar-cctv-bundle',
    name: 'Custom 5kVA Solar + 6-Camera CCTV Combined Build',
    category: 'Custom Engineering',
    price: 5250000,
    capacity: '5kVA Solar + 10kWh + 6-Cam 4K CCTV',
    setupTime: '3–4 Business Days',
    warranty: '3 Years Power + Security SLA',
    idealUseCase:
      'Homeowners and business owners who want power independence and 24/7 CCTV security delivered together in one clean installation.',
    description:
      'Tailored around what your building needs—combining a 5kVA hybrid solar & LiFePO4 plant with a 6-camera PoE surveillance system.',
    features: [
      '5kVA hybrid solar inverter + 10kWh LiFePO4 storage',
      '6x 4K PoE IP cameras + 2TB NVR powered 24/7 by solar',
      'Segregated AC/DC power & Cat6 data trunking',
      'Customized camera angles & load circuit allocation',
    ],
    propertyTypes: ['home', 'office', 'commercial', 'custom'],
    goals: ['full_home_solar', 'cctv_security', 'solar_plus_cctv'],
    budgetTier: 'mid_range',
    referenceAsset: '/src/assets/images/cctv_commercial_nvr_rack_1796509864510.jpg',
    featured: true,
    active: true,
  },
  {
    slug: 'executive-split-8kva',
    name: 'Movet Twin-MPPT 8kVA Split-Array Solar System',
    category: 'Residential Hybrid',
    price: 6850000,
    capacity: '8kVA / 15kWh LiFePO4 · 6.6kWp Dual MPPT',
    setupTime: '3–4 Business Days',
    warranty: '3 Years Installation + 5 Years Battery OEM',
    idealUseCase:
      'Executive homes, studios, and medical clinics with split roof orientations running inverter AC units, water pumps, and IT racks.',
    description:
      'Built on our twin-MPPT isolation architecture with separate high-current negative (-) and positive (+) DC protection blocks for maximum harvest and safety.',
    features: [
      '8kVA hybrid inverter flanked by dual external MPPT controllers',
      '15kWh high-capacity lithium storage enclosure',
      'Dedicated (-) and (+) high-current DC isolation blocks',
      'Dual AC/DC distribution & lightning surge arrestors',
      '12x 550W solar array optimized for multi-angle roofs',
    ],
    propertyTypes: ['home', 'office', 'commercial'],
    goals: ['full_home_solar', 'heavy_appliances'],
    budgetTier: 'mid_range',
    referenceAsset: '/assets/aistudio/Screenshot_20261205-122611_WhatsAppBusiness_02cd7709.jpg',
    featured: true,
    active: true,
  },
  {
    slug: 'commercial-dual-10kva',
    name: 'Movet Commercial 10kVA Parallel Dual-Inverter Array',
    category: 'Commercial Dual-Array',
    price: 10500000,
    capacity: '10kVA Parallel / 20kWh LiFePO4 · 8.8kWp',
    setupTime: '4–5 Business Days',
    warranty: '3 Years Commercial SLA + OEM Warranty',
    idealUseCase:
      'Multi-unit buildings, pharmacies, bakeries, and corporate offices replacing heavy diesel generators with parallel solar capacity.',
    description:
      'Engineered directly from our proven dual-inverter commercial installations with synchronized parallel output, twin MPPTs, and industrial battery cabinets.',
    features: [
      'Dual 5kVA parallel Felicity Solar hybrid inverters',
      'Twin 120A MPPT charge controllers for peak daytime charging',
      '20kWh industrial lithium battery cabinet with BMS sync',
      'Heavy-duty rotary changeover & surge protection boards',
      'Mobile load monitoring & commissioning report',
    ],
    propertyTypes: ['commercial', 'home'],
    goals: ['heavy_appliances', 'off_grid'],
    budgetTier: 'commercial',
    referenceAsset: '/assets/aistudio/Screenshot_20251208-212848_WhatsApp_c264bb22.PDF',
    featured: true,
    active: true,
  },
  {
    slug: 'commercial-15kva-3phase',
    name: 'Movet 15kVA Three-Phase Solar + 16-Cam CCTV Plant',
    category: 'Commercial Dual-Array',
    price: 16500000,
    capacity: '15kVA 3-Phase / 30kWh + 16-Cam 4K CCTV',
    setupTime: '5–7 Business Days',
    warranty: '5 Years Commercial SLA + OEM Warranty',
    idealUseCase:
      'Hotels, clinics, supermarkets, and luxury estates requiring balanced three-phase power and full perimeter 4K surveillance.',
    description:
      'High-capacity commercial power and security plant combining three-phase hybrid inversion, 30kWh lithium storage, and a 16-channel PoE NVR security station.',
    features: [
      '15kVA three-phase parallel inverter architecture',
      '30kWh rack/cabinet LiFePO4 lithium energy bank',
      '16-camera 4K PoE CCTV + wide-screen control monitor',
      'Automated changeover, lightning arrestors & load audit',
    ],
    propertyTypes: ['commercial', 'custom'],
    goals: ['heavy_appliances', 'solar_plus_cctv', 'off_grid'],
    budgetTier: 'custom',
    referenceAsset: '/src/assets/images/solar_rooftop_panel_array_1796510643109.jpg',
    featured: false,
    active: true,
  },
  {
    slug: 'custom-enterprise-engineering',
    name: 'Movet Custom Industrial & Multi-Site Engineering',
    category: 'Custom Engineering',
    price: 14800000,
    capacity: '15kVA – 60kVA+ Three-Phase · Custom',
    setupTime: '7–14 Business Days',
    warranty: '5 Years SLA & Preventive Maintenance',
    idealUseCase:
      'Warehouses, schools, cold-rooms, and estates requiring custom three-phase power, perimeter CCTV, or bespoke site architecture.',
    description:
      'Bespoke end-to-end engineering tailored to your exact load profile, camera coverage map, and expansion roadmap.',
    features: [
      'On-site power logger & electrical/CCTV site survey',
      'Custom three-phase parallel inverter & rack design',
      'Automated Transfer Switch (ATS) & generator sync',
      'Custom monitoring dashboard & maintenance SLA',
    ],
    propertyTypes: ['commercial', 'custom'],
    goals: ['heavy_appliances', 'off_grid', 'solar_plus_cctv'],
    budgetTier: 'custom',
    referenceAsset: '/assets/aistudio/Screenshot_20251208-212848_WhatsApp_c264bb22.PDF',
    featured: false,
    active: true,
  },
];

const FULL_PAYMENT_DEFAULT_INSTRUCTIONS =
  'Movet Technologies Limited operates 100% Full Payment upfront prior to hardware dispatch and installation scheduling. Include your Inquiry Reference Code as transfer narration.';

async function seedSystemsAndSettings(): Promise<void> {
  const insertStmt = db.prepare(`
    INSERT OR IGNORE INTO systems (
      slug, name, category, price, capacity, setup_time, warranty,
      ideal_use_case, description, features_json, property_types_json,
      goals_json, budget_tier, reference_asset, featured, active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const item of seedSystems) {
    await insertStmt.run(
      item.slug,
      item.name,
      item.category,
      item.price,
      item.capacity,
      item.setupTime,
      item.warranty,
      item.idealUseCase,
      item.description,
      JSON.stringify(item.features),
      JSON.stringify(item.propertyTypes),
      JSON.stringify(item.goals),
      item.budgetTier,
      item.referenceAsset,
      item.featured ? 1 : 0,
      item.active ? 1 : 0
    );
  }

  // Ensure existing essential-backup-3kva uses the clear lithium setup photo
  await db.prepare(
    `UPDATE systems SET reference_asset = ? WHERE slug = 'essential-backup-3kva' AND reference_asset LIKE '%.PDF'`
  ).run('/src/assets/images/solar_lithium_battery_setup_1796510644633.jpg');

  // Migrate any legacy USD seeded prices (< 50,000) to Naira
  const legacyCheck = await db
    .prepare('SELECT id, slug FROM systems WHERE price < 50000')
    .all<{ id: number; slug: string }>();
  if (legacyCheck.length > 0) {
    const updateStmt = db.prepare(
      "UPDATE systems SET price = ?, updated_at = datetime('now') WHERE id = ?"
    );
    for (const row of legacyCheck) {
      const match = seedSystems.find((s) => s.slug === row.slug);
      if (match) {
        await updateStmt.run(match.price, row.id);
      }
    }
  }

  // Normalize any leftover partial payment rows to Full Payment only
  await db
    .prepare(
      "UPDATE inquiries SET payment_plan = 'Full Payment (100%)', amount_due_now = estimated_total WHERE payment_plan LIKE '%Milestone%' OR payment_plan LIKE '%Deposit%'"
    )
    .run();
  await db
    .prepare("UPDATE inquiries SET payment_status = 'Awaiting Payment' WHERE payment_status = 'Deposit Paid'")
    .run();

  const psRow = await db
    .prepare('SELECT id, payment_instructions FROM payment_settings WHERE id = 1')
    .get<{ id: number; payment_instructions: string }>();

  if (!psRow) {
    await db.prepare(
      `
      INSERT INTO payment_settings (
        id, bank_name, account_name, account_number,
        payment_link_url, mobilization_percent, payment_instructions
      ) VALUES (1, ?, ?, ?, ?, 100, ?)
      ON CONFLICT(id) DO NOTHING
    `
    ).run(
      'Configure in Admin -> Payment Setup',
      'Movet Technologies Limited',
      '0000000000',
      '',
      FULL_PAYMENT_DEFAULT_INSTRUCTIONS
    );
  } else if (
    psRow.payment_instructions.includes('70%') ||
    psRow.payment_instructions.toLowerCase().includes('mobilization')
  ) {
    await db.prepare(
      "UPDATE payment_settings SET mobilization_percent = 100, payment_instructions = ?, updated_at = datetime('now') WHERE id = 1"
    ).run(FULL_PAYMENT_DEFAULT_INSTRUCTIONS);
  }
}

await initializeDatabase();
await seedSystemsAndSettings();

export async function getPaymentSettings(): Promise<PaymentSettings> {
  const row = await db
    .prepare(
      'SELECT bank_name, account_name, account_number, payment_link_url, payment_instructions, updated_at FROM payment_settings WHERE id = 1'
    )
    .get<PaymentSettingsRow>();
  if (!row) {
    throw new Error('Payment settings are not initialized.');
  }
  return {
    bankName: row.bank_name,
    accountName: row.account_name,
    accountNumber: row.account_number,
    paymentLinkUrl: row.payment_link_url,
    paymentInstructions: row.payment_instructions,
    updatedAt: row.updated_at,
  };
}

export async function updatePaymentSettings(
  input: Omit<PaymentSettings, 'updatedAt'>
): Promise<PaymentSettings> {
  await db.prepare(
    `
    UPDATE payment_settings
    SET bank_name = ?,
        account_name = ?,
        account_number = ?,
        payment_link_url = ?,
        mobilization_percent = 100,
        payment_instructions = ?,
        updated_at = datetime('now')
    WHERE id = 1
  `
  ).run(
    input.bankName.trim(),
    input.accountName.trim(),
    input.accountNumber.trim(),
    input.paymentLinkUrl.trim(),
    input.paymentInstructions.trim()
  );
  return getPaymentSettings();
}

export async function listSystems(includeInactive = false): Promise<SystemProduct[]> {
  const query = includeInactive
    ? 'SELECT * FROM systems ORDER BY featured DESC, price ASC'
    : 'SELECT * FROM systems WHERE active = 1 ORDER BY featured DESC, price ASC';
  const rows = await db.prepare(query).all<SystemRow>();
  return rows.map(mapSystemRow);
}

export async function getSystemById(id: number): Promise<SystemProduct | null> {
  const row = await db.prepare('SELECT * FROM systems WHERE id = ?').get<SystemRow>(id);
  return row ? mapSystemRow(row) : null;
}

export interface UpsertSystemInput {
  slug?: string;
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
}

export async function createSystem(input: UpsertSystemInput): Promise<SystemProduct> {
  const baseSlug =
    input.slug && input.slug.trim().length > 0
      ? input.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')
      : input.name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') +
        '-' +
        Date.now().toString(36).slice(-4);

  const info = await db
    .prepare(
      `
      INSERT INTO systems (
        slug, name, category, price, capacity, setup_time, warranty,
        ideal_use_case, description, features_json, property_types_json,
        goals_json, budget_tier, reference_asset, featured, active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `
    )
    .run(
      baseSlug,
      input.name.trim(),
      input.category.trim(),
      input.price,
      input.capacity.trim(),
      input.setupTime.trim(),
      input.warranty.trim(),
      input.idealUseCase.trim(),
      input.description.trim(),
      JSON.stringify(input.features),
      JSON.stringify(input.propertyTypes),
      JSON.stringify(input.goals),
      input.budgetTier,
      input.referenceAsset.trim(),
      input.featured ? 1 : 0,
      input.active ? 1 : 0
    );

  const created = await getSystemById(Number(info.lastInsertRowid));
  if (!created) {
    throw new Error('Failed to load created system');
  }
  return created;
}

export async function updateSystem(
  id: number,
  input: UpsertSystemInput
): Promise<SystemProduct | null> {
  const existing = await getSystemById(id);
  if (!existing) {
    return null;
  }

  await db.prepare(
    `
    UPDATE systems
    SET name = ?,
        category = ?,
        price = ?,
        capacity = ?,
        setup_time = ?,
        warranty = ?,
        ideal_use_case = ?,
        description = ?,
        features_json = ?,
        property_types_json = ?,
        goals_json = ?,
        budget_tier = ?,
        reference_asset = ?,
        featured = ?,
        active = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `
  ).run(
    input.name.trim(),
    input.category.trim(),
    input.price,
    input.capacity.trim(),
    input.setupTime.trim(),
    input.warranty.trim(),
    input.idealUseCase.trim(),
    input.description.trim(),
    JSON.stringify(input.features),
    JSON.stringify(input.propertyTypes),
    JSON.stringify(input.goals),
    input.budgetTier,
    input.referenceAsset.trim(),
    input.featured ? 1 : 0,
    input.active ? 1 : 0,
    id
  );

  return getSystemById(id);
}

export async function deleteSystem(id: number): Promise<boolean> {
  const result = await db.prepare('DELETE FROM systems WHERE id = ?').run(id);
  return Number(result.changes) > 0;
}

export interface CreateInquiryInput {
  customerId?: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  location: string;
  propertyType: string;
  paymentPlan: PaymentPlan;
  paymentMethod: PaymentMethod;
  selectedSystems: SelectedSystemItem[];
  requirementNotes: string;
  referenceCaseStudy?: string;
}

export async function createInquiry(input: CreateInquiryInput): Promise<CustomerInquiry> {
  const verifiedItems: SelectedSystemItem[] = [];
  let authoritativeTotal = 0;

  for (const item of input.selectedSystems) {
    const qty = Math.max(1, Math.min(50, Math.floor(Number(item.quantity) || 1)));
    const dbSys = await getSystemById(Number(item.systemId));
    if (dbSys) {
      verifiedItems.push({
        systemId: dbSys.id,
        slug: dbSys.slug,
        name: dbSys.name,
        unitPrice: dbSys.price,
        quantity: qty,
      });
      authoritativeTotal += dbSys.price * qty;
    }
  }

  const amountDueNow =
    input.paymentPlan === 'Custom Engineer Quote' ? 0 : authoritativeTotal;

  const refCode = `MOV-${Date.now().toString(36).toUpperCase().slice(-6)}`;

  const info = await db
    .prepare(
      `
      INSERT INTO inquiries (
        reference_code, customer_id, customer_name, customer_email, customer_phone,
        location, property_type, payment_plan, payment_method, payment_status,
        amount_due_now, selected_systems_json, estimated_total,
        requirement_notes, reference_case_study, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Awaiting Payment', ?, ?, ?, ?, ?, 'Pending')
    `
    )
    .run(
      refCode,
      input.customerId ?? null,
      input.customerName.trim(),
      input.customerEmail.trim().toLowerCase(),
      input.customerPhone.trim(),
      input.location.trim(),
      input.propertyType.trim(),
      input.paymentPlan,
      input.paymentMethod,
      amountDueNow,
      JSON.stringify(verifiedItems),
      authoritativeTotal,
      input.requirementNotes.trim(),
      (input.referenceCaseStudy || '').trim()
    );

  if (input.customerId) {
    await db.prepare(
      "INSERT INTO customer_carts (customer_id, items_json, updated_at) VALUES (?, '[]', datetime('now')) ON CONFLICT(customer_id) DO UPDATE SET items_json = '[]', updated_at = datetime('now')"
    ).run(input.customerId);
  }

  const row = await db
    .prepare('SELECT * FROM inquiries WHERE id = ?')
    .get<InquiryRow>(Number(info.lastInsertRowid));
  if (!row) {
    throw new Error('Failed to load created inquiry.');
  }
  return mapInquiryRow(row);
}

export async function listInquiries(): Promise<CustomerInquiry[]> {
  const rows = await db
    .prepare('SELECT * FROM inquiries ORDER BY datetime(created_at) DESC, id DESC')
    .all<InquiryRow>();
  return rows.map(mapInquiryRow);
}

export async function listCustomerInquiries(customerId: number): Promise<CustomerInquiry[]> {
  const rows = await db
    .prepare(
      'SELECT * FROM inquiries WHERE customer_id = ? ORDER BY datetime(created_at) DESC, id DESC'
    )
    .all<InquiryRow>(customerId);
  return rows.map(mapInquiryRow);
}

export async function claimGuestOrderForCustomer(
  customerId: number,
  customerEmail: string,
  referenceCode: string
): Promise<CustomerInquiry | null> {
  const normalizedCode = referenceCode.trim().toUpperCase();
  const normalizedEmail = customerEmail.trim().toLowerCase();
  const existing = await db
    .prepare('SELECT * FROM inquiries WHERE UPPER(reference_code) = ?')
    .get<InquiryRow>(normalizedCode);

  if (!existing) return null;
  if (existing.customer_id !== null) {
    return existing.customer_id === customerId ? mapInquiryRow(existing) : null;
  }
  if (existing.customer_email.trim().toLowerCase() !== normalizedEmail) {
    return null;
  }

  await db.prepare(
    "UPDATE inquiries SET customer_id = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(customerId, existing.id);

  const updated = await db
    .prepare('SELECT * FROM inquiries WHERE id = ?')
    .get<InquiryRow>(existing.id);
  if (!updated) {
    throw new Error('Failed to load claimed inquiry.');
  }
  return mapInquiryRow(updated);
}

export async function updateInquiryStatus(
  id: number,
  status: InquiryStatus,
  paymentStatus?: PaymentStatus,
  adminNotes?: string
): Promise<CustomerInquiry | null> {
  const existing = await db.prepare('SELECT * FROM inquiries WHERE id = ?').get<InquiryRow>(id);
  if (!existing) {
    return null;
  }

  const nextNotes = adminNotes !== undefined ? adminNotes.trim() : existing.admin_notes;
  const nextPayStatus = paymentStatus ?? (existing.payment_status as PaymentStatus);

  await db.prepare(
    `
    UPDATE inquiries
    SET status = ?,
        payment_status = ?,
        admin_notes = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `
  ).run(status, nextPayStatus, nextNotes, id);

  const updated = await db
    .prepare('SELECT * FROM inquiries WHERE id = ?')
    .get<InquiryRow>(id);
  if (!updated) {
    throw new Error('Failed to load updated inquiry.');
  }
  return mapInquiryRow(updated);
}

export async function getStoredAdminCredential(): Promise<{
  salt: string;
  passwordHash: string;
} | null> {
  const row = await db
    .prepare('SELECT salt, password_hash FROM admin_credentials WHERE id = 1')
    .get<{ salt: string; password_hash: string }>();
  if (!row) return null;
  return { salt: row.salt, passwordHash: row.password_hash };
}

export async function claimAdminCredential(
  salt: string,
  passwordHash: string
): Promise<boolean> {
  const result = await db
    .prepare(
      'INSERT INTO admin_credentials (id, salt, password_hash) VALUES (1, ?, ?) ON CONFLICT(id) DO NOTHING'
    )
    .run(salt, passwordHash);
  return result.changes > 0;
}

function mapCustomerProfile(row: CustomerProfileRow): CustomerProfile {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    location: row.location,
    createdAt: row.created_at,
  };
}

export async function createCustomerAccount(input: {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  salt: string;
  passwordHash: string;
}): Promise<CustomerProfile> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const info = await db
    .prepare(
      `
      INSERT INTO customers (full_name, email, phone, location, salt, password_hash)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(email) DO NOTHING
    `
    )
    .run(
      input.fullName.trim(),
      normalizedEmail,
      input.phone.trim(),
      input.location.trim(),
      input.salt,
      input.passwordHash
    );

  if (info.changes === 0) {
    throw new CustomerAccountExistsError();
  }

  const createdId = Number(info.lastInsertRowid);
  await db.prepare(
    "INSERT OR IGNORE INTO customer_carts (customer_id, items_json) VALUES (?, '[]')"
  ).run(createdId);

  const profile = await getCustomerById(createdId);
  if (!profile) {
    throw new Error('Failed to load created customer account');
  }
  return profile;
}

export class CustomerAccountExistsError extends Error {
  constructor() {
    super('A customer account with this email already exists.');
    this.name = 'CustomerAccountExistsError';
  }
}

export async function getCustomerAuthByEmail(
  email: string
): Promise<{
  profile: CustomerProfile;
  salt: string;
  passwordHash: string;
  sessionVersion: number;
} | null> {
  const row = await db
    .prepare('SELECT * FROM customers WHERE email = ?')
    .get<CustomerRow>(email.trim().toLowerCase());
  if (!row) return null;
  return {
    profile: mapCustomerProfile(row),
    salt: row.salt,
    passwordHash: row.password_hash,
    sessionVersion: row.session_version,
  };
}

export async function getCustomerAuthById(
  id: number
): Promise<{
  profile: CustomerProfile;
  salt: string;
  passwordHash: string;
  sessionVersion: number;
} | null> {
  const row = await db.prepare('SELECT * FROM customers WHERE id = ?').get<CustomerRow>(id);
  if (!row) return null;
  return {
    profile: mapCustomerProfile(row),
    salt: row.salt,
    passwordHash: row.password_hash,
    sessionVersion: row.session_version,
  };
}

export async function getCustomerById(id: number): Promise<CustomerProfile | null> {
  const row = await db.prepare('SELECT * FROM customers WHERE id = ?').get<CustomerRow>(id);
  return row ? mapCustomerProfile(row) : null;
}

export async function listAdminCustomerAccounts(): Promise<AdminCustomerAccount[]> {
  const rows = await db
    .prepare(
      'SELECT id, full_name, email, phone, location, created_at, last_login_at FROM customers ORDER BY created_at DESC, id DESC'
    )
    .all<CustomerProfileRow & { last_login_at: string | null }>();
  return rows.map((row) => ({
    ...mapCustomerProfile(row),
    lastLoginAt: row.last_login_at,
  }));
}

export async function recordCustomerLogin(id: number): Promise<void> {
  await db
    .prepare("UPDATE customers SET last_login_at = datetime('now') WHERE id = ?")
    .run(id);
}

export async function resetCustomerPassword(
  id: number,
  salt: string,
  passwordHash: string
): Promise<boolean> {
  const result = await db
    .prepare(
      "UPDATE customers SET salt = ?, password_hash = ?, session_version = session_version + 1, updated_at = datetime('now') WHERE id = ?"
    )
    .run(salt, passwordHash, id);
  return result.changes > 0;
}

export async function updateCustomerProfile(
  id: number,
  input: { fullName: string; phone: string; location: string }
): Promise<CustomerProfile | null> {
  const existing = await getCustomerById(id);
  if (!existing) return null;
  await db.prepare(
    `
    UPDATE customers
    SET full_name = ?,
        phone = ?,
        location = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `
  ).run(input.fullName.trim(), input.phone.trim(), input.location.trim(), id);
  return getCustomerById(id);
}

export async function getCustomerCart(customerId: number): Promise<SelectedSystemItem[]> {
  const row = await db
    .prepare('SELECT items_json FROM customer_carts WHERE customer_id = ?')
    .get<{ items_json: string }>(customerId);
  if (!row) return [];
  const rawItems = safeJsonParse<SelectedSystemItem[]>(row.items_json, []);
  const refreshed: SelectedSystemItem[] = [];
  for (const item of rawItems) {
    const dbSys = await getSystemById(Number(item.systemId));
    if (dbSys && dbSys.active) {
      refreshed.push({
        systemId: dbSys.id,
        slug: dbSys.slug,
        name: dbSys.name,
        unitPrice: dbSys.price,
        quantity: Math.max(1, Math.min(50, Math.floor(Number(item.quantity) || 1))),
      });
    }
  }
  return refreshed;
}

export async function saveCustomerCart(
  customerId: number,
  items: SelectedSystemItem[]
): Promise<SelectedSystemItem[]> {
  const sanitized: SelectedSystemItem[] = [];
  for (const item of items) {
    const qty = Math.max(1, Math.min(50, Math.floor(Number(item.quantity) || 1)));
    const dbSys = await getSystemById(Number(item.systemId));
    if (dbSys && dbSys.active) {
      sanitized.push({
        systemId: dbSys.id,
        slug: dbSys.slug,
        name: dbSys.name,
        unitPrice: dbSys.price,
        quantity: qty,
      });
    }
  }

  await db.prepare(
    `
    INSERT INTO customer_carts (customer_id, items_json, updated_at)
    VALUES (?, ?, datetime('now'))
    ON CONFLICT(customer_id) DO UPDATE
    SET items_json = excluded.items_json,
        updated_at = datetime('now')
  `
  ).run(customerId, JSON.stringify(sanitized));

  return sanitized;
}
