/* ==========================================================================
   M-PESA Income Protection — Portal mock data layer
   Deterministic, internally consistent dataset for the Partner & Insurer
   Management Portal (PRD Platform 1). The same entities power the mobile
   prototype (policy IP-2026-8410, claim IP-CLM-408219, 150 ETB Essential).
   Swap this file for API calls without touching the views.
   ========================================================================== */
(function () {
  'use strict';

  const TODAY = '2026-12-04';

  /* ---- Partners / associations ---------------------------------------- */
  const partners = [
    {
      id: 'PT-1042', name: 'Addis Ride-Hailing Drivers Association', short: 'Addis Ride-Hailing',
      type: 'Association', sector: 'Transportation', region: 'Addis Ababa',
      status: 'Active', health: 'good', members: 1240, invited: 612, enrolled: 604, activePolicies: 548,
      premiumMtd: 82200, conversion: 49, growth: 6.4,
      agreementStart: '2026-03-01', agreementEnd: '2027-02-28', renewalDue: '2027-02-28',
      channels: ['App', 'USSD', 'Assisted'], commission: '12% of first premium',
      contact: { name: 'Selamawit Girma', role: 'Partnership Lead', phone: '+251 911 204 552', email: 'partnerships@addisrides.et' },
      owner: 'M-PESA Partnerships · Dawit M.', onboarded: '2026-03-04', docs: 'Signed · 2 attachments',
      notes: 'Route-based groups (Bole, Kirkos, Yeka). Bulk invitation runs every Monday.'
    },
    {
      id: 'PT-1043', name: 'Merkato Traders & Vendors Union', short: 'Merkato Traders',
      type: 'Association', sector: 'Trade and small business', region: 'Addis Ababa',
      status: 'Active', health: 'good', members: 2180, invited: 940, enrolled: 812, activePolicies: 701,
      premiumMtd: 105300, conversion: 37, growth: 4.1,
      agreementStart: '2026-04-15', agreementEnd: '2027-04-14', renewalDue: '2027-04-14',
      channels: ['App', 'USSD', 'Assisted'], commission: '10% of first premium',
      contact: { name: 'Ato Getachew Alemu', role: 'Secretary General', phone: '+251 922 781 040', email: 'office@merkatotraders.et' },
      owner: 'M-PESA Partnerships · Hanna T.', onboarded: '2026-04-18', docs: 'Signed · 1 attachment',
      notes: 'Strong uptake from textile vendors. Assisted registration used by 38% of members.'
    },
    {
      id: 'PT-1044', name: 'Rift Valley Farmers Cooperative', short: 'Rift Valley Farmers',
      type: 'Cooperative', sector: 'Agriculture', region: 'Oromia · Adama',
      status: 'Active', health: 'watch', members: 860, invited: 410, enrolled: 288, activePolicies: 236,
      premiumMtd: 31800, conversion: 28, growth: 2.2,
      agreementStart: '2026-05-02', agreementEnd: '2027-05-01', renewalDue: '2027-05-01',
      channels: ['USSD', 'Assisted'], commission: '8% of first premium',
      contact: { name: 'W/ro Birtukan Tesfaye', role: 'Cooperative Chair', phone: '+251 913 556 218', email: 'riftvalley.coop@etmail.et' },
      owner: 'M-PESA Partnerships · Yonas A.', onboarded: '2026-05-09', docs: 'Signed · 3 attachments',
      notes: 'Seasonal income; renewal reminder campaign scheduled before harvest.'
    },
    {
      id: 'PT-1045', name: 'EthioBuild Contractors Association', short: 'EthioBuild',
      type: 'Company', sector: 'Manual work and labor', region: 'Addis Ababa',
      status: 'Active', health: 'good', members: 1470, invited: 380, enrolled: 341, activePolicies: 302,
      premiumMtd: 42600, conversion: 23, growth: 5.8,
      agreementStart: '2026-06-10', agreementEnd: '2027-06-09', renewalDue: '2027-06-09',
      channels: ['App', 'Assisted'], commission: '9% of first premium',
      contact: { name: 'Ato Mulugeta Desta', role: 'HR Director', phone: '+251 911 887 663', email: 'hr@ethiobuild.et' },
      owner: 'M-PESA Partnerships · Dawit M.', onboarded: '2026-06-15', docs: 'Signed · 1 attachment',
      notes: 'Site-based groups; payroll deduction not yet supported.'
    },
    {
      id: 'PT-1046', name: 'Gullele Artisans & Technicians Guild', short: 'Gullele Artisans',
      type: 'Association', sector: 'Skilled work', region: 'Addis Ababa',
      status: 'Onboarding', health: 'watch', members: 430, invited: 0, enrolled: 0, activePolicies: 0,
      premiumMtd: 0, conversion: 0, growth: 0,
      agreementStart: '2027-01-01', agreementEnd: '2028-01-01', renewalDue: '2027-01-01',
      channels: ['App'], commission: 'Pending commercial approval',
      contact: { name: 'Ato Kibrom Gebre', role: 'Guild Coordinator', phone: '+251 918 442 907', email: 'info@gulleleguild.et' },
      owner: 'M-PESA Partnerships · Hanna T.', onboarded: '—', docs: 'Awaiting signature',
      notes: 'Agreement drafted. KYC of the entity complete; pending insurer approval.'
    },
    {
      id: 'PT-1047', name: 'Sheger Security & Cleaning Workers Association', short: 'Sheger Workers',
      type: 'Association', sector: 'Community and personal services', region: 'Addis Ababa',
      status: 'Active', health: 'good', members: 1960, invited: 720, enrolled: 611, activePolicies: 529,
      premiumMtd: 79350, conversion: 31, growth: 3.6,
      agreementStart: '2026-02-20', agreementEnd: '2027-02-19', renewalDue: '2027-02-19',
      channels: ['App', 'USSD'], commission: '11% of first premium',
      contact: { name: 'W/ro Tigist Assefa', role: 'General Secretary', phone: '+251 924 119 335', email: 'sheger.workers@etmail.et' },
      owner: 'M-PESA Partnerships · Yonas A.', onboarded: '2026-02-24', docs: 'Signed · 2 attachments',
      notes: 'Highest USSD share (46%). Assisted servicing via partner desk.'
    },
    {
      id: 'PT-1048', name: 'Bole Employers Welfare Association', short: 'Bole Employers',
      type: 'Company', sector: 'Salaried employment', region: 'Addis Ababa',
      status: 'Active', health: 'good', members: 720, invited: 210, enrolled: 196, activePolicies: 181,
      premiumMtd: 40700, conversion: 27, growth: 7.2,
      agreementStart: '2026-08-01', agreementEnd: '2027-07-31', renewalDue: '2027-07-31',
      channels: ['App'], commission: '7% of first premium',
      contact: { name: 'Ato Samson Haile', role: 'Welfare Officer', phone: '+251 911 660 284', email: 'welfare@boleemployers.et' },
      owner: 'M-PESA Partnerships · Dawit M.', onboarded: '2026-08-05', docs: 'Signed · 1 attachment',
      notes: 'Corporate onboarding. Interested in family package upgrade path.'
    },
    {
      id: 'PT-1049', name: 'Hawassa Lake Transport Owners', short: 'Hawassa Transport',
      type: 'Association', sector: 'Transportation', region: 'Sidama · Hawassa',
      status: 'Suspended', health: 'risk', members: 340, invited: 120, enrolled: 94, activePolicies: 41,
      premiumMtd: 6120, conversion: 28, growth: -2.8,
      agreementStart: '2025-10-01', agreementEnd: '2026-09-30', renewalDue: '2026-09-30',
      channels: ['USSD', 'Assisted'], commission: '8% of first premium',
      contact: { name: 'Ato Bantayehu Wolde', role: 'Chair', phone: '+251 916 334 780', email: 'hawassa.transport@etmail.et' },
      owner: 'M-PESA Partnerships · Yonas A.', onboarded: '2025-10-06', docs: 'Expired · renewal requested',
      notes: 'Agreement expired 30 Sep 2026. Acquisition paused; servicing continues.'
    }
  ];

  /* ---- Customer groups (occupation + route/location) ------------------- */
  const groups = [
    { id: 'GRP-201', partnerId: 'PT-1042', name: 'Bajaj Drivers · Bole', occupation: 'Transport and delivery', route: 'Bole · Airport corridor', members: 310, enrolled: 268, avgPremium: 150 },
    { id: 'GRP-202', partnerId: 'PT-1042', name: 'Ride-hailing · Kirkos', occupation: 'Transport and delivery', route: 'Kirkos · Meskel', members: 420, enrolled: 336, avgPremium: 150 },
    { id: 'GRP-203', partnerId: 'PT-1042', name: 'Delivery Riders · Yeka', occupation: 'Transport and delivery', route: 'Yeka · Megenagna', members: 190, enrolled: 142, avgPremium: 150 },
    { id: 'GRP-204', partnerId: 'PT-1043', name: 'Merkato Textile Vendors', occupation: 'Trade and small business', route: 'Merkato · Arada', members: 860, enrolled: 512, avgPremium: 150 },
    { id: 'GRP-205', partnerId: 'PT-1043', name: 'Merkato Food & Spice Vendors', occupation: 'Trade and small business', route: 'Merkato · Addis Ketema', members: 740, enrolled: 300, avgPremium: 150 },
    { id: 'GRP-206', partnerId: 'PT-1044', name: 'Adama Smallholder Farmers', occupation: 'Agriculture', route: 'Adama · rural kebeles', members: 520, enrolled: 188, avgPremium: 150 },
    { id: 'GRP-207', partnerId: 'PT-1044', name: 'Bishoftu Poultry Farmers', occupation: 'Agriculture', route: 'Bishoftu', members: 340, enrolled: 100, avgPremium: 150 },
    { id: 'GRP-208', partnerId: 'PT-1045', name: 'Construction Labor · Gerji', occupation: 'Manual work and labor', route: 'Gerji · site cluster 3', members: 640, enrolled: 178, avgPremium: 150 },
    { id: 'GRP-209', partnerId: 'PT-1045', name: 'Factory Floor Workers · Akaki', occupation: 'Manual work and labor', route: 'Akaki Kality', members: 830, enrolled: 163, avgPremium: 150 },
    { id: 'GRP-210', partnerId: 'PT-1047', name: 'Security Guards · Bole', occupation: 'Community and personal services', route: 'Bole · guards', members: 1080, enrolled: 402, avgPremium: 150 },
    { id: 'GRP-211', partnerId: 'PT-1047', name: 'Cleaners · Nifas Silk', occupation: 'Community and personal services', route: 'Nifas Silk', members: 880, enrolled: 209, avgPremium: 150 },
    { id: 'GRP-212', partnerId: 'PT-1048', name: 'Bole Corporate Staff', occupation: 'Salaried employment', route: 'Bole · HQ offices', members: 720, enrolled: 196, avgPremium: 300 },
    { id: 'GRP-213', partnerId: 'PT-1049', name: 'Hawassa Bus Operators', occupation: 'Transport and delivery', route: 'Hawassa · lake routes', members: 340, enrolled: 94, avgPremium: 150 },
    { id: 'GRP-214', partnerId: null, name: 'Individual self-registration', occupation: 'Mixed', route: 'App + USSD', members: 96, enrolled: 61, avgPremium: 150 }
  ];

  /* ---- Products & packages -------------------------------------------- */
  const packages = [
    {
      id: 'PKG-ESS', name: 'Essential', tagline: 'Everyday income protection', version: 'v1.2',
      status: 'Live', premium: 150, frequency: 'Monthly', sumAssured: 50000,
      waitingPeriod: 14, coverTerm: '12 months', renewal: 'Automatic · monthly contributions',
      gracePeriod: 14, commission: '12%', effectiveFrom: '2026-03-01', liveSince: '2026-03-04',
      enrolled: 1842, binding: true,
      benefits: [
        { label: 'Weekly income benefit', value: '40% of daily earnings · up to 30 days' },
        { label: 'Hospital daily allowance', value: '500 ETB / day · max 30 days' },
        { label: 'Accidental death & disability', value: '50,000 ETB' },
        { label: 'Tele-consultation', value: '2 sessions / year' }
      ],
      exclusions: ['Pre-existing conditions in first 6 months', 'Self-inflicted injury', 'War and civil unrest', 'Claims without medical evidence'],
      claimDocs: ['Fayda ID copy', 'Medical report or discharge summary', 'Income / employment evidence', 'Bank or wallet statement (if payout)'],
      eligibility: 'Age 18–65 · valid Fayda ID · active M-PESA wallet · occupation on approved list'
    },
    {
      id: 'PKG-PLS', name: 'Plus', tagline: 'Higher cover, faster payout', version: 'v1.0',
      status: 'Live', premium: 300, frequency: 'Monthly', sumAssured: 120000,
      waitingPeriod: 7, coverTerm: '12 months', renewal: 'Automatic · monthly contributions',
      gracePeriod: 21, commission: '10%', effectiveFrom: '2026-05-01', liveSince: '2026-05-06',
      enrolled: 612, binding: true,
      benefits: [
        { label: 'Weekly income benefit', value: '60% of daily earnings · up to 45 days' },
        { label: 'Hospital daily allowance', value: '900 ETB / day · max 45 days' },
        { label: 'Accidental death & disability', value: '120,000 ETB' },
        { label: 'Tele-consultation', value: '6 sessions / year' },
        { label: 'Rehabilitation support', value: '10,000 ETB once' }
      ],
      exclusions: ['Pre-existing conditions in first 6 months', 'Self-inflicted injury', 'War and civil unrest', 'Cosmetic procedures'],
      claimDocs: ['Fayda ID copy', 'Medical report or discharge summary', 'Income / employment evidence', 'Police report (accidents)'],
      eligibility: 'Age 18–65 · valid Fayda ID · active M-PESA wallet · 2 months of M-PESA activity'
    },
    {
      id: 'PKG-FAM', name: 'Family', tagline: 'Protection for the household', version: 'v0.9',
      status: 'Pilot', premium: 450, frequency: 'Monthly', sumAssured: 200000,
      waitingPeriod: 14, coverTerm: '12 months', renewal: 'Automatic · monthly contributions',
      gracePeriod: 14, commission: '8%', effectiveFrom: '2026-09-01', liveSince: '2026-09-08',
      enrolled: 88, binding: true,
      benefits: [
        { label: 'Weekly income benefit', value: '50% of daily earnings · up to 30 days' },
        { label: 'Covered lives', value: 'Member + spouse + up to 3 children' },
        { label: 'Accidental death & disability', value: '200,000 ETB' },
        { label: 'Maternal support', value: '5,000 ETB once' }
      ],
      exclusions: ['Pre-existing conditions in first 6 months', 'Self-inflicted injury', 'War and civil unrest'],
      claimDocs: ['Fayda ID (member and dependant)', 'Medical report', 'Proof of relationship for dependants'],
      eligibility: 'Age 18–65 · married or single parent · valid Fayda ID'
    },
    {
      id: 'PKG-AGR', name: 'Agri Seasonal', tagline: 'Quarterly cover for harvest cycles', version: 'v0.3',
      status: 'Draft', premium: 240, frequency: 'Quarterly', sumAssured: 60000,
      waitingPeriod: 21, coverTerm: '6 months', renewal: 'Quarterly, seasonal window',
      gracePeriod: 10, commission: '8%', effectiveFrom: '—', liveSince: '—',
      enrolled: 0, binding: false,
      benefits: [
        { label: 'Weekly income benefit', value: '35% of seasonal earnings · up to 21 days' },
        { label: 'Accidental death & disability', value: '60,000 ETB' }
      ],
      exclusions: ['Crop failure (not covered — income only)', 'Pre-existing conditions', 'War and civil unrest'],
      claimDocs: ['Fayda ID copy', 'Medical report', 'Cooperative membership letter'],
      eligibility: 'Age 18–65 · active cooperative membership · seasonal income'
    }
  ];

  /* ---- Members --------------------------------------------------------- */
  // Compact tuples keep the mock set readable; expanded below.
  const M = (id, name, phone, groupId, packageId, status, joined, extra) => Object.assign({
    id, name, phone, groupId, packageId, status, joined
  }, extra || {});

  const members = [
    M('MB-100238', 'Selam Bekele', '0712345678', 'GRP-202', 'PKG-ESS', 'Active', '2026-03-12', {
      kyc: 'Verified', policyId: 'IP-2026-8410', consentAt: '2026-03-12 09:41', occupation: 'Ride-hailing driver',
      nextDue: '2026-12-15', autoPay: true, premium: 150, sumAssured: 50000, claims: 1, rewards: 3,
      consentBy: 'App · OTP verified', lastPayment: '2026-11-15', paymentStatus: 'Paid', npss: 1
    }),
    M('MB-100239', 'Abebe Tesfaye', '0911556021', 'GRP-201', 'PKG-ESS', 'Active', '2026-03-14', {
      kyc: 'Verified', policyId: 'IP-2026-8411', consentAt: '2026-03-14 14:02', occupation: 'Bajaj driver',
      nextDue: '2026-12-18', autoPay: true, premium: 150, sumAssured: 50000, claims: 0, rewards: 2,
      consentBy: 'USSD · PIN verified', lastPayment: '2026-11-18', paymentStatus: 'Paid'
    }),
    M('MB-100240', 'Hana Girma', '0922457810', 'GRP-204', 'PKG-PLS', 'Active', '2026-04-20', {
      kyc: 'Verified', policyId: 'IP-2026-8422', consentAt: '2026-04-20 11:16', occupation: 'Textile vendor',
      nextDue: '2026-12-20', autoPay: true, premium: 300, sumAssured: 120000, claims: 0, rewards: 4,
      consentBy: 'App · OTP verified', lastPayment: '2026-11-20', paymentStatus: 'Paid'
    }),
    M('MB-100241', 'Dawit Mekonnen', '0913784420', 'GRP-209', 'PKG-ESS', 'Grace', '2026-05-06', {
      kyc: 'Verified', policyId: 'IP-2026-8433', consentAt: '2026-05-06 16:35', occupation: 'Factory worker',
      nextDue: '2026-11-28', autoPay: false, premium: 150, sumAssured: 50000, claims: 1, rewards: 1,
      consentBy: 'Assisted · partner desk', lastPayment: '2026-10-28', paymentStatus: 'Failed',
      graceEnds: '2026-12-12', note: 'Wallet balance insufficient on 28 Nov. Grace period active.'
    }),
    M('MB-100242', 'Fatuma Ahmed', '0911667732', 'GRP-205', 'PKG-ESS', 'Active', '2026-04-28', {
      kyc: 'Verified', policyId: 'IP-2026-8415', consentAt: '2026-04-28 10:08', occupation: 'Food vendor',
      nextDue: '2026-12-28', autoPay: true, premium: 150, sumAssured: 50000, claims: 0, rewards: 2,
      consentBy: 'App · OTP verified', lastPayment: '2026-11-28', paymentStatus: 'Paid'
    }),
    M('MB-100243', 'Yonas Alemu', '0944122066', 'GRP-208', 'PKG-ESS', 'Active', '2026-06-18', {
      kyc: 'Verified', policyId: 'IP-2026-8441', consentAt: '2026-06-18 08:55', occupation: 'Construction laborer',
      nextDue: '2026-12-18', autoPay: false, premium: 150, sumAssured: 50000, claims: 1, rewards: 1,
      consentBy: 'Assisted · partner desk', lastPayment: '2026-11-18', paymentStatus: 'Paid'
    }),
    M('MB-100244', 'Tigist Assefa', '0924119335', 'GRP-210', 'PKG-ESS', 'Active', '2026-02-26', {
      kyc: 'Verified', policyId: 'IP-2026-8402', consentAt: '2026-02-26 13:21', occupation: 'Security guard',
      nextDue: '2026-12-26', autoPay: true, premium: 150, sumAssured: 50000, claims: 0, rewards: 5,
      consentBy: 'USSD · PIN verified', lastPayment: '2026-11-26', paymentStatus: 'Paid'
    }),
    M('MB-100245', 'Mulugeta Desta', '0911887663', 'GRP-208', 'PKG-PLS', 'Active', '2026-06-22', {
      kyc: 'Verified', policyId: 'IP-2026-8447', consentAt: '2026-06-22 15:44', occupation: 'Site supervisor',
      nextDue: '2026-12-22', autoPay: true, premium: 300, sumAssured: 120000, claims: 0, rewards: 2,
      consentBy: 'App · OTP verified', lastPayment: '2026-11-22', paymentStatus: 'Paid'
    }),
    M('MB-100246', 'Bethlehem Haile', '0913445120', 'GRP-212', 'PKG-PLS', 'Active', '2026-08-12', {
      kyc: 'Verified', policyId: 'IP-2026-8460', consentAt: '2026-08-12 09:30', occupation: 'Office administrator',
      nextDue: '2026-12-12', autoPay: true, premium: 300, sumAssured: 120000, claims: 0, rewards: 1,
      consentBy: 'App · OTP verified', lastPayment: '2026-11-12', paymentStatus: 'Paid'
    }),
    M('MB-100247', 'Kibrom Gebre', '0918442907', 'GRP-213', 'PKG-ESS', 'Lapsed', '2026-01-19', {
      kyc: 'Verified', policyId: 'IP-2026-8370', consentAt: '2026-01-19 12:11', occupation: 'Bus operator',
      nextDue: '2026-09-19', autoPay: false, premium: 150, sumAssured: 50000, claims: 0, rewards: 0,
      consentBy: 'Assisted · partner desk', lastPayment: '2026-08-19', paymentStatus: 'Failed',
      note: 'Lapsed 04 Oct 2026 after 3 missed contributions.'
    }),
    M('MB-100248', 'Samson Haile', '0911660284', 'GRP-212', 'PKG-FAM', 'Active', '2026-09-09', {
      kyc: 'Verified', policyId: 'IP-2026-8472', consentAt: '2026-09-09 16:02', occupation: 'Logistics officer',
      nextDue: '2026-12-09', autoPay: true, premium: 450, sumAssured: 200000, claims: 0, rewards: 1,
      consentBy: 'App · OTP verified', lastPayment: '2026-11-09', paymentStatus: 'Paid'
    }),
    M('MB-100249', 'Birtukan Tesfaye', '0913556218', 'GRP-206', 'PKG-ESS', 'Active', '2026-05-12', {
      kyc: 'Verified', policyId: 'IP-2026-8429', consentAt: '2026-05-12 10:40', occupation: 'Smallholder farmer',
      nextDue: '2026-12-12', autoPay: false, premium: 150, sumAssured: 50000, claims: 1, rewards: 2,
      consentBy: 'USSD · PIN verified', lastPayment: '2026-11-12', paymentStatus: 'Paid'
    }),
    M('MB-100250', 'Getachew Alemu', '0922781040', 'GRP-204', 'PKG-ESS', 'Active', '2026-04-19', {
      kyc: 'Verified', policyId: 'IP-2026-8420', consentAt: '2026-04-19 09:05', occupation: 'Textile vendor',
      nextDue: '2026-12-19', autoPay: true, premium: 150, sumAssured: 50000, claims: 0, rewards: 3,
      consentBy: 'App · OTP verified', lastPayment: '2026-11-19', paymentStatus: 'Paid'
    }),
    M('MB-100251', 'Meseret Kebede', '0921665544', 'GRP-211', 'PKG-ESS', 'Active', '2026-03-30', {
      kyc: 'Verified', policyId: 'IP-2026-8413', consentAt: '2026-03-30 11:52', occupation: 'Cleaner',
      nextDue: '2026-12-30', autoPay: true, premium: 150, sumAssured: 50000, claims: 0, rewards: 2,
      consentBy: 'USSD · PIN verified', lastPayment: '2026-11-30', paymentStatus: 'Paid'
    }),
    M('MB-100252', 'Tewodros Assefa', '0911774066', 'GRP-203', 'PKG-ESS', 'Application pending', '2026-12-02', {
      kyc: 'Verified', policyId: 'IP-2026-8490', consentAt: '2026-12-02 18:14', occupation: 'Delivery rider',
      nextDue: '—', autoPay: true, premium: 150, sumAssured: 50000, claims: 0, rewards: 0,
      consentBy: 'App · OTP verified', lastPayment: '—', paymentStatus: '—',
      enrollment: 'EN-3081', note: 'Awaiting insurer eligibility decision.'
    }),
    M('MB-100253', 'Rahel Solomon', '0912990117', 'GRP-214', 'PKG-ESS', 'Application pending', '2026-12-03', {
      kyc: 'Referral', policyId: 'IP-2026-8491', consentAt: '2026-12-03 08:27', occupation: 'Hair stylist',
      nextDue: '—', autoPay: true, premium: 150, sumAssured: 50000, claims: 0, rewards: 0,
      consentBy: 'App · OTP verified', lastPayment: '—', paymentStatus: '—',
      enrollment: 'EN-3082', note: 'Fayda verification returned referral; document requested.'
    }),
    M('MB-100254', 'Yared Teklu', '0913112244', 'GRP-214', 'PKG-ESS', 'Invited', '—', {
      kyc: 'Not started', policyId: null, consentAt: null, occupation: 'Street vendor',
      nextDue: '—', autoPay: false, premium: 150, sumAssured: 50000, claims: 0, rewards: 0,
      consentBy: '—', lastPayment: '—', paymentStatus: '—', inviteCode: 'IP-INV-7741',
      inviteSent: '2026-12-01', note: 'Invited via association reference; no response yet.'
    }),
    M('MB-100255', 'Mahlet Girma', '0920445566', 'GRP-202', 'PKG-PLS', 'Active', '2026-07-04', {
      kyc: 'Verified', policyId: 'IP-2026-8452', consentAt: '2026-07-04 14:19', occupation: 'Ride-hailing driver',
      nextDue: '2026-12-04', autoPay: false, premium: 300, sumAssured: 120000, claims: 1, rewards: 2,
      consentBy: 'App · OTP verified', lastPayment: '2026-11-04', paymentStatus: 'Paid'
    }),
    M('MB-100256', 'Endale Gemechu', '0911335577', 'GRP-207', 'PKG-ESS', 'Active', '2026-05-21', {
      kyc: 'Verified', policyId: 'IP-2026-8437', consentAt: '2026-05-21 12:44', occupation: 'Poultry farmer',
      nextDue: '2026-12-21', autoPay: true, premium: 150, sumAssured: 50000, claims: 0, rewards: 1,
      consentBy: 'USSD · PIN verified', lastPayment: '2026-11-21', paymentStatus: 'Paid'
    }),
    M('MB-100257', 'Aster Mulugeta', '0918776655', 'GRP-210', 'PKG-ESS', 'Active', '2026-03-08', {
      kyc: 'Verified', policyId: 'IP-2026-8406', consentAt: '2026-03-08 07:58', occupation: 'Security guard',
      nextDue: '2026-12-08', autoPay: true, premium: 150, sumAssured: 50000, claims: 0, rewards: 4,
      consentBy: 'USSD · PIN verified', lastPayment: '2026-11-08', paymentStatus: 'Paid'
    }),
    M('MB-100258', 'Nahom Tadesse', '0911663322', 'GRP-209', 'PKG-ESS', 'Application pending', '2026-12-01', {
      kyc: 'Failed', policyId: null, consentAt: '2026-12-01 15:36', occupation: 'Factory worker',
      nextDue: '—', autoPay: false, premium: 150, sumAssured: 50000, claims: 0, rewards: 0,
      consentBy: 'Assisted · partner desk', lastPayment: '—', paymentStatus: '—',
      enrollment: 'EN-3078', note: 'Fayda ID mismatch with insurer eligibility rules.'
    }),
    M('MB-100259', 'Liya Bekele', '0922443388', 'GRP-212', 'PKG-FAM', 'Active', '2026-10-14', {
      kyc: 'Verified', policyId: 'IP-2026-8481', consentAt: '2026-10-14 11:03', occupation: 'Accountant',
      nextDue: '2026-12-14', autoPay: true, premium: 450, sumAssured: 200000, claims: 0, rewards: 1,
      consentBy: 'App · OTP verified', lastPayment: '2026-11-14', paymentStatus: 'Paid'
    }),
    M('MB-100260', 'Abdi Hassan', '0913998877', 'GRP-201', 'PKG-ESS', 'Active', '2026-06-02', {
      kyc: 'Verified', policyId: 'IP-2026-8444', consentAt: '2026-06-02 09:12', occupation: 'Bajaj driver',
      nextDue: '2026-12-02', autoPay: true, premium: 150, sumAssured: 50000, claims: 2, rewards: 2,
      consentBy: 'USSD · PIN verified', lastPayment: '2026-11-02', paymentStatus: 'Paid'
    }),
    M('MB-100261', 'Eden Fikru', '0912556677', 'GRP-214', 'PKG-ESS', 'Active', '2026-11-05', {
      kyc: 'Verified', policyId: 'IP-2026-8488', consentAt: '2026-11-05 17:41', occupation: 'Freelance trainer',
      nextDue: '2026-12-05', autoPay: true, premium: 150, sumAssured: 50000, claims: 0, rewards: 1,
      consentBy: 'App · OTP verified', lastPayment: '2026-11-05', paymentStatus: 'Paid'
    }),
    M('MB-100262', 'Solomon Tadesse', '0911667788', 'GRP-208', 'PKG-ESS', 'Active', '2026-04-11', {
      kyc: 'Verified', policyId: 'IP-2026-8418', consentAt: '2026-04-11 10:26', occupation: 'Carpenter',
      nextDue: '2026-12-11', autoPay: false, premium: 150, sumAssured: 50000, claims: 1, rewards: 1,
      consentBy: 'Assisted · partner desk', lastPayment: '2026-11-11', paymentStatus: 'Paid'
    }),
    M('MB-100263', 'Zewditu Ayele', '0914332211', 'GRP-205', 'PKG-ESS', 'Cancelled', '2026-02-14', {
      kyc: 'Verified', policyId: 'IP-2026-8395', consentAt: '2026-02-14 13:33', occupation: 'Spice vendor',
      nextDue: '—', autoPay: false, premium: 150, sumAssured: 50000, claims: 0, rewards: 1,
      consentBy: 'App · OTP verified', lastPayment: '2026-06-14', paymentStatus: 'Paid',
      note: 'Cancelled by member on 02 Aug 2026 (reason: cost).'
    }),
    M('MB-100264', 'Habtamu Legesse', '0912778899', 'GRP-203', 'PKG-ESS', 'Active', '2026-07-19', {
      kyc: 'Verified', policyId: 'IP-2026-8458', consentAt: '2026-07-19 08:44', occupation: 'Delivery rider',
      nextDue: '2026-12-19', autoPay: true, premium: 150, sumAssured: 50000, claims: 0, rewards: 1,
      consentBy: 'App · OTP verified', lastPayment: '2026-11-19', paymentStatus: 'Paid'
    }),
    M('MB-100265', 'Sara Mekonnen', '0919223344', 'GRP-211', 'PKG-ESS', 'Active', '2026-08-27', {
      kyc: 'Verified', policyId: 'IP-2026-8466', consentAt: '2026-08-27 15:08', occupation: 'Cleaner',
      nextDue: '2026-12-27', autoPay: true, premium: 150, sumAssured: 50000, claims: 0, rewards: 1,
      consentBy: 'USSD · PIN verified', lastPayment: '2026-11-27', paymentStatus: 'Paid'
    }),
    M('MB-100266', 'Daniel Worku', '0911445566', 'GRP-206', 'PKG-ESS', 'Grace', '2026-06-08', {
      kyc: 'Verified', policyId: 'IP-2026-8446', consentAt: '2026-06-08 11:37', occupation: 'Farm laborer',
      nextDue: '2026-11-30', autoPay: false, premium: 150, sumAssured: 50000, claims: 0, rewards: 0,
      consentBy: 'Assisted · partner desk', lastPayment: '2026-10-30', paymentStatus: 'Failed',
      graceEnds: '2026-12-14', note: 'Second failed auto-debit. Retention call scheduled.'
    }),
    M('MB-100267', 'Mekdes Abera', '0913889900', 'GRP-204', 'PKG-PLS', 'Active', '2026-09-25', {
      kyc: 'Verified', policyId: 'IP-2026-8476', consentAt: '2026-09-25 09:59', occupation: 'Shop owner',
      nextDue: '2026-12-25', autoPay: true, premium: 300, sumAssured: 120000, claims: 0, rewards: 2,
      consentBy: 'App · OTP verified', lastPayment: '2026-11-25', paymentStatus: 'Paid'
    }),
    M('MB-100268', 'Bereket Girmay', '0911665544', 'GRP-202', 'PKG-ESS', 'Active', '2026-10-02', {
      kyc: 'Verified', policyId: 'IP-2026-8479', consentAt: '2026-10-02 12:15', occupation: 'Ride-hailing driver',
      nextDue: '2026-12-02', autoPay: true, premium: 150, sumAssured: 50000, claims: 0, rewards: 1,
      consentBy: 'App · OTP verified', lastPayment: '2026-11-02', paymentStatus: 'Paid'
    })
  ];

  // Expand derived member fields
  members.forEach(m => {
    const g = groups.find(x => x.id === m.groupId) || { partnerId: null };
    m.groupId = m.groupId;
    m.partnerId = m.partnerId || g.partnerId || null;
    const partner = partners.find(p => p.id === m.partnerId);
    m.partnerName = partner ? partner.short : 'Individual';
    const grp = groups.find(x => x.id === m.groupId);
    m.groupName = grp ? grp.name : '—';
    m.packageName = (packages.find(p => p.id === m.packageId) || {}).name || '—';
    m.initials = m.name.split(' ').map(w => w[0]).slice(0, 2).join('');
  });

  /* ---- Enrollments (underwriting queue) -------------------------------- */
  const enrollments = [
    { id: 'EN-3081', memberId: 'MB-100252', partnerId: 'PT-1042', packageId: 'PKG-ESS', submitted: '2026-12-02 18:14', status: 'Pending review', kyc: 'Verified', consent: '2026-12-02 18:14', sla: 4, insurerRef: 'NYL-EN-77120', owner: 'Underwriting · B. Alemu', risk: 'Low', note: 'Income evidence attached at registration.' },
    { id: 'EN-3082', memberId: 'MB-100253', partnerId: null, packageId: 'PKG-ESS', submitted: '2026-12-03 08:27', status: 'Info requested', kyc: 'Referral', consent: '2026-12-03 08:27', sla: 18, insurerRef: 'NYL-EN-77121', owner: 'Underwriting · B. Alemu', risk: 'Medium', note: 'Fayda photo match below threshold — selfie re-verification requested.' },
    { id: 'EN-3078', memberId: 'MB-100258', partnerId: 'PT-1045', packageId: 'PKG-ESS', submitted: '2026-12-01 15:36', status: 'Declined', kyc: 'Failed', consent: '2026-12-01 15:36', sla: 0, insurerRef: 'NYL-EN-77108', owner: 'Underwriting · B. Alemu', risk: 'High', note: 'Declined: date of birth inconsistent with Fayda record.' },
    { id: 'EN-3075', memberId: 'MB-100261', partnerId: null, packageId: 'PKG-ESS', submitted: '2026-11-05 17:41', status: 'Approved', kyc: 'Verified', consent: '2026-11-05 17:41', sla: 0, insurerRef: 'NYL-EN-77090', owner: 'Underwriting · M. Kassa', risk: 'Low', note: 'Auto-approved by rules engine.' },
    { id: 'EN-3069', memberId: 'MB-100259', partnerId: 'PT-1048', packageId: 'PKG-FAM', submitted: '2026-10-14 11:03', status: 'Approved', kyc: 'Verified', consent: '2026-10-14 11:03', sla: 0, insurerRef: 'NYL-EN-77044', owner: 'Underwriting · M. Kassa', risk: 'Low', note: 'Dependants verified against family register.' },
    { id: 'EN-3062', memberId: 'MB-100241', partnerId: 'PT-1045', packageId: 'PKG-ESS', submitted: '2026-05-06 16:35', status: 'Approved', kyc: 'Verified', consent: '2026-05-06 16:35', sla: 0, insurerRef: 'NYL-EN-76710', owner: 'Underwriting · M. Kassa', risk: 'Low', note: 'Approved same day.' }
  ];

  /* ---- Policies -------------------------------------------------------- */
  const policyStatus = { Active: 'Active', Grace: 'Grace period', Lapsed: 'Lapsed', Cancelled: 'Cancelled', 'Application pending': 'Pending activation' };
  const policies = members.filter(m => m.policyId).map(m => ({
    id: m.policyId,
    memberId: m.id,
    memberName: m.name,
    partnerId: m.partnerId,
    packageId: m.packageId,
    packageName: m.packageName,
    premium: m.premium,
    sumAssured: m.sumAssured,
    start: m.joined,
    renewalDate: m.status === 'Lapsed' || m.status === 'Cancelled' ? '—' : addMonths(m.joined, 12),
    nextDue: m.nextDue,
    autoPay: m.autoPay,
    status: policyStatus[m.status] || 'Active',
    consentAt: m.consentAt,
    consentBy: m.consentBy,
    graceEnds: m.graceEnds || '—',
    paidToDate: paidToDate(m),
    contribution: m.premium * paidCount(m),
    channel: m.consentBy && m.consentBy.startsWith('USSD') ? 'USSD' : (m.consentBy && m.consentBy.startsWith('Assisted') ? 'Assisted' : 'App'),
    note: m.note || ''
  }));

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function addMonths(iso, n) {
    const d = new Date(iso + 'T00:00:00Z');
    if (isNaN(d)) return '—';
    d.setUTCMonth(d.getUTCMonth() + n);
    return d.toISOString().slice(0, 10);
  }
  function paidCount(m) {
    if (m.status === 'Lapsed') return 7;
    if (m.status === 'Cancelled') return 5;
    if (m.status === 'Application pending') return 0;
    if (m.status === 'Invited') return 0;
    return 8;
  }
  function paidToDate(m) {
    if (!m.lastPayment || m.lastPayment === '—') return '—';
    const [y, mo, d] = m.lastPayment.split('-').map(Number);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${pad(d)} ${months[mo - 1]} ${y}`;
  }

  /* ---- Payments / reconciliation -------------------------------------- */
  const monthsBack = ['2026-11', '2026-10', '2026-09', '2026-08', '2026-07'];
  const payments = [];
  let paySeq = 8801;
  const paymentChannels = ['App', 'USSD', 'Assisted'];
  policies.forEach((p, i) => {
    if (p.status === 'Pending activation') return;
    const months = p.status === 'Lapsed' ? 3 : (p.status === 'Cancelled' ? 2 : 5);
    for (let k = 0; k < months; k++) {
      const base = monthsBack[k];
      const day = String(15 + ((i * 3 + k * 5) % 14)).padStart(2, '0');
      const date = `${base}-${day}`;
      let status = 'Matched';
      if (k === 0 && (p.status === 'Grace' || p.status === 'Lapsed')) status = 'Failed';
      if (k === 0 && i % 13 === 0) status = 'Unmatched';
      if (k === 1 && i % 17 === 0) status = 'Reversed';
      payments.push({
        id: 'MP-' + (paySeq++),
        policyId: p.id,
        memberId: p.memberId,
        memberName: p.memberName,
        partnerId: p.partnerId,
        amount: p.premium,
        dueDate: `${base}-${String(15 + (i % 10)).padStart(2, '0')}`,
        paidAt: status === 'Failed' ? '—' : date + ' ' + String(7 + (i % 12)).padStart(2, '0') + ':' + String((i * 7) % 60).padStart(2, '0'),
        status,
        mpesaRef: status === 'Failed' ? '—' : 'Q' + (740000 + i * 37 + k * 11),
        channel: paymentChannels[(i + k) % 3],
        reconciledBy: status === 'Matched' ? 'auto' : (status === 'Unmatched' ? '—' : 'finance.ops'),
        note: status === 'Unmatched' ? 'M-PESA receipt has no policy reference — exception queue.' :
          status === 'Reversed' ? 'Reversal received from M-PESA after duplicate debit.' :
            status === 'Failed' ? 'Debit failed: insufficient wallet balance.' : ''
      });
    }
  });

  /* ---- Claims ---------------------------------------------------------- */
  const claims = [
    {
      id: 'IP-CLM-408219', policyId: 'IP-2026-8410', memberId: 'MB-100238', memberName: 'Selam Bekele',
      partnerId: 'PT-1042', type: 'Illness', incident: '2026-11-26', reported: '2026-11-27 09:12',
      status: 'Under review', progress: 60, insurerRef: 'NYL-CLM-55120', assessor: 'Assessor · T. Bekele',
      benefit: 4200, evidence: [
        { name: 'Fayda ID copy', status: 'Verified' },
        { name: 'Medical report · St. Paul\'s', status: 'Verified' },
        { name: 'Income evidence (M-PESA statement)', status: 'Received' },
        { name: 'Discharge summary', status: 'Requested' }
      ],
      timeline: [
        { label: 'Claim reported in M-PESA', date: '27 Nov 2026', done: true },
        { label: 'Evidence received', date: '28 Nov 2026', done: true },
        { label: 'Insurer review', date: 'In progress', done: true },
        { label: 'Decision', date: 'Pending', done: false },
        { label: 'Wallet payout', date: 'Pending', done: false }
      ],
      description: 'Acute malaria with 4 days unable to work. Seeking weekly income benefit.',
      rfi: 'Discharge summary requested from member on 01 Dec 2026; reminder sent by SMS.'
    },
    {
      id: 'IP-CLM-408102', policyId: 'IP-2026-8441', memberId: 'MB-100243', memberName: 'Yonas Alemu',
      partnerId: 'PT-1045', type: 'Accident', incident: '2026-11-11', reported: '2026-11-12 07:40',
      status: 'Info requested', progress: 40, insurerRef: 'NYL-CLM-55411', assessor: 'Assessor · K. Demissie',
      benefit: 6300, evidence: [
        { name: 'Fayda ID copy', status: 'Verified' },
        { name: 'Hospital admission record', status: 'Verified' },
        { name: 'Police report', status: 'Requested' },
        { name: 'Employer income letter', status: 'Received' }
      ],
      timeline: [
        { label: 'Claim reported', date: '12 Nov 2026', done: true },
        { label: 'Evidence reviewed', date: '15 Nov 2026', done: true },
        { label: 'Information requested', date: '18 Nov 2026', done: true },
        { label: 'Decision', date: 'Pending', done: false },
        { label: 'Wallet payout', date: 'Pending', done: false }
      ],
      description: 'Fall from scaffolding; 6 weeks off work.',
      rfi: 'Police report outstanding for 12 days. Member reached by partner desk on 02 Dec.'
    },
    {
      id: 'IP-CLM-407884', policyId: 'IP-2026-8437', memberId: 'MB-100256', memberName: 'Endale Gemechu',
      partnerId: 'PT-1044', type: 'Illness', incident: '2026-10-18', reported: '2026-10-19 10:05',
      status: 'Paid', progress: 100, insurerRef: 'NYL-CLM-54980', assessor: 'Assessor · T. Bekele',
      benefit: 3900, evidence: [
        { name: 'Fayda ID copy', status: 'Verified' },
        { name: 'Medical report', status: 'Verified' },
        { name: 'Income evidence', status: 'Verified' }
      ],
      timeline: [
        { label: 'Claim reported', date: '19 Oct 2026', done: true },
        { label: 'Evidence received', date: '21 Oct 2026', done: true },
        { label: 'Insurer approved', date: '27 Oct 2026', done: true },
        { label: 'Wallet payout', date: '29 Oct 2026 · MP-88123', done: true }
      ],
      description: 'Typhoid — 5 days unable to work.',
      payout: { amount: 3900, status: 'Paid', ref: 'MP-88123', date: '2026-10-29 11:20' },
      rfi: ''
    },
    {
      id: 'IP-CLM-407702', policyId: 'IP-2026-8402', memberId: 'MB-100244', memberName: 'Tigist Assefa',
      partnerId: 'PT-1047', type: 'Accident', incident: '2026-09-30', reported: '2026-10-01 08:15',
      status: 'Paid', progress: 100, insurerRef: 'NYL-CLM-54610', assessor: 'Assessor · K. Demissie',
      benefit: 5700, evidence: [
        { name: 'Fayda ID copy', status: 'Verified' },
        { name: 'Hospital record', status: 'Verified' },
        { name: 'Police report', status: 'Verified' }
      ],
      timeline: [
        { label: 'Claim reported', date: '01 Oct 2026', done: true },
        { label: 'Evidence verified', date: '05 Oct 2026', done: true },
        { label: 'Insurer approved', date: '08 Oct 2026', done: true },
        { label: 'Wallet payout', date: '10 Oct 2026 · MP-87990', done: true }
      ],
      description: 'Road traffic injury while commuting to post.',
      payout: { amount: 5700, status: 'Paid', ref: 'MP-87990', date: '2026-10-10 16:42' },
      rfi: ''
    },
    {
      id: 'IP-CLM-407510', policyId: 'IP-2026-8429', memberId: 'MB-100249', memberName: 'Birtukan Tesfaye',
      partnerId: 'PT-1044', type: 'Illness', incident: '2026-09-02', reported: '2026-09-03 12:33',
      status: 'Declined', progress: 100, insurerRef: 'NYL-CLM-54300', assessor: 'Assessor · T. Bekele',
      benefit: 0, evidence: [
        { name: 'Fayda ID copy', status: 'Verified' },
        { name: 'Medical report', status: 'Insufficient' },
        { name: 'Income evidence', status: 'Received' }
      ],
      timeline: [
        { label: 'Claim reported', date: '03 Sep 2026', done: true },
        { label: 'Evidence reviewed', date: '09 Sep 2026', done: true },
        { label: 'Decision · declined', date: '12 Sep 2026', done: true }
      ],
      description: 'Condition diagnosed before policy start — waiting period not served.',
      rfi: 'Declined under waiting-period exclusion. Member informed by SMS on 12 Sep.',
      decisionNote: 'Declined: pre-existing condition within 6-month exclusion window.'
    },
    {
      id: 'IP-CLM-408240', policyId: 'IP-2026-8444', memberId: 'MB-100260', memberName: 'Abdi Hassan',
      partnerId: 'PT-1042', type: 'Illness', incident: '2026-12-01', reported: '2026-12-02 06:58',
      status: 'Submitted', progress: 15, insurerRef: 'NYL-CLM-55602', assessor: 'Assessor · K. Demissie',
      benefit: 2100, evidence: [
        { name: 'Fayda ID copy', status: 'Received' },
        { name: 'Medical report', status: 'Requested' }
      ],
      timeline: [
        { label: 'Claim reported', date: '02 Dec 2026', done: true },
        { label: 'Evidence check', date: 'Pending', done: false },
        { label: 'Insurer review', date: 'Pending', done: false },
        { label: 'Decision', date: 'Pending', done: false }
      ],
      description: 'Severe flu — 3 days off the road.',
      rfi: ''
    },
    {
      id: 'IP-CLM-408231', policyId: 'IP-2026-8452', memberId: 'MB-100255', memberName: 'Mahlet Girma',
      partnerId: 'PT-1042', type: 'Accident', incident: '2026-11-29', reported: '2026-11-30 19:21',
      status: 'Approved', progress: 80, insurerRef: 'NYL-CLM-55588', assessor: 'Assessor · T. Bekele',
      benefit: 4500, evidence: [
        { name: 'Fayda ID copy', status: 'Verified' },
        { name: 'Hospital record', status: 'Verified' },
        { name: 'Police report', status: 'Verified' }
      ],
      timeline: [
        { label: 'Claim reported', date: '30 Nov 2026', done: true },
        { label: 'Evidence verified', date: '02 Dec 2026', done: true },
        { label: 'Insurer approved', date: '03 Dec 2026', done: true },
        { label: 'Wallet payout', date: 'Queued · 05 Dec 2026', done: false }
      ],
      description: 'Minor collision; 5 days unable to drive.',
      payout: { amount: 4500, status: 'Queued', ref: '—', date: '2026-12-05 (scheduled)' },
      rfi: 'Approved. Payout queued to the member wallet in the next disbursement cycle.'
    },
    {
      id: 'IP-CLM-407921', policyId: 'IP-2026-8418', memberId: 'MB-100262', memberName: 'Solomon Tadesse',
      partnerId: 'PT-1045', type: 'Illness', incident: '2026-10-25', reported: '2026-10-25 13:02',
      status: 'Under review', progress: 55, insurerRef: 'NYL-CLM-55102', assessor: 'Assessor · K. Demissie',
      benefit: 3000, evidence: [
        { name: 'Fayda ID copy', status: 'Verified' },
        { name: 'Medical report', status: 'Received' },
        { name: 'Income evidence', status: 'Verified' }
      ],
      timeline: [
        { label: 'Claim reported', date: '25 Oct 2026', done: true },
        { label: 'Evidence received', date: '28 Oct 2026', done: true },
        { label: 'Insurer review', date: 'In progress · 5 days over SLA', done: true },
        { label: 'Decision', date: 'Pending', done: false }
      ],
      description: 'Back injury; 8 days off work.',
      rfi: 'Assessor has not responded within the 5-day service level. Escalated to insurer operations.'
    },
    {
      id: 'IP-CLM-407330', policyId: 'IP-2026-8395', memberId: 'MB-100263', memberName: 'Zewditu Ayele',
      partnerId: 'PT-1043', type: 'Illness', incident: '2026-06-01', reported: '2026-06-02 09:44',
      status: 'Paid', progress: 100, insurerRef: 'NYL-CLM-53440', assessor: 'Assessor · T. Bekele',
      benefit: 2400, evidence: [
        { name: 'Fayda ID copy', status: 'Verified' },
        { name: 'Medical report', status: 'Verified' }
      ],
      timeline: [
        { label: 'Claim reported', date: '02 Jun 2026', done: true },
        { label: 'Approved', date: '08 Jun 2026', done: true },
        { label: 'Wallet payout', date: '10 Jun 2026 · MP-86420', done: true }
      ],
      description: 'Respiratory infection.',
      payout: { amount: 2400, status: 'Paid', ref: 'MP-86420', date: '2026-06-10 10:11' },
      rfi: ''
    },
    {
      id: 'IP-CLM-408250', policyId: 'IP-2026-8433', memberId: 'MB-100241', memberName: 'Dawit Mekonnen',
      partnerId: 'PT-1045', type: 'Accident', incident: '2026-11-20', reported: '2026-11-21 17:30',
      status: 'On hold', progress: 30, insurerRef: 'NYL-CLM-55610', assessor: 'Assessor · K. Demissie',
      benefit: 0, evidence: [
        { name: 'Fayda ID copy', status: 'Verified' },
        { name: 'Hospital record', status: 'Received' }
      ],
      timeline: [
        { label: 'Claim reported', date: '21 Nov 2026', done: true },
        { label: 'Coverage check', date: '24 Nov 2026', done: true },
        { label: 'Decision', date: 'On hold · premium in grace', done: false }
      ],
      description: 'Hand injury at work.',
      rfi: 'Payment for November failed; claim on hold until the contribution is settled or grace ends on 12 Dec 2026.'
    }
  ];

  /* ---- Rewards --------------------------------------------------------- */
  const rewardRules = [
    { id: 'RW-R1', category: 'Welcome benefit', trigger: 'Policy activated + first premium paid', eligibility: 'All packages', inventory: 'Data bundle 500MB', fulfilment: 'Telecom bundle API', expiryDays: 30, active: true, issued: 214 },
    { id: 'RW-R2', category: 'Consistency milestone', trigger: '6 consecutive on-time contributions', eligibility: 'Active ≥ 6 months', inventory: 'Voice bundle 100 min', fulfilment: 'Telecom bundle API', expiryDays: 45, active: true, issued: 486 },
    { id: 'RW-R3', category: 'Renewal recognition', trigger: 'Policy renewed at 12 months', eligibility: 'No lapse in term', inventory: 'Partner voucher 500 ETB', fulfilment: 'Voucher code', expiryDays: 60, active: true, issued: 92 },
    { id: 'RW-R4', category: 'Referral reward', trigger: 'Referred member completes activation', eligibility: 'Referrer active', inventory: 'Data bundle 1GB', fulfilment: 'Telecom bundle API', expiryDays: 30, active: true, issued: 57 },
    { id: 'RW-R5', category: 'Occupation-based offer', trigger: 'Segment campaign issue', eligibility: 'Transport / trade segments', inventory: 'Vehicle service 15% · business supplies 10%', fulfilment: 'Promo code', expiryDays: 90, active: true, issued: 138 },
    { id: 'RW-R6', category: 'Financial-goal reward', trigger: 'M-PESA usage target met (20 tx / month)', eligibility: 'Goal set in My Goals', inventory: 'Credit-limit review', fulfilment: 'Credit engine flag', expiryDays: 0, active: false, issued: 0 }
  ];

  const rewardCategory = {
    R1: 'Welcome benefit', R2: 'Consistency milestone', R3: 'Renewal recognition',
    R4: 'Referral reward', R5: 'Occupation-based offer', R6: 'Financial-goal reward'
  };

  const rewards = [
    { id: 'RW-90211', ruleId: 'RW-R1', category: 'Welcome benefit', memberId: 'MB-100238', memberName: 'Selam Bekele', title: '500MB data bundle', issued: '2026-03-12', expires: '2026-04-11', status: 'Fulfilled', channel: 'Telecom bundle', ref: 'ETC-448210', value: '500MB' },
    { id: 'RW-90212', ruleId: 'RW-R2', category: 'Consistency milestone', memberId: 'MB-100238', memberName: 'Selam Bekele', title: '100 min voice bundle', issued: '2026-09-12', expires: '2026-10-27', status: 'Fulfilled', channel: 'Telecom bundle', ref: 'ETC-451002', value: '100 min' },
    { id: 'RW-90213', ruleId: 'RW-R3', category: 'Renewal recognition', memberId: 'MB-100238', memberName: 'Selam Bekele', title: 'Partner voucher · 500 ETB', issued: '2026-11-01', expires: '2026-12-31', status: 'Issued', channel: 'Voucher code', ref: 'VCH-77120', value: '500 ETB' },
    { id: 'RW-90220', ruleId: 'RW-R1', category: 'Welcome benefit', memberId: 'MB-100244', memberName: 'Tigist Assefa', title: '500MB data bundle', issued: '2026-02-26', expires: '2026-03-28', status: 'Fulfilled', channel: 'Telecom bundle', ref: 'ETC-440118', value: '500MB' },
    { id: 'RW-90226', ruleId: 'RW-R4', category: 'Referral reward', memberId: 'MB-100244', memberName: 'Tigist Assefa', title: '1GB data · referral', issued: '2026-10-02', expires: '2026-11-01', status: 'Expired', channel: 'Telecom bundle', ref: 'ETC-453390', value: '1GB' },
    { id: 'RW-90231', ruleId: 'RW-R5', category: 'Occupation-based offer', memberId: 'MB-100260', memberName: 'Abdi Hassan', title: 'Vehicle service 15% off', issued: '2026-11-15', expires: '2027-02-13', status: 'Issued', channel: 'Promo code', ref: 'PRM-88410', value: '15%' },
    { id: 'RW-90234', ruleId: 'RW-R2', category: 'Consistency milestone', memberId: 'MB-100260', memberName: 'Abdi Hassan', title: '100 min voice bundle', issued: '2026-11-20', expires: '2027-01-04', status: 'Pending', channel: 'Telecom bundle', ref: '—', value: '100 min', note: 'Bundle API timeout — retry scheduled.' },
    { id: 'RW-90240', ruleId: 'RW-R1', category: 'Welcome benefit', memberId: 'MB-100261', memberName: 'Eden Fikru', title: '500MB data bundle', issued: '2026-11-05', expires: '2026-12-05', status: 'Fulfilled', channel: 'Telecom bundle', ref: 'ETC-455801', value: '500MB' },
    { id: 'RW-90244', ruleId: 'RW-R5', category: 'Occupation-based offer', memberId: 'MB-100240', memberName: 'Hana Girma', title: 'Business supplies 10% off', issued: '2026-11-02', expires: '2027-01-31', status: 'Issued', channel: 'Promo code', ref: 'PRM-88502', value: '10%' },
    { id: 'RW-90249', ruleId: 'RW-R4', category: 'Referral reward', memberId: 'MB-100248', memberName: 'Samson Haile', title: '1GB data · referral', issued: '2026-11-28', expires: '2026-12-28', status: 'Pending', channel: 'Telecom bundle', ref: '—', value: '1GB', note: 'Awaiting referred member activation confirmation.' },
    { id: 'RW-90252', ruleId: 'RW-R2', category: 'Consistency milestone', memberId: 'MB-100257', memberName: 'Aster Mulugeta', title: '100 min voice bundle', issued: '2026-10-12', expires: '2026-11-26', status: 'Fulfilled', channel: 'Telecom bundle', ref: 'ETC-452218', value: '100 min' },
    { id: 'RW-90258', ruleId: 'RW-R3', category: 'Renewal recognition', memberId: 'MB-100256', memberName: 'Endale Gemechu', title: 'Partner voucher · 500 ETB', issued: '2026-10-30', expires: '2026-12-29', status: 'Reversed', channel: 'Voucher code', ref: 'VCH-76540', value: '500 ETB', note: 'Reversed after member cancelled the policy.' },
    { id: 'RW-90263', ruleId: 'RW-R1', category: 'Welcome benefit', memberId: 'MB-100267', memberName: 'Mekdes Abera', title: '500MB data bundle', issued: '2026-09-25', expires: '2026-10-25', status: 'Fulfilled', channel: 'Telecom bundle', ref: 'ETC-450552', value: '500MB' },
    { id: 'RW-90266', ruleId: 'RW-R5', category: 'Occupation-based offer', memberId: 'MB-100264', memberName: 'Habtamu Legesse', title: 'Vehicle service 15% off', issued: '2026-11-30', expires: '2027-02-28', status: 'Issued', channel: 'Promo code', ref: 'PRM-88660', value: '15%' }
  ];

  /* ---- Support cases --------------------------------------------------- */
  const cases = [
    { id: 'IP-CASE-4471', memberId: 'MB-100238', memberName: 'Selam Bekele', topic: 'Claim · missing document', channel: 'App', opened: '2026-12-01 10:12', owner: 'Insurer · Claims desk', sla: '8h left', status: 'Open', priority: 'High', messages: [{ by: 'Member', at: '01 Dec 10:12', text: 'I uploaded the discharge summary but the app still says requested.' }, { by: 'Insurer · Claims desk', at: '01 Dec 14:40', text: 'Document received; we are re-checking the claim checklist.' }] },
    { id: 'IP-CASE-4468', memberId: 'MB-100243', memberName: 'Yonas Alemu', topic: 'Claim · police report delay', channel: 'Assisted', opened: '2026-11-28 09:02', owner: 'Partner · EthioBuild desk', sla: 'Breached', status: 'Escalated', priority: 'High', messages: [{ by: 'Partner desk', at: '28 Nov 09:02', text: 'Member cannot obtain the police report before 05 Dec.' }, { by: 'Insurer · Claims desk', at: '29 Nov 11:20', text: 'Escalated to underwriting for conditional acceptance.' }] },
    { id: 'IP-CASE-4460', memberId: 'MB-100241', memberName: 'Dawit Mekonnen', topic: 'Payment · failed debit', channel: 'USSD', opened: '2026-11-29 18:44', owner: 'M-PESA Ops · Wallet', sla: '2d left', status: 'Open', priority: 'Medium', messages: [{ by: 'Member', at: '29 Nov 18:44', text: 'The premium was not deducted but I had balance.' }] },
    { id: 'IP-CASE-4452', memberId: 'MB-100253', memberName: 'Rahel Solomon', topic: 'KYC · referral', channel: 'App', opened: '2026-12-03 09:31', owner: 'M-PESA Ops · KYC', sla: '1d left', status: 'Open', priority: 'Medium', messages: [{ by: 'Member', at: '03 Dec 09:31', text: 'My Fayda photo was rejected. What should I do?' }, { by: 'M-PESA Ops · KYC', at: '03 Dec 12:02', text: 'Please re-take the selfie in daylight and confirm your birth year.' }] },
    { id: 'IP-CASE-4439', memberId: 'MB-100244', memberName: 'Tigist Assefa', topic: 'Reward · bundle not received', channel: 'USSD', opened: '2026-10-04 08:20', owner: 'M-PESA Ops · Rewards', sla: 'Resolved', status: 'Resolved', priority: 'Low', messages: [{ by: 'Member', at: '04 Oct 08:20', text: 'The 100 minutes bundle never arrived.' }, { by: 'M-PESA Ops · Rewards', at: '04 Oct 15:10', text: 'Bundle re-issued under ETC-452218.' }] },
    { id: 'IP-CASE-4430', memberId: 'MB-100258', memberName: 'Nahom Tadesse', topic: 'Enrollment · declined', channel: 'Assisted', opened: '2026-12-01 16:20', owner: 'Insurer · Underwriting', sla: 'Resolved', status: 'Resolved', priority: 'Medium', messages: [{ by: 'Partner desk', at: '01 Dec 16:20', text: 'Member disputes the Fayda mismatch.' }, { by: 'Insurer · Underwriting', at: '02 Dec 09:15', text: 'Record corrected; member may re-apply with the corrected Fayda ID.' }] },
    { id: 'IP-CASE-4474', memberId: 'MB-100265', memberName: 'Sara Mekonnen', topic: 'Policy · cover question', channel: 'App', opened: '2026-12-03 14:05', owner: 'Insurer · Service desk', sla: '6h left', status: 'Open', priority: 'Low', messages: [{ by: 'Member', at: '03 Dec 14:05', text: 'Does the hospital allowance cover antenatal visits?' }] }
  ];

  /* ---- Notifications --------------------------------------------------- */
  const notifications = [
    { id: 'NT-771', type: 'Payment', audience: '12,480 active members', title: 'Premium due reminder', body: 'Your income protection contribution is due on 15 Dec 2026.', channel: 'SMS + App', sent: '2026-12-03 08:00', status: 'Sent', reach: 11822 },
    { id: 'NT-770', type: 'Claim', audience: 'Claimants (14)', title: 'Claim status update', body: 'Your claim is under insurer review. Reference shared in the app.', channel: 'SMS + App', sent: '2026-12-02 17:30', status: 'Sent', reach: 14 },
    { id: 'NT-769', type: 'Reward', audience: 'Qualifying members (86)', title: 'Consistency reward unlocked', body: 'You earned a voice bundle for 6 on-time contributions.', channel: 'SMS', sent: '2026-12-02 10:15', status: 'Partial', reach: 79 },
    { id: 'NT-768', type: 'Policy', audience: 'Grace-period members (23)', title: 'Grace period ending', body: 'Your cover enters grace in 5 days. Pay now to stay protected.', channel: 'SMS + App', sent: '2026-12-01 09:00', status: 'Sent', reach: 23 },
    { id: 'NT-767', type: 'Enrollment', audience: 'Invited members (612)', title: 'Your association invitation', body: 'Addis Ride-Hailing has enabled income protection for members.', channel: 'SMS', sent: '2026-11-30 11:00', status: 'Sent', reach: 601 },
    { id: 'NT-766', type: 'Reward', audience: 'Referrers (57)', title: 'Referral reward issued', body: 'A referred member activated cover — your bundle is on the way.', channel: 'App', sent: '2026-11-29 15:45', status: 'Failed', reach: 0, note: 'Bundle gateway rejected 57 requests; retry pending.' }
  ];

  /* ---- Consent records (FR-05) ---------------------------------------- */
  const consents = members.filter(m => m.consentAt).map(m => ({
    memberId: m.id, memberName: m.name, policyId: m.policyId, at: m.consentAt,
    disclosures: 'Package summary, exclusions, waiting period, claim process, insurer identity',
    basis: m.consentBy, version: 'IP-CONSENT-v3', channel: m.consentBy.startsWith('USSD') ? 'USSD' : (m.consentBy.startsWith('Assisted') ? 'Assisted' : 'App'),
    ip: m.consentBy.startsWith('App') ? '196.188.' + (10 + (m.id.slice(-2) % 40)) + '.44' : '—'
  }));

  /* ---- Audit trail ----------------------------------------------------- */
  const audit = [
    { id: 'AU-9001', at: '2026-12-04 09:12', actor: 'Hiwot Dereje', role: 'Insurer Admin', action: 'Updated package premium', entity: 'PKG-ESS', entityId: 'Essential v1.2', before: '140.00 ETB', after: '150.00 ETB' },
    { id: 'AU-9000', at: '2026-12-03 16:38', actor: 'B. Alemu', role: 'Underwriting', action: 'Requested information', entity: 'EN-3082', entityId: 'Rahel Solomon', before: 'Pending review', after: 'Info requested' },
    { id: 'AU-8999', at: '2026-12-03 11:04', actor: 'Finance Ops', role: 'Finance', action: 'Matched payment manually', entity: 'MP-8902', entityId: 'Q748201', before: 'Unmatched', after: 'Matched' },
    { id: 'AU-8998', at: '2026-12-02 18:14', actor: 'System', role: 'Integration', action: 'Enrollment submitted', entity: 'EN-3081', entityId: 'Tewodros Assefa', before: '—', after: 'Pending review' },
    { id: 'AU-8997', at: '2026-12-02 10:20', actor: 'M-PESA Ops', role: 'Operations', action: 'Retried reward fulfilment', entity: 'RW-90234', entityId: 'Abdi Hassan', before: 'Failed', after: 'Pending' },
    { id: 'AU-8996', at: '2026-12-01 16:20', actor: 'Partner desk', role: 'Partner', action: 'Opened support case', entity: 'IP-CASE-4430', entityId: 'Nahom Tadesse', before: '—', after: 'Open' },
    { id: 'AU-8995', at: '2026-12-01 09:00', actor: 'System', role: 'Automation', action: 'Grace-period reminder sent', entity: 'NT-768', entityId: '23 members', before: '—', after: 'Sent' },
    { id: 'AU-8994', at: '2026-11-30 11:00', actor: 'Dawit M.', role: 'M-PESA Partnerships', action: 'Bulk invitation issued', entity: 'PT-1042', entityId: '612 invitations', before: '—', after: 'Sent' },
    { id: 'AU-8993', at: '2026-11-29 14:12', actor: 'Hanna T.', role: 'M-PESA Partnerships', action: 'Partner agreement uploaded', entity: 'PT-1046', entityId: 'Gullele Artisans', before: 'Draft', after: 'Awaiting signature' },
    { id: 'AU-8992', at: '2026-11-28 10:40', actor: 'Insurer Admin', role: 'Insurer Admin', action: 'Approved claim payout', entity: 'IP-CLM-408231', entityId: 'Mahlet Girma', before: 'Approved', after: 'Payout queued' },
    { id: 'AU-8991', at: '2026-11-27 09:12', actor: 'System', role: 'Integration', action: 'Claim created', entity: 'IP-CLM-408219', entityId: 'Selam Bekele', before: '—', after: 'Submitted' },
    { id: 'AU-8990', at: '2026-11-26 08:05', actor: 'Finance Ops', role: 'Finance', action: 'Reconciliation run completed', entity: 'RECON-2026-11-25', entityId: '1,284 records', before: '—', after: '4 exceptions' }
  ];

  /* ---- Users & roles --------------------------------------------------- */
  const users = [
    { name: 'Hiwot Dereje', role: 'Insurer Admin', email: 'hiwot.dereje@nyalainsurance.et', initials: 'HD', scope: 'All partners · all products', status: 'Active', last: 'Today 09:02' },
    { name: 'Bereket Alemu', role: 'Underwriting', email: 'b.alemu@nyalainsurance.et', initials: 'BA', scope: 'Enrollment & claims decisions', status: 'Active', last: 'Today 08:41' },
    { name: 'Dawit Mekonnen', role: 'M-PESA Partnerships', email: 'dawit.m@mpesa.et', initials: 'DM', scope: 'Partners PT-1042, PT-1045, PT-1048', status: 'Active', last: 'Yesterday 17:20' },
    { name: 'Hanna Tesfaye', role: 'M-PESA Partnerships', email: 'hanna.t@mpesa.et', initials: 'HT', scope: 'Partners PT-1043, PT-1046', status: 'Active', last: 'Today 08:15' },
    { name: 'M-PESA Finance Ops', role: 'Finance', email: 'finance.ops@mpesa.et', initials: 'FO', scope: 'Payments & reconciliation', status: 'Active', last: 'Today 07:30' },
    { name: 'Selamawit Girma', role: 'Partner Manager', email: 'partnerships@addisrides.et', initials: 'SG', scope: 'PT-1042 only · own members', status: 'Active', last: 'Today 10:04' },
    { name: 'Insurer Service Desk', role: 'Support', email: 'service@nyalainsurance.et', initials: 'SD', scope: 'Support cases', status: 'Active', last: 'Today 11:12' }
  ];

  const roles = ['Insurer Admin', 'Underwriting', 'M-PESA Partnerships', 'Finance', 'Partner Manager', 'Support'];

  /* ---- PRD requirement coverage matrix --------------------------------- */
  const requirements = [
    { id: 'FR-01', title: 'Partner / association management', mobile: 'Partner flow (consent entry only)', mobileState: 'Partial', portal: 'Partners & associations', portalState: 'Built', note: 'Create, edit, suspend, agreement dates, channels, performance.' },
    { id: 'FR-02', title: 'Membership verification', mobile: 'Verify membership screen', mobileState: 'Built', portal: 'Members · verification', portalState: 'Built', note: 'Success / pending / failure states plus manual override with audit.' },
    { id: 'FR-03', title: 'Individual registration', mobile: 'Your details · individual flow', mobileState: 'Built', portal: 'Members · self-registration', portalState: 'Built', note: 'Same KYC & eligibility rules as group members.' },
    { id: 'FR-04', title: 'KYC and eligibility', mobile: 'Identity check (pass path; decisions at the desk)', mobileState: 'Partial', portal: 'Enrollments · KYC state', portalState: 'Built', note: 'App validates identity fields; fail, referral and retry are decided in underwriting and reflected in the member record.' },
    { id: 'FR-05', title: 'Disclosure and consent', mobile: 'Consent & disclosures with timestamp', mobileState: 'Built', portal: 'Policies · consent record', portalState: 'Built', note: 'Timestamp, channel, version and IP stored per consent.' },
    { id: 'FR-06', title: 'Product information', mobile: 'Package comparison + policy details', mobileState: 'Built', portal: 'Products & benefits', portalState: 'Built', note: 'Benefits, limits, exclusions, waiting period, claim process, insurer identity.' },
    { id: 'FR-07', title: 'Enrollment', mobile: 'Request submitted · confirmed / declined / failed', mobileState: 'Built', portal: 'Enrollments', portalState: 'Built', note: 'Underwriting queue with approve, decline, request info.' },
    { id: 'FR-08', title: 'Payment collection', mobile: 'Premium payment · PIN · receipt', mobileState: 'Built', portal: 'Payments & reconciliation', portalState: 'Built', note: 'M-PESA collection reconciled to policy reference.' },
    { id: 'FR-09', title: 'Coverage dashboard', mobile: 'Manage cover · payments · next due', mobileState: 'Built', portal: 'Policies', portalState: 'Built', note: 'Authoritative insurer status mirrored to the app.' },
    { id: 'FR-10', title: 'Renewal / lapse', mobile: 'Grace, lapse and reinstatement screens', mobileState: 'Built', portal: 'Policies · lifecycle actions', portalState: 'Built', note: 'Renew, grace, lapse, reinstate, cancel with notifications.' },
    { id: 'FR-11', title: 'Claims initiation', mobile: 'Start a claim · evidence checklist', mobileState: 'Built', portal: 'Claims', portalState: 'Built', note: 'Required evidence driven by product configuration.' },
    { id: 'FR-12', title: 'Claims tracking', mobile: 'Claim detail · timeline · RFI', mobileState: 'Built', portal: 'Claims · RFI & decision', portalState: 'Built', note: 'Reference, status, information requests, decision notes.' },
    { id: 'FR-13', title: 'Payout facilitation', mobile: 'Payout card · wallet receipt', mobileState: 'Built', portal: 'Claims · payout', portalState: 'Built', note: 'Disbursement to verified wallet with reconciliation.' },
    { id: 'FR-14', title: 'Rewards engine', mobile: 'Rewards catalogue · 6 categories', mobileState: 'Built', portal: 'Rewards', portalState: 'Built', note: 'Configurable triggers, inventory, expiry, fulfilment, reversal.' },
    { id: 'FR-15', title: 'Telecom bundle fulfilment', mobile: 'Reward bundle status', mobileState: 'Built', portal: 'Rewards · fulfilment', portalState: 'Built', note: 'Bundle API status surfaced; retry and reversal paths.' },
    { id: 'FR-16', title: 'Goal tracking', mobile: 'My goals · claim & goal tracker', mobileState: 'Built', portal: 'Members · goals (read)', portalState: 'Built', note: 'Savings held in separate approved product.' },
    { id: 'FR-17', title: 'Notifications', mobile: 'Notification centre', mobileState: 'Built', portal: 'Notifications', portalState: 'Built', note: 'Event-based SMS / app messages with delivery status.' },
    { id: 'FR-18', title: 'Customer support', mobile: 'Help · contact support · case reference', mobileState: 'Built', portal: 'Support cases', portalState: 'Built', note: 'Case ownership, SLA, escalation.' },
    { id: 'FR-19', title: 'Reporting', mobile: '—', mobileState: 'n/a', portal: 'Reports & analytics', portalState: 'Built', note: 'Acquisition, enrollment, payment, claim, reward, partner performance.' }
  ];

  /* ---- Report series --------------------------------------------------- */
  const reportSeries = {
    months: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    acquisition: [2840, 3180, 3620, 4110, 4680, 5210],
    enrolled: [980, 1120, 1310, 1490, 1720, 1940],
    premium: [148200, 171600, 196800, 223500, 258300, 289100],
    claims: [12, 14, 19, 17, 23, 18],
    payouts: [26400, 31800, 44200, 38900, 51600, 41200],
    rewards: [148, 176, 210, 198, 244, 262],
    channels: { App: 68, USSD: 24, Assisted: 8 },
    sectors: [
      { name: 'Transportation', members: 1842, penetration: 6.4 },
      { name: 'Trade and small business', members: 1512, penetration: 4.1 },
      { name: 'Community & personal services', members: 980, penetration: 3.2 },
      { name: 'Manual work and labor', members: 726, penetration: 2.6 },
      { name: 'Salaried employment', members: 412, penetration: 1.8 },
      { name: 'Agriculture', members: 388, penetration: 1.4 },
      { name: 'Skilled work', members: 96, penetration: 0.9 }
    ],
    funnel: [
      { label: 'Invited', value: 612, pct: 100 },
      { label: 'Started registration', value: 468, pct: 76 },
      { label: 'KYC verified', value: 421, pct: 69 },
      { label: 'Consent captured', value: 398, pct: 65 },
      { label: 'Enrolled', value: 341, pct: 56 },
      { label: 'Active policy', value: 312, pct: 51 }
    ]
  };

  /* ---- Derived roll-ups ------------------------------------------------ */
  const activeMembers = members.filter(m => m.status === 'Active').length;
  const totals = {
    partners: partners.filter(p => p.status === 'Active').length,
    partnersTotal: partners.length,
    members: members.length,
    activePolicies: policies.filter(p => p.status === 'Active').length,
    pendingEnrollments: enrollments.filter(e => e.status === 'Pending review' || e.status === 'Info requested').length,
    claimsOpen: claims.filter(c => ['Submitted', 'Under review', 'Info requested', 'On hold', 'Approved'].includes(c.status)).length,
    premiumCollected: payments.filter(p => p.status === 'Matched').reduce((s, p) => s + p.amount, 0),
    exceptions: payments.filter(p => p.status === 'Unmatched' || p.status === 'Reversed').length,
    failedPayments: payments.filter(p => p.status === 'Failed').length,
    rewardsPending: rewards.filter(r => r.status === 'Pending' || r.status === 'Issued').length,
    casesOpen: cases.filter(c => c.status === 'Open' || c.status === 'Escalated').length,
    consentCoverage: Math.round((members.filter(m => m.consentAt).length / members.length) * 100),
    activeRate: Math.round((policies.filter(p => p.status === 'Active').length / policies.length) * 100)
  };

  window.PORTAL_DATA = {
    TODAY,
    insurer: { name: 'Nyala Insurance S.C.', code: 'NYL', product: 'M-PESA Income Protection', productCode: 'IP-2026' },
    partners, groups, packages, members, enrollments, policies, payments, claims,
    rewards, rewardRules, cases, notifications, consents, audit, users, roles,
    requirements, reportSeries, totals
  };
})();
