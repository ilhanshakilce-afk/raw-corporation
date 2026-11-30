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
          code: 'STYLE: RL6PL2301',
          desc: 'Full-grain cowhide embossed under calibrated hydraulic plates at 85°C. Micro-pebble grain holds crisp architectural structure and shrugs off everyday scuffs and abrasion.',
          sub: '1.2 – 1.4 mm',
          temper: 'Medium-Firm Hand',
          tensile: '> 220 N/cm² (ISO 3376)',
          tear: '> 45 N (ISO 3377-2)',
          flex: '50,000 Cycles Bally',
          rub: 'Dry 500+ / Wet 200+ (ISO 11640)',
          app: 'Structured Executive Briefcases, Hard-Shell Totes & Organizers'
        },
        {
          name: '2. Aniline Leather',
          code: 'STYLE: RL6AL2302',
          desc: 'Drum-dyed straight through with transparent organic oils—zero plastic spray or heavy cover. Open-pore grain breathes freely and develops a magnificent bespoke patina.',
          sub: '1.1 – 1.3 mm',
          temper: 'Buttery Soft Pliable',
          tensile: '> 165 N/cm² (ISO 3376)',
          tear: '> 35 N (ISO 3377-2)',
          flex: '100,000 Cycles Bally',
          rub: 'Dry 300+ / Wet 100+ (ISO 11640)',
          app: 'URBAIN Runway Outerwear, Bespoke Vests & Driving Gloves'
        },
        {
          name: '3. Brushed Leather',
          code: 'STYLE: RL6BL2303',
          desc: 'Grain lightly buffed by hand across oscillating wheels and sealed with natural carnauba wax. Leaves a refined satin sheen that diffuses boardroom glare.',
          sub: '1.3 – 1.5 mm',
          temper: 'Balanced Firm Hand',
          tensile: '> 195 N/cm² (ISO 3376)',
          tear: '> 42 N (ISO 3377-2)',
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
          code: 'STYLE: RL6PL2304',
          desc: 'Coated with a crystal-clear mirror-gloss polyurethane lacquer. Completely waterproof and stain-impervious, formulated to flex without micro-cracking.',
          sub: '1.1 – 1.3 mm',
          temper: 'Resilient Spring',
          tensile: '> 210 N/cm² (ISO 3376)',
          tear: '> 40 N (ISO 3377-2)',
          flex: '50,000 Cycles Bally',
          rub: 'Dry 1,000+ / Wet 500+ (ISO 11640)',
          app: 'Evening Clutches, Runway Trims & High-Gloss Accent Panels'
        },
        {
          name: '2. Pigmented Leather',
          code: 'STYLE: RL6PL2305',
          desc: 'Finished with cross-linked mineral pigments for uniform color consistency across 10,000+ unit production runs. Maximum UV colorfastness and wipe-clean maintenance.',
          sub: '1.2 – 1.4 mm',
          temper: 'Balanced Hand',
          tensile: '> 230 N/cm² (ISO 3376)',
          tear: '> 50 N (ISO 3377-2)',
          flex: '80,000 Cycles Bally',
          rub: 'Dry 1,000+ / Wet 500+ (ISO 11640)',
          app: 'High-Traffic Corporate Portfolios, Diplomatic Folios & Tech Cases'
        },
        {
          name: '3. Nubuck Leather',
          code: 'STYLE: RL6NL2306',
          desc: 'Top-grain cowhide snuffed with fine diamond abrasive to produce a dense velvet nap. Immersion-treated for hydrophobic water repellency without compromising breathability.',
          sub: '1.3 – 1.5 mm',
          temper: 'Soft & Supple',
          tensile: '> 185 N/cm² (ISO 3376)',
          tear: '> 38 N (ISO 3377-2)',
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
          code: 'STYLE: RL6LL2307',
          desc: 'Bovine hide thermal-bonded with reflective champagne gold and metallic polymer foils. Engineered with high-adhesion interlayers to prevent flex delamination.',
          sub: '1.0 – 1.2 mm',
          temper: 'Flexible Sheen',
          tensile: '> 175 N/cm² (ISO 3376)',
          tear: '> 35 N (ISO 3377-2)',
          flex: '40,000 Cycles Bally',
          rub: 'Dry 400+ / Wet 150+ (ISO 11640)',
          app: 'Couture Edge Piping, Metallic Trims & Limited Runway Accents'
        },
        {
          name: '2. Suede Leather',
          code: 'STYLE: RL6SL2308',
          desc: 'Under-split hide buffed into a silky velvet velour. Deeply absorbs organic dyestuffs for intense, lightfast coloration that stays supple.',
          sub: '1.2 – 1.4 mm',
          temper: 'Silky Velour',
          tensile: '> 160 N/cm² (ISO 3376)',
          tear: '> 40 N (ISO 3377-2)',
          flex: '80,000 Cycles Bally',
          rub: 'Dry 200+ / Wet 50+ (ISO 11640)',
          app: 'Ultra-Luxury Bag Linings, Watch Rolls, Valet Trays & Overshirts'
        },
        {
          name: '3. Milled Leather',
          code: 'STYLE: RL6ML2309',
          desc: 'Tumbled in dry wooden drums for 8 continuous hours. Breaks the grain fibers into a rich pebble texture with relaxed, slouchy drape.',
          sub: '1.4 – 1.6 mm',
          temper: 'Supple Broken-In',
          tensile: '> 210 N/cm² (ISO 3376)',
          tear: '> 48 N (ISO 3377-2)',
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
          code: 'STYLE: RL6PL2310',
          desc: 'Impregnated under heat with melted beef tallow and micro-crystalline waxes. Bending or pulling causes the oils to migrate, creating a dynamic marbled color burst.',
          sub: '1.6 – 1.8 mm',
          temper: 'Rich Waxy Pliable',
          tensile: '> 240 N/cm² (ISO 3376)',
          tear: '> 55 N (ISO 3377-2)',
          flex: '60,000 Cycles Bally',
          rub: 'Dry 400+ / Wet 150+ (ISO 11640)',
          app: 'Heavy Heritage Travel Duffles, Diplomatic Portfolios & Heavy Belts'
        },
        {
          name: '2. Split Leather',
          code: 'STYLE: RL6SL2311',
          desc: 'Dense lower reticular corium hide treated with high-abrasion resin coatings. Exceptionally rigid and tear-resistant for heavy load structural supports.',
          sub: '1.4 – 1.6 mm',
          temper: 'Rigid Structural',
          tensile: '> 220 N/cm² (ISO 3376)',
          tear: '> 52 N (ISO 3377-2)',
          flex: '50,000 Cycles Bally',
          rub: 'Dry 600+ / Wet 300+ (ISO 11640)',
          app: 'Bag Bottom Reinforcements, Structural Gussets & Industrial Tool Rolls'
        },
        {
          name: '3. Vintage Leather',
          code: 'STYLE: RL6VL2312',
          desc: 'Tumbled with antique wash treatments and hand-burnished with dark wax creams. Provides that authentic, storied vintage look straight off the crafting bench.',
          sub: '1.3 – 1.5 mm',
          temper: 'Distressed Waxed',
          tensile: '> 200 N/cm² (ISO 3376)',
          tear: '> 45 N (ISO 3377-2)',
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
          code: 'STYLE: RL6NL2313',
          desc: 'Full-grain lambskin and lightweight calf drum-tanned with rich fat liquors. Unbelievably soft, feather-light, and molds effortlessly to the body.',
          sub: '0.8 – 1.0 mm',
          temper: 'Feather-Soft Drape',
          tensile: '> 145 N/cm² (ISO 3376)',
          tear: '> 30 N (ISO 3377-2)',
          flex: '100,000 Cycles Bally',
          rub: 'Dry 500+ / Wet 200+ (ISO 11640)',
          app: 'URBAIN Couture Jackets, Slim Cardholders & Luxury Pocket Trim'
        },
        {
          name: '2. Crust Leather',
          code: 'STYLE: RL6CL2314',
          desc: 'Naturally drum-tanned and air-dried with zero top coat. Absorbent surface is specifically engineered for custom hand-painting, artisanal patina burnishing, or bespoke dye batches.',
          sub: '1.2 – 1.4 mm',
          temper: 'Natural Firm',
          tensile: '> 200 N/cm² (ISO 3376)',
          tear: '> 45 N (ISO 3377-2)',
          flex: '50,000 Cycles Bally',
          rub: 'Unfinished Raw Crust',
          app: 'Artisan Cobbler Footwear, Hand-Patina Goods & Bespoke Custom Dye Batches'
        },
        {
          name: '3. Lining Leather',
          code: 'STYLE: RL6LL2315',
          desc: 'Ultra-thin calf and goat hide tanned for sweat resistance (ISO 11641 Grade 4-5) and colorfastness. Protects personal contents inside bags and pockets without adding bulk.',
          sub: '0.6 – 0.8 mm',
          temper: 'Thin & Silky',
          tensile: '> 120 N/cm² (ISO 3376)',
          tear: '> 25 N (ISO 3377-2)',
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
    var rawCat = catChip && catChip.dataset ? catChip.dataset.val : '';
    var rawVol = volChip && volChip.dataset ? volChip.dataset.val : '';

    var category = ALLOWED_CATEGORIES.has(rawCat) ? rawCat : 'Executive Luggage & Bags';
    var volume = ALLOWED_VOLUMES.has(rawVol) ? rawVol : '50 - 200 Units (Boutique / Pilot)';

    var nameEl = document.getElementById('rfq-name');
    var companyEl = document.getElementById('rfq-company');
    var emailEl = document.getElementById('rfq-email');
    var phoneEl = document.getElementById('rfq-phone');
    var destEl = document.getElementById('rfq-destination');
    var notesEl = document.getElementById('rfq-notes');
    var hpEl = document.getElementById('rfq-website');

    return {
      category: category,
      volume: volume,
      name: sanitizeSingleLine(nameEl && nameEl.value, 100) || 'Prospective Partner',
      company: sanitizeSingleLine(companyEl && companyEl.value, 120) || 'Global Brand',
      email: sanitizeSingleLine(emailEl && emailEl.value, 150),
      phone: sanitizeSingleLine(phoneEl && phoneEl.value, 32),
      destination: sanitizeSingleLine(destEl && destEl.value, 120) || 'Dhaka / FOB',
      notes: sanitizeMultiLine(notesEl && notesEl.value, 1000),
      website: hpEl ? String(hpEl.value || '').trim() : ''
    };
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
      'mailto:waliullah.basher@raw.com.bd?subject=' +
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

    var scanImg = document.getElementById('mat-scan-img');
    var scanTag = document.getElementById('scan-catalog-tag');
    if (scanImg) {
      scanImg.style.opacity = '0.3';
      setTimeout(function () {
        scanImg.src = 'extracted_assets/leather_swatches/page_hires_' + String(data.page) + '.png';
        scanImg.style.opacity = '1';
      }, 150);
    }
    if (scanTag) {
      scanTag.textContent = 'AUTHENTIC MASTER TANNERY ARCHIVE · SPECIFICATION ' + String(idxNum + 1);
    }

    var subEl = document.getElementById('spec-header-sub');
    var titleEl = document.getElementById('spec-header-title');
    if (subEl) subEl.textContent = data.sub;
    if (titleEl) titleEl.textContent = data.title;

    var listEl = document.getElementById('spec-leathers-list');
    if (listEl) {
      listEl.textContent = '';
      data.leathers.forEach(function (l, idx) {
        var isLast = idx === data.leathers.length - 1;
        var entry = document.createElement('div');
        entry.className = 'dossier-entry';
        entry.style.cssText = isLast
          ? 'padding-bottom: 0; border-bottom: none;'
          : 'padding-bottom: 1rem; border-bottom: 1px solid rgba(20, 20, 18, 0.1);';

        var topRow = document.createElement('div');
        topRow.style.cssText =
          'display: flex; justify-content: space-between; align-items: baseline; gap: 0.75rem; margin-bottom: 0.35rem;';
        var h4 = document.createElement('h4');
        h4.style.cssText =
          "font-family: 'Playfair Display', Georgia, serif; font-size: 1.22rem; color: #141517; font-weight: 600;";
        h4.textContent = l.name;
        var codeSp = document.createElement('span');
        codeSp.style.cssText =
          "font-family: 'Satoshi', -apple-system, sans-serif; font-size: 0.75rem; color: var(--gold-dark); font-weight: 700; letter-spacing: 0.09em; white-space: nowrap;";
        codeSp.textContent = '[' + l.code + ']';
        topRow.appendChild(h4);
        topRow.appendChild(codeSp);

        var descP = document.createElement('p');
        descP.style.cssText = 'font-size: 0.9rem; color: #3F4246; line-height: 1.56; margin-bottom: 0.65rem;';
        descP.textContent = l.desc;

        var metricsBox = document.createElement('div');
        metricsBox.style.cssText =
          'background: #FFFFFF; border: 1px solid rgba(20, 20, 18, 0.09); padding: 0.6rem 0.85rem; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.38rem 1rem; font-size: 0.78rem;';
        [
          ['THICKNESS:', l.sub, '#141517'],
          ['TEMPER:', l.temper, '#141517'],
          ['TENSILE:', l.tensile || '> 180 N/cm²', '#141517'],
          ['TEAR:', l.tear || '> 35 N', '#141517']
        ].forEach(function (m) {
          var d = document.createElement('div');
          var k = document.createElement('span');
          k.style.cssText = 'color: var(--gold-dark); font-weight: 700; letter-spacing: 0.06em;';
          k.textContent = m[0] + ' ';
          var v = document.createElement('strong');
          v.style.color = m[2];
          v.textContent = m[1];
          d.appendChild(k);
          d.appendChild(v);
          metricsBox.appendChild(d);
        });

        var appRow = document.createElement('div');
        appRow.style.cssText = 'margin-top: 0.5rem; font-size: 0.82rem; color: #555;';
        var appLbl = document.createElement('span');
        appLbl.style.cssText = 'font-style: italic; color: #777;';
        appLbl.textContent = 'Target Application: ';
        var appVal = document.createElement('strong');
        appVal.style.cssText = 'color: #141517; font-weight: 600;';
        appVal.textContent = l.app;
        appRow.appendChild(appLbl);
        appRow.appendChild(appVal);

        entry.appendChild(topRow);
        entry.appendChild(descP);
        entry.appendChild(metricsBox);
        entry.appendChild(appRow);
        listEl.appendChild(entry);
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
        { threshold: 0.12 }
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
