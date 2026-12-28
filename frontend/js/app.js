import { api } from './api.js';

const state = {
  reportes: [],
  filters: {
    severidad: '',
    estado: ''
  },
  selectedReporteId: null,
  pendingFotoBase64: null
};

// Elementos DOM
const apiStatusEl = document.getElementById('apiStatus');
const toggleFormBtn = document.getElementById('toggleFormBtn');
const closeFormBtn = document.getElementById('closeFormBtn');
const cancelFormBtn = document.getElementById('cancelFormBtn');
const createFormSection = document.getElementById('createFormSection');
const createForm = document.getElementById('createForm');
const gpsBtn = document.getElementById('gpsBtn');
const gpsHint = document.getElementById('gpsHint');
const fotoInput = document.getElementById('foto');
const fotoPreviewWrap = document.getElementById('fotoPreviewWrap');
const fotoPreview = document.getElementById('fotoPreview');
const removeFotoBtn = document.getElementById('removeFotoBtn');

const filterSeveridad = document.getElementById('filterSeveridad');
const filterEstado = document.getElementById('filterEstado');
const clearFiltersBtn = document.getElementById('clearFiltersBtn');
const reportesListEl = document.getElementById('reportesList');
const listCountEl = document.getElementById('listCount');

const detailModal = document.getElementById('detailModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelModalBtn = document.getElementById('cancelModalBtn');
const modalReportId = document.getElementById('modalReportId');
const modalTitle = document.getElementById('modalTitle');
const detailMeta = document.getElementById('detailMeta');
const detailPhotoBox = document.getElementById('detailPhotoBox');
const detailPhoto = document.getElementById('detailPhoto');
const editForm = document.getElementById('editForm');
const editEstado = document.getElementById('editEstado');
const editSeveridad = document.getElementById('editSeveridad');
const editDescripcion = document.getElementById('editDescripcion');
const deleteBtn = document.getElementById('deleteBtn');
const toastEl = document.getElementById('toast');

let toastTimer = null;

function showToast(message, type = 'info') {
  toastEl.textContent = message;
  toastEl.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 3200);
}

function severityClass(sev) {
  const map = {
    Leve: 'sev-leve',
    Moderado: 'sev-moderado',
    Grave: 'sev-grave',
    'Crítico': 'sev-critico'
  };
  return map[sev] || 'sev-moderado';
}

function statusClass(est) {
  const map = {
    Pendiente: 'est-pendiente',
    'En revisión': 'est-revision',
    Resuelto: 'est-resuelto'
  };
  return map[est] || 'est-pendiente';
}

function formatDate(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('es-VE', {
    dateStyle: 'short',
    timeStyle: 'short'
  });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function checkApiConnection() {
  try {
    await api.checkHealth();
    apiStatusEl.className = 'api-status online';
    apiStatusEl.querySelector('.status-text').textContent = 'API conectada';
  } catch {
    apiStatusEl.className = 'api-status offline';
    apiStatusEl.querySelector('.status-text').textContent = 'Sin conexión API';
  }
}

async function loadResumen() {
  try {
    const data = await api.getResumen();
    document.getElementById('sumTotal').textContent = data.total ?? 0;
    const criticosGraves = (data.porSeveridad?.['Crítico'] || 0) + (data.porSeveridad?.Grave || 0);
    document.getElementById('sumCriticosGraves').textContent = criticosGraves;
    document.getElementById('sumPendientes').textContent = data.porEstado?.Pendiente ?? 0;
    document.getElementById('sumResueltos').textContent = data.porEstado?.Resuelto ?? 0;

    document.getElementById('countLeve').textContent = data.porSeveridad?.Leve ?? 0;
    document.getElementById('countModerado').textContent = data.porSeveridad?.Moderado ?? 0;
    document.getElementById('countGrave').textContent = data.porSeveridad?.Grave ?? 0;
    document.getElementById('countCritico').textContent = data.porSeveridad?.['Crítico'] ?? 0;
  } catch (err) {
    console.error('Error cargando resumen:', err);
  }
}

async function loadReportes() {
  reportesListEl.innerHTML = '<div class="empty-state">Cargando reportes...</div>';
  try {
    const data = await api.getReportes(state.filters);
    state.reportes = data.reportes || [];
    listCountEl.textContent = state.reportes.length;
    renderReportes();
  } catch (err) {
    reportesListEl.innerHTML = `
      <div class="empty-state">
        No se pudieron cargar los reportes.<br />
        <small>${escapeHtml(err.message)}</small>
      </div>
    `;
  }
}

function renderReportes() {
  if (state.reportes.length === 0) {
    reportesListEl.innerHTML = `
      <div class="empty-state">
        No hay reportes que coincidan con los filtros seleccionados.
      </div>
    `;
    return;
  }

  reportesListEl.innerHTML = state.reportes
    .map(
      (r) => `
      <article class="reporte-card" data-id="${r.id}">
        <div class="reporte-top">
          <h3 class="reporte-title">${escapeHtml(r.titulo)}</h3>
          <span class="badge ${severityClass(r.severidad)}">${escapeHtml(r.severidad)}</span>
        </div>
        <p class="reporte-desc">${escapeHtml(r.descripcion)}</p>
        <div class="reporte-badges">
          <span class="badge ${statusClass(r.estado)}">${escapeHtml(r.estado)}</span>
          <span class="badge badge-type">${escapeHtml(r.tipo_dano)}</span>
        </div>
        <div class="reporte-footer">
          <span>${escapeHtml(r.ubicacion)}</span>
          <span>${formatDate(r.fecha_creacion)}</span>
        </div>
      </article>
    `
    )
    .join('');

  reportesListEl.querySelectorAll('.reporte-card').forEach((card) => {
    card.addEventListener('click', () => openDetailModal(Number(card.dataset.id)));
  });
}

async function refreshAll() {
  await Promise.all([checkApiConnection(), loadResumen(), loadReportes()]);
}

function openCreateForm() {
  createFormSection.classList.remove('hidden');
  toggleFormBtn.classList.add('hidden');
  document.getElementById('titulo').focus();
}

function closeCreateForm() {
  createFormSection.classList.add('hidden');
  toggleFormBtn.classList.remove('hidden');
}

function clearFoto() {
  state.pendingFotoBase64 = null;
  fotoInput.value = '';
  fotoPreviewWrap.classList.add('hidden');
  fotoPreview.removeAttribute('src');
}

function compressImageToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1024;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function openDetailModal(id) {
  try {
    const reporte = await api.getReporteById(id);
    state.selectedReporteId = reporte.id;
    modalReportId.textContent = `Reporte #${reporte.id}`;
    modalTitle.textContent = reporte.titulo;

    detailMeta.innerHTML = `
      <div><strong>Tipo de daño:</strong> ${escapeHtml(reporte.tipo_dano)}</div>
      <div><strong>Ubicación:</strong> ${escapeHtml(reporte.ubicacion)}</div>
      <div><strong>Registrado:</strong> ${formatDate(reporte.fecha_creacion)}</div>
      <div><strong>Última actualización:</strong> ${formatDate(reporte.fecha_actualizacion)}</div>
    `;

    if (reporte.foto) {
      detailPhoto.src = reporte.foto;
      detailPhotoBox.classList.remove('hidden');
    } else {
      detailPhotoBox.classList.add('hidden');
      detailPhoto.removeAttribute('src');
    }

    editEstado.value = reporte.estado;
    editSeveridad.value = reporte.severidad;
    editDescripcion.value = reporte.descripcion;

    detailModal.classList.remove('hidden');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function closeDetailModal() {
  detailModal.classList.add('hidden');
  state.selectedReporteId = null;
}

// Eventos
toggleFormBtn.addEventListener('click', openCreateForm);
closeFormBtn.addEventListener('click', closeCreateForm);
cancelFormBtn.addEventListener('click', closeCreateForm);

gpsBtn.addEventListener('click', () => {
  if (!navigator.geolocation) {
    showToast('Tu navegador no soporta geolocalización.', 'error');
    return;
  }

  gpsBtn.disabled = true;
  gpsBtn.textContent = 'Buscando...';

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = Number(pos.coords.latitude.toFixed(6));
      const lng = Number(pos.coords.longitude.toFixed(6));
      document.getElementById('latitud').value = lat;
      document.getElementById('longitud').value = lng;

      const ubicacionInput = document.getElementById('ubicacion');
      if (!ubicacionInput.value.trim()) {
        ubicacionInput.value = `GPS (${lat}, ${lng})`;
      } else if (!ubicacionInput.value.includes(String(lat))) {
        ubicacionInput.value = `${ubicacionInput.value.trim()} (${lat}, ${lng})`;
      }

      gpsHint.textContent = `Coordenadas capturadas: ${lat}, ${lng} (±${Math.round(pos.coords.accuracy)} m)`;
      gpsBtn.disabled = false;
      gpsBtn.textContent = 'Usar GPS';
      showToast('Ubicación GPS capturada', 'success');
    },
    (err) => {
      gpsBtn.disabled = false;
      gpsBtn.textContent = 'Usar GPS';
      showToast(`No se pudo obtener GPS: ${err.message}`, 'error');
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
});

fotoInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) {
    clearFoto();
    return;
  }
  try {
    state.pendingFotoBase64 = await compressImageToBase64(file);
    fotoPreview.src = state.pendingFotoBase64;
    fotoPreviewWrap.classList.remove('hidden');
  } catch {
    showToast('No se pudo procesar la fotografía.', 'error');
    clearFoto();
  }
});

removeFotoBtn.addEventListener('click', clearFoto);

createForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const submitBtn = document.getElementById('submitCreateBtn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Guardando...';

  const payload = {
    titulo: document.getElementById('titulo').value.trim(),
    tipo_dano: document.getElementById('tipo_dano').value,
    severidad: document.getElementById('severidad').value,
    descripcion: document.getElementById('descripcion').value.trim(),
    ubicacion: document.getElementById('ubicacion').value.trim(),
    latitud: document.getElementById('latitud').value || null,
    longitud: document.getElementById('longitud').value || null,
    foto: state.pendingFotoBase64
  };

  try {
    await api.createReporte(payload);
    createForm.reset();
    document.getElementById('latitud').value = '';
    document.getElementById('longitud').value = '';
    gpsHint.textContent = 'Puedes escribir la dirección o capturar tu ubicación actual.';
    clearFoto();
    closeCreateForm();
    showToast('Reporte creado correctamente', 'success');
    await refreshAll();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Guardar Reporte';
  }
});

filterSeveridad.addEventListener('change', () => {
  state.filters.severidad = filterSeveridad.value;
  loadReportes();
});

filterEstado.addEventListener('change', () => {
  state.filters.estado = filterEstado.value;
  loadReportes();
});

clearFiltersBtn.addEventListener('click', () => {
  filterSeveridad.value = '';
  filterEstado.value = '';
  state.filters = { severidad: '', estado: '' };
  loadReportes();
});

closeModalBtn.addEventListener('click', closeDetailModal);
cancelModalBtn.addEventListener('click', closeDetailModal);
detailModal.addEventListener('click', (e) => {
  if (e.target === detailModal) closeDetailModal();
});

editForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.selectedReporteId) return;

  const saveBtn = document.getElementById('saveEditBtn');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Guardando...';

  try {
    await api.updateReporte(state.selectedReporteId, {
      estado: editEstado.value,
      severidad: editSeveridad.value,
      descripcion: editDescripcion.value.trim()
    });
    closeDetailModal();
    showToast('Reporte actualizado', 'success');
    await refreshAll();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Guardar Cambios';
  }
});

deleteBtn.addEventListener('click', async () => {
  if (!state.selectedReporteId) return;
  const confirmed = window.confirm(`¿Seguro que deseas eliminar el reporte #${state.selectedReporteId}?`);
  if (!confirmed) return;

  deleteBtn.disabled = true;
  try {
    await api.deleteReporte(state.selectedReporteId);
    closeDetailModal();
    showToast('Reporte eliminado', 'success');
    await refreshAll();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    deleteBtn.disabled = false;
  }
});

// Carga inicial
refreshAll();
