/**
 * Utilidades mínimas de construcción de DOM (sin React/JSX: esta sesión de
 * generación de código no tuvo acceso al registro de npm para instalar
 * React/Vite — ver README.md — así que la UI se escribió en TypeScript +
 * DOM nativo). `h()` imita la ergonomía de `React.createElement` lo
 * suficiente para que las vistas (src/ui/steps, src/ui/components) se lean
 * de forma declarativa.
 */

type Hijos = (Node | string | null | undefined | false)[];
type Atributos = Record<string, string | number | boolean | ((ev: any) => void) | undefined | null>;

export function h(tag: string, atributos: Atributos = {}, hijos: Hijos = []): HTMLElement {
  const el = document.createElement(tag);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (valor === undefined || valor === null || valor === false) continue;
    if (clave.startsWith('on') && typeof valor === 'function') {
      el.addEventListener(clave.slice(2).toLowerCase(), valor as EventListener);
    } else if (clave === 'class') {
      el.className = String(valor);
    } else if (clave === 'html') {
      el.innerHTML = String(valor);
    } else if (clave in el) {
      try {
        (el as any)[clave] = valor;
      } catch {
        el.setAttribute(clave, String(valor));
      }
    } else {
      el.setAttribute(clave, valor === true ? '' : String(valor));
    }
  }
  for (const hijo of hijos) {
    if (hijo === null || hijo === undefined || hijo === false) continue;
    el.appendChild(typeof hijo === 'string' ? document.createTextNode(hijo) : hijo);
  }
  return el;
}

export function limpiar(contenedor: HTMLElement): void {
  contenedor.innerHTML = '';
}

interface InfoFoco {
  path: number[];
  selStart: number | null;
  selEnd: number | null;
}

/**
 * Esta UI se re-renderiza por completo (ver `montar`) en cada cambio del
 * store, incluyendo cada pulsación de tecla en un `<input>`/`<textarea>`
 * (los `oninput` llaman a `store.actualizar*`, que notifica a los
 * suscriptores y dispara un nuevo render). Sin esto, el nodo DOM enfocado
 * se destruye y se crea uno nuevo en cada tecla: el campo pierde el foco
 * (y en móvil, el teclado se oculta) tras el primer carácter.
 *
 * Solución: antes de limpiar el contenedor, se guarda la "ruta" (índices
 * de hijo desde el contenedor hasta el elemento enfocado) y la posición
 * del cursor; después de montar el árbol nuevo (con la misma estructura,
 * solo cambian valores), se recorre la misma ruta y se restaura el foco y
 * el cursor de forma síncrona, en el mismo tick — sin ceder el control al
 * navegador — para que no llegue a notarse ni a cerrarse el teclado.
 */
function capturarFoco(contenedor: HTMLElement): InfoFoco | null {
  const activo = document.activeElement;
  if (!(activo instanceof HTMLElement) || activo === contenedor || !contenedor.contains(activo)) return null;

  const path: number[] = [];
  let nodo: Node = activo;
  while (nodo !== contenedor && nodo.parentNode) {
    const padre: Node = nodo.parentNode;
    const idx = Array.prototype.indexOf.call(padre.childNodes, nodo);
    if (idx < 0) return null;
    path.unshift(idx);
    nodo = padre;
  }

  let selStart: number | null = null;
  let selEnd: number | null = null;
  if (activo instanceof HTMLInputElement || activo instanceof HTMLTextAreaElement) {
    try {
      selStart = activo.selectionStart;
      selEnd = activo.selectionEnd;
    } catch {
      // Algunos tipos de <input> (number, email, date…) no soportan selección de texto.
    }
  }
  return { path, selStart, selEnd };
}

function restaurarFoco(contenedor: HTMLElement, info: InfoFoco): void {
  let nodo: Node = contenedor;
  for (const idx of info.path) {
    const hijo = nodo.childNodes[idx];
    if (!hijo) return;
    nodo = hijo;
  }
  if (!(nodo instanceof HTMLElement) || typeof nodo.focus !== 'function') return;
  nodo.focus({ preventScroll: true });
  if (info.selStart !== null && info.selEnd !== null && (nodo instanceof HTMLInputElement || nodo instanceof HTMLTextAreaElement)) {
    try {
      nodo.setSelectionRange(info.selStart, info.selEnd);
    } catch {
      // Igual que arriba: no todos los <input> soportan setSelectionRange.
    }
  }
}

export function montar(contenedor: HTMLElement, nodo: Node): void {
  const foco = capturarFoco(contenedor);
  limpiar(contenedor);
  contenedor.appendChild(nodo);
  if (foco) restaurarFoco(contenedor, foco);
}

export function escapeHtml(valor: string | number | null | undefined): string {
  if (valor === null || valor === undefined) return '';
  return String(valor).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as any)[c]);
}
