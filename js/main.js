(() => {
  // --- CONFIGURACIÓN DEL CARRUSEL ---
  const VARIANTS = [
    { name: 'Margherita',     img: 'img/margherita.png', bg: ['#e85d3a', '#a62d1a'], ink: '#fff8f2', sw: ['#e85d3a', '#c94a2a', '#8f2a14'], price: 12.90, was: 16.90 },
    { name: 'Pepperoni',      img: 'img/pepperoni.png',  bg: ['#d93a2b', '#7a0f0a'], ink: '#fff5f2', sw: ['#d93a2b', '#b82a1e', '#6e0d08'], price: 14.90, was: 18.90 },
    { name: 'Quattro Formaggi', img: 'img/quattro.png',  bg: ['#f0c96a', '#b8862e'], ink: '#2a1e0a', sw: ['#f0c96a', '#d4a84a', '#8a6420'], price: 15.90, was: 19.90 },
    { name: 'BBQ Chicken',    img: 'img/bbq.png',        bg: ['#8b5a3c', '#3d1f0f'], ink: '#fdf0e6', sw: ['#8b5a3c', '#6e3f24', '#2e1508'], price: 16.90, was: 21.90 },
    { name: 'Veggie Garden',  img: 'img/veggie.png',     bg: ['#6b9e4a', '#2d4a1a'], ink: '#f2faf0', sw: ['#6b9e4a', '#4f7d33', '#1e3310'], price: 13.90, was: 17.90 },
  ];

  const pizza = (v) => `<img class="jacket" src="${v.img}" alt="Pizza ${v.name}" width="900" height="900" draggable="false" decoding="async" loading="lazy">`;
  VARIANTS.forEach((v) => { const im = new Image(); im.src = v.img; });

  const stage = document.getElementById('stage');
  const orbit = document.getElementById('orbit');
  const swatches = document.getElementById('swatches');
  const timebar = document.getElementById('timebar');
  const pad = (n) => String(n).padStart(2, '0');
  
  if (!orbit) return;

  document.getElementById('countAll').textContent = pad(VARIANTS.length);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let idx = 0, busy = false, timer = 0;

  VARIANTS.forEach((v, i) => {
    const b = document.createElement('button');
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-label', v.name);
    b.style.setProperty('--sw', v.sw[1]);
    b.addEventListener('click', () => { go(i); restart(); });
    swatches.appendChild(b);
  });

  const paint = (i) => {
    const v = VARIANTS[i];
    stage.style.setProperty('--bg-a', v.bg[0]);
    stage.style.setProperty('--bg-b', v.bg[1]);
    stage.style.setProperty('--ink', v.ink);
    document.getElementById('price').textContent = '$' + v.price.toFixed(2);
    document.getElementById('was').textContent = '$' + v.was.toFixed(2);
    document.getElementById('save').textContent = 'Ahorra ' + Math.round((1 - v.price / v.was) * 100) + '%';
    document.getElementById('colourName').textContent = v.name;
    [...swatches.children].forEach((d, j) => d.setAttribute('aria-checked', j === i));
    document.getElementById('countName').textContent = v.name;
    document.getElementById('countNow').textContent = pad(i + 1);
  };

  const STEP = 360 / VARIANTS.length;
  const orbs = VARIANTS.map((v, j) => {
    const el = document.createElement('div');
    el.className = 'orb';
    el.innerHTML = `<div class="orb-in">${pizza(v)}</div>`;
    if (j) el.setAttribute('aria-hidden', 'true');
    orbit.appendChild(el);
    return el;
  });
  
  let pos = 0;
  const place = () => {
    const w = orbit.clientWidth, h = orbit.clientHeight;
    const vw = window.innerWidth;
    const radius = w * (vw <= 1000 ? 0.4 : vw < 1400 ? 0.37 : vw < 1600 ? 0.42 : 0.4);
    orbs.forEach((el, j) => {
      let a = ((j - pos) * -STEP) % 360;
      if (a > 180) a -= 360;
      if (a < -180) a += 360;
      const r = (a * Math.PI) / 180;
      const z = (Math.cos(r) + 1) / 2;
      const scale = 0.24 + 0.76 * Math.pow(z, 3.2);
      const x = Math.sin(r) * radius;
      const y = (1 - z) * h * 0.22;
      el.style.transform = `translate(${x.toFixed(1)}px, calc(-50% + ${y.toFixed(1)}px)) scale(${scale.toFixed(3)})`;
      el.style.zIndex = String(Math.round(z * 100));
      el.style.opacity = String(Math.min(1, Math.max(0, (z - 0.12) * 3)).toFixed(3));
      el.style.filter = `brightness(${(0.78 + 0.22 * z).toFixed(3)}) drop-shadow(0 ${Math.round(10 + 20 * z)}px ${Math.round(14 + 26 * z)}px rgba(0,0,0,${(0.18 + 0.12 * z).toFixed(2)}))`;
    });
  };
  
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  
  const go = (i, dir) => {
    const n = VARIANTS.length;
    i = ((i % n) + n) % n;
    if (i === idx || busy) return;
    let delta = dir ? dir * (((dir > 0 ? i - idx : idx - i) % n + n) % n) : ((i - idx + n + Math.floor(n / 2)) % n) - Math.floor(n / 2);
    if (!delta) delta = i - idx;
    const from = pos, to = pos + delta;
    idx = i;
    paint(i);
    if (reduce) { pos = to; place(); return; }
    busy = true;
    const t0 = performance.now(), dur = 1000 + 180 * (Math.abs(delta) - 1);
    const frame = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      pos = from + (to - from) * ease(k);
      place();
      if (k < 1) requestAnimationFrame(frame);
      else busy = false;
    };
    requestAnimationFrame(frame);
  };
  
  new ResizeObserver(place).observe(orbit);

  const stop = () => { clearTimeout(timer); timebar.classList.remove('run'); };
  const restart = () => {
    stop();
    if (reduce) return;
    void timebar.offsetWidth;
    timebar.classList.add('run');
    timer = setTimeout(() => { go(idx + 1, 1); restart(); }, 5000);
  };
  
  const user = (fn) => () => { fn(); restart(); };
  document.getElementById('nextBtn').addEventListener('click', user(() => go(idx + 1, 1)));
  document.getElementById('prev').addEventListener('click', user(() => go(idx - 1, -1)));
  
  addEventListener('keydown', (e) => {
    if (document.getElementById('page-home').style.display !== 'none') {
      if (e.key === 'ArrowRight') { go(idx + 1, 1); restart(); }
      if (e.key === 'ArrowLeft') { go(idx - 1, -1); restart(); }
    }
  });

  stage.addEventListener('pointerenter', stop);
  stage.addEventListener('pointerleave', restart);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : restart()));

  const sizes = document.getElementById('sizes');
  sizes.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    [...sizes.children].forEach((x) => x.setAttribute('aria-pressed', x === b));
  });

  window.pauseOrbit = stop;
  window.resumeOrbit = restart;

  place();
  paint(0);
  restart();

  // --- SISTEMA DE CARRITO REAL ---
  window.cart = [];

  window.addToCart = (name, price) => {
    // Si se llama sin parámetros (desde el botón principal), usamos la pizza activa
    if (!name) {
      const activePizza = VARIANTS[idx];
      name = activePizza.name;
      price = activePizza.price;
    }
    const existing = window.cart.find(item => item.name === name);
    if (existing) {
      existing.qty++;
    } else {
      window.cart.push({ name, price, qty: 1 });
    }
    updateCartUI();
    
    // Pequeña animación de feedback
    const cartBtn = document.querySelector('.bag');
    cartBtn.style.transform = 'scale(1.2)';
    setTimeout(() => cartBtn.style.transform = 'scale(1)', 200);
  };

  window.updateCartUI = () => {
    const count = window.cart.reduce((sum, item) => sum + item.qty, 0);
    document.getElementById('cart-count').textContent = count;
  };

  window.renderCart = () => {
    const container = document.getElementById('cart-items-container');
    const totalEl = document.getElementById('cart-total-price');
    if (!container) return;

    if (window.cart.length === 0) {
      container.innerHTML = '<p style="opacity:0.6; text-align:center; padding:20px 0;">Tu carrito está vacío</p>';
      totalEl.textContent = '$0.00';
      return;
    }

    container.innerHTML = window.cart.map(item => `
      <div class="cart-item">
        <span>${item.qty}x ${item.name}</span>
        <span>$${(item.price * item.qty).toFixed(2)}</span>
      </div>
    `).join('');

    const total = window.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    totalEl.textContent = '$' + total.toFixed(2);
  };

  window.checkout = () => {
    if (window.cart.length === 0) return alert('Tu carrito está vacío');
    alert('¡Gracias por tu pedido! Simulación de pasarela de pago.');
    window.cart = [];
    updateCartUI();
    renderCart();
    closeModal('cart');
  };
})();
