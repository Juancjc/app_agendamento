import { supabase } from '@/lib/supabase';
import type { Coordenadas } from '@/utils/local';

// Os dados da clínica (colunas da tabela especialistas que o especialista edita)
export type DadosClinica = {
    profissao: string | null;
    especialidade: string | null;
    clinica: string | null;
    endereco: string | null;
    valor: number | null;
};

// Um especialista com o perfil dele (o que o cliente vê na Home e nos detalhes)
export type Especialista = DadosClinica & {
    id: string;
    latitude: number | null;
    longitude: number | null;
    perfil: {
        nome: string | null;
        telefone: string | null;
        foto_url: string | null;
    } | null;
};

// O especialista de quem está logado. latitude e longitude ficam null até ele marcar o local no mapa.
export type EspecialistaDoUsuario = DadosClinica & {
    id: string;
    latitude: number | null;
    longitude: number | null;
};

const campos = `
  id,
  profissao,
  especialidade,
  clinica,
  endereco,
  latitude,
  longitude,
  valor,
  perfil:perfis!perfil_id(nome, telefone, foto_url)
`;

// O banco só devolve quem está com tipo = 'especialista' no perfil (regra do RLS)
export async function listarEspecialistas() {
    const { data, error } = await supabase
        .from('especialistas')
        .select(campos)
        .order('clinica');

    if (error) throw error;

    return data as unknown as Especialista[];
}

export async function buscarEspecialista(id: string) {
    const { data, error } = await supabase
        .from('especialistas')
        .select(campos)
        .eq('id', id)
        .maybeSingle();

    if (error) throw error;

    return data as unknown as Especialista | null; // null quando não existe (ou deixou de ser especialista)
}

// Procura os dados de especialista do perfil (o id do perfil é o mesmo id do usuário logado).
// O banco só devolve a linha se o perfil estiver com tipo = 'especialista'.
export async function buscarEspecialistaDoUsuario(perfilId: string) {
    const { data, error } = await supabase
        .from('especialistas')
        .select('id, profissao, especialidade, clinica, endereco, latitude, longitude, valor')
        .eq('perfil_id', perfilId)
        .maybeSingle();

    if (error) throw error;

    return data as EspecialistaDoUsuario | null; // null quando o usuário não é especialista
}

// Salva os dados da clínica (tela Clínica). Com RLS, só a linha do próprio especialista muda.
export async function salvarDadosClinica(especialistaId: string, dados: DadosClinica) {
    const { data, error } = await supabase
        .from('especialistas')
        .update(dados)
        .eq('id', especialistaId)
        .select('id');

    if (error) throw error;

    // Quando o banco não deixa alterar, ele não dá erro: só não altera nada
    if (data.length === 0) {
        throw new Error('Especialista não encontrado ou sem permissão para alterar.');
    }
}

// Salva o ponto marcado no mapa. Com RLS, o banco só deixa alterar a linha do próprio especialista.
export async function salvarLocalEspecialista(especialistaId: string, coordenadas: Coordenadas) {
    const { data, error } = await supabase
        .from('especialistas')
        .update({
            latitude: coordenadas.latitude,
            longitude: coordenadas.longitude,
        })
        .eq('id', especialistaId)
        .select('id');

    if (error) throw error;

    // Quando o banco não deixa alterar, ele não dá erro: só não altera nada
    if (data.length === 0) {
        throw new Error('Especialista não encontrado ou sem permissão para alterar.');
    }
}
