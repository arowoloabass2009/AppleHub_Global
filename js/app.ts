// ================================================================
// APPLEHUB GLOBAL — TypeScript Application Core  v1.0
// "Connecting the World's Apple Industry"
// ================================================================

// ─────────────────── Types ───────────────────
interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: 'grower' | 'exporter' | 'importer' | 'retailer' | 'distributor'
       | 'manufacturer' | 'logistics' | 'buyer' | 'admin';
  country?: string;
  company?: string;
  verified?: boolean;
}

interface AppleListing {
  id: string;
  title: string;
  variety: string;
  origin: string;
  price: number;
  currency: string;
  unit: string;
  minOrder: number;
  organic: boolean;
  certifications: string[];
  supplierId: string;
  supplierName: string;
  rating: number;
  reviewCount: number;
  tradeType: 'B2B' | 'B2C' | 'C2C' | 'B2G';
  exportReady: boolean;
  available: boolean;
}

interface RFQRequest {
  id: string;
  variety: string;
  quantity: number;
  unit: string;
  destination: string;
  buyerId: string;
  deadline: string;
  status: 'open' | 'quoted' | 'awarded' | 'closed';
}

interface CartItem {
  id: string;
  title: string;
  variety: string;
  price: number;
  currency: string;
  unit: string;
  quantity: number;
  supplierId: string;
}

interface ToastType {
  show(message: string, type?: 'success' | 'error' | 'info' | 'warning', duration?: number): void;
}

type ValidationRule = 'required' | 'email' | 'phone' | 'password' | 'min8';

// ─────────────────── Utilities ───────────────────
const generateId = (): string =>
  Math.random().toString(36).substring(2, 12).toUpperCase();

const formatCurrency = (amount: number, currency = 'USD', locale = 'en-US'): string => {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
};

const formatNumber = (n: number): string => n.toLocaleString('en-US');

const formatDate = (date: Date): string =>
  date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

const debounce = <T extends (...args: unknown[]) => void>(fn: T, delay: number): T => {
  let timer: ReturnType<typeof setTimeout>;
  return ((...args: unknown[]) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  }) as T;
};

const clamp = (n: number, lo: number, hi: number): number =>
  Math.min(hi, Math.max(lo, n));

const slugify = (str: string): string =>
  str.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

// ─────────────────── Navbar ───────────────────
class Navbar {
  private nav: HTMLElement | null;
  private hamburger: HTMLButtonElement | null;
  private navLinks: HTMLElement | null;
  private navActions: HTMLElement | null;

  constructor() {
    this.nav        = document.querySelector('.navbar');
    this.hamburger  = document.querySelector('.hamburger');
    this.navLinks   = document.querySelector('.navbar-nav');
    this.navActions = document.querySelector('.navbar-actions');
    this.init();
  }

  private init(): void {
    window.addEventListener('scroll', this.handleScroll.bind(this), { passive: true });
    this.hamburger?.addEventListener('click', this.toggleMenu.bind(this));
    this.setActiveLink();
    document.addEventListener('click', (e) => {
      if (!(e.target as Element).closest('.navbar')) this.closeMenu();
    });
  }

  private handleScroll(): void {
    this.nav?.classList.toggle('scrolled', window.scrollY > 20);
  }

  private toggleMenu(): void {
    this.navLinks?.classList.toggle('open');
    this.navActions?.classList.toggle('open');
  }

  private closeMenu(): void {
    this.navLinks?.classList.remove('open');
    this.navActions?.classList.remove('open');
  }

  private setActiveLink(): void {
    const current = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll<HTMLAnchorElement>('.nav-link').forEach(link => {
      const href = link.getAttribute('href') || '';
      if (href === current || (current === '' && href === 'index.html')) {
        link.classList.add('active');
      }
    });
  }
}

// ─────────────────── Form Validator ───────────────────
class FormValidator {
  static validateEmail(v: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  }

  static validatePhone(v: string): boolean {
    return /^\+?[1-9]\d{7,14}$/.test(v.replace(/[\s\-()]/g, ''));
  }

  static validatePassword(v: string): boolean {
    return v.length >= 8;
  }

  static validateRequired(v: string): boolean {
    return v.trim().length > 0;
  }

  static getPasswordStrength(password: string): { score: number; label: string; color: string } {
    let score = 0;
    if (password.length >= 8)           score++;
    if (password.length >= 12)          score++;
    if (/[A-Z]/.test(password))         score++;
    if (/[0-9]/.test(password))         score++;
    if (/[^A-Za-z0-9]/.test(password))  score++;
    const levels = [
      { label: 'Very Weak', color: '#DC2626' },
      { label: 'Weak',      color: '#D97706' },
      { label: 'Fair',      color: '#F59E0B' },
      { label: 'Good',      color: '#059669' },
      { label: 'Strong',    color: '#047857' },
    ];
    return { score, ...levels[clamp(score, 0, 4)] };
  }

  static validate(form: HTMLFormElement): { isValid: boolean; errors: Record<string, string> } {
    const errors: Record<string, string> = {};
    form.querySelectorAll<HTMLInputElement>('[data-validate]').forEach(el => {
      const rules  = (el.dataset.validate || '').split('|') as ValidationRule[];
      const label  = el.dataset.label || el.name || 'Field';
      const value  = el.value;
      rules.forEach(rule => {
        if (rule === 'required' && !this.validateRequired(value))
          errors[el.name] = `${label} is required`;
        if (rule === 'email' && value && !this.validateEmail(value))
          errors[el.name] = 'Enter a valid email address';
        if (rule === 'phone' && value && !this.validatePhone(value))
          errors[el.name] = 'Enter a valid international phone number';
        if ((rule === 'password' || rule === 'min8') && value && !this.validatePassword(value))
          errors[el.name] = 'Password must be at least 8 characters';
      });
    });
    return { isValid: Object.keys(errors).length === 0, errors };
  }

  static showErrors(form: HTMLFormElement, errors: Record<string, string>): void {
    form.querySelectorAll('.field-error').forEach(el => el.remove());
    form.querySelectorAll('.form-control').forEach(el => el.classList.remove('error'));
    Object.entries(errors).forEach(([name, message]) => {
      const inp = form.querySelector<HTMLInputElement>(`[name="${name}"]`);
      if (!inp) return;
      inp.classList.add('error');
      const span = document.createElement('span');
      span.className   = 'field-error';
      span.textContent = message;
      inp.parentElement?.appendChild(span);
      inp.addEventListener('input', () => {
        inp.classList.remove('error');
        span.remove();
      }, { once: true });
    });
    (form.querySelector<HTMLElement>('.form-control.error'))?.focus();
  }

  static clearErrors(form: HTMLFormElement): void {
    form.querySelectorAll('.field-error').forEach(el => el.remove());
    form.querySelectorAll('.form-control').forEach(el => el.classList.remove('error'));
  }
}

// ─────────────────── Toast Notifications ───────────────────
class Toast implements ToastType {
  private container: HTMLElement;

  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'toast-container';
    document.body.appendChild(this.container);
    this.injectStyles();
  }

  show(message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info', duration = 4500): void {
    const icons: Record<string, string> = {
      success: '✓', error: '✕', info: 'ℹ', warning: '⚠'
    };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type]}</span>
      <span class="toast-msg">${message}</span>
      <button class="toast-close" aria-label="Close">✕</button>`;
    this.container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('toast-enter'));
    const close = () => {
      toast.classList.add('toast-exit');
      toast.addEventListener('transitionend', () => toast.remove(), { once: true });
    };
    toast.querySelector('.toast-close')?.addEventListener('click', close);
    setTimeout(close, duration);
  }

  private injectStyles(): void {
    const s = document.createElement('style');
    s.textContent = `
      .toast-container{position:fixed;bottom:28px;right:28px;z-index:9999;display:flex;flex-direction:column;gap:10px;pointer-events:none;max-width:400px;}
      .toast{display:flex;align-items:center;gap:12px;padding:14px 18px;border-radius:12px;background:var(--surface);
        box-shadow:0 10px 40px rgba(0,0,0,.18);font-size:.9rem;font-weight:600;min-width:290px;
        pointer-events:all;opacity:0;transform:translateX(40px);transition:opacity .3s,transform .3s;
        border-left:4px solid var(--apple-red);}
      .toast.toast-enter{opacity:1;transform:none;}
      .toast.toast-exit{opacity:0;transform:translateX(40px);}
      .toast-success{border-left-color:var(--success);}
      .toast-error{border-left-color:var(--danger);}
      .toast-info{border-left-color:var(--info);}
      .toast-warning{border-left-color:var(--warning);}
      .toast-icon{font-size:.95rem;font-weight:900;flex-shrink:0;width:18px;text-align:center;}
      .toast-success .toast-icon{color:var(--success);}
      .toast-error   .toast-icon{color:var(--danger);}
      .toast-info    .toast-icon{color:var(--info);}
      .toast-warning .toast-icon{color:var(--warning);}
      .toast-msg{flex:1;color:var(--text);line-height:1.45;}
      .toast-close{background:none;border:none;color:var(--text-muted);font-size:.82rem;cursor:pointer;padding:2px 4px;margin-left:4px;border-radius:4px;}
      .toast-close:hover{color:var(--text);background:var(--bg-alt);}
    `;
    document.head.appendChild(s);
  }
}

// ─────────────────── Inquiry / RFQ Cart ───────────────────
class InquiryCart {
  private static KEY = 'applehub_rfq_cart';

  static getItems(): CartItem[] {
    try { return JSON.parse(localStorage.getItem(this.KEY) || '[]'); }
    catch { return []; }
  }

  static addItem(item: Omit<CartItem, 'id'>): void {
    const items = this.getItems();
    const existing = items.find(i => i.title === item.title && i.supplierId === item.supplierId);
    if (existing) {
      existing.quantity += item.quantity;
    } else {
      items.push({ id: generateId(), ...item });
    }
    localStorage.setItem(this.KEY, JSON.stringify(items));
    this.updateUI();
  }

  static removeItem(id: string): void {
    const items = this.getItems().filter(i => i.id !== id);
    localStorage.setItem(this.KEY, JSON.stringify(items));
    this.updateUI();
  }

  static getCount(): number {
    return this.getItems().length;
  }

  static updateUI(): void {
    const el = document.getElementById('inquiryCount');
    const count = this.getCount();
    if (el) {
      el.textContent = String(count);
      el.style.display = count > 0 ? 'flex' : 'none';
    }
  }

  static clear(): void {
    localStorage.removeItem(this.KEY);
    this.updateUI();
  }
}

// ─────────────────── Theme Manager ───────────────────
class ThemeManager {
  private static KEY = 'applehub_theme';

  static getCurrent(): 'light' | 'dark' {
    return (localStorage.getItem(this.KEY) as 'light' | 'dark') || 'light';
  }

  static apply(theme: 'light' | 'dark'): void {
    document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : '');
    localStorage.setItem(this.KEY, theme);
    const btns = document.querySelectorAll<HTMLElement>('.toggle-sw');
    btns.forEach(btn => btn.classList.toggle('on', theme === 'dark'));
  }

  static toggle(): void {
    const next = this.getCurrent() === 'dark' ? 'light' : 'dark';
    this.apply(next);
  }

  static init(): void {
    this.apply(this.getCurrent());
  }
}

// ─────────────────── Scroll Animator ───────────────────
class ScrollAnimator {
  private observer: IntersectionObserver;

  constructor() {
    this.observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          this.observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    this.observe();
  }

  private observe(): void {
    document.querySelectorAll('.reveal, .reveal-left, .reveal-right')
      .forEach(el => this.observer.observe(el));
  }

  refresh(): void { this.observe(); }
}

// ─────────────────── Counter Animation ───────────────────
const animateCounter = (el: HTMLElement, target: number, duration = 2200): void => {
  const t0     = performance.now();
  const suffix = el.dataset.suffix || '';
  const fmt    = (n: number) => {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(n >= 10_000 ? 0 : 1) + 'K';
    return n.toLocaleString();
  };
  const tick = (now: number) => {
    const p = Math.min((now - t0) / duration, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    const v = Math.floor(ease * target);
    el.textContent = fmt(v) + suffix;
    if (p < 1) requestAnimationFrame(tick);
    else el.textContent = fmt(target) + suffix;
  };
  requestAnimationFrame(tick);
};

// ─────────────────── Splash Screen ───────────────────
const initSplash = (): void => {
  const splash = document.getElementById('splash-screen');
  if (!splash) return;
  setTimeout(() => {
    splash.classList.add('splash-exit');
    setTimeout(() => { splash.style.display = 'none'; }, 500);
  }, 2200);
};

// ─────────────────── Ticker/Marquee ───────────────────
const initTicker = (): void => {
  const track = document.querySelector('.ticker-track');
  if (!track) return;
  // Duplicate content for seamless loop
  const clone = track.cloneNode(true) as HTMLElement;
  track.parentElement?.appendChild(clone);
};

// ─────────────────── Variety 3D Viewer ───────────────────
class Apple3DViewer {
  private el: HTMLElement;
  private angle = 0;
  private isDragging = false;
  private lastX = 0;
  private animFrame = 0;

  constructor(el: HTMLElement) {
    this.el = el;
    this.bindEvents();
    this.autoRotate();
  }

  private bindEvents(): void {
    this.el.addEventListener('mousedown', (e) => {
      this.isDragging = true;
      this.lastX = e.clientX;
      cancelAnimationFrame(this.animFrame);
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return;
      const delta = e.clientX - this.lastX;
      this.angle += delta * 0.5;
      this.el.style.transform = `rotateY(${this.angle}deg)`;
      this.lastX = e.clientX;
    });
    window.addEventListener('mouseup', () => {
      if (this.isDragging) { this.isDragging = false; this.autoRotate(); }
    });
  }

  private autoRotate(): void {
    const tick = () => {
      this.angle += 0.3;
      this.el.style.transform = `rotateY(${this.angle}deg)`;
      this.animFrame = requestAnimationFrame(tick);
    };
    this.animFrame = requestAnimationFrame(tick);
  }

  stop(): void { cancelAnimationFrame(this.animFrame); }
}

// ─────────────────── AI Chat Assistant ───────────────────
class AIAssistant {
  private panel: HTMLElement | null;
  private messageList: HTMLElement | null;
  private input: HTMLInputElement | null;

  constructor() {
    this.panel      = document.getElementById('ai-assistant-panel');
    this.messageList = document.getElementById('ai-messages');
    this.input       = document.getElementById('ai-input') as HTMLInputElement | null;
  }

  open(): void  { this.panel?.classList.add('open'); this.input?.focus(); }
  close(): void { this.panel?.classList.remove('open'); }
  toggle(): void { this.panel?.classList.toggle('open'); }

  addMessage(text: string, from: 'user' | 'ai'): void {
    if (!this.messageList) return;
    const div = document.createElement('div');
    div.className = `ai-msg ai-msg-${from}`;
    div.innerHTML = from === 'ai'
      ? `<span class="ai-msg-icon">🍎</span><div class="ai-msg-bubble">${text}</div>`
      : `<div class="ai-msg-bubble">${text}</div>`;
    this.messageList.appendChild(div);
    this.messageList.scrollTop = this.messageList.scrollHeight;
  }

  async sendMessage(text: string): Promise<void> {
    this.addMessage(text, 'user');
    if (this.input) this.input.value = '';
    // Simulated AI response (replace with real OpenAI call in production)
    await new Promise(r => setTimeout(r, 900));
    const responses = this.getSimulatedResponse(text.toLowerCase());
    this.addMessage(responses, 'ai');
  }

  private getSimulatedResponse(query: string): string {
    if (query.includes('fuji'))
      return 'Fuji apples are currently priced at $0.85–1.20/kg FOB China. Primary exporters include China, Japan, and the US. Current demand is strong in Southeast Asia and the Middle East. Would you like me to find verified suppliers?';
    if (query.includes('price') || query.includes('cost'))
      return 'Current global apple prices range from $0.60/kg (Red Delicious, Poland) to $3.50/kg (Cosmic Crisp, USA). I can generate a detailed price comparison report for any variety and destination. Which variety are you interested in?';
    if (query.includes('export') || query.includes('import'))
      return 'AppleHub Global supports cross-border trade in 100+ countries. Our trade documentation center provides export certificates, customs guidance, and phytosanitary requirements for each destination. Which trade route are you exploring?';
    if (query.includes('supplier') || query.includes('source'))
      return 'I found 847 verified apple suppliers matching your criteria. Top-rated suppliers are from Washington (USA), Yantai (China), and Trentino (Italy). Would you like me to send RFQ invitations to the top 10?';
    if (query.includes('organic'))
      return 'Organic apple supply has grown 34% YoY. Key certified organic origins: Austria, New Zealand, Chile. Premium of 40–80% over conventional. Current demand outpaces supply in EU and North American markets.';
    return 'I\'m your AppleHub AI Trade Assistant. I can help you find suppliers, analyze market prices, generate RFQs, review trade documentation, and forecast demand. What apple trade challenge can I solve for you today?';
  }
}

// ─────────────────── DOM Init ───────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Core
  ThemeManager.init();
  new Navbar();
  new ScrollAnimator();
  initSplash();
  initTicker();

  // Cart count
  InquiryCart.updateUI();

  // Counters
  const counters = document.querySelectorAll<HTMLElement>('[data-counter]');
  if (counters.length) {
    const co = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const el = e.target as HTMLElement;
          animateCounter(el, parseInt(el.dataset.counter || '0', 10));
          co.unobserve(el);
        }
      });
    }, { threshold: 0.4 });
    counters.forEach(el => co.observe(el));
  }

  // Password strength
  const pwInput = document.querySelector<HTMLInputElement>('#password');
  const pwSegs  = document.querySelectorAll<HTMLElement>('.pw-seg');
  const pwLabel = document.querySelector<HTMLElement>('.pw-label');
  if (pwInput) {
    pwInput.addEventListener('input', () => {
      const { score, label, color } = FormValidator.getPasswordStrength(pwInput.value);
      pwSegs.forEach((seg, i) => { seg.style.background = i < score ? color : ''; });
      if (pwLabel) { pwLabel.textContent = label; pwLabel.style.color = color; }
    });
  }

  // Password toggle
  document.querySelectorAll<HTMLElement>('[data-toggle-pw]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.togglePw || '';
      const inp = document.getElementById(id) as HTMLInputElement | null;
      if (!inp) return;
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      btn.textContent = show ? '🙈' : '👁';
    });
  });

  // Theme toggles
  document.querySelectorAll<HTMLElement>('.toggle-sw, [data-toggle-theme]').forEach(btn => {
    btn.addEventListener('click', () => ThemeManager.toggle());
  });

  // Role selection
  document.querySelectorAll<HTMLElement>('.role-option').forEach(opt => {
    opt.addEventListener('click', () => {
      document.querySelectorAll('.role-option').forEach(o => o.classList.remove('selected'));
      opt.classList.add('selected');
      const input = opt.querySelector<HTMLInputElement>('input');
      if (input) input.checked = true;
    });
  });

  // Filter tags
  document.querySelectorAll<HTMLElement>('.filter-tag-item').forEach(tag => {
    tag.addEventListener('click', () => tag.classList.toggle('active'));
  });

  // Expose globals
  const g = window as unknown as Record<string, unknown>;
  g._toast         = new Toast();
  g._ai            = new AIAssistant();
  g.FormValidator  = FormValidator;
  g.InquiryCart    = InquiryCart;
  g.ThemeManager   = ThemeManager;
  g.Apple3DViewer  = Apple3DViewer;
  g.animateCounter = animateCounter;
  g.generateId     = generateId;
  g.formatCurrency = formatCurrency;
  g.formatNumber   = formatNumber;
  g.formatDate     = formatDate;
  g.debounce       = debounce;
  g.slugify        = slugify;
});
