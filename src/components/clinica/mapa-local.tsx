import { AppleMaps, GoogleMaps, type Coordinates } from 'expo-maps';
import { useState } from 'react';
import { Platform, StyleSheet } from 'react-native';

import { CENTRO_PADRAO, type Coordenadas } from '@/utils/local';

type MapaLocalProps = {
    pino: Coordenadas | null; // onde o pino está (null = ainda não marcou)
    aoEscolher: (coordenadas: Coordenadas) => void; // avisa a tela onde a pessoa tocou
};

export function MapaLocal({ pino, aoEscolher }: MapaLocalProps) {
    // Onde o mapa abre: no pino salvo ou no centro da cidade.
    // Fica num useState para não mudar a cada toque (senão o mapa pula de volta).
    const [camera] = useState({
        coordinates: pino ?? CENTRO_PADRAO,
        zoom: pino ? 16 : 12,
    });

    // O pino que aparece no mapa (lista vazia = nenhum pino)
    const marcadores = pino ? [{ id: 'local', coordinates: pino }] : [];

    // Tocou no mapa: o pino vai para esse ponto
    function handleToque({ coordinates }: { coordinates: Coordinates }) {
        if (coordinates.latitude === undefined || coordinates.longitude === undefined) {
            return;
        }
        aoEscolher({ latitude: coordinates.latitude, longitude: coordinates.longitude });
    }

    // iOS usa o Apple Maps
    if (Platform.OS === 'ios') {
        return (
            <AppleMaps.View
                style={styles.mapa}
                cameraPosition={camera}
                markers={marcadores}
                onMapClick={handleToque}
            />
        );
    }

    // Android usa o Google Maps
    return (
        <GoogleMaps.View
            style={styles.mapa}
            cameraPosition={camera}
            markers={marcadores}
            onMapClick={handleToque}
            onPOIClick={handleToque} // toque em cima do nome de um lugar (farmácia, clínica...)
            uiSettings={{ zoomControlsEnabled: true }} // botões + e -
        />
    );
}

const styles = StyleSheet.create({
    mapa: {
        flex: 1,
    },
});