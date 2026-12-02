/**
 * RAW Corporation — Hardened Production Atelier Runtime
 * Zero inline scripts, zero innerHTML, strict origin & input validation,
 * anti-clickjacking frame guard, and frozen specification datasets.
 */
(function () {
  'use strict';

  // ===========================================================================
  // 1. ANTI-CLICKJACKING FRAME GUARD (Allows Same-Origin Simulator & Offline File)
  // ===========================================================================
  (function guardFraming() {
    if (window.self !== window.top && window.location.protocol !== 'file:') {
      try {
        if (window.top.location.origin !== window.location.origin) {
          document.documentElement.style.display = 'none';
        }
      } catch (err) {
        document.documentElement.style.display = 'none';
        try {
          window.top.location = window.self.location.href;
        } catch (_) {}
      }
    }
  })();

  // ===========================================================================
  // 2. STRICT CONSTANTS, WHITELISTS & INPUT SANITIZERS
  // ===========================================================================
  var ALLOWED_URBAIN_ORIGIN = 'https://www.urbain.com.bd';

  var ALLOWED_CATEGORIES = new Set([
    'Executive Luggage & Bags',
    'Wallets & Small Leather Goods',
    'URBAIN Couture Leather Jackets',
    'VERB & CO Luxury Leather Goods',
    'Lifestyle Accessories',
    'Tannery Swatches & Trims'
  ]);

  var ALLOWED_VOLUMES = new Set([
    '50 - 200 Units (Boutique / Pilot)',
    '200 - 500 Units (Corporate Suite)',
    '500 - 2,500 Units (Export Batch)',
    '2,500+ Units (Enterprise OEM)'
  ]);

  var ALLOWED_SCAN_PAGES = new Set([43, 44, 45, 46, 47]);

  function deepFreeze(obj) {
    if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
      Object.freeze(obj);
      Object.keys(obj).forEach(function (key) {
        deepFreeze(obj[key]);
      });
    }
    return obj;
  }

  function sanitizeSingleLine(val, maxLen) {
    return String(val || '')
      .replace(/[\x00-\x1F\x7F]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, maxLen);
  }

  function sanitizeMultiLine(val, maxLen) {
    return String(val || '')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/g, '')
      .replace(/\r\n/g, '\n')
      .trim()
      .slice(0, maxLen);
  }

  function safeOpenUrbainUrl(rawUrl) {
    try {
      var parsed = new URL(rawUrl, ALLOWED_URBAIN_ORIGIN);
      if (parsed.origin !== ALLOWED_URBAIN_ORIGIN || parsed.protocol !== 'https:') {
        return;
      }
      window.open(parsed.href, '_blank', 'noopener,noreferrer');
    } catch (_) {}
  }

  // ===========================================================================
  // 3. FROZEN 15-GRADE MASTER LEATHER FORMULATIONS DATASET
  // ===========================================================================
  var LEATHER_SETS = deepFreeze([
    {
      page: 43,
      sub: 'HAZARIBAGH ATELIER · FORMULATION SET 01',
      title: 'Printed, Aniline & Brushed Leathers',
      badge: 'REACH Annex XVII & AZO-Free',
      leathers: [
        {
          name: '1. Printed Leather',
          code: 'RL6PL2301',
          swatchImg: 'extracted_assets/leather_swatches/leather_01_printed.png',
          desc: 'Full-grain cowhide embossed under calibrated hydraulic plates at 85°C. Micro-pebble grain holds crisp architectural structure and resists everyday abrasion.',
          sub: '1.2 – 1.4 mm',
          temper: 'Medium-Firm Hand',
          tensile: '> 220 N/cm²',
          tear: '> 45 N',
          flex: '50,000 Cycles Bally',
          rub: 'Dry 500+ / Wet 200+ (ISO 11640)',
          app: 'Structured Executive Briefcases, Hard-Shell Totes & Organizers'
        },
        {
          name: '2. Aniline Leather',
          code: 'RL6AL2302',
          swatchImg: 'extracted_assets/leather_swatches/leather_03_brushed.png',
          desc: 'Drum-dyed straight through with transparent organic oils—zero plastic spray. Open-pore grain breathes freely and develops a bespoke patina.',
          sub: '1.1 – 1.3 mm',
          temper: 'Buttery Soft Pliable',
          tensile: '> 165 N/cm²',
          tear: '> 35 N',
          flex: '100,000 Cycles Bally',
          rub: 'Dry 300+ / Wet 100+ (ISO 11640)',
          app: 'URBAIN Runway Outerwear, Bespoke Vests & Driving Gloves'
        },
        {
          name: '3. Brushed Leather',
          code: 'RL6BL2303',
          swatchImg: 'extracted_assets/leather_swatches/leather_02_aniline.png',
          desc: 'Grain lightly buffed by hand across oscillating wheels and sealed with natural carnauba wax for a diffused satin sheen without glare.',
          sub: '1.3 – 1.5 mm',
          temper: 'Balanced Firm Hand',
          tensile: '> 195 N/cm²',
          tear: '> 42 N',
          flex: '60,000 Cycles Bally',
          rub: 'Dry 500+ / Wet 250+ (ISO 11640)',
          app: 'Dress Belts, Bifold Wallets & Hand-Stitched Executive Goods'
        }
      ]
    },
    {
      page: 44,
      sub: 'HAZARIBAGH ATELIER · FORMULATION SET 02',
      title: 'Patent, Pigmented & Nubuck Leathers',
      badge: 'REACH Annex XVII & Chrome-Free',
      leathers: [
        {
          name: '1. Patent Leather',
          code: 'RL6PL2304',
          swatchImg: 'extracted_assets/leather_swatches/leather_04_patent.png',
          desc: 'Coated with a crystal-clear mirror-gloss polyurethane lacquer. Completely waterproof and stain-impervious, formulated to flex without micro-cracking.',
          sub: '1.1 – 1.3 mm',
          temper: 'Resilient Spring',
          tensile: '> 210 N/cm²',
          tear: '> 40 N',
          flex: '50,000 Cycles Bally',
          rub: 'Dry 1,000+ / Wet 500+ (ISO 11640)',
          app: 'Evening Clutches, Runway Trims & High-Gloss Accent Panels'
        },
        {
          name: '2. Pigmented Leather',
          code: 'RL6PL2305',
          swatchImg: 'extracted_assets/leather_swatches/leather_06_nubuck.png',
          desc: 'Finished with cross-linked mineral pigments for uniform color consistency across large production runs. Maximum UV colorfastness and wipe-clean care.',
          sub: '1.2 – 1.4 mm',
          temper: 'Balanced Hand',
          tensile: '> 230 N/cm²',
          tear: '> 50 N',
          flex: '80,000 Cycles Bally',
          rub: 'Dry 1,000+ / Wet 500+ (ISO 11640)',
          app: 'High-Traffic Corporate Portfolios, Diplomatic Folios & Tech Cases'
        },
        {
          name: '3. Nubuck Leather',
          code: 'RL6NL2306',
          swatchImg: 'extracted_assets/leather_swatches/leather_05_pigmented.png',
          desc: 'Top-grain cowhide snuffed with fine diamond abrasive to produce a dense velvet nap. Immersion-treated for hydrophobic water repellency.',
          sub: '1.3 – 1.5 mm',
          temper: 'Soft & Supple',
          tensile: '> 185 N/cm²',
          tear: '> 38 N',
          flex: '70,000 Cycles Bally',
          rub: 'Dry 250+ / Wet 80+ (ISO 11640)',
          app: 'Casual Luxury Weekenders, Artisan Backpacks & Padded Collar Linings'
        }
      ]
    },
    {
      page: 45,
      sub: 'HAZARIBAGH ATELIER · FORMULATION SET 03',
      title: 'Laminated, Suede & Milled Leathers',
      badge: 'LWG Silver Certified Sourcing',
      leathers: [
        {
          name: '1. Laminated Leather',
          code: 'RL6LL2307',
          swatchImg: 'extracted_assets/leather_swatches/leather_07_laminated.png',
          desc: 'Bovine hide thermal-bonded with reflective champagne gold and metallic polymer foils. Engineered with high-adhesion interlayers to prevent delamination.',
          sub: '1.0 – 1.2 mm',
          temper: 'Flexible Sheen',
          tensile: '> 175 N/cm²',
          tear: '> 35 N',
          flex: '40,000 Cycles Bally',
          rub: 'Dry 400+ / Wet 150+ (ISO 11640)',
          app: 'Couture Edge Piping, Metallic Trims & Limited Runway Accents'
        },
        {
          name: '2. Suede Leather',
          code: 'RL6SL2308',
          swatchImg: 'extracted_assets/leather_swatches/leather_08_suede.png',
          desc: 'Under-split hide buffed into a silky velvet velour. Deeply absorbs organic dyestuffs for intense, lightfast coloration that remains supple.',
          sub: '1.2 – 1.4 mm',
          temper: 'Silky Velour',
          tensile: '> 160 N/cm²',
          tear: '> 40 N',
          flex: '80,000 Cycles Bally',
          rub: 'Dry 200+ / Wet 50+ (ISO 11640)',
          app: 'Ultra-Luxury Bag Linings, Watch Rolls, Valet Trays & Overshirts'
        },
        {
          name: '3. Milled Leather',
          code: 'RL6ML2309',
          swatchImg: 'extracted_assets/leather_swatches/leather_09_milled.png',
          desc: 'Tumbled in dry wooden drums for 8 continuous hours. Breaks the grain fibers into a rich pebble texture with relaxed, slouchy drape.',
          sub: '1.4 – 1.6 mm',
          temper: 'Supple Broken-In',
          tensile: '> 210 N/cm²',
          tear: '> 48 N',
          flex: '100,000 Cycles Bally',
          rub: 'Dry 500+ / Wet 200+ (ISO 11640)',
          app: 'Everyday Slouch Totes, Messenger Bags & Soft-Structure Duffles'
        }
      ]
    },
    {
      page: 46,
      sub: 'HAZARIBAGH ATELIER · FORMULATION SET 04',
      title: 'Pull-Up, Split & Vintage Leathers',
      badge: 'Organic Wax Immersion',
      leathers: [
        {
          name: '1. Pull-Up Leather',
          code: 'RL6PL2310',
          swatchImg: 'extracted_assets/leather_swatches/leather_10_pullup.png',
          desc: 'Impregnated under heat with melted beef tallow and micro-crystalline waxes. Bending or pulling causes oils to migrate into a marbled color burst.',
          sub: '1.6 – 1.8 mm',
          temper: 'Rich Waxy Pliable',
          tensile: '> 240 N/cm²',
          tear: '> 55 N',
          flex: '60,000 Cycles Bally',
          rub: 'Dry 400+ / Wet 150+ (ISO 11640)',
          app: 'Heavy Heritage Travel Duffles, Diplomatic Portfolios & Heavy Belts'
        },
        {
          name: '2. Split Leather',
          code: 'RL6SL2311',
          swatchImg: 'extracted_assets/leather_swatches/leather_11_split.png',
          desc: 'Dense lower reticular corium hide treated with high-abrasion resin coatings. Exceptionally rigid and tear-resistant for heavy structural supports.',
          sub: '1.4 – 1.6 mm',
          temper: 'Rigid Structural',
          tensile: '> 220 N/cm²',
          tear: '> 52 N',
          flex: '50,000 Cycles Bally',
          rub: 'Dry 600+ / Wet 300+ (ISO 11640)',
          app: 'Bag Bottom Reinforcements, Structural Gussets & Industrial Tool Rolls'
        },
        {
          name: '3. Vintage Leather',
          code: 'RL6VL2312',
          swatchImg: 'extracted_assets/leather_swatches/leather_12_vintage.png',
          desc: 'Tumbled with antique wash treatments and hand-burnished with dark wax creams for an authentic, storied patina straight off the bench.',
          sub: '1.3 – 1.5 mm',
          temper: 'Distressed Waxed',
          tensile: '> 200 N/cm²',
          tear: '> 45 N',
          flex: '70,000 Cycles Bally',
          rub: 'Dry 450+ / Wet 200+ (ISO 11640)',
          app: 'Aviator Flight Bombers, Cafe Racers & Executive Travel Folios'
        }
      ]
    },
    {
      page: 47,
      sub: 'HAZARIBAGH ATELIER · FORMULATION SET 05',
      title: 'Nappa, Crust & Lining Leathers',
      badge: 'ISO 9001:2015 & REACH Certified',
      leathers: [
        {
          name: '1. Nappa Leather',
          code: 'RL6NL2313',
          swatchImg: 'extracted_assets/leather_swatches/leather_14_crust.png',
          desc: 'Full-grain lambskin and lightweight calf drum-tanned with rich fat liquors. Feather-light and effortlessly supple.',
          sub: '0.8 – 1.0 mm',
          temper: 'Feather-Soft Drape',
          tensile: '> 145 N/cm²',
          tear: '> 30 N',
          flex: '100,000 Cycles Bally',
          rub: 'Dry 500+ / Wet 200+ (ISO 11640)',
          app: 'URBAIN Couture Jackets, Slim Cardholders & Luxury Pocket Trim'
        },
        {
          name: '2. Crust Leather',
          code: 'RL6CL2314',
          swatchImg: 'extracted_assets/leather_swatches/leather_15_lining.png',
          desc: 'Naturally drum-tanned and air-dried with zero top coat. Absorbent surface engineered for hand-painting, patina burnishing, or bespoke dyes.',
          sub: '1.2 – 1.4 mm',
          temper: 'Natural Firm',
          tensile: '> 200 N/cm²',
          tear: '> 45 N',
          flex: '50,000 Cycles Bally',
          rub: 'Unfinished Raw Crust',
          app: 'Artisan Cobbler Footwear, Hand-Patina Goods & Custom Dye Batches'
        },
        {
          name: '3. Lining Leather',
          code: 'RL6LL2315',
          swatchImg: 'extracted_assets/leather_swatches/leather_13_nappa.png',
          desc: 'Ultra-thin calf and goat hide tanned for sweat resistance (ISO 11641 Grade 4-5) and colorfastness inside wallets, briefcases, and outerwear.',
          sub: '0.6 – 0.8 mm',
          temper: 'Thin & Silky',
          tensile: '> 120 N/cm²',
          tear: '> 25 N',
          flex: '80,000 Cycles Bally',
          rub: 'Dry 600+ / Wet 350+ (ISO 11640)',
          app: 'Wallet Interior Billfolds, Handbag Liners & Keepsake Jewelry Chests'
        }
      ]
    }
  ]);

  // ===========================================================================
  // 4. UI CONTROLLERS (Drawer, RFQ Spec Modal, Leather Formulation Tabs)
  // ===========================================================================
  function toggleDrawer(open) {
    var drawer = document.getElementById('atelier-drawer');
    var overlay = document.getElementById('drawer-overlay');
    if (!drawer || !overlay) return;
    var shouldOpen = Boolean(open);
    drawer.classList.toggle('active', shouldOpen);
    overlay.classList.toggle('active', shouldOpen);
    document.body.style.overflow = shouldOpen ? 'hidden' : '';
  }

  var _rfqOpenedAt = Date.now();
  var DISPOSABLE_EMAIL_DOMAINS = new Set([
    'mailinator.com', 'guerrillamail.com', '10minutemail.com', 'temp-mail.org',
    'tempmail.com', 'yopmail.com', 'throwawaymail.com', 'trashmail.com', 'getnada.com'
  ]);

  function openRFQ() {
    var modal = document.getElementById('rfq-modal');
    _rfqOpenedAt = Date.now();
    var ctaName = document.getElementById('cta-name');
    var ctaEmail = document.getElementById('cta-email');
    var rfqName = document.getElementById('rfq-name');
    var rfqEmail = document.getElementById('rfq-email');
    if (ctaName && rfqName && !rfqName.value && ctaName.value) rfqName.value = ctaName.value;
    if (ctaEmail && rfqEmail && !rfqEmail.value && ctaEmail.value) rfqEmail.value = ctaEmail.value;
    if (modal) modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeRFQ() {
    var modal = document.getElementById('rfq-modal');
    if (modal) modal.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  function validateRFQForm() {
    var form = document.getElementById('rfq-form');
    if (!form) return false;
    var hpEl = document.getElementById('rfq-website-hp');
    if (hpEl && String(hpEl.value || '').trim() !== '') {
      return false; // Anti-bot honeypot triggered
    }
    if ((Date.now() - _rfqOpenedAt) < 400) {
      return false; // Automated rapid-submit guard
    }
    if (typeof form.reportValidity === 'function' && !form.reportValidity()) {
      return false;
    }
    var emailEl = document.getElementById('rfq-email');
    if (emailEl) {
      var emailVal = sanitizeSingleLine(emailEl.value, 150).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal)) {
        emailEl.focus();
        return false;
      }
      var domain = emailVal.split('@')[1] || '';
      if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
        emailEl.focus();
        return false;
      }
    }
    return true;
  }

  function getRFQPayload() {
    var catChip = document.querySelector('#rfq-category-chips .rfq-chip.active');
    var volChip = document.querySelector('#rfq-volume-chips .rfq-chip.active');
    var finishChip = document.querySelector('#rfq-finish-chips .rfq-chip.active');
    var rawCat = catChip && catChip.dataset ? catChip.dataset.val : '';
    var rawVol = volChip && volChip.dataset ? volChip.dataset.val : '';
    var rawFinish = finishChip && finishChip.dataset ? sanitizeSingleLine(finishChip.dataset.val, 80) : '';

    var category = ALLOWED_CATEGORIES.has(rawCat) ? rawCat : 'Executive Luggage & Bags';
    var volume = ALLOWED_VOLUMES.has(rawVol) ? rawVol : '50 - 200 Units (Boutique / Pilot)';

    var nameEl = document.getElementById('rfq-name');
    var companyEl = document.getElementById('rfq-company');
    var emailEl = document.getElementById('rfq-email');
    var phoneEl = document.getElementById('rfq-phone');
    var destEl = document.getElementById('rfq-destination');
    var notesEl = document.getElementById('rfq-notes');
    var hpEl = document.getElementById('rfq-website');

    var baseNotes = sanitizeMultiLine(notesEl && notesEl.value, 1000);
    var combinedNotes = rawFinish
      ? ('Preferred Grade: ' + rawFinish + (baseNotes ? ' | ' + baseNotes : ''))
      : baseNotes;

    return {
      category: category,
      volume: volume,
      name: sanitizeSingleLine(nameEl && nameEl.value, 100) || 'Prospective Partner',
      company: sanitizeSingleLine(companyEl && companyEl.value, 120) || 'Global Brand',
      email: sanitizeSingleLine(emailEl && emailEl.value, 150),
      phone: sanitizeSingleLine(phoneEl && phoneEl.value, 32),
      destination: sanitizeSingleLine(destEl && destEl.value, 120) || 'Dhaka / FOB',
      notes: combinedNotes,
      website: hpEl ? String(hpEl.value || '').trim() : ''
    };
  }

  function handleDirectInquirySubmit(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    var form = document.getElementById('direct-inquiry-form');
    var fb = document.getElementById('cta-form-feedback');
    if (!form) return;
    var hpEl = document.getElementById('cta-website-hp');
    if (hpEl && String(hpEl.value || '').trim() !== '') return;
    if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;

    var nameEl = document.getElementById('cta-name');
    var emailEl = document.getElementById('cta-email');
    var budgetEl = document.getElementById('cta-budget');
    var detailsEl = document.getElementById('cta-details');

    var emailVal = emailEl ? sanitizeSingleLine(emailEl.value, 150).toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal) || DISPOSABLE_EMAIL_DOMAINS.has(emailVal.split('@')[1] || '')) {
      if (fb) fb.textContent = 'Please provide a valid business email address.';
      if (emailEl) emailEl.focus();
      return;
    }

    var senderName = sanitizeSingleLine(nameEl && nameEl.value, 100) || 'Executive Partner';
    var budget = sanitizeSingleLine(budgetEl && budgetEl.value, 100) || 'Custom B2B Allocation';
    var details = sanitizeMultiLine(detailsEl && detailsEl.value, 800);

    persistRFQToAtelierServer({
      category: 'Executive Luggage & Bags',
      volume: '50 - 200 Units (Boutique / Pilot)',
      name: senderName,
      company: 'Direct Executive Inquiry',
      email: emailVal,
      phone: '+8801842448883',
      destination: 'Direct Meeting Request',
      notes: 'Budget Tier: ' + budget + (details ? ' | Details: ' + details : ''),
      website: ''
    }, 'schedule-meeting');

    if (fb) {
      fb.textContent = 'Meeting request prepared for Waliullah Basher — opening direct executive desk.';
    }

    var msg =
      '*RAW CORPORATION · EXECUTIVE MEETING REQUEST*\n' +
      '━━━━━━━━━━━━━━━━━━━━\n' +
      '• *Name:* ' + senderName + '\n' +
      '• *Email:* ' + emailVal + '\n' +
      '• *Project Budget:* ' + budget + '\n' +
      (details ? '• *Project Details:* ' + details + '\n' : '') +
      '━━━━━━━━━━━━━━━━━━━━\n' +
      '_Requested via Want To Discuss With Me consultation desk._';
    window.open('https://wa.me/8801842448883?text=' + encodeURIComponent(msg), '_blank', 'noopener,noreferrer');
  }

  function persistRFQToAtelierServer(p, channel) {
    var fb = document.getElementById('rfq-server-feedback');
    if (p.website) return Promise.resolve(null);
    return fetch('/api/rfq', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      keepalive: true,
      body: JSON.stringify({
        category: p.category,
        volume: p.volume,
        name: p.name,
        company: p.company,
        email: p.email,
        phone: p.phone,
        destination: p.destination,
        notes: p.notes,
        channel: channel,
        website: p.website
      })
    }).then(function (r) {
      return r.ok ? r.json() : null;
    }).then(function (res) {
      if (fb && res && res.ok && res.refNo) {
        fb.textContent = 'Commission logged cleanly · Reference: ' + res.refNo;
      }
      return res;
    }).catch(function () {
      return null;
    });
  }

  function handleRFQSubmit(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    if (!validateRFQForm()) return;
    var p = getRFQPayload();
    if (p.website) return;
    persistRFQToAtelierServer(p, 'whatsapp');
    var msg =
      '*RAW CORPORATION: BESPOKE ATELIER COMMISSION*\n' +
      '━━━━━━━━━━━━━━━━━━━━\n' +
      '• *Buyer:* ' + p.name + '\n' +
      '• *Company:* ' + p.company + '\n' +
      '• *Scope:* ' + p.category + '\n' +
      '• *Volume:* ' + p.volume + '\n' +
      '• *Destination:* ' + p.destination + '\n' +
      '• *Email:* ' + p.email + ' | *Phone:* ' + p.phone + '\n' +
      (p.notes ? '• *Notes:* ' + p.notes + '\n' : '') +
      '━━━━━━━━━━━━━━━━━━━━\n' +
      '_Dispatched via official digital atelier spec builder._';
    var whatsappUrl = 'https://wa.me/8801842448883?text=' + encodeURIComponent(msg);
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    closeRFQ();
  }

  function submitViaEmail() {
    if (!validateRFQForm()) return;
    var p = getRFQPayload();
    if (p.website) return;
    persistRFQToAtelierServer(p, 'email');
    var subject = 'B2B RFQ Inquiry: ' + p.company + ' (' + p.category + ')';
    var body =
      'Dear Waliullah Basher & RAW Corporation Engineering Team,\n\n' +
      'We would like to request counter-samples and formal price quotation for:\n\n' +
      '• Company / Brand: ' + p.company + '\n' +
      '• Contact Person: ' + p.name + '\n' +
      '• Corporate Email: ' + p.email + '\n' +
      '• WhatsApp / Phone: ' + p.phone + '\n' +
      '• Product Scope: ' + p.category + '\n' +
      '• Target Volume: ' + p.volume + '\n' +
      '• Port / Destination: ' + p.destination + '\n\n' +
      'Project Specification Notes:\n' +
      (p.notes || 'Please share standard swatch book, counter-sample lead time, and FOB price breakdown.') +
      '\n\nSincerely,\n' + p.name + '\n' + p.company;
    window.location.href =
      'mailto:waliullah.basher@rawcorporation.com.bd?subject=' +
      encodeURIComponent(subject) +
      '&body=' +
      encodeURIComponent(body);
    closeRFQ();
  }

  function switchLeatherSet(index) {
    var idxNum = Number(index);
    if (!Number.isInteger(idxNum) || idxNum < 0 || idxNum >= LEATHER_SETS.length) return;
    var data = LEATHER_SETS[idxNum];
    if (!data || !ALLOWED_SCAN_PAGES.has(data.page)) return;

    var tabBtns = document.querySelectorAll('.mat-tab-btn-5');
    tabBtns.forEach(function (btn, i) {
      btn.classList.toggle('active', i === idxNum);
    });

    var subEl = document.getElementById('spec-header-sub');
    var titleEl = document.getElementById('spec-header-title');
    var badgeEl = document.getElementById('spec-header-badge');
    if (subEl) subEl.textContent = data.sub;
    if (titleEl) titleEl.textContent = data.title;
    if (badgeEl && data.badge) badgeEl.textContent = data.badge;

    var listEl = document.getElementById('spec-leathers-list');
    if (listEl) {
      listEl.textContent = '';
      data.leathers.forEach(function (l, idx) {
        var cleanName = String(l.name || '').replace(/^\d+\.\s*/, '');
        var cleanCode = String(l.code || '').replace(/^STYLE:\s*/i, '');
        var card = document.createElement('article');
        card.className = 'mat-specimen-card';

        var imgWrap = document.createElement('div');
        imgWrap.className = 'mat-specimen-img-wrap';
        var img = document.createElement('img');
        img.className = 'mat-specimen-img';
        img.setAttribute('src', l.swatchImg || 'extracted_assets/leather_swatches/leather_01_printed.png');
        img.setAttribute('alt', cleanName + ' Macro Specimen');
        img.setAttribute('loading', 'eager');
        img.setAttribute('decoding', 'async');
        var codeBadge = document.createElement('span');
        codeBadge.className = 'mat-specimen-code';
        codeBadge.textContent = cleanCode;
        imgWrap.appendChild(img);
        imgWrap.appendChild(codeBadge);

        var metaRow = document.createElement('div');
        metaRow.className = 'mat-specimen-meta';
        var specNum = document.createElement('span');
        specNum.textContent = 'Specimen ' + String(idx + 1).padStart(2, '0');
        var specStd = document.createElement('span');
        specStd.textContent = 'ISO 3376 · REACH';
        metaRow.appendChild(specNum);
        metaRow.appendChild(specStd);

        var h4 = document.createElement('h4');
        h4.className = 'mat-specimen-title';
        h4.textContent = cleanName;

        var descP = document.createElement('p');
        descP.className = 'mat-specimen-desc';
        descP.textContent = l.desc;

        var metricsBox = document.createElement('div');
        metricsBox.className = 'mat-specimen-specs';
        [
          ['Thickness', l.sub],
          ['Temper', l.temper],
          ['Tensile', l.tensile || '> 180 N/cm²'],
          ['Tear Load', l.tear || '> 35 N']
        ].forEach(function (m) {
          var cell = document.createElement('div');
          cell.className = 'mat-specimen-spec-cell';
          var k = document.createElement('span');
          k.className = 'mat-spec-k';
          k.textContent = m[0];
          var v = document.createElement('strong');
          v.className = 'mat-spec-v';
          v.textContent = m[1];
          cell.appendChild(k);
          cell.appendChild(v);
          metricsBox.appendChild(cell);
        });

        var appRow = document.createElement('div');
        appRow.className = 'mat-specimen-app';
        var appLbl = document.createElement('strong');
        appLbl.textContent = 'Ideal For: ';
        var appVal = document.createTextNode(l.app);
        appRow.appendChild(appLbl);
        appRow.appendChild(appVal);

        card.appendChild(imgWrap);
        card.appendChild(metaRow);
        card.appendChild(h4);
        card.appendChild(descP);
        card.appendChild(metricsBox);
        card.appendChild(appRow);
        listEl.appendChild(card);
      });
    }
  }

  // Expose read-only controller references for diagnostics without allowing mutation
  Object.defineProperties(window, {
    toggleDrawer: { value: toggleDrawer, writable: false, configurable: false },
    openRFQ: { value: openRFQ, writable: false, configurable: false },
    closeRFQ: { value: closeRFQ, writable: false, configurable: false },
    switchLeatherSet: { value: switchLeatherSet, writable: false, configurable: false }
  });

  // ===========================================================================
  // 5. DOM EVENT BINDINGS (Zero Inline Event Attributes Required)
  // ===========================================================================
  function initAtelier() {
    document.documentElement.style.scrollBehavior = 'smooth';

    // Safe ID-based smooth anchor scrolling (immune to CSS selector injection)
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener('click', function (e) {
        var href = anchor.getAttribute('href');
        if (href && href.length > 1) {
          var target = document.getElementById(href.slice(1));
          if (target) {
            e.preventDefault();
            var topY = target.getBoundingClientRect().top + window.scrollY - 64;
            window.scrollTo({ top: Math.max(0, topY), behavior: 'smooth' });
          }
        }
      });
    });

    // Drawer open / close controls
    document.querySelectorAll('.menu-trigger-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        toggleDrawer(true);
      });
    });
    var overlay = document.getElementById('drawer-overlay');
    if (overlay) {
      overlay.addEventListener('click', function () {
        toggleDrawer(false);
      });
    }
    document.querySelectorAll('.drawer-close-btn, #atelier-drawer .drawer-nav-item').forEach(function (el) {
      el.addEventListener('click', function () {
        toggleDrawer(false);
      });
    });

    // Pillar cards external URBAIN navigation (validated against strict origin whitelist)
    document.querySelectorAll('.pillar-card[data-urbain-url]').forEach(function (card) {
      card.addEventListener('click', function (e) {
        if (e.target && e.target.closest('a')) return;
        var targetUrl = card.getAttribute('data-urbain-url');
        if (targetUrl) safeOpenUrbainUrl(targetUrl);
      });
    });

    // URBAIN green suite click portal
    var urbainSuite = document.getElementById('urbain-suite');
    if (urbainSuite) {
      urbainSuite.addEventListener('click', function (e) {
        if (e.target && e.target.closest('a')) return;
        safeOpenUrbainUrl('https://www.urbain.com.bd/');
      });
    }

    // Master Leather Formulations 5-tab switcher
    document.querySelectorAll('.mat-tab-btn-5[data-leather-set]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchLeatherSet(Number(btn.getAttribute('data-leather-set')));
      });
    });

    // RFQ Modal triggers, chips, and validated submissions
    document.querySelectorAll('.btn-trigger-rfq').forEach(function (btn) {
      btn.addEventListener('click', openRFQ);
    });
    document.querySelectorAll('#rfq-modal .modal-backdrop, #rfq-modal .rfq-close').forEach(function (el) {
      el.addEventListener('click', closeRFQ);
    });
    document.querySelectorAll('#rfq-category-chips .rfq-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.querySelectorAll('#rfq-category-chips .rfq-chip').forEach(function (c) {
          c.classList.remove('active');
        });
        chip.classList.add('active');
      });
    });
    document.querySelectorAll('#rfq-volume-chips .rfq-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.querySelectorAll('#rfq-volume-chips .rfq-chip').forEach(function (c) {
          c.classList.remove('active');
        });
        chip.classList.add('active');
      });
    });
    document.querySelectorAll('#rfq-finish-chips .rfq-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.querySelectorAll('#rfq-finish-chips .rfq-chip').forEach(function (c) {
          c.classList.remove('active');
        });
        chip.classList.add('active');
      });
    });
    var directForm = document.getElementById('direct-inquiry-form');
    if (directForm) {
      directForm.addEventListener('submit', handleDirectInquirySubmit);
    }
    var rfqForm = document.getElementById('rfq-form');
    if (rfqForm) {
      rfqForm.addEventListener('submit', handleRFQSubmit);
    }
    var emailSubmitBtn = document.getElementById('rfq-email-submit-btn');
    if (emailSubmitBtn) {
      emailSubmitBtn.addEventListener('click', submitViaEmail);
    }

    // Escape key closes drawer & RFQ modal
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        toggleDrawer(false);
        closeRFQ();
      }
    });

    // IntersectionObserver scroll reveal
    var revealElements = document.querySelectorAll('.reveal-on-scroll');
    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) entry.target.classList.add('is-visible');
          });
        },
        { threshold: 0.02, rootMargin: '120px 0px' }
      );
      revealElements.forEach(function (el) {
        observer.observe(el);
      });
    } else {
      revealElements.forEach(function (el) {
        el.classList.add('is-visible');
      });
    }

    // Morphing sticky water-glass header
    function handleHeaderScroll() {
      var header = document.getElementById('site-header');
      if (!header) return;
      var scrollY = window.pageYOffset || window.scrollY || document.documentElement.scrollTop || 0;
      header.classList.toggle('scrolled', scrollY > 25);
    }
    window.addEventListener('scroll', handleHeaderScroll, { passive: true });
    document.addEventListener('scroll', handleHeaderScroll, { passive: true });
    window.addEventListener('pageshow', function (ev) {
      if (ev && ev.persisted) handleHeaderScroll();
    });
    handleHeaderScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAtelier);
  } else {
    initAtelier();
  }
})();
