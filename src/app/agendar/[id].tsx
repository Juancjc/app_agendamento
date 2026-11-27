import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Cores } from '@/constants/cores';
import { usePerfilLogado } from '@/hooks/use-perfil-logado';
import { criarAgendamento, listarHorariosOcupados } from '@/services/agendamentos.service';
import { buscarEspecialista, type Especialista } from '@/services/especialistas.service';
import { listarHorarios } from '@/services/horarios.service';
import { gerarHorarios, jaPassou, proximosDias } from '@/utils/agendamento';
import { exibirData } from '@/utils/datas';
import type { Horario } from '@/utils/horarios';
import { exibirValor } from '@/utils/valor';

export default function AgendarScreen() {
    const { id } = useLocalSearchParams<{ id: string }>(); // id do especialista
    const { usuario } = usePerfilLogado();

    // Dados do especialista
    const [especialista, setEspecialista] = useState<Especialista | null>(null);
    const [horarios, setHorarios] = useState<Horario[]>([]);
    const [carregando, setCarregando] = useState(true);

    // O que o cliente escolheu
    const [diaEscolhido, setDiaEscolhido] = useState<string | null>(null); // "2026-12-01"
    const [horaEscolhida, setHoraEscolhida] = useState<string | null>(null); // "09:00"
    const [ocupados, setOcupados] = useState<string[]>([]);
    const [buscandoOcupados, setBuscandoOcupados] = useState(false);

    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState('');
    const [concluido, setConcluido] = useState(false);

    // 1. Carrega o especialista e os horários em que ele atende
    useEffect(() => {
        let ativo = true;

        async function carregar() {
            try {
                const [dados, lista] = await Promise.all([buscarEspecialista(id), listarHorarios(id)]);
                if (ativo) {
                    setEspecialista(dados);
                    setHorarios(lista);
                }
            } catch {
                if (ativo) {
                    setErro('Não foi possível carregar os horários.');
                }
            } finally {
                if (ativo) {
                    setCarregando(false);
                }
            }
        }

        carregar();

        return () => {
            ativo = false;
        };
    }, [id]);

    // 2. Escolheu o dia: busca no banco as horas que já estão ocupadas
    async function escolherDia(data: string) {
        setDiaEscolhido(data);
        setHoraEscolhida(null);
        setErro('');
        setBuscandoOcupados(true);
        try {
            setOcupados(await listarHorariosOcupados(id, data));
        } catch {
            setErro('Não foi possível ver os horários livres.');
        } finally {
            setBuscandoOcupados(false);
        }
    }

    // 3. Confirma: grava a consulta
    async function handleConfirmar() {
        if (!usuario || !diaEscolhido || !horaEscolhida) {
            return;
        }

        setSalvando(true);
        setErro('');
        try {
            await criarAgendamento(usuario.id, id, diaEscolhido, horaEscolhida);
            setConcluido(true);
        } catch (falha) {
            // 23505 = o banco recusou porque a hora já foi ocupada (índice único)
            if ((falha as { code?: string }).code === '23505') {
                setErro('Esse horário acabou de ser ocupado. Escolha outro.');
                escolherDia(diaEscolhido);
            } else {
                setErro('Não foi possível marcar. Tente novamente.');
            }
        } finally {
            setSalvando(false);
        }
    }

    // Valores calculados a partir do estado (não precisam de useState)
    const dias = proximosDias(horarios);
    const dia = dias.find((item) => item.data === diaEscolhido);
    const vagas = dia
        ? gerarHorarios(horarios.filter((horario) => horario.dia_semana === dia.diaSemana))
        : [];

    if (carregando) {
        return (
            <SafeAreaView style={[styles.tela, styles.centro]}>
                <ActivityIndicator size="large" color={Cores.primaria} />
            </SafeAreaView>
        );
    }

    if (concluido && diaEscolhido && horaEscolhida) {
        return (
            <SafeAreaView style={[styles.tela, styles.centro]}>
                <MaterialDesignIcons name="calendar-check" size={64} color={Cores.sucesso} />
                <Text style={styles.titulo}>Consulta marcada!</Text>
                <Text style={styles.textoCentro}>
                    {exibirData(diaEscolhido)} às {horaEscolhida}
                    {'\n'}
                    {especialista?.clinica}
                </Text>
                <Text style={styles.textoCentro}>Ela aparece na aba Consultas.</Text>
                <Pressable
                    onPress={() => router.dismissAll()} // fecha esta tela e os detalhes, e volta para as abas
                    style={({ pressed }) => [styles.botao, styles.botaoLargo, pressed && styles.pressionado]}>
                    <Text style={styles.textoBotao}>Voltar ao início</Text>
                </Pressable>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.tela} edges={['top', 'bottom']}>
            <ScrollView contentContainerStyle={styles.conteudo}>
                <Pressable
                    onPress={() => router.back()}
                    hitSlop={8}
                    style={styles.voltar}
                    accessibilityRole="button"
                    accessibilityLabel="Voltar">
                    <MaterialDesignIcons name="arrow-left" size={24} color={Cores.texto} />
                </Pressable>

                <View>
                    <Text style={styles.titulo}>Agendar horário</Text>
                    <Text style={styles.subtitulo}>
                        {especialista?.perfil?.nome} · {especialista?.clinica} · {exibirValor(especialista?.valor ?? null)}
                    </Text>
                </View>

                {/* Dias */}
                <Text style={styles.tituloSecao}>Escolha o dia</Text>
                {dias.length === 0 ? (
                    <Text style={styles.aviso}>Este especialista não tem horários nos próximos dias.</Text>
                ) : (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dias}>
                        {dias.map((item) => {
                            const selecionado = item.data === diaEscolhido;
                            return (
                                <Pressable
                                    key={item.data}
                                    onPress={() => escolherDia(item.data)}
                                    style={[styles.dia, selecionado && styles.selecionado]}>
                                    <Text style={[styles.diaCurto, selecionado && styles.textoSelecionado]}>{item.curto}</Text>
                                    <Text style={[styles.diaNumero, selecionado && styles.textoSelecionado]}>{item.numero}</Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                )}

                {/* Horas */}
                <Text style={styles.tituloSecao}>Escolha o horário</Text>
                {!dia ? (
                    <Text style={styles.aviso}>Escolha um dia acima.</Text>
                ) : buscandoOcupados ? (
                    <ActivityIndicator color={Cores.primaria} />
                ) : (
                    <View style={styles.horas}>
                        {vagas.map((hora) => {
                            const indisponivel = ocupados.includes(hora) || jaPassou(dia.data, hora);
                            const selecionada = hora === horaEscolhida;
                            return (
                                <Pressable
                                    key={hora}
                                    disabled={indisponivel}
                                    onPress={() => setHoraEscolhida(hora)}
                                    style={[
                                        styles.hora,
                                        selecionada && styles.selecionado,
                                        indisponivel && styles.indisponivel,
                                    ]}>
                                    <Text
                                        style={[
                                            styles.textoHora,
                                            selecionada && styles.textoSelecionado,
                                            indisponivel && styles.textoIndisponivel,
                                        ]}>
                                        {hora}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                )}

                {erro ? <Text style={styles.erro}>{erro}</Text> : null}
            </ScrollView>

            {/* Confirmar */}
            <View style={styles.rodape}>
                <Pressable
                    onPress={handleConfirmar}
                    disabled={!horaEscolhida || salvando}
                    style={({ pressed }) => [
                        styles.botao,
                        (!horaEscolhida || salvando || pressed) && styles.pressionado,
                    ]}>
                    {salvando ? (
                        <ActivityIndicator color={Cores.branco} />
                    ) : (
                        <Text style={styles.textoBotao}>
                            {diaEscolhido && horaEscolhida
                                ? `Confirmar ${exibirData(diaEscolhido)} às ${horaEscolhida}`
                                : 'Escolha o dia e o horário'}
                        </Text>
                    )}
                </Pressable>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    tela: {
        flex: 1,
        backgroundColor: Cores.fundo,
    },
    centro: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: 32,
    },
    conteudo: {
        padding: 20,
        gap: 16,
    },
    voltar: {
        alignSelf: 'flex-start',
    },
    titulo: {
        fontSize: 26,
        fontWeight: '700',
        color: Cores.texto,
    },
    subtitulo: {
        fontSize: 14,
        color: Cores.textoSecundario,
        marginTop: 4,
    },
    tituloSecao: {
        fontSize: 18,
        fontWeight: '700',
        color: Cores.texto,
        marginTop: 8,
    },
    aviso: {
        fontSize: 14,
        color: Cores.textoSecundario,
    },
    dias: {
        gap: 10,
    },
    dia: {
        width: 60,
        paddingVertical: 10,
        borderRadius: 12,
        alignItems: 'center',
        backgroundColor: Cores.cartao,
        borderWidth: 1,
        borderColor: Cores.borda,
    },
    diaCurto: {
        fontSize: 12,
        color: Cores.textoSecundario,
    },
    diaNumero: {
        fontSize: 20,
        fontWeight: '700',
        color: Cores.texto,
    },
    horas: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    hora: {
        width: 76,
        paddingVertical: 10,
        borderRadius: 10,
        alignItems: 'center',
        backgroundColor: Cores.cartao,
        borderWidth: 1,
        borderColor: Cores.borda,
    },
    textoHora: {
        fontSize: 15,
        fontWeight: '600',
        color: Cores.texto,
    },
    selecionado: {
        backgroundColor: Cores.primaria,
        borderColor: Cores.primaria,
    },
    textoSelecionado: {
        color: Cores.branco,
    },
    indisponivel: {
        opacity: 0.4,
    },
    textoIndisponivel: {
        textDecorationLine: 'line-through',
    },
    erro: {
        fontSize: 13,
        color: Cores.erro,
        textAlign: 'center',
    },
    rodape: {
        padding: 20,
        paddingTop: 12,
        backgroundColor: Cores.cartao,
    },
    botao: {
        backgroundColor: Cores.primaria,
        borderRadius: 10,
        height: 52,
        alignItems: 'center',
        justifyContent: 'center',
    },
    botaoLargo: {
        alignSelf: 'stretch',
        marginTop: 12,
    },
    pressionado: {
        opacity: 0.6,
    },
    textoBotao: {
        color: Cores.branco,
        fontSize: 16,
        fontWeight: '600',
    },
    textoCentro: {
        fontSize: 15,
        color: Cores.textoSecundario,
        textAlign: 'center',
    },
});