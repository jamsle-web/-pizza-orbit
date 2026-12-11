(() => {
  // Configuración de las pizzas
  const VARIANTS = [
    { name: 'Margherita',     img: 'img/margherita.png', bg: ['#e85d3a', '#a62d1a'], ink: '#fff8f2', sw: ['#e85d3a', '#c94a2a', '#8f2a14'], price: 12.90, was: 16.90 },
    { name: 'Pepperoni',      img: 'img/pepperoni.png',  bg: ['#d93a2b', '#7a0f0a'], ink: '#fff5f2', sw: ['#d93a2b', '#b82a1e', '#6e0d08'], price: 14.90, was: 18.90 },
    { name: 'Quattro Formaggi', img: 'img/quattro.png',  bg: ['#f0c96a', '#b8862e'], ink: '#2a1e0a', sw: ['#f0c96a', '#d4a84a', '#8a6420'], price: 15.90, was: 19.90 },
    { name: 'BBQ Chicken',    img: 'img/bbq.png',        bg: ['#8b5a3c', '#3d1f0f'], ink: '#fdf0e6', sw: ['#8b5a3c', '#6e3f24', '#2e1508'], price: 16.90, was: 21.90 },
    { name: 'Veggie Garden',  img: 'img/veggie.png',     bg: ['#6b9e4a', '#2d4a1a'], ink: '#f2faf0', sw: ['#6b9e4a', '#4f7d33', '#1e3310'], price: 13.90, was: 17.90 },
  ];

  const pizza = (v) => `<img class="jacket" src="${v.img}" alt="Pizza ${v.name}" width="900" height="900" draggable="false" decoding="async">`;

  // Precargar imágenes
  VARIANTS.forEach((v) => { const im = new Image(); im.src = v.img; });

  // Elementos del DOM
  const stage = document.getElementById('stage');
  const orbit = document.getElementById('orbit');
  const swatches = document.getElementById('swatches');
  const timebar = document.getElementById('timebar');
  const pad = (n) => String(n).padStart(2, '0');
  
  // Solo ejecutar la lógica del carrusel si estamos en la página de inicio
  if (!orbit || !swatches || !timebar) return;

  document.getElementById('countAll').textContent = pad(VARIANTS.length);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let idx = 0, busy = false, timer = 0;

  // Crear los swatches de colores
  VARIANTS.forEach((v, i) => {
    const b = document.createElement('button');
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-label', v.name);
    b.style.setProperty('--sw', v.sw[1]);
    b.addEventListener('click', () => { go(i); restart(); });
    swatches.appendChild(b);
  });

  // Función que pinta los datos de la pizza activa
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

  // Lógica del anillo orbital (posicionamiento 3D simulado)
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
    // Radio responsivo
    const radius = w * (vw <= 1000 ? 0.4 : vw < 1400 ? 0.37 : vw < 1600 ? 0.42 : 0.4);
    orbs.forEach((el, j) => {
      let a = ((j - pos) * -STEP) % 360;
      if (a > 180) a -= 360;
      if (a < -180) a += 360;
      const r = (a * Math.PI) / 180;
      const z = (Math.cos(r) + 1) / 2; // 1 = frente, 0 = fondo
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
    // Calculamos la ruta más corta para girar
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
  
  // Observador para recalcular posiciones si la ventana cambia de tamaño
  new ResizeObserver(place).observe(orbit);

  // Control del Autoplay
  const stop = () => {
    clearTimeout(timer);
    timebar.classList.remove('run');
  };
  const restart = () => {
    stop();
    if (reduce) return;
    void timebar.offsetWidth; // Reinicia la animación CSS
    timebar.classList.add('run');
    timer = setTimeout(() => { go(idx + 1, 1); restart(); }, 5000);
  };
  
  // Eventos de los botones
  const user = (fn) => () => { fn(); restart(); };
  document.getElementById('nextBtn').addEventListener('click', user(() => go(idx + 1, 1)));
  document.getElementById('prev').addEventListener('click', user(() => go(idx - 1, -1)));
  
  // Teclado (Solo en la vista Home)
  addEventListener('keydown', (e) => {
    if (document.getElementById('page-home').style.display !== 'none') {
      if (e.key === 'ArrowRight') { go(idx + 1, 1); restart(); }
      if (e.key === 'ArrowLeft') { go(idx - 1, -1); restart(); }
    }
  });

  // Pausar autoplay al interactuar
  stage.addEventListener('pointerenter', stop);
  stage.addEventListener('pointerleave', restart);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : restart()));

  // Selector de tamaños (S, M, L, XL)
  const sizes = document.getElementById('sizes');
  sizes.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    [...sizes.children].forEach((x) => x.setAttribute('aria-pressed', x === b));
  });

  // EXPONER FUNCIONES GLOBALES PARA EL HTML
  // Esto permite que al cambiar de página o abrir un modal, el carrusel se pause.
  window.pauseOrbit = stop;
  window.resumeOrbit = restart;

  // Inicializar el carrusel
  place();
  paint(0);
  restart();
})();
