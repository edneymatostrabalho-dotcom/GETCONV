import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = 'https://fnorixkvvmfrwxbvxizv.supabase.co';
const supabaseKey = 'sb_publishable_I3YGDAT1HrXEpFaa2hezDg_nlYw9CGB';

export const supabase = createClient(supabaseUrl, supabaseKey);

export const PROCESS_STORAGE_KEY = 'govflow.formalizacao.processo.id';

export function getCurrentProcessId() {
  return localStorage.getItem(PROCESS_STORAGE_KEY) || '';
}

export function setCurrentProcessId(id) {
  if (!id) return;
  localStorage.setItem(PROCESS_STORAGE_KEY, id);
}

export async function fetchProcess() {
  const id = getCurrentProcessId();
  if (!id) return null;

  const { data, error } = await supabase
    .from('formalizacao_processos')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function saveProcess(payload) {
  const currentId = getCurrentProcessId();
  const row = currentId ? { ...payload, id: currentId } : payload;

  const { data, error } = await supabase
    .from('formalizacao_processos')
    .upsert(row, { onConflict: 'id' })
    .select()
    .single();

  if (error) throw error;
  setCurrentProcessId(data.id);
  return data;
}

export async function searchProponentes(term = '') {
  const query = term.trim();
  const normalized = query.replace(/\D/g, '');

  const prefeituraQuery = supabase
    .from('proponentes_prefeitura')
    .select('id, display_name, document_number, city, state, payload')
    .order('updated_at', { ascending: false })
    .limit(8);

  const oscQuery = supabase
    .from('proponentes_osc')
    .select('id, display_name, document_number, city, state, payload')
    .order('updated_at', { ascending: false })
    .limit(8);

  const [prefeituraResult, oscResult] = await Promise.all([
    normalized ? prefeituraQuery.ilike('document_number', `%${normalized}%`) : prefeituraQuery.ilike('display_name', `%${query}%`),
    normalized ? oscQuery.ilike('document_number', `%${normalized}%`) : oscQuery.ilike('display_name', `%${query}%`)
  ]);

  if (prefeituraResult.error) throw prefeituraResult.error;
  if (oscResult.error) throw oscResult.error;

  return [
    ...(prefeituraResult.data || []).map((item) => ({ ...item, tipo: 'prefeitura' })),
    ...(oscResult.data || []).map((item) => ({ ...item, tipo: 'osc' }))
  ];
}

export async function fetchParticipes() {
  const processId = getCurrentProcessId();
  if (!processId) return [];

  const { data, error } = await supabase
    .from('formalizacao_processo_participes')
    .select('*')
    .eq('processo_id', processId)
    .order('updated_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function saveParticipe(payload) {
  const processId = getCurrentProcessId();
  if (!processId) throw new Error('Salve a etapa 1 antes de cadastrar partícipes.');

  const row = {
    ...payload,
    processo_id: processId
  };

  const { data, error } = await supabase
    .from('formalizacao_processo_participes')
    .upsert(row, { onConflict: 'id' })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteParticipe(id) {
  const { error } = await supabase
    .from('formalizacao_processo_participes')
    .delete()
    .eq('id', id);

  if (error) throw error;
}
