import { fetchProcess, saveProcess, searchProponentes } from './formalizacao-processo-supabase.js';

const searchInput = document.querySelector('[data-proponente-search-input]');
const selectedCard = document.querySelector('[data-selected-proponente]');
const resultsBox = document.querySelector('[data-proponente-results]');
const clearButton = document.querySelector('[data-clear-proponente]');
const saveButton = document.querySelector('[data-process-save-draft]');
const nextButton = document.querySelector('[data-process-next]');

function renderSelected(process) {
  const nome = process?.proponente_nome || 'Nenhum proponente selecionado';
  const documento = process?.proponente_documento || '-';
  const tipo = process?.proponente_tipo ? process.proponente_tipo.toUpperCase() : 'AGUARDANDO SELECAO';

  selectedCard.querySelector('h2').textContent = nome;
  selectedCard.querySelector('[data-icon="fingerprint"]').parentElement.lastChild.textContent = ` CNPJ: ${documento}`;
  const badge = selectedCard.querySelector('.bg-secondary-container');
  if (badge) badge.textContent = tipo;

  const payload = process?.proponente_payload || {};
  const endereco = payload['municipio.endereco'] || payload['osc.endereco'] || 'Endereco nao informado';
  const cidade = payload['municipio.cidade'] || payload['osc.cidade'] || payload['osc.municipio'] || '';
  const uf = payload['municipio.uf'] || payload['osc.uf'] || '';
  const cep = payload['municipio.cep'] || payload['osc.cep'] || '';
  selectedCard.querySelector('[data-icon="location_on"]').parentElement.innerHTML = `<span class="material-symbols-outlined text-secondary text-base" data-icon="location_on">location_on</span>${endereco}<br/>${cidade}${uf ? ` - ${uf}` : ''}${cep ? `, ${cep}` : ''}`;

  const representante = payload['municipio.responsavel'] || payload['osc.responsavelLegal'] || 'Nao informado';
  const cargo = payload['municipio.cargo'] || payload['osc.cargo'] || 'Cargo nao informado';
  selectedCard.querySelector('.text-sm.font-bold.text-on-surface').textContent = representante;
  selectedCard.querySelector('.text-\\[11px\\].text-on-surface-variant').textContent = cargo;
}

async function doSearch() {
  const term = searchInput.value.trim();
  if (term.length < 2) {
    resultsBox.classList.add('hidden');
    resultsBox.innerHTML = '';
    return;
  }

  try {
    const results = await searchProponentes(term);
    resultsBox.classList.remove('hidden');
    resultsBox.innerHTML = results.length
      ? results.map((item) => `
        <button type="button" class="w-full px-6 py-4 text-left border-b last:border-b-0 border-slate-100 hover:bg-surface-container-low" data-select-proponente='${JSON.stringify(item).replace(/'/g, '&apos;')}'>
          <div class="flex items-center justify-between gap-4">
            <div>
              <p class="text-sm font-bold text-primary">${item.display_name}</p>
              <p class="text-xs text-on-surface-variant">${item.tipo.toUpperCase()} • ${item.document_number}</p>
            </div>
            <p class="text-xs text-on-surface-variant">${item.city || '-'}${item.state ? ` / ${item.state}` : ''}</p>
          </div>
        </button>
      `).join('')
      : '<div class="px-6 py-5 text-sm text-on-surface-variant">Nenhum proponente encontrado.</div>';
  } catch (error) {
    console.error(error);
    if (window.showToast) window.showToast(error.message || 'Erro ao buscar proponentes.', 'error');
  }
}

async function init() {
  try {
    renderSelected(await fetchProcess());
  } catch (error) {
    console.error(error);
  }
}

searchInput?.addEventListener('input', () => {
  void doSearch();
});

resultsBox?.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-select-proponente]');
  if (!button) return;

  try {
    const item = JSON.parse(button.dataset.selectProponente.replace(/&apos;/g, "'"));
    const process = await saveProcess({
      proponente_tipo: item.tipo,
      proponente_id: item.id,
      proponente_nome: item.display_name,
      proponente_documento: item.document_number,
      proponente_payload: item.payload || {}
    });
    renderSelected(process);
    resultsBox.classList.add('hidden');
    if (window.showToast) window.showToast('Proponente vinculado ao processo.');
  } catch (error) {
    console.error(error);
    if (window.showToast) window.showToast(error.message || 'Falha ao vincular proponente.', 'error');
  }
});

clearButton?.addEventListener('click', async () => {
  try {
    const process = await saveProcess({
      proponente_tipo: null,
      proponente_id: null,
      proponente_nome: null,
      proponente_documento: null,
      proponente_payload: {}
    });
    renderSelected(process);
  } catch (error) {
    console.error(error);
  }
});

saveButton?.addEventListener('click', async () => {
  try {
    const process = await fetchProcess();
    if (!process?.proponente_id) throw new Error('Selecione um proponente antes de continuar.');
    if (window.showToast) window.showToast('Etapa 2 vinculada ao processo.');
  } catch (error) {
    console.error(error);
    if (window.showToast) window.showToast(error.message || 'Falha ao salvar etapa 2.', 'error');
  }
});

nextButton && (nextButton.onclick = async (event) => {
  event.preventDefault();
  try {
    const process = await fetchProcess();
    if (!process?.proponente_id) throw new Error('Selecione um proponente antes de avancar.');
    window.location.href = 'novo-processo-etapa-3.html';
  } catch (error) {
    console.error(error);
    if (window.showToast) window.showToast(error.message || 'Falha ao validar a etapa 2.', 'error');
  }
});

void init();
