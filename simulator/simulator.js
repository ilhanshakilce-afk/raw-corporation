/**
 * RAW CORPORATION & URBAIN — MULTI-DEVICE RESPONSIVE SIMULATOR
 * Real-time Hardware Emulation Engine with Dead-Center Scaler Architecture
 */

(function() {
  'use strict';

  // ===========================================================================
  // 1. DEVICE SPECIFICATIONS DATABASE
  // ===========================================================================
  const DEVICES = {
    // --- Apple iPhone ---
    'iphone16pro': {
      id: 'iphone16pro',
      name: 'iPhone 16 Pro',
      brand: 'apple',
      category: 'phone',
      width: 393,
      height: 852,
      dpr: 3,
      bezelRadius: 52,
      notchType: 'dynamic-island',
      badge: '393 × 852'
    },
    'iphone16promax': {
      id: 'iphone16promax',
      name: 'iPhone 16 Pro Max',
      brand: 'apple',
      category: 'phone',
      width: 430,
      height: 932,
      dpr: 3,
      bezelRadius: 54,
      notchType: 'dynamic-island',
      badge: '430 × 932'
    },

    // --- Samsung Galaxy Phones ---
    'samsungs24ultra': {
      id: 'samsungs24ultra',
      name: 'Samsung Galaxy S24 Ultra',
      brand: 'samsung',
      category: 'phone',
      width: 412,
      height: 915,
      dpr: 3.5,
      bezelRadius: 36,
      notchType: 'punch-hole',
      badge: '412 × 915'
    },
    'samsungs24': {
      id: 'samsungs24',
      name: 'Samsung Galaxy S24',
      brand: 'samsung',
      category: 'phone',
      width: 360,
      height: 780,
      dpr: 3,
      bezelRadius: 44,
      notchType: 'punch-hole',
      badge: '360 × 780'
    },

    // --- Google Pixel Phones ---
    'pixel8pro': {
      id: 'pixel8pro',
      name: 'Google Pixel 8/9 Pro',
      brand: 'google',
      category: 'phone',
      width: 412,
      height: 924,
      dpr: 3.5,
      bezelRadius: 48,
      notchType: 'punch-hole',
      badge: '412 × 924'
    },
    'pixel8a': {
      id: 'pixel8a',
      name: 'Google Pixel 8a',
      brand: 'google',
      category: 'phone',
      width: 393,
      height: 851,
      dpr: 2.75,
      bezelRadius: 44,
      notchType: 'punch-hole',
      badge: '393 × 851'
    },

    // --- Apple iPads ---
    'ipadpro11': {
      id: 'ipadpro11',
      name: 'iPad Pro 11"',
      brand: 'apple',
      category: 'tablet',
      width: 834,
      height: 1194,
      dpr: 2,
      bezelRadius: 28,
      notchType: 'tablet-camera',
      badge: '834 × 1194'
    },
    'ipadmini': {
      id: 'ipadmini',
      name: 'iPad Mini (6th Gen)',
      brand: 'apple',
      category: 'tablet',
      width: 744,
      height: 1133,
      dpr: 2,
      bezelRadius: 26,
      notchType: 'tablet-camera',
      badge: '744 × 1133'
    },

    // --- Samsung Galaxy Tabs ---
    'galaxytabs9': {
      id: 'galaxytabs9',
      name: 'Samsung Galaxy Tab S9',
      brand: 'samsung',
      category: 'tablet',
      width: 800,
      height: 1280,
      dpr: 2,
      bezelRadius: 26,
      notchType: 'tablet-camera',
      badge: '800 × 1280'
    },
    'galaxytabs9ultra': {
      id: 'galaxytabs9ultra',
      name: 'Samsung Tab S9 Ultra',
      brand: 'samsung',
      category: 'tablet',
      width: 1100,
      height: 1760,
      dpr: 2,
      bezelRadius: 24,
      notchType: 'tablet-camera',
      badge: '1100 × 1760'
    }
  };

  // ===========================================================================
  // 2. SIMULATOR STATE
  // ===========================================================================
  const state = {
    primaryDevice: 'iphone16pro',
    secondaryDevice: 'samsungs24ultra',
    orientation: 'portrait',
    scaleMode: 'fit', // 'fit' or '0.5', '0.67', '0.75', '1.0'
    currentScale: 1.0,
    currentUrl: '../index.html',
    showFrames: true,
    dualMode: false
  };

  // DOM Elements
  const scalerEl = document.getElementById('stage-scaler');
  const stageEl = document.getElementById('devices-stage');
  const workspaceEl = document.getElementById('simulator-workspace');
  const primaryChassisEl = document.getElementById('primary-chassis');
  const secondaryChassisEl = document.getElementById('secondary-chassis');
  const rotateBtn = document.getElementById('btn-rotate');
  const framesBtn = document.getElementById('btn-frames');
  const dualBtn = document.getElementById('btn-dual');
  const reloadBtn = document.getElementById('btn-reload');
  const openTabBtn = document.getElementById('btn-open-tab');
  const customUrlInput = document.getElementById('custom-url-input');
  const secondaryPickerWrap = document.getElementById('secondary-device-picker');
  const secondaryDeviceSelect = document.getElementById('secondary-device-select');

  // Status Metrics Elements
  const metricDeviceEl = document.getElementById('metric-device');
  const metricViewportEl = document.getElementById('metric-viewport');
  const metricOrientationEl = document.getElementById('metric-orientation');
  const metricScaleEl = document.getElementById('metric-scale');
  const metricDprEl = document.getElementById('metric-dpr');

  // ===========================================================================
  // 3. RENDER DEVICE FRAME
  // ===========================================================================
  function createStatusIconsSvg() {
    const svgNS = 'http://www.w3.org/2000/svg';
    const wrap = document.createElement('span');
    wrap.className = 'status-bar-right';

    // Cellular signal bars
    const sig = document.createElementNS(svgNS, 'svg');
    sig.setAttribute('width', '16');
    sig.setAttribute('height', '11');
    sig.setAttribute('viewBox', '0 0 16 11');
    [
      [1, 7, 2.5, 4],
      [5, 5, 2.5, 6],
      [9, 3, 2.5, 8],
      [13, 1, 2.5, 10]
    ].forEach(b => {
      const r = document.createElementNS(svgNS, 'rect');
      r.setAttribute('x', String(b[0]));
      r.setAttribute('y', String(b[1]));
      r.setAttribute('width', String(b[2]));
      r.setAttribute('height', String(b[3]));
      r.setAttribute('rx', '0.8');
      r.setAttribute('fill', '#111215');
      sig.appendChild(r);
    });

    // Wi-Fi icon
    const wifi = document.createElementNS(svgNS, 'svg');
    wifi.setAttribute('width', '15');
    wifi.setAttribute('height', '11');
    wifi.setAttribute('viewBox', '0 0 16 12');
    const wp1 = document.createElementNS(svgNS, 'path');
    wp1.setAttribute('d', 'M1.2 3.8C4.9 0.6 11.1 0.6 14.8 3.8M3.8 6.5C6.2 4.4 9.8 4.4 12.2 6.5');
    wp1.setAttribute('stroke', '#111215');
    wp1.setAttribute('stroke-width', '1.6');
    wp1.setAttribute('stroke-linecap', 'round');
    wp1.setAttribute('fill', 'none');
    const wc = document.createElementNS(svgNS, 'circle');
    wc.setAttribute('cx', '8');
    wc.setAttribute('cy', '9.6');
    wc.setAttribute('r', '1.4');
    wc.setAttribute('fill', '#111215');
    wifi.appendChild(wp1);
    wifi.appendChild(wc);

    // Battery icon
    const bat = document.createElementNS(svgNS, 'svg');
    bat.setAttribute('width', '24');
    bat.setAttribute('height', '12');
    bat.setAttribute('viewBox', '0 0 25 12');
    const body = document.createElementNS(svgNS, 'rect');
    body.setAttribute('x', '0.75');
    body.setAttribute('y', '1');
    body.setAttribute('width', '20.5');
    body.setAttribute('height', '10');
    body.setAttribute('rx', '2.8');
    body.setAttribute('stroke', '#111215');
    body.setAttribute('stroke-opacity', '0.45');
    body.setAttribute('stroke-width', '1.2');
    body.setAttribute('fill', 'none');
    const fill = document.createElementNS(svgNS, 'rect');
    fill.setAttribute('x', '2.5');
    fill.setAttribute('y', '2.6');
    fill.setAttribute('width', '15.5');
    fill.setAttribute('height', '6.8');
    fill.setAttribute('rx', '1.5');
    fill.setAttribute('fill', '#111215');
    const cap = document.createElementNS(svgNS, 'path');
    cap.setAttribute('d', 'M22.5 4.2C23.3 4.5 23.8 5.2 23.8 6C23.8 6.8 23.3 7.5 22.5 7.8V4.2Z');
    cap.setAttribute('fill', '#111215');
    cap.setAttribute('fill-opacity', '0.45');
    bat.appendChild(body);
    bat.appendChild(fill);
    bat.appendChild(cap);

    wrap.appendChild(sig);
    wrap.appendChild(wifi);
    wrap.appendChild(bat);
    return wrap;
  }

  function renderDevice(chassisEl, deviceId) {
    const dev = DEVICES[deviceId];
    if (!dev || !chassisEl) return;

    const isLandscape = (state.orientation === 'landscape');
    const screenWidth = isLandscape ? dev.height : dev.width;
    const screenHeight = isLandscape ? dev.width : dev.height;

    const frameEl = chassisEl.querySelector('.device-frame');
    const screenBoxEl = chassisEl.querySelector('.device-screen-box');
    const iframeEl = chassisEl.querySelector('.device-iframe');
    const labelTitleEl = chassisEl.querySelector('.device-label-title');
    const labelMetaEl = chassisEl.querySelector('.device-label-meta');

    // Update Frame and Screen Box dimensions
    screenBoxEl.style.width = screenWidth + 'px';
    screenBoxEl.style.height = screenHeight + 'px';

    if (dev.category === 'tablet') {
      frameEl.classList.add('tablet-frame');
    } else {
      frameEl.classList.remove('tablet-frame');
    }

    // Set Frame classes
    if (!state.showFrames) {
      frameEl.classList.add('frameless');
    } else {
      frameEl.classList.remove('frameless');
      frameEl.style.borderRadius = (dev.bezelRadius + 8) + 'px';
      screenBoxEl.style.borderRadius = dev.bezelRadius + 'px';
    }

    // Setup Realistic Native System Status Bar (Clock + Notch/Punch-Hole + Signal/WiFi/Battery) ABOVE Webview
    let statusBarEl = screenBoxEl.querySelector('.device-status-bar');
    if (!statusBarEl) {
      statusBarEl = document.createElement('div');
      statusBarEl.className = 'device-status-bar';
      const leftSpan = document.createElement('span');
      leftSpan.className = 'status-bar-left';
      leftSpan.textContent = '9:41';
      statusBarEl.appendChild(leftSpan);
      statusBarEl.appendChild(createStatusIconsSvg());
      screenBoxEl.insertBefore(statusBarEl, iframeEl);
    }

    statusBarEl.className = 'device-status-bar';
    if (dev.category === 'tablet') {
      statusBarEl.classList.add('status-tablet');
    } else if (dev.brand === 'apple') {
      statusBarEl.classList.add('status-ios');
    } else {
      statusBarEl.classList.add('status-android');
    }
    statusBarEl.style.display = (state.showFrames && !isLandscape) ? 'flex' : 'none';

    // Setup Notch / Cutout (Sits cleanly inside the System Status Bar, matching real Safari/Chrome!)
    let notchEl = screenBoxEl.querySelector('.notch-element');
    if (!notchEl) {
      notchEl = document.createElement('div');
      notchEl.className = 'notch-element';
      screenBoxEl.appendChild(notchEl);
    }

    notchEl.className = 'notch-element';
    if (state.showFrames && !isLandscape) {
      if (dev.notchType === 'dynamic-island') {
        notchEl.classList.add('notch-dynamic-island');
      } else if (dev.notchType === 'punch-hole') {
        notchEl.classList.add('notch-punch-hole');
      } else if (dev.notchType === 'tablet-camera') {
        notchEl.classList.add('notch-tablet-camera');
      }
      notchEl.style.display = 'flex';
    } else {
      notchEl.style.display = 'none';
    }

    // Setup Home Indicator Bar
    let homeBarEl = screenBoxEl.querySelector('.home-indicator-bar');
    if (!homeBarEl) {
      homeBarEl = document.createElement('div');
      homeBarEl.className = 'home-indicator-bar';
      screenBoxEl.appendChild(homeBarEl);
    }
    homeBarEl.style.display = (state.showFrames && dev.brand === 'apple') ? 'block' : 'none';

    // Update Label
    if (labelTitleEl) labelTitleEl.textContent = dev.name;
    if (labelMetaEl) {
      labelMetaEl.textContent = `${screenWidth} × ${screenHeight} px • DPR: ${dev.dpr}x • ${dev.brand.toUpperCase()}`;
    }

    // Ensure iframe src (with fresh cache-busting over HTTP so mobile simulator never shows stale HTML)
    if (iframeEl.getAttribute('data-loaded-url') !== state.currentUrl) {
      iframeEl.src = buildFreshIframeUrl(state.currentUrl);
      iframeEl.setAttribute('data-loaded-url', state.currentUrl);
    }
  }

  // ===========================================================================
  // 4. PRECISE UNTOUCHED UNBOUNDED LAYOUT MEASUREMENT
  // ===========================================================================
  function getUnscaledStageDimensions() {
    const pDev = DEVICES[state.primaryDevice];
    const isLandscape = (state.orientation === 'landscape');
    let pWidth = isLandscape ? pDev.height : pDev.width;
    let pHeight = isLandscape ? pDev.width : pDev.height;

    // Bezel and label margins:
    // Frame padding: 12px (phones) or 16px (tablets) on each side + 5px outer box-shadow/border = ~34-42px
    const pExtraX = state.showFrames ? (pDev.category === 'tablet' ? 42 : 34) : 0;
    const pExtraY = state.showFrames ? (pDev.category === 'tablet' ? 42 : 34) : 0;
    const labelHeight = 60; // label height + margin

    let totalWidth = pWidth + pExtraX;
    let totalHeight = pHeight + pExtraY + labelHeight;

    if (state.dualMode) {
      const sDev = DEVICES[state.secondaryDevice];
      let sWidth = isLandscape ? sDev.height : sDev.width;
      let sHeight = isLandscape ? sDev.width : sDev.height;
      const sExtraX = state.showFrames ? (sDev.category === 'tablet' ? 42 : 34) : 0;
      const sExtraY = state.showFrames ? (sDev.category === 'tablet' ? 42 : 34) : 0;

      totalWidth += (sWidth + sExtraX) + 56; // 3.5rem gap
      totalHeight = Math.max(totalHeight, sHeight + sExtraY + labelHeight);
    }

    return { totalWidth, totalHeight };
  }

  // ===========================================================================
  // 5. DEAD-CENTER SCALER BOUNDING LOGIC
  // ===========================================================================
  function applyScale() {
    const { totalWidth, totalHeight } = getUnscaledStageDimensions();

    let scale = 1.0;

    if (state.scaleMode === 'fit') {
      const availWidth = Math.max(workspaceEl.clientWidth - 64, 300);
      const availHeight = Math.max(workspaceEl.clientHeight - 64, 300);

      const scaleX = availWidth / totalWidth;
      const scaleY = availHeight / totalHeight;
      scale = Math.min(scaleX, scaleY, 1.0); // Never upscale beyond 100% in fit mode
      scale = Math.max(scale, 0.15); // Minimum clamp
    } else {
      scale = parseFloat(state.scaleMode) || 1.0;
    }

    state.currentScale = scale;

    // Apply exact unscaled layout size to devices-stage
    stageEl.style.width = totalWidth + 'px';
    stageEl.style.height = totalHeight + 'px';
    stageEl.style.transform = `scale(${scale})`;
    stageEl.style.transformOrigin = 'top left';

    // Apply exact scaled size to scaler wrapper so flexbox centers it dead-center in the window
    if (scalerEl) {
      scalerEl.style.width = Math.round(totalWidth * scale) + 'px';
      scalerEl.style.height = Math.round(totalHeight * scale) + 'px';
    }

    updateMetrics();
  }

  // ===========================================================================
  // 6. METRICS AND UI UPDATE
  // ===========================================================================
  function updateMetrics() {
    const dev = DEVICES[state.primaryDevice];
    const isLandscape = (state.orientation === 'landscape');
    const width = isLandscape ? dev.height : dev.width;
    const height = isLandscape ? dev.width : dev.height;

    if (metricDeviceEl) metricDeviceEl.textContent = dev.name;
    if (metricViewportEl) metricViewportEl.textContent = `${width} × ${height} px`;
    if (metricOrientationEl) metricOrientationEl.textContent = isLandscape ? 'Landscape (Horizontal)' : 'Portrait (Vertical)';
    if (metricScaleEl) metricScaleEl.textContent = `${Math.round(state.currentScale * 100)}%`;
    if (metricDprEl) metricDprEl.textContent = `${dev.dpr}x`;
  }

  function updateSimulator() {
    renderDevice(primaryChassisEl, state.primaryDevice);

    if (state.dualMode) {
      secondaryChassisEl.style.display = 'flex';
      renderDevice(secondaryChassisEl, state.secondaryDevice);
    } else {
      secondaryChassisEl.style.display = 'none';
    }

    applyScale();
  }

  // ===========================================================================
  // 7. EVENT HANDLERS & PUBLIC API
  // ===========================================================================
  function setPrimaryDevice(deviceId) {
    if (!DEVICES[deviceId]) return;
    state.primaryDevice = deviceId;

    document.querySelectorAll('.device-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-device') === deviceId);
    });

    updateSimulator();
  }

  function toggleOrientation() {
    state.orientation = (state.orientation === 'portrait') ? 'landscape' : 'portrait';
    rotateBtn.classList.toggle('active', state.orientation === 'landscape');
    updateSimulator();
  }

  function toggleFrames() {
    state.showFrames = !state.showFrames;
    framesBtn.classList.toggle('active', state.showFrames);
    updateSimulator();
  }

  function toggleDualMode() {
    state.dualMode = !state.dualMode;
    dualBtn.classList.toggle('active', state.dualMode);
    if (secondaryPickerWrap) {
      secondaryPickerWrap.style.display = state.dualMode ? 'inline-flex' : 'none';
    }
    if (state.dualMode && secondaryChassisEl) {
      const secIframe = secondaryChassisEl.querySelector('.device-iframe');
      if (secIframe) secIframe.removeAttribute('data-loaded-url');
    }
    updateSimulator();
  }

  function setScaleMode(mode) {
    state.scaleMode = mode;
    document.querySelectorAll('.scale-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-scale') === String(mode));
    });
    applyScale();
  }

  function buildFreshIframeUrl(url) {
    if (window.location.protocol === 'file:') return url;
    const hashIdx = url.indexOf('#');
    const base = hashIdx >= 0 ? url.slice(0, hashIdx) : url;
    const hash = hashIdx >= 0 ? url.slice(hashIdx) : '';
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}_sim_v=${Date.now()}${hash}`;
  }

  function sanitizeSimulatorUrl(rawUrl) {
    if (!rawUrl) return '../index.html';
    const trimmed = String(rawUrl).trim();
    // Strictly allow ONLY same-origin relative local paths (blocks javascript:, data:, //, http://, https://)
    if (
      trimmed.startsWith('//') ||
      /^[a-zA-Z][a-zA-Z0-9+.-]*:/i.test(trimmed) ||
      trimmed.includes('\\')
    ) {
      console.warn('Blocked external or unsafe URL in simulator:', trimmed);
      return '../index.html';
    }
    const normalized = trimmed.startsWith('../') || trimmed.startsWith('./') || trimmed.startsWith('/')
      ? trimmed
      : '../' + trimmed.replace(/^\/+/, '');
    return normalized;
  }

  function loadPage(rawUrl, tabBtn) {
    const url = sanitizeSimulatorUrl(rawUrl);
    state.currentUrl = url;
    if (customUrlInput) customUrlInput.value = url;

    document.querySelectorAll('button.page-tab-btn').forEach(btn => {
      btn.classList.toggle('active', tabBtn ? (btn === tabBtn) : (btn.getAttribute('data-url') === url));
    });

    // Force fresh reload on both iframes
    const freshSrc = buildFreshIframeUrl(url);
    const iframes = document.querySelectorAll('.device-iframe');
    iframes.forEach(iframe => {
      iframe.src = freshSrc;
      iframe.setAttribute('data-loaded-url', url);
    });
  }

  function reloadIframes() {
    const freshSrc = buildFreshIframeUrl(state.currentUrl);
    const iframes = document.querySelectorAll('.device-iframe');
    iframes.forEach(iframe => {
      iframe.src = freshSrc;
      iframe.setAttribute('data-loaded-url', state.currentUrl);
    });
    if (reloadBtn) {
      reloadBtn.style.transform = 'rotate(360deg)';
      setTimeout(() => { reloadBtn.style.transform = ''; }, 400);
    }
  }

  // ===========================================================================
  // 8. INITIALIZATION & ATTACH EVENTS
  // ===========================================================================
  function init() {
    // Support optional ?url= query parameter (e.g. simulator/index.html?url=../index.html)
    try {
      const params = new URLSearchParams(window.location.search);
      const qUrl = params.get('url') || params.get('page');
      if (qUrl) {
        state.currentUrl = sanitizeSimulatorUrl(qUrl);
        if (customUrlInput) customUrlInput.value = state.currentUrl;
        document.querySelectorAll('.page-tab-btn').forEach(btn => {
          btn.classList.toggle('active', btn.getAttribute('data-url') === state.currentUrl);
        });
      }
    } catch (err) {}

    // Device shelf buttons
    document.querySelectorAll('.device-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-device');
        setPrimaryDevice(id);
      });
    });

    // Secondary device comparison dropdown
    if (secondaryDeviceSelect) {
      secondaryDeviceSelect.addEventListener('change', () => {
        const secId = secondaryDeviceSelect.value;
        if (DEVICES[secId]) {
          state.secondaryDevice = secId;
          updateSimulator();
        }
      });
    }

    // Page tabs (only local data-url buttons; external <a> links open natively)
    document.querySelectorAll('button.page-tab-btn[data-url]').forEach(btn => {
      btn.addEventListener('click', () => {
        const url = btn.getAttribute('data-url');
        loadPage(url, btn);
      });
    });

    // Custom URL Form
    const customUrlForm = document.getElementById('custom-url-form');
    if (customUrlForm) {
      customUrlForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const url = customUrlInput.value.trim();
        if (url) loadPage(url, null);
      });
    }

    // Action buttons
    if (rotateBtn) rotateBtn.addEventListener('click', toggleOrientation);
    if (framesBtn) framesBtn.addEventListener('click', toggleFrames);
    if (dualBtn) dualBtn.addEventListener('click', toggleDualMode);
    if (reloadBtn) reloadBtn.addEventListener('click', reloadIframes);
    if (openTabBtn) {
      openTabBtn.addEventListener('click', () => {
        window.open(state.currentUrl, '_blank', 'noopener');
      });
    }

    // Scale buttons
    document.querySelectorAll('.scale-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const scaleVal = btn.getAttribute('data-scale');
        setScaleMode(scaleVal);
      });
    });

    // Window Resize listener
    window.addEventListener('resize', () => {
      if (state.scaleMode === 'fit') {
        applyScale();
      }
    });

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'r' || e.key === 'R') toggleOrientation();
      if (e.key === 'f' || e.key === 'F') toggleFrames();
      if (e.key === 'd' || e.key === 'D') toggleDualMode();
      if (e.key === '0') setScaleMode('fit');
    });

    // Initial render
    updateSimulator();
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Export to window for external control
  window.AtelierSimulator = {
    setDevice: setPrimaryDevice,
    toggleOrientation,
    toggleFrames,
    toggleDualMode,
    loadPage,
    setScaleMode,
    reload: reloadIframes,
    DEVICES
  };
})();
