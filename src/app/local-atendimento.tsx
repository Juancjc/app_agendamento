import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MapaLocal } from '@/components/clinica/mapa-local';
import { Cores } from '@/constants/cores';
import { salvarLocalEspecialista } from '@/services/especialistas.service';
import type { Coordenadas } from '@/utils/local';

// O que a tela Clínica manda para esta tela (parâmetros de rota sempre chegam como texto)
type Parametros = {
    especialistaId: string;
    latitude?: string;
    longitude?: string;
};

export default function LocalAtendimentoScreen() {
    const { especialistaId, latitude, longitude } = useLocalSearchParams<Parametros>();

    // Se o especialista já salvou um local, o pino começa nele
    const [pino, setPino] = useState<Coordenadas | null>(
        latitude && longitude ? { latitude: Number(latitude), longitude: Number(longitude) } : null,
    );
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState('');

    async function handleSalvar() {
        if (!pino) {
            return;
        }

        setSalvando(true);
        setErro('');
        try {
            await salvarLocalEspecialista(especialistaId, pino); // grava a latitude e a longitude do pino
            router.back(); // volta para a tela Clínica
        } catch {
            setErro('Não foi possível salvar. Tente novamente.');
        } finally {
            setSalvando(false);
        }
    }

    return (
        <View style={styles.tela}>
            {/* Cada toque no mapa troca o pino de lugar */}
            <MapaLocal pino={pino} aoEscolher={setPino} />

            <SafeAreaView style={styles.painel} edges={['bottom']}>
                <Text style={styles.texto}>
                    {pino ? 'Local marcado! Toque em Salvar local.' : 'Toque no mapa onde você atende.'}
                </Text>

                {erro ? <Text style={styles.erro}>{erro}</Text> : null}

                <View style={styles.botoes}>
                    <Pressable onPress={() => router.back()} style={[styles.botao, styles.botaoCancelar]}>
                        <Text style={styles.textoCancelar}>Cancelar</Text>
                    </Pressable>

                    <Pressable
                        onPress={handleSalvar}
                        disabled={!pino || salvando}
                        style={[styles.botao, styles.botaoSalvar, (!pino || salvando) && styles.desativado]}>
                        {salvando ? (
                            <ActivityIndicator color={Cores.branco} />
                        ) : (
                            <Text style={styles.textoSalvar}>Salvar local</Text>
                        )}
                    </Pressable>
                </View>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    tela: {
        flex: 1,
        backgroundColor: Cores.fundo,
    },
    painel: {
        backgroundColor: Cores.cartao,
        padding: 20,
        gap: 12,
    },
    texto: {
        fontSize: 16,
        color: Cores.texto,
    },
    erro: {
        fontSize: 13,
        color: Cores.erro,
    },
    botoes: {
        flexDirection: 'row',
        gap: 12,
    },
    botao: {
        flex: 1,
        height: 48,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    botaoCancelar: {
        borderWidth: 1,
        borderColor: Cores.borda,
        backgroundColor: Cores.branco,
    },
    botaoSalvar: {
        backgroundColor: Cores.primaria,
    },
    desativado: {
        opacity: 0.5,
    },
    textoCancelar: {
        color: Cores.texto,
        fontSize: 15,
        fontWeight: '600',
    },
    textoSalvar: {
        color: Cores.branco,
        fontSize: 15,
        fontWeight: '600',
    },
});