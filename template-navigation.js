(() => {
  if (!document.getElementById('global-caret-fix')) {
    const style = document.createElement('style');
    style.id = 'global-caret-fix';
    style.textContent = `
      html, body, button, a, div, span, p, h1, h2, h3, h4, h5, h6, label, section, article, aside, nav, header, footer, main, li, ul, ol, table, tr, td, th {
        caret-color: transparent;
      }

      input, textarea, select, [contenteditable="true"] {
        caret-color: auto;
      }
    `;
    document.head.appendChild(style);
  }

  const currentPage = location.pathname.split('/').pop() || 'index.html';
  const MODULE_STORAGE_KEY = 'govflow.module.active';
  const SHARED_PROCESS_STORAGE_KEY = 'govflow.shared.process';
  const moduleCatalog = {
    formalizacao: { key: 'formalizacao', label: 'Formalização' },
    monitoramento: { key: 'monitoramento', label: 'Monitoramento' },
    ies: { key: 'ies', label: 'IES' },
    'fundo-a-fundo': { key: 'fundo-a-fundo', label: 'Fundo a Fundo' },
    'prestacao-contas': { key: 'prestacao-contas', label: 'Prestação de Contas' }
  };

  const routes = {
    loginInterno: 'index.html',
    loginExterno: 'index.html',
    dashboard: 'painel.html',
    processo: 'novo-processo-etapa-1-vinculacao.html',
    tramitacoes: 'tramitacoes.html',
    proponentes: 'proponentes.html',
    detalhes: 'detalhes-processo.html'
  };

  const stepFlow = {
    'novo-processo-etapa-1-vinculacao.html': { prev: 'painel.html', next: 'novo-processo-etapa-2.html' },
    'novo-processo-etapa-2.html': { prev: 'novo-processo-etapa-1-vinculacao.html', next: 'novo-processo-etapa-3.html' },
    'novo-processo-etapa-3.html': { prev: 'novo-processo-etapa-2.html', next: 'novo-processo-etapa-4.html' },
    'novo-processo-etapa-4.html': { prev: 'novo-processo-etapa-3.html', next: 'novo-processo-etapa-4-envio.html' },
    'novo-processo-etapa-4-envio.html': { prev: 'novo-processo-etapa-4.html', next: 'painel.html' }
  };

  function normalize(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function goTo(target) {
    if (!target) return;
    window.location.href = target;
  }

  function getActiveModuleKey() {
    try {
      const savedKey = localStorage.getItem(MODULE_STORAGE_KEY);
      if (savedKey && moduleCatalog[savedKey]) return savedKey;
    } catch {
      // ignore storage issues
    }

    return 'formalizacao';
  }

  function getActiveModule() {
    return moduleCatalog[getActiveModuleKey()] || moduleCatalog.formalizacao;
  }

  function setActiveModule(moduleKey) {
    const safeKey = moduleCatalog[moduleKey] ? moduleKey : 'formalizacao';
    try {
      localStorage.setItem(MODULE_STORAGE_KEY, safeKey);
    } catch {
      // ignore storage issues
    }
  }

  function getDraftStorageKey() {
    return `govflow.${getActiveModuleKey()}.draft.${currentPage}`;
  }

  function collectFormState() {
    const fields = Array.from(document.querySelectorAll('input, select, textarea'));
    const state = {};

    fields.forEach((field, index) => {
      if (!field.id && !field.name && !field.placeholder) return;
      const key = field.id || field.name || `${field.tagName.toLowerCase()}_${index}`;

      if (field.type === 'checkbox' || field.type === 'radio') {
        state[key] = field.checked;
      } else {
        state[key] = field.value;
      }
    });

    return state;
  }

  function applyFormState(savedState) {
    if (!savedState || typeof savedState !== 'object') return;

    const fields = Array.from(document.querySelectorAll('input, select, textarea'));
    fields.forEach((field, index) => {
      const key = field.id || field.name || `${field.tagName.toLowerCase()}_${index}`;
      if (!Object.prototype.hasOwnProperty.call(savedState, key)) return;

      if (field.type === 'checkbox' || field.type === 'radio') {
        field.checked = Boolean(savedState[key]);
      } else {
        field.value = savedState[key];
      }
    });
  }

  function persistSharedProcessSnapshot(formState) {
    if (!formState || typeof formState !== 'object') return;

    try {
      const raw = localStorage.getItem(SHARED_PROCESS_STORAGE_KEY);
      const sharedState = raw ? JSON.parse(raw) : {};
      const moduleKey = getActiveModuleKey();

      sharedState[moduleKey] = {
        ...(sharedState[moduleKey] || {}),
        updatedAt: new Date().toISOString(),
        pages: {
          ...((sharedState[moduleKey] && sharedState[moduleKey].pages) || {}),
          [currentPage]: formState
        }
      };

      if (moduleKey === 'formalizacao') {
        sharedState.integrationBridge = {
          sourceModule: 'formalizacao',
          updatedAt: sharedState[moduleKey].updatedAt,
          data: {
            ...((sharedState.integrationBridge && sharedState.integrationBridge.data) || {}),
            [currentPage]: formState
          }
        };
      }

      localStorage.setItem(SHARED_PROCESS_STORAGE_KEY, JSON.stringify(sharedState));
    } catch {
      // ignore bridge persistence issues
    }
  }

  function saveDraftState(showFeedback = false) {
    try {
      const formState = collectFormState();
      localStorage.setItem(getDraftStorageKey(), JSON.stringify(formState));
      persistSharedProcessSnapshot(formState);
      if (showFeedback) showToast('Rascunho salvo.');
    } catch {
      if (showFeedback) showToast('Não foi possível salvar o rascunho.', 'error');
    }
  }

  function restoreDraftState() {
    try {
      const raw = localStorage.getItem(getDraftStorageKey());
      if (!raw) return;
      applyFormState(JSON.parse(raw));
    } catch {
      // ignore restore issues
    }
  }

  function showToast(message, tone = 'ok') {
    let toast = document.getElementById('template-nav-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'template-nav-toast';
      toast.style.position = 'fixed';
      toast.style.right = '24px';
      toast.style.top = '84px';
      toast.style.zIndex = '80';
      toast.style.minWidth = '220px';
      toast.style.maxWidth = '340px';
      toast.style.padding = '12px 14px';
      toast.style.borderRadius = '12px';
      toast.style.color = '#fff';
      toast.style.fontWeight = '700';
      toast.style.boxShadow = '0 16px 30px rgba(15, 23, 42, 0.18)';
      document.body.appendChild(toast);
    }

    toast.style.background = tone === 'error' ? '#b91c1c' : '#0f766e';
    toast.textContent = message;
    toast.style.display = 'block';

    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.style.display = 'none';
    }, 1800);
  }

  window.showToast = showToast;

  function isWizardPage() {
    return currentPage.startsWith('novo-processo-etapa-');
  }

  function injectWizardShell() {
    if (!isWizardPage()) return;

    const activeModule = getActiveModule();
    const body = document.body;
    const originalHeader = body.querySelector('header');
    const main = body.querySelector('main');
    const footer = body.querySelector('footer');
    if (!main || document.getElementById('shared-side-nav')) return;

    if (originalHeader) originalHeader.style.display = 'none';

    body.classList.add('bg-surface');
    main.classList.remove('max-w-6xl', 'mx-auto', 'px-6', 'pt-24');
    main.classList.add('ml-64', 'pt-16', 'px-8', 'min-h-screen');
    main.style.maxWidth = 'none';
    main.style.paddingBottom = '7rem';

    if (footer) {
      footer.style.left = '16rem';
      footer.style.width = 'calc(100% - 16rem)';
    }

    const sideNav = document.createElement('aside');
    sideNav.id = 'shared-side-nav';
    sideNav.className = 'h-screen w-64 fixed left-0 top-0 pt-6 bg-[#f2f4f6] border-r border-slate-200 z-40 flex flex-col p-4 font-inter text-sm font-medium overflow-x-hidden';
    sideNav.innerHTML = `
      <div class="px-2 mb-8">
        <div class="text-lg font-black text-[#001e40]">GovFlow</div>
        <div class="text-[10px] uppercase tracking-widest text-on-surface-variant/60 font-bold">${activeModule.label}</div>
      </div>
      <nav class="flex flex-col gap-y-1 flex-1 overflow-y-auto overflow-x-hidden no-scrollbar">
        <a class="flex items-center gap-3 px-3 py-2.5 text-slate-600 hover:bg-slate-200/50 rounded-lg cursor-pointer active:opacity-80 transition-transform duration-200 hover:translate-x-1" href="${routes.dashboard}">
          <span class="material-symbols-outlined">dashboard</span>
          <span>Visão Geral</span>
        </a>
        <a class="flex items-center gap-3 px-3 py-2.5 bg-white text-[#001e40] rounded-lg shadow-sm font-bold cursor-pointer active:opacity-80 transition-transform duration-200 hover:translate-x-1" href="${routes.processo}">
          <span class="material-symbols-outlined">add_circle</span>
          <span>Novo Processo</span>
        </a>
        <a class="flex items-center gap-3 px-3 py-2.5 text-slate-600 hover:bg-slate-200/50 rounded-lg cursor-pointer active:opacity-80 transition-transform duration-200 hover:translate-x-1" href="${routes.tramitacoes}">
          <span class="material-symbols-outlined">swap_horiz</span>
          <span>Tramitações</span>
        </a>
        <a class="flex items-center gap-3 px-3 py-2.5 text-slate-600 hover:bg-slate-200/50 rounded-lg cursor-pointer active:opacity-80 transition-transform duration-200 hover:translate-x-1" href="${routes.proponentes}">
          <span class="material-symbols-outlined">groups</span>
          <span>Proponentes</span>
        </a>
      </nav>
      <div class="mt-auto pt-4 border-t border-slate-200 flex flex-col gap-y-1">
        <a class="flex items-center gap-3 px-3 py-2.5 text-slate-600 hover:bg-slate-200/50 rounded-lg cursor-pointer active:opacity-80 transition-transform duration-200 hover:translate-x-1" href="#">
          <span class="material-symbols-outlined">settings</span>
          <span>Configurações</span>
        </a>
        <a class="flex items-center gap-3 px-3 py-2.5 text-error hover:bg-error-container/20 rounded-lg cursor-pointer active:opacity-80 transition-transform duration-200 hover:translate-x-1" href="${routes.loginInterno}">
          <span class="material-symbols-outlined">logout</span>
          <span>Sair</span>
        </a>
      </div>
    `;

    const topBar = document.createElement('header');
    topBar.id = 'shared-top-bar';
    topBar.className = 'fixed top-0 left-64 right-0 h-16 bg-[#f8f9fb]/80 backdrop-blur-md border-b border-slate-200/50 flex justify-between items-center px-8 z-30 shadow-sm transition-colors';
    topBar.innerHTML = `
      <div class="flex items-center gap-6">
        <h1 class="text-xl font-bold tracking-tight text-[#001e40]">Novo Processo</h1>
      </div>
      <div class="flex items-center gap-4">
        <div class="flex gap-2 mr-4 border-r border-slate-200 pr-4">
          <button class="p-2 text-slate-600 hover:bg-slate-100/50 rounded-full transition-colors active:scale-95 duration-200">
            <span class="material-symbols-outlined">notifications</span>
          </button>
          <button class="p-2 text-slate-600 hover:bg-slate-100/50 rounded-full transition-colors active:scale-95 duration-200">
            <span class="material-symbols-outlined">settings</span>
          </button>
          <button class="p-2 text-slate-600 hover:bg-slate-100/50 rounded-full transition-colors active:scale-95 duration-200">
            <span class="material-symbols-outlined">help</span>
          </button>
        </div>
        <div class="flex items-center gap-3">
          <div class="text-right hidden sm:block">
            <p class="text-xs font-bold text-primary leading-none">Controladoria Geral</p>
            <p class="text-[10px] text-on-surface-variant font-medium uppercase tracking-tight">Administrador</p>
          </div>
          <div class="w-10 h-10 rounded-full border-2 border-white shadow-sm bg-slate-100 flex items-center justify-center text-[#003366]">
            <span class="material-symbols-outlined">account_circle</span>
          </div>
        </div>
      </div>
    `;

    body.prepend(topBar);
    body.prepend(sideNav);
  }

  function bindAnchor(anchor) {
    const text = normalize(anchor.textContent);
    if (!anchor.getAttribute('href') || anchor.getAttribute('href') === '#') {
      if (text.includes('visao geral') || text === 'inicio' || text === 'painel') {
        anchor.href = routes.dashboard;
      } else if (text.includes('novo processo') || text === 'convenios') {
        anchor.href = routes.processo;
      } else if (text.includes('tramitacoes')) {
        anchor.href = routes.tramitacoes;
      } else if (text.includes('proponentes')) {
        anchor.href = routes.proponentes;
      } else if (text.includes('detalhes')) {
        anchor.href = routes.detalhes;
      } else if (text.includes('acessar portal') || text.includes('acessar servicos') || text.includes('entrar no sistema')) {
        anchor.href = routes.dashboard;
      }
    }

    if (anchor.getAttribute('href') === '#') {
      anchor.addEventListener('click', (event) => {
        event.preventDefault();
        showToast('Tela ainda não disponível.');
      });
    }
  }

  function bindButton(button) {
    const text = normalize(button.textContent);
    const stepRoute = stepFlow[currentPage];
    const icon = button.querySelector('.material-symbols-outlined')?.textContent?.trim().toLowerCase() || '';
    const siblings = Array.from(button.parentElement?.querySelectorAll('button') || []);

    if (button.dataset.openDetails === 'true') {
      button.addEventListener('click', () => goTo(routes.detalhes));
      return;
    }

    if (text.includes('novo processo')) {
      button.addEventListener('click', () => goTo(routes.processo));
      return;
    }

    if (text.includes('registrar nova movimentacao')) {
      button.addEventListener('click', () => goTo(routes.detalhes));
      return;
    }

    if (currentPage === routes.loginInterno && (text.includes('usuario externo') || text.includes('usuario interno'))) {
      return;
    }

    if (text.includes('usuario externo')) {
      button.addEventListener('click', () => goTo(routes.loginExterno));
      return;
    }

    if (text.includes('usuario interno')) {
      button.addEventListener('click', () => goTo(routes.loginInterno));
      return;
    }

    if (text.includes('acessar portal') || text.includes('acessar servicos') || text.includes('entrar no sistema')) {
      button.addEventListener('click', () => goTo(routes.dashboard));
      return;
    }

    if (text.includes('exportar relatorio') || icon === 'ios_share') {
      button.addEventListener('click', () => showToast('Relatório em preparação.'));
      return;
    }

    if (text === 'volume' || text === 'valor') {
      button.addEventListener('click', () => {
        siblings.forEach((sibling) => {
          sibling.classList.remove('bg-primary', 'text-white');
          sibling.classList.add('bg-surface-container-low', 'text-on-surface-variant');
        });

        button.classList.remove('bg-surface-container-low', 'text-on-surface-variant');
        button.classList.add('bg-primary', 'text-white');
      });
      return;
    }

    if (icon === 'visibility' || icon === 'edit') {
      button.addEventListener('click', () => goTo(routes.detalhes));
      return;
    }

    if (icon === 'notifications') {
      button.addEventListener('click', () => showToast('Nenhuma notificação nova.'));
      return;
    }

    if (icon === 'settings' || icon === 'help' || icon === 'more_vert' || icon === 'filter_list') {
      button.addEventListener('click', () => showToast('Ação em preparação.'));
      return;
    }

    if (icon === 'chevron_left' || icon === 'chevron_right' || /^\d+$/.test(text)) {
      button.addEventListener('click', () => showToast('Paginação ilustrativa.'));
      return;
    }

    if ((text === 'voltar' || text === 'anterior' || text.includes('voltar para etapa')) && stepRoute?.prev) {
      button.addEventListener('click', () => {
        saveDraftState();
        goTo(stepRoute.prev);
      });
      return;
    }

    if (text.includes('salvar rascunho')) {
      button.addEventListener('click', () => saveDraftState(true));
      return;
    }

    if (text.includes('proxima etapa') && stepRoute?.next) {
      button.addEventListener('click', () => {
        saveDraftState();
        goTo(stepRoute.next);
      });
      return;
    }

    if (text.includes('concluir e enviar')) {
      button.addEventListener('click', () => {
        saveDraftState();
        goTo(routes.dashboard);
      });
    }
  }

  function initAuthModeSwitcher() {
    if (currentPage !== routes.loginInterno) return;

    const buttons = Array.from(document.querySelectorAll('[data-auth-mode]'));
    const moduleSection = document.querySelector('[data-module-section]');
    const moduleInputs = Array.from(document.querySelectorAll('[data-module-key]'));
    if (!buttons.length) return;

    const activeClasses = ['bg-surface', 'shadow-sm', 'text-on-surface', 'font-semibold'];
    const inactiveClasses = ['text-on-surface-variant', 'font-medium'];
    const storageKey = 'govflow.auth.mode';

    const applyMode = (mode) => {
      buttons.forEach((button) => {
        const isActive = button.dataset.authMode === mode;
        button.classList.toggle('bg-surface', isActive);
        button.classList.toggle('shadow-sm', isActive);
        button.classList.toggle('text-on-surface', isActive);
        button.classList.toggle('font-semibold', isActive);
        button.classList.toggle('text-on-surface-variant', !isActive);
        button.classList.toggle('font-medium', !isActive);
        button.setAttribute('aria-pressed', String(isActive));
      });

      if (moduleSection) {
        moduleSection.style.display = mode === 'externo' ? 'none' : '';
      }

      try {
        localStorage.setItem(storageKey, mode);
      } catch {
        // ignore storage issues
      }
    };

    let initialMode = 'interno';
    try {
      initialMode = localStorage.getItem(storageKey) || 'interno';
    } catch {
      initialMode = 'interno';
    }

    if (!buttons.some((button) => button.dataset.authMode === initialMode)) {
      initialMode = 'interno';
    }

    applyMode(initialMode);

    const savedModuleKey = getActiveModuleKey();
    const initialModuleInput =
      moduleInputs.find((input) => input.dataset.moduleKey === savedModuleKey) ||
      moduleInputs.find((input) => input.dataset.moduleKey === 'formalizacao');

    if (initialModuleInput) {
      initialModuleInput.checked = true;
    }

    buttons.forEach((button) => {
      button.addEventListener('click', () => applyMode(button.dataset.authMode || 'interno'));
    });

    moduleInputs.forEach((input) => {
      input.addEventListener('change', () => {
        if (!input.checked) return;
        setActiveModule(input.dataset.moduleKey || 'formalizacao');
      });
    });
  }

  function bindWizardFooterButtons() {
    if (!isWizardPage()) return;

    const footer = document.querySelector('footer');
    if (!footer) return;

    const buttons = footer.querySelectorAll('button');
    if (!buttons.length) return;

    const stepRoute = stepFlow[currentPage];
    const [backButton, saveButton, primaryButton] = buttons;

    if (backButton && stepRoute?.prev) {
      backButton.onclick = () => {
        saveDraftState();
        goTo(stepRoute.prev);
      };
    }

    if (saveButton) {
      saveButton.onclick = () => saveDraftState(true);
    }

    if (primaryButton) {
      const primaryText = normalize(primaryButton.textContent);
      if (primaryText.includes('concluir') || primaryText.includes('enviar')) {
        primaryButton.onclick = () => {
          saveDraftState();
          goTo(routes.dashboard);
        };
      } else if (stepRoute?.next) {
        primaryButton.onclick = () => {
          saveDraftState();
          goTo(stepRoute.next);
        };
      }
    }
  }

  function initEmendaToggle() {
    if (currentPage !== 'novo-processo-etapa-1-vinculacao.html') return;

    const toggle = document.getElementById('emenda-toggle');
    const fields = document.getElementById('emenda-fields');
    if (!toggle || !fields) return;

    const controls = fields.querySelectorAll('input, select, textarea, button');
    fields.style.transition = 'max-height 220ms ease, opacity 180ms ease, margin-top 220ms ease';

    const syncState = () => {
      const enabled = toggle.checked;

      controls.forEach((control) => {
        control.disabled = !enabled;
      });

      fields.style.pointerEvents = enabled ? 'auto' : 'none';
      fields.style.opacity = enabled ? '1' : '0';
      fields.style.maxHeight = enabled ? `${fields.scrollHeight}px` : '0px';
      fields.style.marginTop = enabled ? '0px' : '-0.5rem';
    };

    requestAnimationFrame(syncState);
    toggle.addEventListener('change', syncState);
  }

  injectWizardShell();
  restoreDraftState();
  initEmendaToggle();
  initAuthModeSwitcher();
  bindWizardFooterButtons();
  document.querySelectorAll('a').forEach(bindAnchor);
  document.querySelectorAll('button').forEach(bindButton);
})();
