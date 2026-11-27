# RAW Corporation & URBAIN — Multi-Device Responsive Simulator

A lightweight, zero-dependency, high-fidelity responsive device simulator engineered specifically for previewing and testing the **RAW Corporation** atelier website and **URBAIN** couture collections across mobile and tablet hardware.

---

## 📱 Supported Devices

### Android Smartphones
- **Samsung Galaxy S24 Ultra**: `412 × 915 px` (DPR 3.5x, Centered Punch-Hole, Slim Bezel)
- **Samsung Galaxy S24**: `360 × 780 px` (DPR 3x, Centered Punch-Hole)
- **Google Pixel 8 / 9 Pro**: `412 × 924 px` (DPR 3.5x, Centered Punch-Hole)
- **Google Pixel 8a**: `393 × 851 px` (DPR 2.75x, Compact Flagship)

### Apple Smartphones
- **iPhone 16 Pro**: `393 × 852 px` (DPR 3x, Interactive Dynamic Island)
- **iPhone 16 Pro Max**: `430 × 932 px` (DPR 3x, Max Viewport Dynamic Island)

### Tablets & iPads
- **Apple iPad Pro 11"**: `834 × 1194 px` (DPR 2x, Uniform Edge Bezel)
- **Apple iPad Mini (6th Gen)**: `744 × 1133 px` (DPR 2x, Compact Canvas)
- **Samsung Galaxy Tab S9**: `800 × 1280 px` (DPR 2x, 16:10 Widescreen)
- **Samsung Galaxy Tab S9 Ultra**: `1100 × 1760 px` (DPR 2x, Ultra-Large Tablet Viewport)

---

## ⚡ Core Features

1. **One-Click Page Navigation**:
   - `🏠 Home (index.html)`: Full RAW Corporation Atelier & Institutional Portfolio
   - `🧥 URBAIN Jackets (jackets.html)`: 6 Bespoke Runway Jackets & Technical Specs
   - `💼 Bags (bags.html)`: 19 Pages of Master Leather Luggage & Backpacks
   - `👛 Wallets (wallets.html)`: 6 Pages of Artisan Wallets & Small Leather Goods
   - `🎒 Belts & Trims (accessories.html)`: Handcrafted Belts, Dopp Kits, Denim Patches & Labels
   - `Custom URL / File`: Load any local HTML file or remote web URL

2. **Orientation Switching**:
   - Seamlessly toggle between **Portrait (Vertical)** and **Landscape (Horizontal)** modes with instant layout reflow.

3. **Smart Auto-Fit & Zoom Controls**:
   - **Fit**: Automatically scales the device frame to perfectly fit inside your current browser window, making large tablets like iPad Pro and Tab S9 easy to inspect on laptops.
   - **Manual Presets**: `50%`, `75%`, `100%`.

4. **Realistic Hardware Bezels**:
   - Authentic CSS-rendered chassis with side volume/power buttons, corner radiuses, dynamic islands, and punch-hole camera cutouts.
   - **Frame Toggle**: Turn hardware frames on or off for a clean frameless viewport.

5. **Side-by-Side Dual Comparison Mode**:
   - Compare iPhone vs. Samsung or Phone vs. iPad simultaneously in real-time.

6. **Keyboard Shortcuts**:
   - `[R]`: Rotate orientation (Portrait ↔ Landscape)
   - `[F]`: Toggle hardware frames (Bezel On / Off)
   - `[D]`: Toggle side-by-side Dual Compare mode
   - `[0]`: Reset zoom to Fit Screen

---

## 🚀 How to Run Locally

If you are running the local development server:
```bash
python3 -m http.server 8765
```
Open your browser and navigate to:
- Direct Simulator URL: `http://localhost:8765/simulator/index.html`
- Or Root Redirect: `http://localhost:8765/simulator.html`

---

## 📦 How to Push to GitHub

To commit and push this entire repository including the simulator to your GitHub:

```bash
# 1. Initialize git (if not already initialized)
git init

# 2. Add all files
git add .

# 3. Commit
git commit -m "feat: complete luxury atelier digital presence and responsive multi-device simulator"

# 4. Link your GitHub remote repository
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPOSITORY_NAME>.git

# 5. Push to main branch
git branch -M main
git push -u origin main
```

---

## 🌐 Deploy to GitHub Pages

To make the simulator and website accessible online for clients:
1. In your GitHub repository, go to **Settings** → **Pages**.
2. Under **Build and deployment** → **Branch**, select `main` and `/ (root)`.
3. Click **Save**.
4. Your simulator will be live at:
   `https://<YOUR_USERNAME>.github.io/<YOUR_REPOSITORY_NAME>/simulator/`
