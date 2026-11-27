import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { AppleMaps, GoogleMaps } from 'expo-maps';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { TituloSecao } from '@/components/home/titulo-secao';
import { Cores } from '@/constants/cores';
import { CENTRO_PADRAO, type Coordenadas } from '@/utils/local';

// Uma clínica com local marcado (vem da lista de especialistas da Home)
export type ClinicaNoMapa = {
  id: string; // id do especialista (abre os detalhes)
  nome: string;
  coordenadas: Coordenadas;
};

type MapaClinicasProps = {
  clinicas: ClinicaNoMapa[];
  aoAbrir: (id: string) => void;
};

// Mapa da Home com um pino por clínica.
// Tocar no pino mostra a clínica embaixo do mapa, com o botão para ver os detalhes.
export function MapaClinicas({ clinicas, aoAbrir }: MapaClinicasProps) {
  // A câmera fica fixa (no centro da cidade) para o mapa não pular quando a lista muda
  const [camera] = useState({ coordinates: CENTRO_PADRAO, zoom: 11 });
  const [selecionadaId, setSelecionadaId] = useState<string | null>(null);

  const marcadores = clinicas.map((clinica) => ({
    id: clinica.id,
    coordinates: clinica.coordenadas,
    title: clinica.nome,
  }));
  const selecionada = clinicas.find((clinica) => clinica.id === selecionadaId);

  // O expo-maps devolve o próprio marcador tocado (com o id que demos a ele)
  function handleMarcador(marcador: { id?: string }) {
    setSelecionadaId(marcador.id ?? null);
  }

  return (
    <View style={styles.secao}>
      <TituloSecao titulo={`Clínicas no mapa (${clinicas.length})`} />

      <View style={styles.caixa}>
        {Platform.OS === 'ios' ? (
          <AppleMaps.View
            style={styles.mapa}
            cameraPosition={camera}
            markers={marcadores}
            onMarkerClick={handleMarcador}
          />
        ) : (
          <GoogleMaps.View
            style={styles.mapa}
            cameraPosition={camera}
            markers={marcadores}
            onMarkerClick={handleMarcador}
            uiSettings={{ zoomControlsEnabled: true }} // botões + e -
          />
        )}
      </View>

      {selecionada ? (
        <View style={styles.selecionada}>
          <MaterialDesignIcons name="map-marker" size={22} color={Cores.primaria} />
          <Text style={styles.nome} numberOfLines={1}>
            {selecionada.nome}
          </Text>
          <Pressable
            onPress={() => aoAbrir(selecionada.id)}
            style={({ pressed }) => [styles.botao, pressed && styles.pressionado]}>
            <Text style={styles.textoBotao}>Detalhes</Text>
          </Pressable>
        </View>
      ) : (
        <Text style={styles.dica}>Toque num pino para ver a clínica.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  secao: {
    gap: 12,
  },
  caixa: {
    height: 260,
    borderRadius: 16,
    overflow: 'hidden', // deixa o mapa com os cantos arredondados
    backgroundColor: Cores.cartao,
  },
  mapa: {
    flex: 1,
  },
  selecionada: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Cores.cartao,
    borderRadius: 12,
    padding: 12,
  },
  nome: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: Cores.texto,
  },
  botao: {
    backgroundColor: Cores.primaria,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pressionado: {
    opacity: 0.8,
  },
  textoBotao: {
    color: Cores.branco,
    fontSize: 13,
    fontWeight: '600',
  },
  dica: {
    fontSize: 13,
    color: Cores.textoSecundario,
    textAlign: 'center',
  },
});
