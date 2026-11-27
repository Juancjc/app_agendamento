import type { Coordenadas } from '@/utils/local';

// As mesmas props do mapa-clinicas.tsx
export type ClinicaNoMapa = {
  id: string;
  nome: string;
  coordenadas: Coordenadas;
};

type MapaClinicasProps = {
  clinicas: ClinicaNoMapa[];
  aoAbrir: (id: string) => void;
};

// No navegador o expo-maps não existe: a Home da web fica só com a lista
export function MapaClinicas(_props: MapaClinicasProps) {
  return null;
}
