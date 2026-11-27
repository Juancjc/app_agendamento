// Os 7 dias da semana. O "valor" é o texto que fica salvo no banco (coluna horarios.dia_semana).
export const DIAS_SEMANA = [
  { valor: 'domingo', curto: 'Dom', nome: 'Domingo' },
  { valor: 'segunda', curto: 'Seg', nome: 'Segunda-feira' },
  { valor: 'terca', curto: 'Ter', nome: 'Terça-feira' },
  { valor: 'quarta', curto: 'Qua', nome: 'Quarta-feira' },
  { valor: 'quinta', curto: 'Qui', nome: 'Quinta-feira' },
  { valor: 'sexta', curto: 'Sex', nome: 'Sexta-feira' },
  { valor: 'sabado', curto: 'Sáb', nome: 'Sábado' },
] as const;

// 'domingo' | 'segunda' | ... | 'sabado': o TypeScript monta a lista sozinho a partir do array
export type DiaSemana = (typeof DIAS_SEMANA)[number]['valor'];

// nomeDoDia('terca') → 'Terça-feira'
export function nomeDoDia(dia: DiaSemana) {
  return DIAS_SEMANA.find((item) => item.valor === dia)?.nome ?? dia;
}
