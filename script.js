/**
 * STAY RARE. NEVER BASIC. — Single-Product Mobile-First Storefront
 * -----------------------------------------------------------------
 * EASY OWNER CONFIGURATION:
 * Update STORE_CONFIG below to change price, swap photos, connect
 * your live Razorpay key, or set your WhatsApp order number.
 */

const STORE_CONFIG = {
  brandName: "STAY RARE. NEVER BASIC.",
  shortBrand: "STAY RARE.",
  orderPrefix: "SRNB",
  productName: "Oversized Chocolate-Brown Tee",
  colorName: "Rich Chocolate Brown",
  price: 599,
  mrp: 1199,
  codFee: 0, // Set to e.g. 49 to charge a COD handling fee
  maxQty: 10,

  // Replace these 4 files in /assets/ with your own product photos (keep filenames or update paths here)
  images: [
    { src: "assets/tee-front.jpg", alt: "STAY RARE oversized chocolate-brown tee — front view" },
    { src: "assets/tee-back.jpg", alt: "STAY RARE oversized chocolate-brown tee — back drop-shoulder view" },
    { src: "assets/tee-flatlay.jpg", alt: "STAY RARE oversized chocolate-brown tee — flat lay view" },
    { src: "assets/tee-detail.jpg", alt: "STAY RARE oversized chocolate-brown tee — 240 GSM collar detail" },
  ],

  // Leave blank to use the built-in interactive demo payment preview.
  // Paste your Razorpay Key ID (e.g. "rzp_live_xxxxxxxxxxxx" or "rzp_test_xxxxxxxxxxxx") for real UPI/Card payments.
  razorpayKeyId: "",

  // Optional: Your 10-digit WhatsApp Business number with country code (e.g. "919876543210").
  // Leave blank to open WhatsApp's recipient picker with the pre-filled order message.
  whatsappNumber: "",

  // Optional: Webhook URL (e.g. Google Apps Script / Formspree / Make) to receive every placed order as JSON POST.
  orderWebhookUrl: "",

  // Size chart measurements in inches
  sizes: {
    S: { chest: 42, length: 27, shoulder: 20, sleeve: 9.0, fitNote: "Relaxed oversized fit" },
    M: { chest: 44, length: 28, shoulder: 21, sleeve: 9.5, fitNote: "Relaxed oversized fit" },
    L: { chest: 46, length: 29, shoulder: 22, sleeve: 10.0, fitNote: "Signature boxy drop-shoulder" },
    XL: { chest: 48, length: 30, shoulder: 23, sleeve: 10.5, fitNote: "Generous oversized drape" },
    XXL: { chest: 50, length: 31, shoulder: 24, sleeve: 11.0, fitNote: "Extra roomy streetwear cut" },
  },
};

const ORDERS_STORAGE_KEY = "srnb_orders_v1";

const state = {
  currentSlide: 0,
  selectedSize: "M",
  quantity: 1,
  paymentMethod: "online", // "online" | "cod"
  sizeUnit: "in", // "in" | "cm"
  demoPayTab: "upi",
  demoUpiApp: "GPay",
  demoBank: "HDFC Bank",
  pendingOrderDraft: null,
  lastPincodeChecked: "",
  pincodeEta: "3–5 business days",
  toastTimer: null,
};

// Format INR cleanly without decimals
const formatINR = (amount) => `₹${Number(amount).toLocaleString("en-IN")}`;

// Compute order pricing
function getPricing() {
  const subtotal = STORE_CONFIG.price * state.quantity;
  const codFee = state.paymentMethod === "cod" ? STORE_CONFIG.codFee : 0;
  const total = subtotal + codFee;
  return { subtotal, codFee, total };
}

// =========================================================================
// DOM Helpers
// =========================================================================
const $ = (id) => document.getElementById(id);

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 2600);
}

function lockBodyScroll(locked) {
  document.body.classList.toggle("no-scroll", locked);
}

// =========================================================================
// Product Gallery (Swipe, Arrows, Dots, Thumbs, Lightbox)
// =========================================================================
function initGallery() {
  const track = $("gallery-track");
  const counter = $("gallery-counter");
  const prevBtn = $("gallery-prev");
  const nextBtn = $("gallery-next");
  const dots = Array.from(document.querySelectorAll(".gallery-dot"));
  const thumbs = Array.from(document.querySelectorAll(".thumb-btn"));
  const zoomBtn = $("gallery-zoom-btn");
  const lightbox = $("lightbox");
  const lightboxImg = $("lightbox-img");
  const lightboxClose = $("lightbox-close-btn");

  const totalSlides = STORE_CONFIG.images.length;

  function setActiveSlideUI(index) {
    state.currentSlide = index;
    counter.textContent = `${index + 1} / ${totalSlides}`;
    dots.forEach((dot, i) => {
      const active = i === index;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-selected", String(active));
    });
    thumbs.forEach((thumb, i) => {
      thumb.classList.toggle("is-active", i === index);
    });
  }

  function goToSlide(index) {
    const clamped = (index + totalSlides) % totalSlides;
    const width = track.clientWidth;
    track.scrollTo({ left: clamped * width, behavior: "smooth" });
    setActiveSlideUI(clamped);
  }

  // Sync active indicator on swipe/scroll
  let scrollRaf = null;
  track.addEventListener(
    "scroll",
    () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        const w = track.clientWidth || 1;
        const idx = Math.round(track.scrollLeft / w);
        if (idx >= 0 && idx < totalSlides && idx !== state.currentSlide) {
          setActiveSlideUI(idx);
        }
        scrollRaf = null;
      });
    },
    { passive: true }
  );

  prevBtn?.addEventListener("click", () => goToSlide(state.currentSlide - 1));
  nextBtn?.addEventListener("click", () => goToSlide(state.currentSlide + 1));

  dots.forEach((dot) => {
    dot.addEventListener("click", () => goToSlide(Number(dot.dataset.slide)));
  });

  thumbs.forEach((thumb) => {
    thumb.addEventListener("click", () => goToSlide(Number(thumb.dataset.slide)));
  });

  // Keyboard support on gallery
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") goToSlide(state.currentSlide + 1);
    if (e.key === "ArrowLeft") goToSlide(state.currentSlide - 1);
  });

  // Lightbox zoom
  function openLightbox() {
    const img = STORE_CONFIG.images[state.currentSlide];
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightbox.hidden = false;
    lockBodyScroll(true);
  }

  function closeLightbox() {
    lightbox.hidden = true;
    if ($("checkout-drawer").hidden && $("size-guide-backdrop").hidden && $("orders-backdrop").hidden) {
      lockBodyScroll(false);
    }
  }

  zoomBtn?.addEventListener("click", openLightbox);
  track.querySelectorAll("img").forEach((imgEl) => {
    imgEl.addEventListener("click", openLightbox);
  });
  lightboxClose?.addEventListener("click", closeLightbox);
  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !lightbox.hidden) closeLightbox();
  });
}

// =========================================================================
// Price, Size & Quantity Sync
// =========================================================================
function syncAllUI() {
  const { subtotal, codFee, total } = getPricing();
  const s = STORE_CONFIG.sizes[state.selectedSize];

  // PDP prices & discount
  $("product-price").textContent = formatINR(STORE_CONFIG.price);
  $("product-mrp").textContent = formatINR(STORE_CONFIG.mrp);
  const pct = Math.round(((STORE_CONFIG.mrp - STORE_CONFIG.price) / STORE_CONFIG.mrp) * 100);
  $("product-discount").textContent = `${pct}% OFF`;

  // Size buttons
  document.querySelectorAll(".size-btn").forEach((btn) => {
    const active = btn.dataset.size === state.selectedSize;
    btn.classList.toggle("is-selected", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  // Fit helper line
  $("fit-helper").innerHTML = `<strong>${state.selectedSize}</strong> — Chest ${s.chest}" · Length ${s.length}" · ${s.fitNote}`;

  // Quantities & totals
  $("pdp-qty-value").textContent = String(state.quantity);
  $("pdp-buy-total").textContent = formatINR(subtotal);
  $("pdp-buy-now-btn").setAttribute("aria-label", `Buy Now — ${formatINR(subtotal)}`);
  $("footer-buy-btn").textContent = `Buy Now — ${formatINR(subtotal)}`;
  $("sticky-size-label").textContent = state.selectedSize;
  $("sticky-price-label").textContent = formatINR(subtotal);

  // Checkout summary
  $("checkout-size-select").value = state.selectedSize;
  $("checkout-qty-value").textContent = String(state.quantity);
  $("summary-subtotal-line").textContent = formatINR(subtotal);

  // Payment method cards
  document.querySelectorAll(".payment-card").forEach((card) => {
    const active = card.dataset.method === state.paymentMethod;
    card.classList.toggle("is-selected", active);
    const radio = card.querySelector('input[type="radio"]');
    if (radio) radio.checked = active;
  });

  $("online-method-price").textContent = formatINR(subtotal);
  const codTotal = subtotal + STORE_CONFIG.codFee;
  $("cod-method-price").textContent = formatINR(codTotal);
  $("cod-method-desc").textContent =
    STORE_CONFIG.codFee > 0
      ? `Pay cash on arrival (+${formatINR(STORE_CONFIG.codFee)} COD fee)`
      : "Pay cash at your doorstep upon arrival";

  // Bill breakdown
  $("bill-qty-label").textContent = state.quantity === 1 ? "1 item" : `${state.quantity} items`;
  $("bill-subtotal").textContent = formatINR(subtotal);
  const codRow = $("bill-cod-row");
  if (state.paymentMethod === "cod" && STORE_CONFIG.codFee > 0) {
    codRow.hidden = false;
    $("bill-cod-fee").textContent = formatINR(codFee);
  } else {
    codRow.hidden = true;
  }
  $("bill-total").textContent = formatINR(total);

  // Submit button label
  const submitBtn = $("submit-order-btn");
  if (state.paymentMethod === "online") {
    submitBtn.textContent = `Pay ${formatINR(total)} Online`;
    $("checkout-security-note").textContent = STORE_CONFIG.razorpayKeyId
      ? "Secured by Razorpay · UPI, Cards & NetBanking"
      : "Interactive payment preview · Ready for live Razorpay";
  } else {
    submitBtn.textContent = `Place COD Order — ${formatINR(total)}`;
    $("checkout-security-note").textContent = "Zero advance payment · Pay cash at your doorstep";
  }

  // Highlight active row in size guide
  renderSizeTable();
}

function setSize(size) {
  if (!STORE_CONFIG.sizes[size]) return;
  state.selectedSize = size;
  syncAllUI();
}

function changeQuantity(delta) {
  const next = state.quantity + delta;
  if (next < 1 || next > STORE_CONFIG.maxQty) return;
  state.quantity = next;
  syncAllUI();
}

// =========================================================================
// Size Guide Modal
// =========================================================================
function renderSizeTable() {
  const tbody = $("size-table-body");
  if (!tbody) return;
  const toUnit = (valIn) =>
    state.sizeUnit === "cm" ? `${Math.round(valIn * 2.54)}` : `${valIn}"`;

  tbody.innerHTML = Object.entries(STORE_CONFIG.sizes)
    .map(([size, m]) => {
      const highlight = size === state.selectedSize ? ' class="is-highlighted"' : "";
      return `
        <tr${highlight}>
          <td>${size}</td>
          <td>${toUnit(m.chest)}</td>
          <td>${toUnit(m.length)}</td>
          <td>${toUnit(m.shoulder)}</td>
          <td>${toUnit(m.sleeve)}</td>
        </tr>`;
    })
    .join("");
}

function openModal(backdropId) {
  const el = $(backdropId);
  if (!el) return;
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add("is-open"));
  lockBodyScroll(true);
}

function closeModal(backdropId) {
  const el = $(backdropId);
  if (!el) return;
  el.classList.remove("is-open");
  setTimeout(() => {
    el.hidden = true;
    if ($("checkout-drawer").hidden && $("lightbox").hidden) {
      lockBodyScroll(false);
    }
  }, 240);
}

// =========================================================================
// Checkout Drawer
// =========================================================================
function openCheckout(preferredMethod) {
  if (preferredMethod === "online" || preferredMethod === "cod") {
    state.paymentMethod = preferredMethod;
  }

  // Always show form view when opening checkout fresh
  $("checkout-form-view").hidden = false;
  $("order-confirmation-view").hidden = true;
  $("checkout-heading").textContent = "Complete Your Order";

  syncAllUI();

  const backdrop = $("checkout-backdrop");
  const drawer = $("checkout-drawer");
  backdrop.hidden = false;
  drawer.hidden = false;

  requestAnimationFrame(() => {
    backdrop.classList.add("is-open");
    drawer.classList.add("is-open");
  });

  $("mobile-sticky-bar").classList.remove("is-visible");
  lockBodyScroll(true);

  setTimeout(() => {
    const nameInput = $("customer-name");
    if (nameInput && !nameInput.value && window.innerWidth >= 920) {
      nameInput.focus();
    }
  }, 280);
}

function closeCheckout() {
  const backdrop = $("checkout-backdrop");
  const drawer = $("checkout-drawer");
  backdrop.classList.remove("is-open");
  drawer.classList.remove("is-open");
  setTimeout(() => {
    backdrop.hidden = true;
    drawer.hidden = true;
    lockBodyScroll(false);
    updateStickyBarVisibility();
  }, 280);
}

// =========================================================================
// Pincode Lookup (Silent graceful fallback if offline)
// =========================================================================
async function checkPincode(pin) {
  const statusEl = $("pincode-status");
  if (!/^[1-9]\d{5}$/.test(pin)) {
    statusEl.hidden = true;
    return;
  }

  if (pin === state.lastPincodeChecked) return;
  state.lastPincodeChecked = pin;

  statusEl.hidden = false;
  statusEl.className = "pincode-status is-warn";
  statusEl.textContent = "Checking delivery availability…";

  // Metro prefix heuristic for instant ETA
  const metroPrefixes = ["11", "40", "56", "60", "50", "70", "41", "38"];
  const isMetro = metroPrefixes.some((p) => pin.startsWith(p));
  const fallbackEta = isMetro ? "2–4 business days" : "4–6 business days";

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error("Lookup failed");
    const data = await res.json();
    const entry = data?.[0];
    if (entry?.Status === "Success" && entry.PostOffice?.length) {
      const po = entry.PostOffice[0];
      const cityState = `${po.District}, ${po.State}`;
      const cityInput = $("customer-city");
      if (cityInput && (!cityInput.value || cityInput.dataset.autoFilled === "true")) {
        cityInput.value = cityState;
        cityInput.dataset.autoFilled = "true";
      }
      state.pincodeEta = fallbackEta;
      statusEl.className = "pincode-status is-ok";
      statusEl.textContent = `✓ Delivery available to ${po.District} — Est. ${fallbackEta}`;
      return;
    }
  } catch {
    // Graceful offline / API timeout fallback
  }

  state.pincodeEta = fallbackEta;
  statusEl.className = "pincode-status is-ok";
  statusEl.textContent = `✓ Pan-India delivery available — Est. ${fallbackEta}`;
}

// =========================================================================
// Order Form Validation
// =========================================================================
function setFieldError(inputId, errorId, message) {
  const input = $(inputId);
  const err = $(errorId);
  if (input) input.classList.toggle("is-invalid", Boolean(message));
  if (err) err.textContent = message || "";
}

function validateOrderForm() {
  const name = $("customer-name").value.trim();
  const phone = $("customer-phone").value.replace(/\D/g, "");
  const address = $("customer-address").value.trim();
  const pincode = $("customer-pincode").value.replace(/\D/g, "");
  const city = $("customer-city").value.trim();

  let valid = true;

  if (name.length < 2) {
    setFieldError("customer-name", "error-name", "Please enter your full name.");
    valid = false;
  } else {
    setFieldError("customer-name", "error-name", "");
  }

  if (!/^[6-9]\d{9}$/.test(phone)) {
    setFieldError("customer-phone", "error-phone", "Enter a valid 10-digit Indian mobile number.");
    valid = false;
  } else {
    setFieldError("customer-phone", "error-phone", "");
  }

  if (address.length < 8) {
    setFieldError("customer-address", "error-address", "Enter house/flat no., street & area.");
    valid = false;
  } else {
    setFieldError("customer-address", "error-address", "");
  }

  if (!/^[1-9]\d{5}$/.test(pincode)) {
    setFieldError("customer-pincode", "error-pincode", "Enter a valid 6-digit pincode.");
    valid = false;
  } else {
    setFieldError("customer-pincode", "error-pincode", "");
  }

  if (!valid) {
    const firstInvalid = document.querySelector("#order-form .is-invalid");
    firstInvalid?.focus();
    return null;
  }

  return { name, phone, address, pincode, city };
}

// =========================================================================
// Payment Flows (Live Razorpay Hook + Interactive Demo Preview)
// =========================================================================
function generateOrderId() {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${STORE_CONFIG.orderPrefix}-${yy}${mm}${dd}-${rand}`;
}

function loadRazorpaySDK() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = resolve;
    s.onerror = () => reject(new Error("Could not load Razorpay checkout."));
    document.head.appendChild(s);
  });
}

async function launchRazorpay(orderDraft) {
  const submitBtn = $("submit-order-btn");
  submitBtn.disabled = true;
  submitBtn.textContent = "Opening Payment…";

  try {
    await loadRazorpaySDK();
    const options = {
      key: STORE_CONFIG.razorpayKeyId,
      amount: orderDraft.total * 100, // paise
      currency: "INR",
      name: STORE_CONFIG.brandName,
      description: `${STORE_CONFIG.productName} · Size ${orderDraft.size} × ${orderDraft.quantity}`,
      image: STORE_CONFIG.images[0].src,
      prefill: {
        name: orderDraft.customer.name,
        contact: `+91${orderDraft.customer.phone}`,
      },
      notes: {
        size: orderDraft.size,
        quantity: String(orderDraft.quantity),
        address: `${orderDraft.customer.address}, ${orderDraft.customer.city} - ${orderDraft.customer.pincode}`,
      },
      theme: { color: "#231612" },
      handler: (response) => {
        finalizeOrder({
          ...orderDraft,
          paymentStatus: "Paid Online",
          paymentRef: response.razorpay_payment_id || "RZP-PAID",
        });
      },
      modal: {
        ondismiss: () => {
          submitBtn.disabled = false;
          syncAllUI();
          showToast("Payment cancelled");
        },
      },
    };
    const rzp = new window.Razorpay(options);
    rzp.open();
  } catch (err) {
    submitBtn.disabled = false;
    syncAllUI();
    showToast("Payment gateway unavailable. Try Cash on Delivery.");
  }
}

function openDemoPaymentModal(orderDraft) {
  state.pendingOrderDraft = orderDraft;
  $("pm-amount").textContent = formatINR(orderDraft.total);
  const payBtn = $("confirm-demo-pay-btn");
  payBtn.disabled = false;
  payBtn.textContent = `Pay ${formatINR(orderDraft.total)} (Demo)`;
  openModal("payment-modal-backdrop");
}

function completeDemoPayment() {
  if (!state.pendingOrderDraft) return;
  const payBtn = $("confirm-demo-pay-btn");
  payBtn.disabled = true;
  payBtn.textContent = "Verifying Payment…";

  const label =
    state.demoPayTab === "upi"
      ? `UPI · ${state.demoUpiApp} (Demo)`
      : state.demoPayTab === "card"
      ? "Card (Demo)"
      : `${state.demoBank} (Demo)`;

  const ref = `DEMO-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;

  setTimeout(() => {
    closeModal("payment-modal-backdrop");
    const draft = state.pendingOrderDraft;
    state.pendingOrderDraft = null;
    finalizeOrder({
      ...draft,
      paymentStatus: label,
      paymentRef: ref,
    });
  }, 900);
}

// =========================================================================
// Order Persistence & Confirmation
// =========================================================================
function getSavedOrders() {
  try {
    return JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveOrder(order) {
  const existing = getSavedOrders();
  existing.unshift(order);
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(existing.slice(0, 20)));
  } catch {
    // ignore storage quota errors
  }
  updateOrdersBadge();

  // Optional webhook for brand owner backend (Google Sheets / Formspree / Make)
  if (STORE_CONFIG.orderWebhookUrl) {
    fetch(STORE_CONFIG.orderWebhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order),
    }).catch(() => {});
  }
}

function updateOrdersBadge() {
  const count = getSavedOrders().length;
  const badge = $("orders-count-badge");
  if (!badge) return;
  badge.textContent = String(count);
  badge.hidden = count === 0;
}

function buildWhatsAppLink(order) {
  const lines = [
    `*New Order — ${STORE_CONFIG.brandName}*`,
    `Order ID: ${order.id}`,
    `Item: ${order.productName}`,
    `Size: ${order.size} | Qty: ${order.quantity}`,
    `Total: ${formatINR(order.total)}`,
    `Payment: ${order.paymentStatus}`,
    "",
    `Name: ${order.customer.name}`,
    `Phone: +91 ${order.customer.phone}`,
    `Address: ${order.customer.address}${order.customer.city ? `, ${order.customer.city}` : ""} - ${order.customer.pincode}`,
  ];
  const encoded = encodeURIComponent(lines.join("\n"));
  const num = STORE_CONFIG.whatsappNumber.replace(/\D/g, "");
  return num ? `https://wa.me/${num}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

function finalizeOrder(order) {
  const fullOrder = {
    ...order,
    createdAt: new Date().toISOString(),
  };

  saveOrder(fullOrder);

  // Reset submit button
  const submitBtn = $("submit-order-btn");
  submitBtn.disabled = false;
  syncAllUI();

  // Populate confirmation receipt
  $("checkout-heading").textContent = "Order Confirmed";
  $("confirm-order-id").textContent = fullOrder.id;
  $("confirm-item").textContent = `Chocolate Tee · ${fullOrder.size} × ${fullOrder.quantity}`;
  $("confirm-total").textContent = formatINR(fullOrder.total);
  $("confirm-payment").textContent = fullOrder.paymentStatus;
  $("confirm-eta").textContent = fullOrder.eta;

  const addrParts = [
    `${fullOrder.customer.name} (+91 ${fullOrder.customer.phone})`,
    fullOrder.customer.address,
    `${fullOrder.customer.city ? `${fullOrder.customer.city} — ` : ""}${fullOrder.customer.pincode}`,
  ];
  $("confirm-address").textContent = addrParts.join("\n");
  $("confirm-address").style.whiteSpace = "pre-line";

  $("whatsapp-order-btn").href = buildWhatsAppLink(fullOrder);

  // Switch drawer view
  $("checkout-form-view").hidden = true;
  $("order-confirmation-view").hidden = false;
  $("checkout-scroll-body").scrollTo({ top: 0, behavior: "smooth" });
}

function renderOrdersList() {
  const container = $("orders-list-container");
  const orders = getSavedOrders();

  if (!orders.length) {
    container.innerHTML = `
      <div class="orders-empty">
        <p>You haven't placed an order on this device yet.</p>
        <button type="button" class="btn-primary" style="height:44px;padding:0 22px;" id="empty-orders-buy-btn">
          Shop Drop 01 — ${formatINR(STORE_CONFIG.price)}
        </button>
      </div>`;
    $("empty-orders-buy-btn")?.addEventListener("click", () => {
      closeModal("orders-backdrop");
      setTimeout(() => openCheckout(), 260);
    });
    return;
  }

  container.innerHTML = orders
    .map((o) => {
      const dateStr = new Date(o.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      return `
        <div class="order-history-card">
          <div class="order-history-top">
            <span class="order-history-id">${o.id}</span>
            <span class="order-history-status">${o.paymentStatus}</span>
          </div>
          <div class="order-history-meta">
            <strong>${o.productName}</strong> · Size ${o.size} × ${o.quantity}<br />
            ${formatINR(o.total)} · ${dateStr} · PIN ${o.customer.pincode}
          </div>
        </div>`;
    })
    .join("");
}

// =========================================================================
// Sticky Bar & Scroll Effects
// =========================================================================
function updateStickyBarVisibility() {
  const stickyBar = $("mobile-sticky-bar");
  const anchor = $("main-cta-anchor");
  const checkoutOpen = !$("checkout-drawer").hidden;
  if (!stickyBar || !anchor || window.innerWidth >= 920 || checkoutOpen) {
    stickyBar?.classList.remove("is-visible");
    stickyBar?.setAttribute("aria-hidden", "true");
    return;
  }
  const rect = anchor.getBoundingClientRect();
  const shouldShow = rect.bottom < 0;
  stickyBar.classList.toggle("is-visible", shouldShow);
  stickyBar.setAttribute("aria-hidden", String(!shouldShow));
}

function initScrollHandlers() {
  const header = $("site-header");
  window.addEventListener(
    "scroll",
    () => {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
      updateStickyBarVisibility();
    },
    { passive: true }
  );
  window.addEventListener("resize", updateStickyBarVisibility, { passive: true });
}

// =========================================================================
// Event Wiring
// =========================================================================
function init() {
  $("copyright-year").textContent = String(new Date().getFullYear());
  initGallery();
  initScrollHandlers();
  updateOrdersBadge();
  syncAllUI();

  // Size selection
  document.querySelectorAll(".size-btn").forEach((btn) => {
    btn.addEventListener("click", () => setSize(btn.dataset.size));
  });
  $("checkout-size-select").addEventListener("change", (e) => setSize(e.target.value));

  // Quantity controls (synced)
  $("pdp-qty-minus").addEventListener("click", () => changeQuantity(-1));
  $("pdp-qty-plus").addEventListener("click", () => changeQuantity(1));
  $("checkout-qty-minus").addEventListener("click", () => changeQuantity(-1));
  $("checkout-qty-plus").addEventListener("click", () => changeQuantity(1));

  // Open checkout triggers
  $("header-buy-btn").addEventListener("click", () => openCheckout());
  $("pdp-buy-now-btn").addEventListener("click", () => openCheckout());
  $("sticky-buy-btn").addEventListener("click", () => openCheckout());
  $("lookbook-buy-btn").addEventListener("click", () => openCheckout());
  $("footer-buy-btn").addEventListener("click", () => openCheckout());
  $("quick-online-btn").addEventListener("click", () => openCheckout("online"));
  $("quick-cod-btn").addEventListener("click", () => openCheckout("cod"));

  // Close checkout
  $("close-checkout-btn").addEventListener("click", closeCheckout);
  $("checkout-backdrop").addEventListener("click", closeCheckout);
  $("continue-shopping-btn").addEventListener("click", closeCheckout);

  // Payment method selector
  document.querySelectorAll(".payment-card").forEach((card) => {
    card.addEventListener("click", () => {
      state.paymentMethod = card.dataset.method;
      syncAllUI();
    });
  });

  // Live numeric filtering & pincode check
  $("customer-phone").addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10);
    if (/^[6-9]\d{9}$/.test(e.target.value)) setFieldError("customer-phone", "error-phone", "");
  });

  $("customer-pincode").addEventListener("input", (e) => {
    const val = e.target.value.replace(/\D/g, "").slice(0, 6);
    e.target.value = val;
    if (val.length === 6) {
      setFieldError("customer-pincode", "error-pincode", "");
      checkPincode(val);
    } else {
      $("pincode-status").hidden = true;
    }
  });

  $("customer-city").addEventListener("input", (e) => {
    e.target.dataset.autoFilled = "false";
  });

  $("customer-name").addEventListener("input", (e) => {
    if (e.target.value.trim().length >= 2) setFieldError("customer-name", "error-name", "");
  });

  $("customer-address").addEventListener("input", (e) => {
    if (e.target.value.trim().length >= 8) setFieldError("customer-address", "error-address", "");
  });

  // Order form submission
  $("order-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const customer = validateOrderForm();
    if (!customer) return;

    const { subtotal, codFee, total } = getPricing();
    const orderDraft = {
      id: generateOrderId(),
      productName: STORE_CONFIG.productName,
      size: state.selectedSize,
      quantity: state.quantity,
      unitPrice: STORE_CONFIG.price,
      subtotal,
      codFee,
      total,
      paymentMethod: state.paymentMethod,
      eta: state.pincodeEta,
      customer,
    };

    if (state.paymentMethod === "cod") {
      finalizeOrder({
        ...orderDraft,
        paymentStatus: "Cash on Delivery",
        paymentRef: "COD",
      });
    } else if (STORE_CONFIG.razorpayKeyId) {
      launchRazorpay(orderDraft);
    } else {
      openDemoPaymentModal(orderDraft);
    }
  });

  // Copy order ID
  $("copy-order-id-btn").addEventListener("click", () => {
    const id = $("confirm-order-id").textContent;
    navigator.clipboard?.writeText(id).catch(() => {});
    showToast(`Copied ${id}`);
  });

  // Demo Payment Modal interactions
  $("close-pm-btn").addEventListener("click", () => closeModal("payment-modal-backdrop"));
  $("payment-modal-backdrop").addEventListener("click", (e) => {
    if (e.target.id === "payment-modal-backdrop") closeModal("payment-modal-backdrop");
  });

  document.querySelectorAll(".pm-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.demoPayTab = tab.dataset.pmTab;
      document.querySelectorAll(".pm-tab").forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      ["upi", "card", "netbanking"].forEach((key) => {
        $(`pm-panel-${key}`).hidden = key !== state.demoPayTab;
      });
    });
  });

  document.querySelectorAll(".upi-app-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.demoUpiApp = btn.dataset.upiApp;
      document.querySelectorAll(".upi-app-btn").forEach((b) => b.classList.toggle("is-selected", b === btn));
    });
  });

  document.querySelectorAll(".bank-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.demoBank = btn.dataset.bank;
      document.querySelectorAll(".bank-btn").forEach((b) => b.classList.toggle("is-selected", b === btn));
    });
  });

  $("demo-card-num").addEventListener("input", (e) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 16);
    e.target.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  });

  $("confirm-demo-pay-btn").addEventListener("click", completeDemoPayment);

  // Size Guide modal
  $("open-size-guide-btn").addEventListener("click", () => openModal("size-guide-backdrop"));
  $("footer-size-guide-btn").addEventListener("click", () => openModal("size-guide-backdrop"));
  $("close-size-guide-btn").addEventListener("click", () => closeModal("size-guide-backdrop"));
  $("size-guide-backdrop").addEventListener("click", (e) => {
    if (e.target.id === "size-guide-backdrop") closeModal("size-guide-backdrop");
  });

  document.querySelectorAll(".unit-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.sizeUnit = btn.dataset.unit;
      document.querySelectorAll(".unit-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderSizeTable();
    });
  });

  // Orders modal
  const openOrders = () => {
    renderOrdersList();
    openModal("orders-backdrop");
  };
  $("open-orders-btn").addEventListener("click", openOrders);
  $("footer-orders-btn").addEventListener("click", openOrders);
  $("close-orders-btn").addEventListener("click", () => closeModal("orders-backdrop"));
  $("orders-backdrop").addEventListener("click", (e) => {
    if (e.target.id === "orders-backdrop") closeModal("orders-backdrop");
  });

  // ESC key closes open drawers/modals cleanly
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("payment-modal-backdrop").hidden) return closeModal("payment-modal-backdrop");
    if (!$("size-guide-backdrop").hidden) return closeModal("size-guide-backdrop");
    if (!$("orders-backdrop").hidden) return closeModal("orders-backdrop");
    if (!$("checkout-drawer").hidden) return closeCheckout();
  });
}

document.addEventListener("DOMContentLoaded", init);
