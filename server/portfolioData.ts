import type { PortfolioCaseStudy } from '../src/types.ts';

export const PORTFOLIO_CASE_STUDIES: PortfolioCaseStudy[] = [
  {
    id: 'dual-inverter-commercial-10kva',
    title: 'Dual-Inverter Parallel Commercial & Villa Power Array',
    clientType: 'Multi-Unit Residence & Commercial Facility',
    locationLabel: 'Delivered by Movet Technologies Limited',
    capacitySummary: '10kVA Parallel Output · Twin MPPT · 20kWh Storage',
    problemSolved:
      'Eliminated daily grid blackouts and heavy diesel generator fuel costs for a multi-unit facility running simultaneous air conditioning, water pumping, and commercial cold-storage loads.',
    outcomeSummary:
      'Silent automatic power changeover with balanced dual-inverter load sharing and verified mobile telemetry.',
    keyFeatures: [
      'Dual parallel Felicity Solar hybrid inverters mounted on dedicated backboards',
      'Twin independent MPPT solar charge controllers for maximum solar yield',
      'Isolated AC/DC distribution boards with surge arresters and rotary changeover',
      'Floor-mounted industrial lithium battery cabinet with live app verification',
    ],
    assetPath: '/assets/aistudio/Screenshot_20251208-212848_WhatsApp_c264bb22.PDF',
    assetType: 'pdf',
    recommendedSystemSlug: 'commercial-dual-10kva',
  },
  {
    id: 'compact-residential-5kva',
    title: 'Compact All-in-One Residential Solar & LiFePO4 Backup',
    clientType: 'Modern Urban Family Home',
    locationLabel: 'Delivered by Movet Technologies Limited',
    capacitySummary: '5kVA Hybrid Output · 10kWh LiFePO4 Storage',
    problemSolved:
      'Replaced a noisy fuel generator in a compact home utility corner with a clean, fume-free hybrid solar solution delivering uninterrupted 24/7 power for refrigeration, lighting, Wi-Fi, and workstations.',
    outcomeSummary:
      'Zero generator noise, clearly labeled NG/SOLAR switchgear, and enclosed architectural trunking.',
    keyFeatures: [
      'Wall-mounted Felicity Solar hybrid inverter with integrated circular telemetry display',
      'Floor-standing Felicity Solar LiFePO4 battery module for compact footprint',
      'Labeled NG/SOLAR AC protection box and rotary changeover switch',
      'Clean enclosed surface PVC trunking concealing all power and solar runs',
    ],
    assetPath: '/assets/aistudio/Screenshot_20260405-183401_WhatsAppBusiness_e16eff29.PDF',
    assetType: 'pdf',
    recommendedSystemSlug: 'residential-compact-5kva',
  },
  {
    id: 'split-array-twin-mppt-8kva',
    title: 'Twin-MPPT Split-Array Hybrid Solar & DC Protection System',
    clientType: 'Executive Residence & Studio Office',
    locationLabel: 'Delivered by Movet Technologies Limited',
    capacitySummary: '8kVA Hybrid Output · Dual MPPT · 15kWh Storage',
    problemSolved:
      'Solved partial roof shading and split east-west solar panel orientation while safeguarding sensitive studio and office equipment with dedicated positive and negative DC isolation blocks.',
    outcomeSummary:
      'Higher daily solar capture across split roof pitches with cleanly segregated high-current DC safety blocks.',
    keyFeatures: [
      'Central hybrid inverter flanked by dual external MPPT solar charge controllers',
      'Dedicated negative (-) and positive (+) high-current DC isolation enclosures',
      'Segregated AC and DC circuit protection distribution panels',
      'Floor-mounted lithium storage bank wired through precision PVC trunking',
    ],
    assetPath: '/assets/aistudio/Screenshot_20261205-122611_WhatsAppBusiness_02cd7709.jpg',
    assetType: 'image',
    recommendedSystemSlug: 'executive-split-8kva',
  },
  {
    id: 'commercial-ip-cctv-surveillance',
    title: '16-Channel PoE IP CCTV Surveillance & NVR Control Hub',
    clientType: 'Commercial Office & Perimeter Security',
    locationLabel: 'Delivered by Movet Technologies Limited',
    capacitySummary: '16-Channel 4K NVR · Managed PoE · 24/7 Backup',
    problemSolved:
      'Provided continuous perimeter and indoor visibility across multiple corridors and entry gates with remote phone viewing, structured Cat6 trunking, and dedicated power backup.',
    outcomeSummary:
      'Zero blind spots, clean wall-mounted PoE rack distribution, and uninterrupted recording during grid outages.',
    keyFeatures: [
      'Wall-mounted 16-channel NVR and managed Gigabit PoE switch',
      'Outdoor weatherproof IP bullet and indoor dome surveillance cameras',
      'Clean PVC trunking concealing Cat6 network and dedicated PDU power runs',
      'Live multi-camera wall monitor plus encrypted iOS/Android remote access',
    ],
    assetPath: '/src/assets/images/cctv_commercial_nvr_rack_1796509864510.jpg',
    assetType: 'image',
    recommendedSystemSlug: 'cctv-8cam-solar-pro',
  },
  {
    id: 'office-cctv-monitoring-center',
    title: 'Corporate Multi-Zone HD CCTV Monitoring & Locked Rack',
    clientType: 'Logistics & Corporate Headquarters',
    locationLabel: 'Delivered by Movet Technologies Limited',
    capacitySummary: '12x Color IP Cameras · Wall Display · Locked Rack',
    problemSolved:
      'Consolidated reception, parking lot, and warehouse entry monitoring onto a single crisp wide-screen command display with tamper-resistant rack security.',
    outcomeSummary:
      'Instant visual verification for security personnel and 30-day continuous footage retention.',
    keyFeatures: [
      'Flush wall-mounted wide HD multi-camera live grid display',
      'Locked glass-door NVR network cabinet with vertical trunking',
      'Full night-vision perimeter bullet and indoor corridor dome mix',
      'UPS-protected PoE power so recording survives sudden power cuts',
    ],
    assetPath: '/src/assets/images/cctv_monitoring_workstation_1796510645495.jpg',
    assetType: 'image',
    recommendedSystemSlug: 'cctv-6cam-colorvu-ups',
  },
  {
    id: 'estate-rooftop-solar-array',
    title: '6.6kWp Flush-Rail Monocrystalline Rooftop Array & LiFePO4 Plant',
    clientType: 'Duplex Residence & Home Office',
    locationLabel: 'Delivered by Movet Technologies Limited',
    capacitySummary: '12x 550W Panels · Aluminum Rail Mount · 10kWh',
    problemSolved:
      'Delivered high daytime solar harvest on an architectural pitched roof with weatherproof MC4 routing and zero roof leaks.',
    outcomeSummary:
      'Consistent daytime AC load support plus full lithium battery recharge before dusk every day.',
    keyFeatures: [
      'Anodized aluminum mounting rails anchored cleanly to roof rafters',
      'UV-rated DC solar cabling clipped inside weatherproof roof conduits',
      'DC surge protection & rotary isolator beside the hybrid inverter',
      'Full commissioning and daytime harvest verification',
    ],
    assetPath: '/src/assets/images/solar_rooftop_panel_array_1796510643109.jpg',
    assetType: 'image',
    recommendedSystemSlug: 'solar-panel-array-6kwp',
  },
];
