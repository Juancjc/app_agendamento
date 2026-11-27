import type { DiaSemana } from '@/constants/dias-semana';
import { supabase } from '@/lib/supabase';
import type { Horario } from '@/utils/horarios';

const campos = 'id, especialista_id, dia_semana, hora_inicio, hora_fim';

export async function listarHorarios(especialistaId: string) {
    const { data, error } = await supabase
        .from('horarios')
        .select(campos)
        .eq('especialista_id', especialistaId)
        .order('hora_inicio');

    if (error) throw error;

    return data as Horario[];
}

export async function criarHorario(especialistaId: string, diaSemana: DiaSemana, horaInicio: string, horaFim: string) {
    const { data, error } = await supabase
        .from('horarios')
        .insert({
            especialista_id: especialistaId,
            dia_semana: diaSemana,
            hora_inicio: horaInicio,
            hora_fim: horaFim,
        })
        .select(campos)
        .single();

    if (error) throw error;

    return data as Horario;
}

export async function atualizarHorario(id: number, diaSemana: DiaSemana, horaInicio: string, horaFim: string) {
    const { data, error } = await supabase
        .from('horarios')
        .update({
            dia_semana: diaSemana,
            hora_inicio: horaInicio,
            hora_fim: horaFim,
        })
        .eq('id', id)
        .select(campos)
        .single();

    if (error) throw error;

    return data as Horario;
}

export async function deletarHorario(id: number) {
    const { data, error } = await supabase
        .from('horarios')
        .delete()
        .eq('id', id)
        .select('id');

    if (error) throw error;

    // Com RLS, apagar o horário de outra pessoa não dá erro: o banco só não apaga nada
    if (data.length === 0) {
        throw new Error('Horário não encontrado ou sem permissão para remover.');
    }
}
