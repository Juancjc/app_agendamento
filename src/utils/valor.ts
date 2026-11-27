// 150 → "R$ 150,00" (sem valor: "A combinar")
export function exibirValor(valor: number | null) {
  if (valor === null) {
    return 'A combinar';
  }
  return `R$ ${valor.toFixed(2).replace('.', ',')}`;
}

// O que a pessoa digitou → número. "150,50" → 150.5. Vazio → null.
export function lerValor(texto: string) {
  const limpo = texto.trim().replace(',', '.');
  if (limpo === '') {
    return null;
  }
  const numero = Number(limpo);
  return Number.isFinite(numero) ? numero : NaN;
}

// O número salvo → texto para o campo. 150.5 → "150,50"
export function valorParaCampo(valor: number | null) {
  return valor === null ? '' : valor.toFixed(2).replace('.', ',');
}
