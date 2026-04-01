import { deleteParticipe, fetchParticipes, saveParticipe } from './formalizacao-processo-supabase.js';

const addButton = document.querySelector('[data-add-participe]');
const list = document.querySelector('[data-participes-list]');

function rowTemplate(item) {
  return `
    <tr class="hover:bg-surface-container-low transition-colors group" data-participe-id="${item.id}">
      <td class="px-6 py-5">
        <div>
          <p class="text-sm font-bold text-on-surface">${item.nome_instituicao}</p>
          <p class="text-[0.65rem] text-on-surface-variant font-medium uppercase tracking-tight">${item.tipo_entidade || 'Entidade'}</p>
        </div>
      </td>
      <td class="px-6 py-5"><span class="text-sm font-medium text-on-surface-variant">${item.documento}</span></td>
      <td class="px-6 py-5"><p class="text-sm text-on-surface">${item.email || item.telefone || '-'}</p></td>
      <td class="px-6 py-5"><span class="inline-flex items-center px-2.5 py-1 rounded-full text-[0.65rem] font-bold bg-surface-container-highest text-on-surface-variant">${item.tipo_participacao}</span></td>
      <td class="px-6 py-5 text-right">
        <div class="flex items-center justify-end gap-2 opacity-100 transition-opacity">
          <button class="p-2 text-on-surface-variant hover:text-error hover:bg-white rounded-lg transition-colors" data-delete-participe="${item.id}"><span class="material-symbols-outlined text-[20px]">delete</span></button>
        </div>
      </td>
    </tr>
  `;
}

async function refresh() {
  try {
    const items = await fetchParticipes();
    list.innerHTML = items.length
      ? items.map(rowTemplate).join('')
      : `<tr><td colspan="5" class="px-6 py-8 text-center text-sm text-on-surface-variant">Nenhum partícipe cadastrado.</td></tr>`;
  } catch (error) {
    console.error(error);
    if (window.showToast) window.showToast(error.message || 'Falha ao carregar partícipes.', 'error');
  }
}

addButton?.addEventListener('click', async () => {
  const nome = window.prompt('Nome da instituição partícipe:');
  if (!nome) return;
  const documento = window.prompt('CNPJ do partícipe:');
  if (!documento) return;
  const email = window.prompt('E-mail do partícipe:') || '';
  const telefone = window.prompt('Telefone do partícipe:') || '';
  const tipoEntidade = window.prompt('Tipo da entidade:') || '';
  const tipoParticipacao = window.prompt('Tipo de participação:') || 'PARCEIRO';

  try {
    await saveParticipe({
      nome_instituicao: nome,
      documento,
      email,
      telefone,
      tipo_entidade: tipoEntidade,
      tipo_participacao: tipoParticipacao,
      payload: { nome, documento, email, telefone, tipoEntidade, tipoParticipacao }
    });
    await refresh();
    if (window.showToast) window.showToast('Partícipe salvo no processo.');
  } catch (error) {
    console.error(error);
    if (window.showToast) window.showToast(error.message || 'Falha ao salvar partícipe.', 'error');
  }
});

list?.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-delete-participe]');
  if (!button) return;

  try {
    await deleteParticipe(button.dataset.deleteParticipe);
    await refresh();
    if (window.showToast) window.showToast('Partícipe removido.');
  } catch (error) {
    console.error(error);
    if (window.showToast) window.showToast(error.message || 'Falha ao remover partícipe.', 'error');
  }
});

void refresh();
