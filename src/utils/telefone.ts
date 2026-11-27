// Deixa só os números: "(11) 91234-5678" → "11912345678"
export function somenteDigitos(texto: string) {
  return texto.replace(/\D/g, '');
}

// Coloca a máscara enquanto a pessoa digita: "11912345678" → "(11) 91234-5678"
export function formatarTelefone(texto: string) {
  const numeros = somenteDigitos(texto).slice(0, 11);

  if (numeros.length === 0) {
    return '';
  }
  if (numeros.length <= 2) {
    return `(${numeros}`;
  }
  if (numeros.length <= 6) {
    return `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`;
  }
  if (numeros.length <= 10) {
    // fixo: (11) 1234-5678
    return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 6)}-${numeros.slice(6)}`;
  }
  // celular: (11) 91234-5678
  return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7)}`;
}

// Com DDD: fixo tem 10 números e celular tem 11
export function telefoneValido(texto: string) {
  const total = somenteDigitos(texto).length;
  return total === 10 || total === 11;
}
