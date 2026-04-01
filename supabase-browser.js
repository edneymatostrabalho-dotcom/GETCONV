import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = 'https://fnorixkvvmfrwxbvxizv.supabase.co';
const supabaseKey = 'sb_publishable_I3YGDAT1HrXEpFaa2hezDg_nlYw9CGB';

export const supabase = createClient(supabaseUrl, supabaseKey);

const TABLES = {
  prefeitura: {
    main: 'proponentes_prefeitura',
    contacts: 'proponentes_prefeitura_contatos',
    groups: ['municipio', 'fms']
  },
  osc: {
    main: 'proponentes_osc',
    contacts: 'proponentes_osc_contatos',
    groups: ['osc']
  }
};

function getConfig(type) {
  return TABLES[type] || TABLES.prefeitura;
}

function toGenericRecord(type, row, contacts) {
  return {
    id: row.id,
    proponente_type: type,
    payload: row.payload || {},
    updated_at: row.updated_at,
    proponente_contatos: (contacts || []).map((item) => ({
      grupo: item.grupo,
      contato_index: item.contato_index,
      phone: item.phone,
      email: item.email
    }))
  };
}

export const proponentesService = {
  async list(type) {
    if (!type) return [];

    const config = getConfig(type);
    const { data: records, error } = await supabase
      .from(config.main)
      .select('*')
      .order('updated_at', { ascending: false });

    if (error) throw error;
    if (!records?.length) return [];

    const ids = records.map((item) => item.id);
    const { data: contacts, error: contactsError } = await supabase
      .from(config.contacts)
      .select('*')
      .in('proponente_id', ids)
      .order('contato_index', { ascending: true });

    if (contactsError) throw contactsError;

    const grouped = new Map();
    (contacts || []).forEach((contact) => {
      const list = grouped.get(contact.proponente_id) || [];
      list.push(contact);
      grouped.set(contact.proponente_id, list);
    });

    return records.map((record) => toGenericRecord(type, record, grouped.get(record.id) || []));
  },

  async save(row, contactRows = []) {
    const type = row.proponente_type;
    const config = getConfig(type);

    const { proponente_type, contacts, ...tableRow } = row;
    const { data, error } = await supabase
      .from(config.main)
      .upsert(tableRow, { onConflict: 'id' })
      .select()
      .single();

    if (error) throw error;

    const { error: deleteError } = await supabase
      .from(config.contacts)
      .delete()
      .eq('proponente_id', data.id);

    if (deleteError) throw deleteError;

    if (contactRows.length) {
      const rows = contactRows
        .filter((contact) => config.groups.includes(contact.grupo))
        .map((contact) => ({
          proponente_id: data.id,
          grupo: contact.grupo,
          contato_index: contact.contato_index,
          phone: contact.phone,
          email: contact.email
        }));

      if (rows.length) {
        const { error: insertError } = await supabase
          .from(config.contacts)
          .insert(rows);

        if (insertError) throw insertError;
      }
    }

    return toGenericRecord(type, data, contactRows.filter((contact) => config.groups.includes(contact.grupo)));
  }
};
