# STAY RARE. NEVER BASIC. — Single-Product Store

A mobile-first, zero-build online storefront for the **Oversized Chocolate-Brown Tee** (₹599, sizes S–XXL).

## Quick Customization (`script.js`)

All editable settings live at the top of `script.js` inside `STORE_CONFIG`:

1. **Your Product Photos**: Replace these 4 files inside `assets/`:
   - `assets/tee-front.jpg`
   - `assets/tee-back.jpg`
   - `assets/tee-flatlay.jpg`
   - `assets/tee-detail.jpg`
   *(Keep 3:4 portrait aspect ratio for the sharpest look.)*
2. **Live Online Payments (Razorpay)**: Paste your Razorpay Key ID into `razorpayKeyId` (e.g. `"rzp_live_xxxxxxxxxxxx"`). While blank, checkout uses an interactive demo UPI/Card/NetBanking preview so customers/testers don't get charged.
3. **WhatsApp Order Confirmation**: Add your 10-digit WhatsApp Business number with country code into `whatsappNumber` (e.g. `"919876543210"`).
4. **Receive Orders Automatically**: Optionally paste a Google Apps Script, Formspree, or Make.com webhook URL into `orderWebhookUrl` to log every placed order (Name, Phone, Address, Pincode, Size, Qty, Payment mode).
5. **COD Handling Fee**: Change `codFee: 0` to `49` if you want to charge a Cash on Delivery fee.

## Deploy (No Build Step Needed)

Because this is pure HTML/CSS/JS, upload the `stay-rare-store` folder to any static host:
- **Netlify Drop**: Drag the folder onto https://app.netlify.com/drop for an instant live HTTPS link.
- **GitHub Pages**: Push to a GitHub repo and enable Pages from `main` / root.
- **Vercel**: Import the GitHub repo (Framework Preset: *Other*).
