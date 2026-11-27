import type { DiaSemana } from '@/constants/dias-semana';

// Um horário de atendimento, no mesmo formato da tabela "horarios" do banco
export type Horario = {
  id: number;
  especialista_id: string;
  dia_semana: DiaSemana;
  hora_inicio: string; // o banco devolve "08:00:00"
  hora_fim: string;
};

// "08:00:00" → "08:00" (para mostrar na tela)
export function exibirHora(hora: string) {
  return hora.slice(0, 5);
}

// Coloca os dois pontos enquanto a pessoa digita: "0830" → "08:30"
export function formatarHora(texto: string) {
  const numeros = texto.replace(/\D/g, '').slice(0, 4);

  if (numeros.length <= 2) {
    return numeros;
  }
  return `${numeros.slice(0, 2)}:${numeros.slice(2)}`;
}

// De 00:00 até 23:59
const REGEX_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export function horaValida(hora: string) {
  return REGEX_HORA.test(hora);
}

// Dois horários batem quando um começa antes do outro terminar.
// Como as horas sempre têm 2 dígitos ("08:00"), dá para comparar como texto.
export function temConflito(inicio: string, fim: string, existentes: Horario[]) {
  return existentes.some(
    (horario) => inicio < exibirHora(horario.hora_fim) && fim > exibirHora(horario.hora_inicio),
  );
}
