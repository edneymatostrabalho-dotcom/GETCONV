import { proponentesService } from './supabase-browser.js';

(() => {
  const STORAGE_KEY = 'govflow.proponentes.records';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const typeSelect = $('[data-proponente-type]');
  const dynamicContainer = $('[data-proponente-dynamic]');
  const recordTools = $('[data-record-tools]');
  const recordSearch = $('[data-record-search]');
  const recordList = $('[data-record-list]');
  const toast = $('[data-proponente-toast]');
  const ufOptions = ['', 'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
  const state = { selectedType: '', currentRecordId: null, records: [] };

  const normalize = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const digits = (v) => String(v || '').replace(/\D/g, '');
  const slug = () => `id-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  const localGet = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; } };
  const localSet = (v) => localStorage.setItem(STORAGE_KEY, JSON.stringify(v));
  const showToast = (msg, tone = 'ok') => {
    toast.textContent = msg;
    toast.style.backgroundColor = tone === 'error' ? '#ba1a1a' : '#001e40';
    toast.classList.remove('hidden');
    clearTimeout(showToast.t);
    showToast.t = setTimeout(() => toast.classList.add('hidden'), 2600);
  };

  function mask(el) {
    const v = digits(el.value);
    if (el.dataset.mask === 'phone') el.value = v.length <= 10 ? v.replace(/^(\d{0,2})(\d{0,4})(\d{0,4}).*/, (_, a, b, c) => `${a ? `(${a}` : ''}${a.length === 2 ? ') ' : ''}${b}${c ? `-${c}` : ''}`) : v.replace(/^(\d{0,2})(\d{0,5})(\d{0,4}).*/, (_, a, b, c) => `${a ? `(${a}` : ''}${a.length === 2 ? ') ' : ''}${b}${c ? `-${c}` : ''}`);
    if (el.dataset.mask === 'cnpj') el.value = v.replace(/^(\d{0,2})(\d{0,3})(\d{0,3})(\d{0,4})(\d{0,2}).*/, (_, a, b, c, d, e) => [a, b, c, d, e].filter(Boolean).map((p, i) => i === 0 ? p : i < 3 ? `.${p}` : i === 3 ? `/${p}` : `-${p}`).join(''));
    if (el.dataset.mask === 'cpf') el.value = v.replace(/^(\d{0,3})(\d{0,3})(\d{0,3})(\d{0,2}).*/, (_, a, b, c, d) => [a, b, c, d].filter(Boolean).map((p, i) => i < 3 ? (i ? `.${p}` : p) : `-${p}`).join(''));
    if (el.dataset.mask === 'cep') el.value = v.replace(/^(\d{0,5})(\d{0,3}).*/, (_, a, b) => `${a}${b ? `-${b}` : ''}`);
  }

  function validCpf(v) {
    const cpf = digits(v); if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
    let s = 0; for (let i = 0; i < 9; i += 1) s += Number(cpf[i]) * (10 - i);
    let d1 = 11 - (s % 11); if (d1 >= 10) d1 = 0; if (d1 !== Number(cpf[9])) return false;
    s = 0; for (let i = 0; i < 10; i += 1) s += Number(cpf[i]) * (11 - i);
    let d2 = 11 - (s % 11); if (d2 >= 10) d2 = 0; return d2 === Number(cpf[10]);
  }

  function validCnpj(v) {
    const cnpj = digits(v); if (cnpj.length !== 14 || /^(\d)\1+$/.test(cnpj)) return false;
    const calc = (base, f) => { let s = 0; f.forEach((n, i) => { s += Number(base[i]) * n; }); const r = s % 11; return r < 2 ? 0 : 11 - r; };
    return calc(cnpj.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(cnpj[12]) && calc(cnpj.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(cnpj[13]);
  }

  function clearErrors() {
    $$('[data-field-error]', dynamicContainer).forEach((e) => { e.textContent = ''; e.classList.add('hidden'); });
    $$('[data-control] input,[data-control] select', dynamicContainer).forEach((e) => e.classList.remove('ring-2', 'ring-error/30'));
  }

  function setError(control, msg) {
    const wrap = control.closest('[data-control]');
    $('input,select', wrap)?.classList.add('ring-2', 'ring-error/30');
    const err = $('[data-field-error]', wrap);
    if (err) { err.textContent = msg; err.classList.remove('hidden'); }
  }

  function field(c, values = {}) {
    const v = values[c.field] || ''; const req = c.required ? 'data-required="true"' : ''; const val = c.validate ? `data-validate="${c.validate}"` : ''; const maskAttr = c.mask ? `data-mask="${c.mask}"` : '';
    const label = `${c.label}${c.required ? ' <span class="text-error">*</span>' : ''}`;
    if (c.type === 'select') return `<div class="${c.className || ''}" data-control><label class="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1">${label}</label><select class="w-full bg-surface-container-low border-none rounded-lg p-3 text-sm focus:ring-2 focus:ring-secondary/30 shadow-sm" data-field="${c.field}" data-label="${c.label}" ${req} ${val}>${ufOptions.map((o) => `<option value="${o}"${o === v ? ' selected' : ''}>${o || 'Selecione'}</option>`).join('')}</select><p class="mt-1 text-[11px] text-error hidden" data-field-error></p></div>`;
    return `<div class="${c.className || ''}" data-control><label class="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1">${label}</label><input class="w-full bg-surface-container-low border-none rounded-lg p-3 text-sm focus:ring-2 focus:ring-secondary/30 shadow-sm" type="${c.type || 'text'}" value="${v}" data-field="${c.field}" data-label="${c.label}" ${req} ${maskAttr} ${val}/><p class="mt-1 text-[11px] text-error hidden" data-field-error></p></div>`;
  }

  function contact(group, i, v = {}, required = true) {
    return `<div class="rounded-xl bg-surface-container-low border border-slate-200/50 p-4" data-contact-item="${group}"><div class="flex items-center justify-between gap-3 mb-4"><p class="text-sm font-bold text-primary">Contato ${i + 1}</p>${i ? `<button class="text-xs font-bold text-error flex items-center gap-1" type="button" data-remove-contact="${group}"><span class="material-symbols-outlined text-base">delete</span>Remover</button>` : '<span class="text-[11px] font-medium text-on-surface-variant">Contato principal</span>'}</div><div class="grid grid-cols-1 md:grid-cols-2 gap-4"><div data-control><label class="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1">Telefone${required ? ' <span class="text-error">*</span>' : ''}</label><input class="w-full bg-white border-none rounded-lg p-3 text-sm focus:ring-2 focus:ring-secondary/30 shadow-sm" type="text" value="${v.phone || ''}" data-contact-field="phone" data-label="Telefone" ${required ? 'data-required="true"' : ''} data-mask="phone" data-validate="phone"/><p class="mt-1 text-[11px] text-error hidden" data-field-error></p></div><div data-control><label class="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1">E-mail${required ? ' <span class="text-error">*</span>' : ''}</label><input class="w-full bg-white border-none rounded-lg p-3 text-sm focus:ring-2 focus:ring-secondary/30 shadow-sm" type="text" value="${v.email || ''}" data-contact-field="email" data-label="E-mail" ${required ? 'data-required="true"' : ''} data-validate="email"/><p class="mt-1 text-[11px] text-error hidden" data-field-error></p></div></div></div>`;
  }

  const section = (title, icon, content) => `<section class="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden border border-slate-200/40"><div class="px-6 py-4 bg-surface-container-high flex items-center gap-3"><span class="material-symbols-outlined text-primary">${icon}</span><h3 class="text-sm font-bold text-primary tracking-tight">${title}</h3></div><div class="p-6">${content}</div></section>`;

  function prefeituraMarkup(record = {}) {
    const v = record.values || {}, c = record.contacts || {};
    return [
      section('Municipio Proponente', 'location_city', `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">${field({ label: 'Nome da entidade', field: 'municipio.nomeEntidade', required: true, className: 'md:col-span-2 xl:col-span-3' }, v)}${field({ label: 'CNPJ', field: 'municipio.cnpj', required: true, mask: 'cnpj', validate: 'cnpj' }, v)}${field({ label: 'Responsavel', field: 'municipio.responsavel', required: true }, v)}${field({ label: 'Cargo', field: 'municipio.cargo', required: true }, v)}${field({ label: 'Endereco', field: 'municipio.endereco', className: 'md:col-span-2 xl:col-span-2' }, v)}${field({ label: 'Cidade', field: 'municipio.cidade', required: true }, v)}${field({ label: 'UF', field: 'municipio.uf', type: 'select', required: true }, v)}${field({ label: 'CEP', field: 'municipio.cep', required: true, mask: 'cep', validate: 'cep' }, v)}</div><div class="mt-8 pt-6 border-t border-slate-200/70"><div class="flex items-center justify-between gap-3 mb-4"><div><p class="text-sm font-bold text-primary">Contatos do Municipio</p><p class="text-xs text-on-surface-variant mt-1">Inclua um ou mais contatos para relacionamento institucional.</p></div><button class="px-4 py-2.5 bg-white border border-slate-200 text-on-surface-variant font-semibold rounded-xl" type="button" data-add-contact="municipio"><span class="material-symbols-outlined text-base">add</span>Adicionar contato</button></div><div class="space-y-3" data-contact-list="municipio">${(c.municipio?.length ? c.municipio : [{}]).map((x, i) => contact('municipio', i, x, true)).join('')}</div></div>`),
      section('Fundo Municipal de Saude Executor', 'health_and_safety', `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">${field({ label: 'Nome da entidade', field: 'fms.nomeEntidade', required: true, className: 'md:col-span-2 xl:col-span-3' }, v)}${field({ label: 'CNPJ', field: 'fms.cnpj', required: true, mask: 'cnpj', validate: 'cnpj' }, v)}${field({ label: 'Responsavel', field: 'fms.responsavel', required: true }, v)}${field({ label: 'Cargo', field: 'fms.cargo', required: true }, v)}${field({ label: 'Endereco', field: 'fms.endereco', className: 'md:col-span-2 xl:col-span-2' }, v)}${field({ label: 'Cidade', field: 'fms.cidade', required: true }, v)}${field({ label: 'UF', field: 'fms.uf', type: 'select', required: true }, v)}${field({ label: 'CEP', field: 'fms.cep', required: true, mask: 'cep', validate: 'cep' }, v)}</div><div class="mt-8 pt-6 border-t border-slate-200/70"><div class="flex items-center justify-between gap-3 mb-4"><div><p class="text-sm font-bold text-primary">Contatos do FMS</p><p class="text-xs text-on-surface-variant mt-1">Cadastre os canais diretos do fundo executor.</p></div><button class="px-4 py-2.5 bg-white border border-slate-200 text-on-surface-variant font-semibold rounded-xl" type="button" data-add-contact="fms"><span class="material-symbols-outlined text-base">add</span>Adicionar contato</button></div><div class="space-y-3" data-contact-list="fms">${(c.fms?.length ? c.fms : [{}]).map((x, i) => contact('fms', i, x, true)).join('')}</div></div>`),
      section('Dados Complementares do Municipio', 'map', `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">${field({ label: 'Regiao Administrativa', field: 'complementar.regiaoAdministrativa' }, v)}${field({ label: 'Regiao de Planejamento/Gestao', field: 'complementar.regiaoPlanejamento' }, v)}${field({ label: 'Populacao do Municipio', field: 'complementar.populacaoMunicipio', type: 'number' }, v)}</div><div class="mt-8 flex justify-end"><button class="px-6 py-3 bg-primary text-white font-bold rounded-xl shadow-md flex items-center gap-2" type="button" data-save-record><span class="material-symbols-outlined text-base">save</span>Salvar e Carregar</button></div>`)
    ].join('');
  }

  function oscMarkup(record = {}) {
    const v = record.values || {}, c = record.contacts || {};
    return section('Organizacao da Sociedade Civil (OSC) Proponente', 'groups', `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">${field({ label: 'Nome da OSC', field: 'osc.nomeOsc', required: true, className: 'md:col-span-2 xl:col-span-3' }, v)}${field({ label: 'CNPJ da OSC', field: 'osc.cnpjOsc', required: true, mask: 'cnpj', validate: 'cnpj' }, v)}${field({ label: 'Responsavel legal', field: 'osc.responsavelLegal' }, v)}${field({ label: 'Cargo', field: 'osc.cargo' }, v)}${field({ label: 'CPF do responsavel', field: 'osc.cpfResponsavel', mask: 'cpf', validate: 'cpf' }, v)}${field({ label: 'Municipio', field: 'osc.municipio', required: true }, v)}${field({ label: 'Endereco', field: 'osc.endereco', className: 'md:col-span-2 xl:col-span-2' }, v)}${field({ label: 'Cidade', field: 'osc.cidade' }, v)}${field({ label: 'UF', field: 'osc.uf', type: 'select' }, v)}${field({ label: 'CEP', field: 'osc.cep', mask: 'cep', validate: 'cep' }, v)}</div><div class="mt-8 pt-6 border-t border-slate-200/70"><div class="flex items-center justify-between gap-3 mb-4"><div><p class="text-sm font-bold text-primary">Contatos da OSC</p><p class="text-xs text-on-surface-variant mt-1">Inclua os canais de contato do proponente e dos responsaveis.</p></div><button class="px-4 py-2.5 bg-white border border-slate-200 text-on-surface-variant font-semibold rounded-xl" type="button" data-add-contact="osc"><span class="material-symbols-outlined text-base">add</span>Adicionar contato</button></div><div class="space-y-3" data-contact-list="osc">${(c.osc?.length ? c.osc : [{}]).map((x, i) => contact('osc', i, x, false)).join('')}</div></div><div class="mt-8 flex justify-end"><button class="px-6 py-3 bg-primary text-white font-bold rounded-xl shadow-md flex items-center gap-2" type="button" data-save-record><span class="material-symbols-outlined text-base">save</span>Salvar e Carregar</button></div>`);
  }

  const displayName = (r) => r.type === 'prefeitura' ? (r.values['municipio.nomeEntidade'] || 'Prefeitura sem identificacao') : (r.values['osc.nomeOsc'] || 'OSC sem identificacao');
  const secondaryLine = (r) => r.type === 'prefeitura' ? `${r.values['municipio.cidade'] || 'Cidade nao informada'}${r.values['municipio.uf'] ? ` / ${r.values['municipio.uf']}` : ''}` : `${r.values['osc.municipio'] || 'Municipio nao informado'}${r.values['osc.cnpjOsc'] ? ` • ${r.values['osc.cnpjOsc']}` : ''}`;

  function renderRecordList(term = '') {
    const items = state.records.filter((r) => !state.selectedType || r.type === state.selectedType).filter((r) => normalize(`${displayName(r)} ${secondaryLine(r)} ${r.values['municipio.cnpj'] || ''} ${r.values['osc.cnpjOsc'] || ''}`).includes(normalize(term))).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    if (!items.length) { recordList.innerHTML = `<div class="rounded-xl bg-surface-container-low p-5 border border-slate-200/50"><p class="text-sm font-semibold text-primary">Nenhum proponente encontrado</p><p class="text-xs text-on-surface-variant mt-1">Salve um cadastro para que ele fique disponivel nesta area de consulta rapida.</p></div>`; return; }
    recordList.innerHTML = items.map((r) => `<button class="w-full rounded-xl border border-slate-200/60 bg-white px-5 py-4 text-left hover:bg-surface-container-low transition-colors" type="button" data-load-record="${r.id}"><div class="flex flex-col md:flex-row md:items-center justify-between gap-3"><div><p class="text-sm font-bold text-primary">${displayName(r)}</p><p class="text-xs text-on-surface-variant mt-1">${r.type === 'prefeitura' ? 'Prefeitura' : 'OSC'} • ${secondaryLine(r)}</p></div><div class="text-right"><p class="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">Ultima atualizacao</p><p class="text-sm font-semibold text-on-surface mt-1">${new Date(r.updatedAt).toLocaleDateString('pt-BR')}</p></div></div></button>`).join('');
  }

  function renderTypeForm(type, record = null) {
    state.selectedType = type;
    recordTools.classList.toggle('hidden', !type);
    dynamicContainer.classList.toggle('hidden', !type);
    if (!type) { dynamicContainer.innerHTML = ''; renderRecordList(recordSearch?.value || ''); return; }
    const safe = record || { type, values: {}, contacts: {} };
    dynamicContainer.innerHTML = type === 'prefeitura' ? prefeituraMarkup(safe) : oscMarkup(safe);
    $$('[data-mask]', dynamicContainer).forEach(mask);
    renderRecordList(recordSearch?.value || '');
  }

  function addContact(group) {
    const list = $(`[data-contact-list="${group}"]`, dynamicContainer);
    if (!list) return;
    list.insertAdjacentHTML('beforeend', contact(group, $$('[data-contact-item]', list).length, {}, group !== 'osc'));
  }

  function recolor(group) {
    const list = $(`[data-contact-list="${group}"]`, dynamicContainer);
    $$('[data-contact-item]', list).forEach((item, i) => {
      $('p.text-sm', item).textContent = `Contato ${i + 1}`;
      const header = $('.flex.items-center.justify-between', item);
      const btn = $(`[data-remove-contact="${group}"]`, item);
      const badge = $('span.text-\\[11px\\]', item);
      if (i === 0 && btn) { btn.remove(); header?.insertAdjacentHTML('beforeend', '<span class="text-[11px] font-medium text-on-surface-variant">Contato principal</span>'); }
      if (i > 0 && !btn) { badge?.remove(); header?.insertAdjacentHTML('beforeend', `<button class="text-xs font-bold text-error flex items-center gap-1" type="button" data-remove-contact="${group}"><span class="material-symbols-outlined text-base">delete</span>Remover</button>`); }
    });
  }

  function collect() {
    const values = {}; $$('[data-field]', dynamicContainer).forEach((f) => { values[f.dataset.field] = f.value.trim(); });
    const contacts = {}; $$('[data-contact-list]', dynamicContainer).forEach((list) => { contacts[list.dataset.contactList] = $$('[data-contact-item]', list).map((item) => ({ phone: $('[data-contact-field="phone"]', item)?.value.trim() || '', email: $('[data-contact-field="email"]', item)?.value.trim() || '' })); });
    return { id: state.currentRecordId || slug(), type: state.selectedType, values, contacts, updatedAt: new Date().toISOString() };
  }

  function validateControl(c) {
    const v = c.value.trim(), label = c.dataset.label || 'Campo';
    if (c.dataset.required === 'true' && !v) return setError(c, `Preencha ${label.toLowerCase()}.`), false;
    if (!v) return true;
    if (c.dataset.validate === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return setError(c, 'Informe um e-mail valido.'), false;
    if (c.dataset.validate === 'phone' && ![10, 11].includes(digits(v).length)) return setError(c, 'Informe um telefone valido com DDD.'), false;
    if (c.dataset.validate === 'cep' && digits(v).length !== 8) return setError(c, 'Informe um CEP valido.'), false;
    if (c.dataset.validate === 'cpf' && !validCpf(v)) return setError(c, 'Informe um CPF valido.'), false;
    if (c.dataset.validate === 'cnpj' && !validCnpj(v)) return setError(c, 'Informe um CNPJ valido.'), false;
    return true;
  }

  function validateForm() { clearErrors(); return $$('[data-field],[data-contact-field]', dynamicContainer).every(validateControl); }
  function rowToRecord(row) {
    const contacts = { municipio: [], fms: [], osc: [] };
    (row.proponente_contatos || []).sort((a, b) => a.contato_index - b.contato_index).forEach((item) => {
      if (!contacts[item.grupo]) contacts[item.grupo] = [];
      contacts[item.grupo].push({ phone: item.phone || '', email: item.email || '' });
    });
    return { id: row.id, type: row.proponente_type, values: row.payload || {}, contacts, updatedAt: row.updated_at || new Date().toISOString() };
  }
  function searchable(record) { return normalize([displayName(record), secondaryLine(record), record.values['municipio.cnpj'], record.values['osc.cnpjOsc'], record.values['fms.cnpj'], record.values['municipio.responsavel'], record.values['osc.responsavelLegal']].filter(Boolean).join(' ')); }

  function recordToRow(record) {
    const p = record.type === 'prefeitura';
    const row = {
      proponente_type: record.type,
      display_name: displayName(record),
      document_number: digits(p ? record.values['municipio.cnpj'] : record.values['osc.cnpjOsc']),
      city: p ? record.values['municipio.cidade'] || null : record.values['osc.cidade'] || record.values['osc.municipio'] || null,
      state: p ? record.values['municipio.uf'] || null : record.values['osc.uf'] || null,
      entity_name: p ? record.values['municipio.nomeEntidade'] || null : record.values['osc.nomeOsc'] || null,
      responsavel_name: p ? record.values['municipio.responsavel'] || null : record.values['osc.responsavelLegal'] || null,
      responsavel_document: digits(p ? '' : record.values['osc.cpfResponsavel']),
      role: p ? record.values['municipio.cargo'] || null : record.values['osc.cargo'] || null,
      municipio_nome_entidade: record.values['municipio.nomeEntidade'] || null,
      municipio_cnpj: digits(record.values['municipio.cnpj']),
      municipio_responsavel: record.values['municipio.responsavel'] || null,
      municipio_cargo: record.values['municipio.cargo'] || null,
      municipio_endereco: record.values['municipio.endereco'] || null,
      municipio_cidade: record.values['municipio.cidade'] || null,
      municipio_uf: record.values['municipio.uf'] || null,
      municipio_cep: digits(record.values['municipio.cep']),
      fms_nome_entidade: record.values['fms.nomeEntidade'] || null,
      fms_cnpj: digits(record.values['fms.cnpj']),
      fms_responsavel: record.values['fms.responsavel'] || null,
      fms_cargo: record.values['fms.cargo'] || null,
      fms_endereco: record.values['fms.endereco'] || null,
      fms_cidade: record.values['fms.cidade'] || null,
      fms_uf: record.values['fms.uf'] || null,
      fms_cep: digits(record.values['fms.cep']),
      complementar_regiao_administrativa: record.values['complementar.regiaoAdministrativa'] || null,
      complementar_regiao_planejamento: record.values['complementar.regiaoPlanejamento'] || null,
      complementar_populacao_municipio: record.values['complementar.populacaoMunicipio'] ? Number(record.values['complementar.populacaoMunicipio']) : null,
      osc_nome: record.values['osc.nomeOsc'] || null,
      osc_cnpj: digits(record.values['osc.cnpjOsc']),
      osc_responsavel_legal: record.values['osc.responsavelLegal'] || null,
      osc_cargo: record.values['osc.cargo'] || null,
      osc_cpf_responsavel: digits(record.values['osc.cpfResponsavel']),
      osc_municipio: record.values['osc.municipio'] || null,
      osc_endereco: record.values['osc.endereco'] || null,
      osc_cidade: record.values['osc.cidade'] || null,
      osc_uf: record.values['osc.uf'] || null,
      osc_cep: digits(record.values['osc.cep']),
      searchable_text: searchable(record),
      payload: record.values,
      contacts: record.contacts
    };
    if (record.id && !record.id.startsWith('id-')) row.id = record.id;
    return row;
  }

  function recordToContactRows(record) {
    return Object.entries(record.contacts || {}).flatMap(([grupo, items]) =>
      (items || []).map((item, index) => ({
        grupo,
        contato_index: index,
        phone: item.phone || null,
        email: item.email || null
      }))
    );
  }

  function getErrorMessage(error, fallback) {
    return error?.message || error?.details || error?.hint || fallback;
  }

  async function refreshRecords(type = state.selectedType) {
    try { setRecords((await proponentesService.list(type)).map(rowToRecord)); }
    catch (e) { console.error(e); setRecords(localGet()); showToast(getErrorMessage(e, 'Sem conexao com o Supabase. Exibindo dados locais.'), 'error'); }
    renderRecordList(recordSearch?.value || '');
  }

  function setRecords(records) { state.records = Array.isArray(records) ? records : []; localSet(state.records); }
  function loadRecord(id) { const r = state.records.find((x) => x.id === id); if (!r) return; state.currentRecordId = r.id; typeSelect.value = r.type; renderTypeForm(r.type, r); showToast('Cadastro carregado para edicao.'); }

  async function saveCurrent() {
    if (!state.selectedType) return setError(typeSelect, 'Selecione o tipo de proponente.');
    if (!validateForm()) return showToast('Revise os campos destacados antes de salvar.', 'error');
    const payload = collect(), row = recordToRow(payload);
    if (!row.document_number) return showToast('O cadastro precisa de um CNPJ valido para ser salvo no banco.', 'error');
    try {
      const saved = rowToRecord(await proponentesService.save(row, recordToContactRows(payload)));
      const next = [...state.records]; const i = next.findIndex((r) => r.id === saved.id); if (i >= 0) next[i] = saved; else next.unshift(saved);
      setRecords(next); state.currentRecordId = saved.id; renderTypeForm(saved.type, saved); showToast('Cadastro salvo no Supabase com sucesso.');
    } catch (e) {
      console.error(e);
      const next = [...state.records]; const i = next.findIndex((r) => r.id === payload.id); if (i >= 0) next[i] = payload; else next.unshift(payload);
      setRecords(next); state.currentRecordId = payload.id; renderTypeForm(payload.type, payload); showToast(getErrorMessage(e, 'Supabase indisponivel. Cadastro salvo localmente.'), 'error');
    }
  }

  typeSelect?.addEventListener('change', async () => {
    const nextType = typeSelect.value; const err = $('[data-field-error]', typeSelect.closest('[data-control]')); if (err) { err.textContent = ''; err.classList.add('hidden'); }
    state.currentRecordId = null; clearErrors(); renderTypeForm(nextType); await refreshRecords(nextType);
  });

  dynamicContainer?.addEventListener('input', (e) => {
    const t = e.target; if (!(t instanceof HTMLInputElement)) return;
    if (t.dataset.mask) mask(t);
    t.classList.remove('ring-2', 'ring-error/30');
    const err = $('[data-field-error]', t.closest('[data-control]')); if (err) { err.textContent = ''; err.classList.add('hidden'); }
  });

  dynamicContainer?.addEventListener('click', (e) => {
    const t = e.target.closest('[data-add-contact],[data-remove-contact],[data-save-record]');
    if (!t) return;
    if (t.hasAttribute('data-add-contact')) return addContact(t.getAttribute('data-add-contact'));
    if (t.hasAttribute('data-remove-contact')) { const g = t.getAttribute('data-remove-contact'); t.closest('[data-contact-item]')?.remove(); recolor(g); return; }
    if (t.hasAttribute('data-save-record')) void saveCurrent();
  });

  recordSearch?.addEventListener('input', () => renderRecordList(recordSearch.value));
  recordTools?.addEventListener('click', (e) => { const btn = e.target.closest('[data-load-record]'); if (btn) loadRecord(btn.getAttribute('data-load-record')); });
  void refreshRecords('');
})();
