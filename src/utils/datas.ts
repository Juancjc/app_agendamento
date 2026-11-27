import { DIAS_SEMANA } from '@/constants/dias-semana';

// Date → "2026-12-01" (o formato da coluna date do banco).
// Usa o dia do celular. O toISOString() usaria o horário de Londres e, à noite, pularia para o dia seguinte.
export function paraDataDoBanco(data: Date) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

// A data de hoje no formato do banco
export function hoje() {
  return paraDataDoBanco(new Date());
}

// "2026-12-01" → Date (meia-noite no horário do celular)
export function lerDataDoBanco(texto: string) {
  const [ano, mes, dia] = texto.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

// "2026-12-01" → "Ter, 01/12"
export function exibirData(texto: string) {
  const data = lerDataDoBanco(texto);
  const semana = DIAS_SEMANA[data.getDay()].curto; // getDay(): 0 = domingo ... 6 = sábado
  const dia = String(data.getDate()).padStart(2, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  return `${semana}, ${dia}/${mes}`;
}
