import { supabase } from '@/lib/supabase';
import { hoje } from '@/utils/datas';
import { exibirHora } from '@/utils/horarios';
export type StatusConsulta = 'agendado' | 'cancelado' | 'concluido';

// Uma consulta vista pelo cliente (com os dados do especialista)
export type ConsultaDoCliente = {
    id: number;
    data: string; // "2026-12-01"
    hora: string; // "09:00:00"
    status: StatusConsulta;
    especialista: {
        id: string;
        clinica: string | null;
        endereco: string | null;
        perfil: { nome: string | null } | null;
    } | null;
};

// Uma consulta vista pelo especialista (com os dados do cliente)
export type ConsultaDoEspecialista = {
    id: number;
    data: string;
    hora: string;
    status: StatusConsulta;
    cliente: { nome: string | null; telefone: string | null } | null;
};

// Todas as consultas do cliente (as próximas primeiro)
export async function listarConsultasDoCliente(clienteId: string) {
    const { data, error } = await supabase
        .from('agendamentos')
        .select('id, data, hora, status, especialista:especialistas(id, clinica, endereco, perfil:perfis!perfil_id(nome))')
        .eq('cliente_id', clienteId)
        .order('data')
        .order('hora');

    if (error) throw error;

    return data as unknown as ConsultaDoCliente[];
}

// As próximas consultas marcadas com o especialista (de hoje em diante)
export async function listarProximasConsultasDoEspecialista(especialistaId: string) {
    const { data, error } = await supabase
        .from('agendamentos')
        .select('id, data, hora, status, cliente:perfis!cliente_id(nome, telefone)')
        .eq('especialista_id', especialistaId)
        .eq('status', 'agendado')
        .gte('data', hoje())
        .order('data')
        .order('hora');

    if (error) throw error;

    return data as unknown as ConsultaDoEspecialista[];
}

// Cancela uma consulta (cliente ou especialista). O horário volta a ficar livre.
export async function cancelarConsulta(id: number) {
    const { data, error } = await supabase
        .from('agendamentos')
        .update({ status: 'cancelado' })
        .eq('id', id)
        .select('id');

    if (error) throw error;

    // Com RLS, cancelar a consulta de outra pessoa não dá erro: o banco só não altera nada
    if (data.length === 0) {
        throw new Error('Consulta não encontrada ou sem permissão para cancelar.');
    }
}

// Horas já ocupadas do especialista naquele dia, de qualquer cliente.
// Usa a função horarios_ocupados do banco: o cliente não vê as consultas dos outros, só as horas.
export async function listarHorariosOcupados(especialistaId: string, data: string) {
    const { data: linhas, error } = await supabase.rpc('horarios_ocupados', {
        p_especialista: especialistaId,
        p_data: data,
    });

    if (error) throw error;

    // O banco devolve [{ hora: "09:00:00" }, ...] → ["09:00", ...]
    return (linhas as { hora: string }[]).map((linha) => exibirHora(linha.hora));
}

// Marca a consulta para o cliente logado.
// Se outra pessoa marcou a mesma hora antes, o banco recusa (erro com code "23505").
export async function criarAgendamento(clienteId: string, especialistaId: string, data: string, hora: string) {
    const { error } = await supabase.from('agendamentos').insert({
        cliente_id: clienteId,
        especialista_id: especialistaId,
        data,
        hora,
    });

    if (error) throw error;
}
