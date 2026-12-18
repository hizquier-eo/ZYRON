(() => {
  const counter = document.querySelector('[data-zyron-visits]');
  const label = counter?.querySelector('[data-visit-label]');
  const total = counter?.querySelector('[data-visit-total]');
  const note = counter?.querySelector('[data-visit-note]');
  const retry = counter?.querySelector('[data-visit-retry]');
  const localPreview = location.protocol === 'http:' && location.hostname === '127.0.0.1' && location.port === '4540';
  const endpoint = localPreview
    ? 'http://127.0.0.1:4541/api/visitas'
    : 'https://clientes.zyroninteligencia.com/api/visitas';
  const storageKey = 'zyron-public-visits-session-v1';
  const testKey = 'zyron-public-visits-test-until';
  const sessionMs = 30 * 60 * 1000;
  const heartbeatMs = 5 * 60 * 1000;
  const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const official = location.protocol === 'https:' && ['zyroninteligencia.com', 'www.zyroninteligencia.com'].includes(location.hostname);
  let lastSent = 0;
  let lastActivitySaved = 0;
  let inFlight = false;
  let lastRead = 0;
  let pendingRegistration = false;
  let visible = false;
  let retryTimer;
  const snapshotKey = 'zyron-visits-confirmed-v1';

  if (!official && !localPreview) {
    if (note) note.textContent = 'Vista de prueba. El conteo real comenzará al activar el servicio.';
    return;
  }

  const newId = () => {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  };

  const testMode = () => {
    try {
      const now = Date.now();
      if (new URLSearchParams(location.search).has('visitas_prueba')) {
        localStorage.setItem(testKey, String(now + 2 * 60 * 60 * 1000));
        return true;
      }
      return Number(localStorage.getItem(testKey) || 0) > now;
    } catch {
      return false;
    }
  };

  const session = (now) => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
      const browserId = uuidV4.test(saved.browserId || '') ? saved.browserId : newId();
      const previous = Number(saved.lastActivity || 0);
      const rotated = !uuidV4.test(saved.sessionId || '') || previous <= 0 || now - previous >= sessionMs || previous > now + 60000;
      const sessionId = rotated ? newId() : saved.sessionId;
      localStorage.setItem(storageKey, JSON.stringify({ browserId, sessionId, lastActivity: now }));
      return { browserId, sessionId, rotated };
    } catch {
      return null;
    }
  };

  const show = (data) => {
    if (!Number.isSafeInteger(data?.total) || data.total < 0) throw new Error('Total inválido');
    if (total) total.textContent = new Intl.NumberFormat('es-VE').format(data.total);
    const date = data.desde ? new Date(data.desde) : null;
    if (label && date && !Number.isNaN(date.getTime())) {
      label.textContent = `Visitas a ZYRON desde ${new Intl.DateTimeFormat('es-VE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Caracas' }).format(date)}`;
    }
    if (total) {
      try {
        localStorage.setItem(snapshotKey, JSON.stringify({ total: data.total, at: Date.now() }));
      } catch { /* El contador funciona también sin almacenamiento local. */ }
    }
    if (note) note.textContent = `${localPreview ? 'Contador de ensayo local. ' : ''}Una visita por sesión; una nueva puede comenzar tras 30 minutos de inactividad.`;
    if (retry) retry.hidden = true;
  };

  const request = async (state) => {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timeout = controller ? setTimeout(() => controller.abort(), 8000) : null;
    try {
      const response = await fetch(endpoint, {
        method: state ? 'POST' : 'GET',
        // text/plain evita la solicitud preliminar OPTIONS entre dominios.
        headers: state ? { 'content-type': 'text/plain;charset=UTF-8' } : {},
        body: state ? JSON.stringify({ browserId: state.browserId, sessionId: state.sessionId }) : undefined,
        credentials: 'omit',
        cache: 'no-store',
        signal: controller?.signal
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  };

  const unavailable = () => {
    if (!note || !total) return;
    note.textContent = 'Total no disponible. Comprueba tu conexión o pulsa Reintentar.';
    try {
      const saved = JSON.parse(localStorage.getItem(snapshotKey) || 'null');
      if (Number.isSafeInteger(saved?.total) && saved.total >= 0 && saved.at > 0 && saved.at <= Date.now()) {
        total.textContent = new Intl.NumberFormat('es-VE').format(saved.total);
        note.textContent = 'Sin actualizar. Última lectura del ' + new Date(saved.at).toLocaleString('es-VE') + '.';
      }
    } catch { /* Sin lectura anterior verificable. */ }
    if (retry) retry.hidden = false;
  };

  const send = async (state, automatic = false) => {
    if (inFlight || (!state && !counter)) return;
    inFlight = true;
    clearTimeout(retryTimer);
    lastRead = Date.now();
    if (state) lastSent = lastRead;
    try {
      show(await request(state));
      if (state) pendingRegistration = false;
    } catch {
      if (state) pendingRegistration = true;
      if (counter && !automatic) {
        retryTimer = setTimeout(() => {
          if (document.visibilityState === 'visible') send(state, true);
        }, 10000);
      }
      if (state && counter) {
        try {
          show(await request(null));
          if (note) note.textContent = 'Total actualizado. Esta visita aún no pudo registrarse; pulsa Reintentar.';
          if (retry) retry.hidden = false;
          return;
        } catch { /* Se conserva el último total confirmado. */ }
      }
      unavailable();
    } finally {
      inFlight = false;
    }
  };

  const register = (force = false) => {
    if (document.prerendering || document.visibilityState === 'hidden') return;
    const now = Date.now();
    if (!force && now - lastActivitySaved < 30000) return;
    lastActivitySaved = now;
    if (testMode() || navigator.webdriver) {
      if (counter && (force || !lastRead)) send(null);
      return;
    }
    const state = session(now);
    if (state?.rotated || now - lastSent >= heartbeatMs || (force && (pendingRegistration || now - lastSent > 30000))) {
      send(state);
    } else if (force && counter) {
      send(null);
    }
  };

  retry?.addEventListener('click', () => { lastSent = 0; register(true); });
  register(true);
  // Las lecturas del pie no crean sesiones ni prolongan la actividad del visitante.
  if (counter) {
    const refresh = () => {
      if (visible && !pendingRegistration && document.visibilityState === 'visible' && Date.now() - lastRead >= 15000) send(null);
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        refresh();
      }).observe(counter);
      setInterval(refresh, 60000);
    }
    window.addEventListener('online', () => register(true));
    window.addEventListener('pageshow', event => { if (event.persisted) register(true); });
  }
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach((name) => {
    window.addEventListener(name, () => register(), { passive: true });
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') register(true); });
  window.addEventListener('focus', () => register(true));
})();
