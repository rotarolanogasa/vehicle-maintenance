/* Motor de las pantallas: dibuja la plantilla con el estado y actualiza solo lo que cambia. */
class DCLogic {
  constructor(props) { this.props = props || {}; }
  setState(cambio) { Object.assign(this.state, typeof cambio === 'function' ? cambio(this.state) : cambio); App.dibuja(); }
}
const App = {
  inicia(Clase) {
    this.pantalla = new Clase({});
    this.plantilla = document.getElementById('plantilla').content;
    this.raiz = document.getElementById('pantalla');
    this.dibuja();
  },
  valor(ruta, datos) {
    ruta = ruta.trim();
    if (ruta === 'true') return true;
    if (ruta === 'false') return false;
    return ruta.split('.').reduce((v, k) => (v == null ? undefined : v[k]), datos);
  },
  texto(t, datos) { return t.replace(/\{\{(.*?)\}\}/g, (_, r) => { const v = this.valor(r, datos); return v == null ? '' : v; }); },
  arma(origen, datos, destino) {
    for (const n of origen.childNodes) {
      if (n.nodeType === 3) { destino.append(this.texto(n.data, datos)); continue; }
      if (n.nodeType !== 1) continue;
      const et = n.localName, hoyo = (a) => this.valor(n.getAttribute(a).slice(2, -2), datos);
      if (et === 'sc-if') { if (hoyo('value')) this.arma(n, datos, destino); continue; }
      if (et === 'sc-for') { for (const x of hoyo('list') || []) this.arma(n, { ...datos, [n.getAttribute('as')]: x }, destino); continue; }
      const e = et.startsWith('x-') ? document.createElement(et.slice(2)) : document.importNode(n, false);
      const vivos = {};
      for (const a of [...n.attributes]) {
        const solo = /^\{\{([^}]*)\}\}$/.exec(a.value), v = solo ? this.valor(solo[1], datos) : this.texto(a.value, datos);
        if (solo && /^(onclick|onchange|checked|value|disabled)$/.test(a.name)) { e.removeAttribute(a.name); vivos[a.name] = v; }
        else e.setAttribute(a.name, v == null ? '' : v);
      }
      this.arma(n, datos, e);
      e.vivos = vivos;
      destino.append(e);
    }
  },
  aplica(e, vivos) {
    if ('onclick' in vivos) e.onclick = vivos.onclick;
    if ('onchange' in vivos) { const escribe = e.localName === 'textarea' || (e.localName === 'input' && e.type !== 'checkbox'); e.oninput = escribe ? vivos.onchange : null; e.onchange = escribe ? null : vivos.onchange; }
    if ('disabled' in vivos) e.disabled = !!vivos.disabled;
    if ('checked' in vivos) e.checked = !!vivos.checked;
    if ('value' in vivos) { const v = vivos.value == null ? '' : String(vivos.value); if (e.value !== v) e.value = v; }
  },
  iguala(viejo, nuevo) {
    const a = [...viejo.childNodes], b = [...nuevo.childNodes];
    b.forEach((n, i) => {
      const v = a[i];
      if (!v) { viejo.append(n); this.activa(n); return; }
      if (v.nodeName !== n.nodeName || (v.type || '') !== (n.type || '')) { v.replaceWith(n); this.activa(n); return; }
      if (n.nodeType === 3) { if (v.data !== n.data) v.data = n.data; return; }
      for (const x of [...v.attributes]) if (!n.hasAttribute(x.name)) v.removeAttribute(x.name);
      for (const x of [...n.attributes]) if (v.getAttribute(x.name) !== x.value) v.setAttribute(x.name, x.value);
      v.onclick = v.onchange = v.oninput = null;
      if (v.disabled && !(n.vivos && n.vivos.disabled)) v.disabled = false;
      this.iguala(v, n);
      this.aplica(v, n.vivos || {});
    });
    a.slice(b.length).forEach((n) => n.remove());
  },
  activa(n) { if (n.nodeType !== 1) return; n.childNodes.forEach((h) => this.activa(h)); this.aplica(n, n.vivos || {}); },
  dibuja() {
    const nuevo = document.createElement('div');
    this.arma(this.plantilla, this.pantalla.renderVals(), nuevo);
    this.iguala(this.raiz, nuevo);
  },
};

/* Observaciones: se guardan solo en este navegador hasta que la persona las envía. */
const Notas = {
  clave: 'observaciones-prototipo-mantenimiento',
  lee() { try { return JSON.parse(localStorage.getItem(this.clave)) || []; } catch { return []; } },
  guarda(l) { try { localStorage.setItem(this.clave, JSON.stringify(l)); return true; } catch { return false; } },
  resumen() { return 'Observaciones del prototipo de mantenimiento\n\n' + this.lee().map((n, i) => `${i + 1}. ${n.pantalla}\n${n.texto}\n${n.nombre}, ${n.fecha}`).join('\n\n'); },
  inicia() {
    const h = (et, atr = {}, ...hijos) => { const e = Object.assign(document.createElement(et), atr); e.append(...hijos); return e; };
    const nombre = h('input', { id: 'nota-nombre', autocomplete: 'name' }), texto = h('textarea', { id: 'nota-texto', rows: 4 }), lista = h('ol'), aviso = h('p', { className: 'aviso' });
    aviso.setAttribute('role', 'status');
    try { nombre.value = localStorage.getItem(this.clave + '-nombre') || ''; } catch { /* sin almacenamiento */ }
    const envio = h('div', { className: 'envio' }), abre = h('button', { type: 'button', className: 'abre' }), hoja = h('dialog', { className: 'notas' });
    const pinta = () => {
      const l = this.lee(); abre.textContent = l.length ? `Observaciones (${l.length})` : 'Dejar observación'; envio.hidden = !l.length;
      lista.replaceChildren(...l.map((n, i) => h('li', {}, h('strong', { textContent: n.pantalla }), h('span', { textContent: n.texto }), h('small', { textContent: `${n.nombre}, ${n.fecha}` }), h('button', { type: 'button', textContent: 'Quitar', onclick: () => { this.guarda(this.lee().filter((_, j) => j !== i)); aviso.textContent = 'Observación quitada.'; pinta(); } }))));
    };
    const agrega = h('button', { type: 'button', className: 'fuerte', textContent: 'Guardar observación', onclick: () => {
      if (!nombre.value.trim()) { aviso.textContent = 'Escribe tu nombre.'; nombre.focus(); return; }
      if (!texto.value.trim()) { aviso.textContent = 'Escribe la observación.'; texto.focus(); return; }
      const ok = this.guarda([...this.lee(), { pantalla: document.title, texto: texto.value.trim(), nombre: nombre.value.trim(), fecha: new Date().toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' }) }]);
      if (!ok) { aviso.textContent = 'Este navegador no permite guardar. Copia tu texto y envíalo por mensaje.'; return; }
      try { localStorage.setItem(this.clave + '-nombre', nombre.value.trim()); } catch { /* sin almacenamiento */ }
      texto.value = ''; aviso.textContent = 'Guardada en este navegador. Cuando termines, envíalas.'; pinta();
    } });
    envio.append(
      h('button', { type: 'button', className: 'fuerte', textContent: 'Enviar por WhatsApp', onclick: () => window.open('https://wa.me/?text=' + encodeURIComponent(this.resumen()), '_blank', 'noopener') }),
      h('button', { type: 'button', textContent: 'Copiar todas', onclick: async () => { try { await navigator.clipboard.writeText(this.resumen()); aviso.textContent = 'Copiadas. Pégalas en un correo o mensaje.'; } catch { aviso.textContent = 'No se pudo copiar. Usa Descargar.'; } } }),
      h('button', { type: 'button', textContent: 'Descargar', onclick: () => { const u = URL.createObjectURL(new Blob(['\ufeff' + this.resumen()], { type: 'text/plain' })); h('a', { href: u, download: 'observaciones-prototipo.txt' }).click(); setTimeout(() => URL.revokeObjectURL(u), 1000); } }));
    const titulo = h('h2', { id: 'nota-titulo', textContent: 'Observaciones' });
    hoja.setAttribute('aria-labelledby', 'nota-titulo');
    hoja.append(h('div', { className: 'cab' }, titulo, h('button', { type: 'button', textContent: 'Cerrar', onclick: () => hoja.close() })),
      h('p', { textContent: 'Sobre la pantalla: ' + document.title }), h('label', { htmlFor: 'nota-nombre', textContent: 'Tu nombre' }), nombre, h('label', { htmlFor: 'nota-texto', textContent: 'Observación' }), texto, agrega, aviso, lista, envio);
    abre.onclick = () => { aviso.textContent = ''; pinta(); hoja.showModal(); };
    document.body.append(abre, hoja); pinta();
  },
};
