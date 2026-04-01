import { fetchParticipes, fetchProcess } from './formalizacao-processo-supabase.js';

async function init() {
  try {
    const [process, participes] = await Promise.all([fetchProcess(), fetchParticipes()]);
    if (!process) return;

    const controle = Array.from(document.querySelectorAll('.text-sm.font-medium.text-on-surface'));
    if (controle[0]) controle[0].textContent = process.processo_origem || process.id?.slice(0, 12) || '-';
    if (controle[1]) controle[1].textContent = process.processo_interno_sesau || 'SESAU';
    if (controle[2]) controle[2].textContent = process.data_recebimento || '-';
    if (controle[3]) controle[3].textContent = process.usuario_responsavel || '-';

    const proponenteNome = document.querySelector('.text-lg.font-semibold.text-primary');
    if (proponenteNome) proponenteNome.textContent = process.proponente_nome || 'Proponente não vinculado';

    const cnpj = document.querySelector('.text-xs.text-on-surface-variant.mt-1');
    if (cnpj) cnpj.textContent = `CNPJ: ${process.proponente_documento || '-'}`;

    const representante = document.querySelectorAll('.text-sm.font-medium.text-on-surface')[5];
    if (representante) representante.textContent = process.proponente_payload?.['municipio.responsavel'] || process.proponente_payload?.['osc.responsavelLegal'] || '-';

    const total = document.querySelector('.text-4xl.font-medium.tracking-tight');
    if (total) total.textContent = `R$ ${(process.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    const resumoParticipes = document.querySelector('h3.text-lg.font-bold.text-primary');
    if (resumoParticipes && resumoParticipes.textContent.includes('Partícipes')) {
      const tag = resumoParticipes.parentElement.parentElement.querySelector('.label-sm');
      if (tag) tag.textContent = participes.length ? `${participes.length} CADASTRADOS` : 'PENDENTE';
    }
  } catch (error) {
    console.error(error);
    if (window.showToast) window.showToast(error.message || 'Falha ao carregar revisão.', 'error');
  }
}

void init();
