import { fetchProcess, saveProcess } from './formalizacao-processo-supabase.js';

const fields = Array.from(document.querySelectorAll('[data-process-field]'));
const saveButton = document.querySelector('[data-process-save-draft]');
const nextButton = document.querySelector('[data-process-next]');

function parseMoney(value) {
  const cleaned = String(value || '').replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '');
  return cleaned ? Number(cleaned) : null;
}

function collectPayload() {
  const payload = {};
  fields.forEach((field) => {
    if (field.type === 'checkbox') {
      payload[field.dataset.processField] = field.checked;
    } else if (['valor_convenente', 'contrapartida', 'valor_total', 'emenda_valor'].includes(field.dataset.processField)) {
      payload[field.dataset.processField] = parseMoney(field.value);
    } else if (field.dataset.processField === 'emenda_ano') {
      payload[field.dataset.processField] = field.value ? Number(field.value) : null;
    } else {
      payload[field.dataset.processField] = field.value || null;
    }
  });

  payload.payload = Object.fromEntries(fields.map((field) => [field.dataset.processField, field.type === 'checkbox' ? field.checked : field.value]));
  return payload;
}

function applyProcess(process) {
  if (!process) return;
  fields.forEach((field) => {
    const key = field.dataset.processField;
    const value = process[key];
    if (value === undefined || value === null) return;
    if (field.type === 'checkbox') field.checked = Boolean(value);
    else field.value = value;
  });
}

async function persist(showSuccess = true) {
  const payload = collectPayload();
  const process = await saveProcess(payload);
  if (showSuccess && window.showToast) window.showToast(`Processo ${process.id.slice(0, 8)} salvo.`);
}

async function init() {
  try {
    applyProcess(await fetchProcess());
  } catch (error) {
    console.error(error);
    if (window.showToast) window.showToast(error.message || 'Falha ao carregar o processo.', 'error');
  }
}

saveButton && (saveButton.onclick = async (event) => {
  event.preventDefault();
  try {
    await persist(true);
  } catch (error) {
    console.error(error);
    if (window.showToast) window.showToast(error.message || 'Falha ao salvar.', 'error');
  }
});

nextButton && (nextButton.onclick = async (event) => {
  event.preventDefault();
  try {
    await persist(false);
    window.location.href = 'novo-processo-etapa-2.html';
  } catch (error) {
    console.error(error);
    if (window.showToast) window.showToast(error.message || 'Falha ao salvar a etapa 1.', 'error');
  }
});

void init();
