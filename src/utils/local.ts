// Um ponto no mapa: os dois números que vêm do pino
export type Coordenadas = {
  latitude: number;
  longitude: number;
};

// Onde o mapa abre quando o especialista ainda não marcou o local:
// Praça da Sé, o marco zero de São Paulo (um lugar público). Troque pela cidade da turma se quiser.
export const CENTRO_PADRAO: Coordenadas = {
  latitude: -23.55052,
  longitude: -46.633308,
};

// O banco devolve null enquanto o local não foi marcado. Só devolve o ponto se as duas existirem.
export function lerCoordenadas(latitude: number | null, longitude: number | null): Coordenadas | null {
  if (latitude === null || longitude === null) {
    return null;
  }
  return { latitude, longitude };
}
