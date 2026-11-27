import { StyleSheet, Text, View } from 'react-native';

import { Cores } from '@/constants/cores';
import type { Coordenadas } from '@/utils/local';

// As mesmas props do mapa-local.tsx
type MapaLocalProps = {
    pino: Coordenadas | null;
    aoEscolher: (coordenadas: Coordenadas) => void;
};

// No navegador o expo-maps não existe: o Expo usa este arquivo no lugar do mapa-local.tsx
export function MapaLocal(_props: MapaLocalProps) {
    return (
        <View style={styles.aviso}>
            <Text style={styles.texto}>O mapa só funciona no celular (Android ou iOS).</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    aviso: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 32,
    },
    texto: {
        fontSize: 16,
        color: Cores.textoSecundario,
        textAlign: 'center',
    },
});