import { DIAS_SEMANA, type DiaSemana } from '@/constants/dias-semana';
import { paraDataDoBanco } from '@/utils/datas';
import { exibirHora, type Horario } from '@/utils/horarios';

// Quanto tempo dura cada consulta
export const DURACAO_MINUTOS = 60;

// Um dia que aparece para o cliente escolher
export type DiaDisponivel = {
    data: string; // "2026-12-01" (o formato do banco)
    diaSemana: DiaSemana; // "terca"
    curto: string; // "Ter"
    numero: string; // "01"
};

// Os próximos dias (a partir de hoje) em que o especialista atende
export function proximosDias(horarios: Horario[], quantidade = 14) {
    const diasQueAtende = horarios.map((horario) => horario.dia_semana);
    const dias: DiaDisponivel[] = [];

    for (let i = 0; i < quantidade; i++) {
        const data = new Date();
        data.setDate(data.getDate() + i); // hoje + i dias (o Date vira o mês sozinho)

        const dia = DIAS_SEMANA[data.getDay()]; // getDay(): 0 = domingo ... 6 = sábado
        if (diasQueAtende.includes(dia.valor)) {
            dias.push({
                data: paraDataDoBanco(data),
                diaSemana: dia.valor,
                curto: dia.curto,
                numero: String(data.getDate()).padStart(2, '0'),
            });
        }
    }

    return dias;
}

// "08:30" → 510 (minutos desde a meia-noite)
function paraMinutos(hora: string) {
    const [horas, minutos] = hora.split(':').map(Number);
    return horas * 60 + minutos;
}

// 510 → "08:30"
function paraHora(minutos: number) {
    const horas = String(Math.floor(minutos / 60)).padStart(2, '0');
    const resto = String(minutos % 60).padStart(2, '0');
    return `${horas}:${resto}`;
}

// Quebra os horários do dia em consultas: 08:00 às 12:00 → 08:00, 09:00, 10:00, 11:00
export function gerarHorarios(horariosDoDia: Horario[]) {
    const lista: string[] = [];

    for (const horario of horariosDoDia) {
        const fim = paraMinutos(exibirHora(horario.hora_fim));
        let inicio = paraMinutos(exibirHora(horario.hora_inicio));

        // Só entra se a consulta inteira couber antes do fim
        while (inicio + DURACAO_MINUTOS <= fim) {
            lista.push(paraHora(inicio));
            inicio += DURACAO_MINUTOS;
        }
    }

    return lista.sort();
}

// Hoje, a hora que já passou não pode ser marcada
export function jaPassou(data: string, hora: string) {
    const agora = new Date();
    if (data !== paraDataDoBanco(agora)) {
        return false; // os outros dias da lista são todos no futuro
    }
    return paraMinutos(hora) <= agora.getHours() * 60 + agora.getMinutes();
}