(() => {
  const processState = {
    processNumber: 'PRC-2023-99482-BR',
    status: 'Em formalização',
    proponenteResumo: 'Prefeitura Municipal de Rio Branco do Sul',
    currentUser: 'Ricardo Almeida',
    controle: {
      processoOrigem: 'ORG-8821-2023-DF',
      dataRecebimento: '2023-10-15',
      processoInterno: 'INT-2023/455-A',
      usuarioResponsavel: 'Ricardo Almeida',
      tipoEmenda: 'Individual (RP6)',
      parlamentar: 'Dep. Carlos Magno',
      valorEmenda: 'R$ 1.250.000,00'
    },
    proponente: {
      nomeEntidade: 'Prefeitura Municipal de Rio Branco do Sul',
      cnpj: '01.234.567/0001-89',
      municipioUf: 'Rio Branco do Sul / PR',
      responsavelLegal: 'Maria Heloísa de Oliveira Silva'
    },
    objeto: {
      descricao: 'Aquisição de equipamentos hospitalares de última geração para o Centro de Atenção Básica à Saúde (UBS) do setor leste, visando a melhoria do atendimento emergencial e diagnósticos por imagem. O projeto contempla 02 aparelhos de ultrassonografia, 10 camas de UTI e sistema de monitoramento cardíaco integrado.'
    },
    orcamentario: {
      acao: 'Aprimoramento da Rede de Atenção Especializada',
      fonteOrcamentaria: '1500.1002.0000 - Recursos Ordinários',
      valorEmpenhado: 'R$ 1.125.000,00',
      numeroEmpenho: '2023NE000845',
      dataEmpenho: '2023-10-18'
    },
    instrumento: {
      instrumento: 'Convênio nº 124/2023',
      dataAssinatura: '2023-10-20',
      vigencia: '12 meses',
      inicioVigencia: 'Assinatura do Termo'
    },
    history: [
      {
        id: 'h1',
        date: '2023-10-18',
        time: '09:45',
        user: 'Ricardo Almeida',
        previousStatus: 'Em análise jurídica',
        newStatus: 'Em formalização',
        summary: 'Parecer jurídico aprovado',
        description: 'O documento foi analisado e aprovado sem ressalvas pelo setor jurídico.',
        icon: 'check_circle',
        tone: 'primary',
        changedFields: [],
        sei: ''
      },
      {
        id: 'h2',
        date: '2023-10-17',
        time: '16:20',
        user: 'Ricardo Almeida',
        previousStatus: 'Recebido',
        newStatus: 'Na área técnica',
        summary: 'Em tramitação',
        description: 'Remetido para a Secretaria de Planejamento para conferência de dotação orçamentária.',
        icon: 'sync',
        tone: 'secondary',
        changedFields: [],
        sei: 'Despacho 117/2023'
      },
      {
        id: 'h3',
        date: '2023-10-15',
        time: '13:10',
        user: 'Ricardo Almeida',
        previousStatus: 'Recebido',
        newStatus: 'Recebido',
        summary: 'Documentação recebida',
        description: 'Arquivos de habilitação técnica e certidões negativas inseridos no sistema.',
        icon: 'attachment',
        tone: 'muted',
        changedFields: [],
        sei: ''
      },
      {
        id: 'h4',
        date: '2023-10-14',
        time: '08:30',
        user: 'admin_federal',
        previousStatus: '',
        newStatus: 'Recebido',
        summary: 'Processo aberto',
        description: 'Início da formalização via Portal do Proponente.',
        icon: 'fiber_new',
        tone: 'muted',
        changedFields: [],
        sei: ''
      }
    ]
  };

  const fieldLabels = {
    'controle.processoOrigem': 'Processo de origem',
    'controle.dataRecebimento': 'Data de recebimento',
    'controle.processoInterno': 'Processo interno',
    'controle.usuarioResponsavel': 'Usuário responsável',
    'controle.tipoEmenda': 'Tipo de emenda',
    'controle.parlamentar': 'Parlamentar',
    'controle.valorEmenda': 'Valor da emenda',
    'proponente.nomeEntidade': 'Nome da entidade',
    'proponente.cnpj': 'CNPJ',
    'proponente.municipioUf': 'Município / UF',
    'proponente.responsavelLegal': 'Responsável legal',
    'orcamentario.acao': 'Ação',
    'orcamentario.fonteOrcamentaria': 'Fonte orçamentária',
    'orcamentario.valorEmpenhado': 'Valor empenhado',
    'orcamentario.numeroEmpenho': 'Nº do empenho',
    'orcamentario.dataEmpenho': 'Data do empenho',
    'instrumento.instrumento': 'Instrumento',
    'instrumento.dataAssinatura': 'Data da assinatura',
    'instrumento.vigencia': 'Vigência',
    'instrumento.inicioVigencia': 'Início da vigência'
  };

  const longDateFields = new Set(['controle.dataRecebimento', 'orcamentario.dataEmpenho', 'instrumento.dataAssinatura']);
  const drawer = document.querySelector('[data-mov-drawer]');
  const overlay = document.querySelector('[data-mov-overlay]');
  const historyList = document.querySelector('[data-history-list]');
  const historyModal = document.querySelector('[data-history-modal]');
  const historyOverlay = document.querySelector('[data-history-overlay]');
  const historyModalBody = document.querySelector('[data-history-modal-body]');
  const toast = document.querySelector('[data-process-toast]');
  const statusSection = document.querySelector('[data-status-section]');
  const editSelectorSection = document.querySelector('[data-edit-selector-section]');
  const changeSummary = document.querySelector('[data-change-summary]');
  const changeSummaryList = document.querySelector('[data-change-summary-list]');
  const descriptionInput = document.querySelector('[data-mov-input="registro.descricao"]');
  const descriptionError = document.querySelector('[data-description-error]');
  const newStatusInput = document.querySelector('[data-mov-input="registro.novoStatus"]');
  const drawerProcessNumber = document.querySelector('[data-drawer-process-number]');
  const drawerEntity = document.querySelector('[data-drawer-entity]');
  const drawerStatusBadge = document.querySelector('[data-drawer-status-badge]');
  const processStatusBadge = document.querySelector('[data-process-status-badge]');
  const footerNote = document.querySelector('[data-drawer-footer-note]');
  let draftSnapshot = '';

  function formatDateLong(value) {
    if (!value) return '';
    const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    const [year, month, day] = value.split('-');
    if (!year || !month || !day) return value;
    return `${Number(day)} de ${months[Number(month) - 1]}, ${year}`;
  }

  function formatDateShort(value) {
    if (!value) return '';
    const [year, month, day] = value.split('-');
    if (!year || !month || !day) return value;
    return `${day}/${month}/${year}`;
  }

  function truncateText(text, size) {
    const safe = String(text || '').trim();
    return safe.length > size ? `${safe.slice(0, size - 1)}…` : safe;
  }

  function getNested(path) {
    return path.split('.').reduce((acc, key) => acc?.[key], processState);
  }

  function setNested(path, value) {
    const parts = path.split('.');
    const last = parts.pop();
    const target = parts.reduce((acc, key) => acc[key], processState);
    target[last] = value;
  }

  function getStatusTone(status) {
    const value = String(status || '').toLowerCase();
    if (value.includes('pendência')) return 'bg-amber-50 text-amber-700 border border-amber-100';
    if (value.includes('instrumento assinado')) return 'bg-green-50 text-green-700 border border-green-100';
    if (value.includes('análise jurídica')) return 'bg-primary text-white border border-primary';
    if (value.includes('execução')) return 'bg-blue-50 text-blue-700 border border-blue-100';
    return 'bg-secondary-container text-on-secondary-container';
  }

  function updateMainDisplay() {
    document.querySelectorAll('[data-field]').forEach((node) => {
      const path = node.dataset.field;
      const value = getNested(path);
      node.textContent = longDateFields.has(path) ? formatDateLong(value) : value;
    });
    const processNumber = document.querySelector('[data-process-number]');
    if (processNumber) processNumber.textContent = processState.processNumber;
    if (processStatusBadge) {
      processStatusBadge.textContent = processState.status;
      processStatusBadge.className = `px-3 py-1 rounded-full text-xs font-bold ${getStatusTone(processState.status)}`;
    }
    drawerProcessNumber.textContent = processState.processNumber;
    drawerEntity.textContent = processState.proponente.nomeEntidade;
    drawerStatusBadge.textContent = processState.status;
    drawerStatusBadge.className = `inline-flex px-3 py-1 rounded-full text-[11px] font-bold ${getStatusTone(processState.status)}`;
    newStatusInput.value = processState.status;
  }

  function renderHistory() {
    historyList.innerHTML = processState.history.map((item) => {
      const toneClass = item.tone === 'primary'
        ? 'bg-primary text-white'
        : item.tone === 'secondary'
          ? 'bg-secondary text-white'
          : 'bg-surface-container-highest text-on-surface-variant';
      const badges = [];
      if (item.changedFields.length) badges.push('<span class="px-2 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-100 text-[10px] font-bold uppercase tracking-wide">Dados alterados</span>');
      if (item.sei) badges.push('<span class="px-2 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-[10px] font-bold uppercase tracking-wide">SEI</span>');
      return `
        <button type="button" class="relative flex items-start group text-left w-full" data-history-id="${item.id}">
          <div class="absolute left-0 flex items-center justify-center w-10 h-10 rounded-full ${toneClass} shadow-md ring-4 ring-white">
            <span class="material-symbols-outlined text-sm">${item.icon}</span>
          </div>
          <div class="ml-14 w-full">
            <div class="flex items-start justify-between gap-3">
              <time class="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">${formatDateShort(item.date)} às ${item.time}</time>
              <span class="px-2.5 py-1 rounded-full text-[10px] font-bold ${getStatusTone(item.newStatus)}">${item.newStatus}</span>
            </div>
            <h4 class="text-sm font-bold text-on-surface mt-2">${item.summary}</h4>
            <p class="text-xs text-on-surface-variant mt-1 leading-relaxed">${truncateText(item.description, 110)}</p>
            ${badges.length ? `<div class="flex flex-wrap gap-2 mt-3">${badges.join('')}</div>` : ''}
          </div>
        </button>
      `;
    }).join('');
    historyList.querySelectorAll('[data-history-id]').forEach((button) => {
      button.addEventListener('click', () => openHistoryDetails(button.dataset.historyId));
    });
  }

  function openHistoryDetails(id) {
    const item = processState.history.find((entry) => entry.id === id);
    if (!item) return;
    const changes = item.changedFields.length
      ? item.changedFields.map((change) => `<div class="text-sm text-on-surface mb-2"><strong>${change.label}:</strong> ${change.previous || 'Não informado'} → ${change.next || 'Não informado'}</div>`).join('')
      : '<p class="text-sm text-on-surface-variant">Não houve alteração cadastral nesta movimentação.</p>';
    historyModalBody.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="rounded-xl bg-surface-container-low p-4"><p class="text-[11px] uppercase tracking-wider text-on-surface-variant font-bold">Data e hora</p><p class="text-sm font-bold text-on-surface mt-1">${formatDateShort(item.date)} às ${item.time}</p></div>
        <div class="rounded-xl bg-surface-container-low p-4"><p class="text-[11px] uppercase tracking-wider text-on-surface-variant font-bold">Usuário responsável</p><p class="text-sm font-bold text-on-surface mt-1">${item.user}</p></div>
        <div class="rounded-xl bg-surface-container-low p-4"><p class="text-[11px] uppercase tracking-wider text-on-surface-variant font-bold">Status anterior</p><p class="text-sm font-bold text-on-surface mt-1">${item.previousStatus || 'Não informado'}</p></div>
        <div class="rounded-xl bg-surface-container-low p-4"><p class="text-[11px] uppercase tracking-wider text-on-surface-variant font-bold">Novo status</p><p class="text-sm font-bold text-on-surface mt-1">${item.newStatus}</p></div>
      </div>
      <div><p class="text-sm font-bold text-primary mb-2">Descrição completa</p><div class="rounded-xl bg-surface-container-low p-4 text-sm leading-relaxed text-on-surface">${item.description}</div></div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="rounded-xl bg-surface-container-low p-4"><p class="text-[11px] uppercase tracking-wider text-on-surface-variant font-bold">Documento SEI</p><p class="text-sm font-bold text-on-surface mt-1">${item.sei || 'Não informado'}</p></div>
        <div class="rounded-xl bg-surface-container-low p-4"><p class="text-[11px] uppercase tracking-wider text-on-surface-variant font-bold">Indicador</p><p class="text-sm font-bold text-on-surface mt-1">${item.changedFields.length ? 'Dados alterados' : 'Somente andamento'}</p></div>
      </div>
      <div class="rounded-xl bg-surface-container-low p-4"><p class="text-sm font-bold text-primary mb-3">Campos alterados</p>${changes}</div>
    `;
    historyOverlay.classList.remove('opacity-0', 'pointer-events-none');
    historyModal.classList.remove('opacity-0', 'pointer-events-none');
  }

  function closeHistoryDetails() {
    historyOverlay.classList.add('opacity-0', 'pointer-events-none');
    historyModal.classList.add('opacity-0', 'pointer-events-none');
  }

  function getFormSnapshot() {
    const values = {};
    document.querySelectorAll('[data-mov-input], [data-edit-input], [data-edit-toggle]').forEach((field) => {
      const key = field.dataset.movInput || field.dataset.editInput || field.dataset.editToggle || `${field.name}-${field.value}`;
      values[key] = field.type === 'checkbox' || field.type === 'radio' ? field.checked : field.value;
    });
    return JSON.stringify(values);
  }

  function getChanges() {
    const changes = [];
    document.querySelectorAll('[data-edit-section]').forEach((section) => {
      if (section.classList.contains('hidden')) return;
      section.querySelectorAll('[data-edit-input]').forEach((input) => {
        const path = input.dataset.editInput;
        const previousRaw = getNested(path);
        const nextRaw = input.value;
        if ((previousRaw || '') !== (nextRaw || '')) {
          changes.push({
            path,
            label: fieldLabels[path] || path,
            previous: longDateFields.has(path) ? formatDateLong(previousRaw) : previousRaw,
            next: longDateFields.has(path) ? formatDateLong(nextRaw) : nextRaw
          });
        }
      });
    });
    return changes;
  }

  function refreshChangeSummary() {
    const changes = getChanges();
    changeSummary.classList.toggle('hidden', !changes.length);
    changeSummaryList.innerHTML = changes.map((change) => `
      <div class="rounded-xl bg-surface-container-low p-4 text-sm text-on-surface">
        <strong>${change.label}:</strong> ${change.previous || 'Não informado'} → ${change.next || 'Não informado'}
      </div>
    `).join('');
  }

  function syncDrawerMode() {
    const showStatus = true;
    const showEditSelector = true;
    statusSection.classList.toggle('hidden', !showStatus);
    editSelectorSection.classList.toggle('hidden', !showEditSelector);
    document.querySelectorAll('[data-edit-section]').forEach((section) => {
      const key = section.dataset.editSection;
      const checked = document.querySelector(`[data-edit-toggle="${key}"]`)?.checked;
      section.classList.toggle('hidden', !(showEditSelector && checked));
    });
    footerNote.textContent = showEditSelector
      ? 'As alterações serão incorporadas ao histórico e aos dados do processo.'
      : 'O registro será incorporado ao histórico do processo.';
    refreshChangeSummary();
  }

  function fillEditInputs() {
    document.querySelectorAll('[data-edit-input]').forEach((input) => {
      input.value = getNested(input.dataset.editInput) || '';
    });
  }

  function resetDrawer() {
    const now = new Date();
    const pad = (value) => String(value).padStart(2, '0');
    document.querySelector('[data-mov-input="registro.data"]').value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    document.querySelector('[data-mov-input="registro.hora"]').value = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    document.querySelector('[data-mov-input="registro.documentoSei"]').value = '';
    descriptionInput.value = '';
    descriptionError.classList.add('hidden');
    newStatusInput.value = processState.status;
    document.querySelectorAll('[data-edit-toggle]').forEach((toggle) => { toggle.checked = false; });
    fillEditInputs();
    syncDrawerMode();
    draftSnapshot = getFormSnapshot();
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.add('hidden'), 2400);
  }

  function hasUnsavedChanges() {
    return getFormSnapshot() !== draftSnapshot;
  }

  function openDrawer() {
    updateMainDisplay();
    resetDrawer();
    overlay.classList.remove('opacity-0', 'pointer-events-none');
    drawer.classList.remove('translate-x-full');
  }

  function closeDrawer(force = false) {
    if (!force && hasUnsavedChanges() && !window.confirm('Há alterações não salvas. Deseja fechar sem salvar?')) return;
    overlay.classList.add('opacity-0', 'pointer-events-none');
    drawer.classList.add('translate-x-full');
  }

  function saveMovimentacao() {
    if (!descriptionInput.value.trim()) {
      descriptionError.classList.remove('hidden');
      descriptionInput.focus();
      return;
    }

    const changes = getChanges();
    changes.forEach((change) => {
      const input = document.querySelector(`[data-edit-input="${change.path}"]`);
      setNested(change.path, input.value);
    });

    const previousStatus = processState.status;
    if (!statusSection.classList.contains('hidden')) {
      processState.status = newStatusInput.value;
    }

    processState.history.unshift({
      id: `h${Date.now()}`,
      date: document.querySelector('[data-mov-input="registro.data"]').value,
      time: document.querySelector('[data-mov-input="registro.hora"]').value,
      user: processState.currentUser,
      previousStatus,
      newStatus: processState.status,
      summary: previousStatus !== processState.status ? processState.status : (changes.length ? 'Dados cadastrais atualizados' : 'Movimentação registrada'),
      description: descriptionInput.value.trim(),
      icon: changes.length ? 'edit_note' : 'sync',
      tone: changes.length ? 'secondary' : 'primary',
      changedFields: changes,
      sei: document.querySelector('[data-mov-input="registro.documentoSei"]').value.trim()
    });

    updateMainDisplay();
    renderHistory();
    closeDrawer(true);
    showToast('Movimentação salva com sucesso.');
  }

  document.querySelector('[data-open-mov-drawer]')?.addEventListener('click', openDrawer);
  document.querySelectorAll('[data-close-mov-drawer]').forEach((button) => button.addEventListener('click', () => closeDrawer()));
  overlay?.addEventListener('click', () => closeDrawer());
  document.querySelector('[data-save-movimentacao]')?.addEventListener('click', saveMovimentacao);
  document.querySelectorAll('[data-edit-toggle]').forEach((toggle) => toggle.addEventListener('change', syncDrawerMode));
  document.querySelectorAll('[data-mov-input], [data-edit-input]').forEach((input) => {
    input.addEventListener('input', () => {
      if (input === descriptionInput) descriptionError.classList.add('hidden');
      refreshChangeSummary();
    });
  });
  document.querySelector('[data-open-history-modal]')?.addEventListener('click', () => {
    if (processState.history[0]) openHistoryDetails(processState.history[0].id);
  });
  document.querySelectorAll('[data-close-history-modal]').forEach((button) => button.addEventListener('click', closeHistoryDetails));
  historyOverlay?.addEventListener('click', closeHistoryDetails);

  updateMainDisplay();
  renderHistory();
})();
