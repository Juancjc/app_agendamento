import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Saudacao } from '@/components/home/saudacao';
import { TituloSecao } from '@/components/home/titulo-secao';
import { Cores } from '@/constants/cores';
import { BottomTabInset } from '@/constants/theme';
import { usePerfilLogado } from '@/hooks/use-perfil-logado';
import { sair } from '@/services/auth.service';
import {
  listarProximasConsultasDoEspecialista,
  type ConsultaDoEspecialista,
} from '@/services/agendamentos.service';
import {
  buscarEspecialistaDoUsuario,
  type EspecialistaDoUsuario,
} from '@/services/especialistas.service';
import { listarHorarios } from '@/services/horarios.service';
import { exibirData } from '@/utils/datas';
import { exibirHora, type Horario } from '@/utils/horarios';
import { formatarTelefone } from '@/utils/telefone';
import { exibirValor } from '@/utils/valor';

type Painel = {
  especialista: EspecialistaDoUsuario;
  horarios: Horario[];
  consultas: ConsultaDoEspecialista[];
};

type Situacao = 'carregando' | 'pronto' | 'erro';

// Home de quem é especialista: resumo da clínica, dos horários e as próximas consultas
export function HomeEspecialista() {
  const { usuario, perfil } = usePerfilLogado();
  const usuarioId = usuario?.id ?? null;

  const [painel, setPainel] = useState<Painel | null>(null);
  const [situacao, setSituacao] = useState<Situacao>('carregando');

  // Recarrega quando a aba aparece (ex.: depois de editar a clínica ou a agenda)
  useFocusEffect(
    useCallback(() => {
      let ativo = true;

      async function carregar(id: string) {
        try {
          const especialista = await buscarEspecialistaDoUsuario(id);
          if (!especialista) {
            throw new Error('Especialista não encontrado.');
          }
          const [horarios, consultas] = await Promise.all([
            listarHorarios(especialista.id),
            listarProximasConsultasDoEspecialista(especialista.id),
          ]);
          if (ativo) {
            setPainel({ especialista, horarios, consultas });
            setSituacao('pronto');
          }
        } catch {
          if (ativo) {
            setSituacao('erro');
          }
        }
      }

      if (usuarioId) {
        carregar(usuarioId);
      }

      return () => {
        ativo = false;
      };
    }, [usuarioId]),
  );

  const nome = perfil?.nome ?? '';

  // Botão de sair no canto da saudação (também tem na aba Perfil)
  async function handleSair() {
    try {
      await sair();
    } finally {
      router.replace('/');
    }
  }

  if (situacao === 'carregando' || !painel) {
    return (
      <SafeAreaView style={[styles.tela, styles.centro]}>
        {situacao === 'erro' ? (
          <>
            <MaterialDesignIcons name="wifi-off" size={48} color={Cores.primaria} />
            <Text style={styles.textoVazio}>Não foi possível carregar o painel.</Text>
          </>
        ) : (
          <ActivityIndicator size="large" color={Cores.primaria} />
        )}
      </SafeAreaView>
    );
  }

  const { especialista, horarios, consultas } = painel;
  const diasComHorario = new Set(horarios.map((horario) => horario.dia_semana)).size;
  const temLocal = especialista.latitude !== null && especialista.longitude !== null;

  return (
    <SafeAreaView style={styles.tela} edges={['top']}>
      <ScrollView contentContainerStyle={styles.conteudo} showsVerticalScrollIndicator={false}>
        <Saudacao nome={nome} foto={perfil?.foto_url} aoSair={handleSair} />

        {/* Sua clínica */}
        <View style={styles.cartao}>
          <View style={styles.topoCartao}>
            <MaterialDesignIcons name="hospital-building" size={28} color={Cores.primaria} />
            <View style={styles.flex}>
              <Text style={styles.tituloCartao}>{especialista.clinica ?? 'Sua clínica'}</Text>
              <Text style={styles.subtitulo}>
                {[especialista.profissao, especialista.especialidade].filter(Boolean).join(' · ') ||
                  'Complete os dados da clínica'}
              </Text>
            </View>
          </View>

          <Linha icone="map-marker-outline" texto={especialista.endereco ?? 'Endereço não informado'} />
          <Linha icone="cash" texto={exibirValor(especialista.valor)} />
          <Linha
            icone={temLocal ? 'map-marker-check-outline' : 'map-marker-alert-outline'}
            texto={temLocal ? 'Local marcado no mapa' : 'Local ainda não marcado no mapa'}
          />

          <Pressable
            onPress={() => router.push('/clinica')}
            style={({ pressed }) => [styles.botao, pressed && styles.pressionado]}>
            <MaterialDesignIcons name="pencil-outline" size={18} color={Cores.branco} />
            <Text style={styles.textoBotao}>Editar clínica</Text>
          </Pressable>
        </View>

        {/* Resumo */}
        <View style={styles.resumo}>
          <Pressable
            onPress={() => router.push('/agenda')}
            style={({ pressed }) => [styles.numero, pressed && styles.pressionado]}>
            <Text style={styles.valorNumero}>{horarios.length}</Text>
            <Text style={styles.rotuloNumero}>
              horários em {diasComHorario} {diasComHorario === 1 ? 'dia' : 'dias'}
            </Text>
          </Pressable>
          <View style={styles.numero}>
            <Text style={styles.valorNumero}>{consultas.length}</Text>
            <Text style={styles.rotuloNumero}>próximas consultas</Text>
          </View>
        </View>

        {/* Próximas consultas */}
        <View style={styles.secao}>
          <TituloSecao titulo="Próximas consultas" />

          {consultas.length === 0 ? (
            <View style={styles.vazio}>
              <MaterialDesignIcons name="calendar-blank-outline" size={32} color={Cores.textoSecundario} />
              <Text style={styles.textoVazio}>Nenhuma consulta marcada ainda.</Text>
            </View>
          ) : (
            consultas.map((consulta) => (
              <View key={consulta.id} style={styles.consulta}>
                <View style={styles.quando}>
                  <Text style={styles.data}>{exibirData(consulta.data)}</Text>
                  <Text style={styles.hora}>{exibirHora(consulta.hora)}</Text>
                </View>
                <View style={styles.flex}>
                  <Text style={styles.nomeCliente}>{consulta.cliente?.nome ?? 'Cliente'}</Text>
                  {consulta.cliente?.telefone ? (
                    <Text style={styles.subtitulo}>{formatarTelefone(consulta.cliente.telefone)}</Text>
                  ) : null}
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type LinhaProps = {
  icone: 'map-marker-outline' | 'cash' | 'map-marker-check-outline' | 'map-marker-alert-outline';
  texto: string;
};

// Ícone + texto, usado no cartão da clínica
function Linha({ icone, texto }: LinhaProps) {
  return (
    <View style={styles.linha}>
      <MaterialDesignIcons name={icone} size={18} color={Cores.textoSecundario} />
      <Text style={styles.textoLinha}>{texto}</Text>
    </View>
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
  },
  conteudo: {
    padding: 20,
    gap: 24,
    paddingBottom: BottomTabInset + 24,
  },
  flex: {
    flex: 1,
  },
  cartao: {
    backgroundColor: Cores.cartao,
    borderRadius: 16,
    padding: 20,
    gap: 10,
  },
  topoCartao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  tituloCartao: {
    fontSize: 18,
    fontWeight: '700',
    color: Cores.texto,
  },
  subtitulo: {
    fontSize: 13,
    color: Cores.textoSecundario,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  textoLinha: {
    flex: 1,
    fontSize: 14,
    color: Cores.texto,
  },
  botao: {
    marginTop: 6,
    flexDirection: 'row',
    gap: 8,
    backgroundColor: Cores.primaria,
    borderRadius: 10,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressionado: {
    opacity: 0.8,
  },
  textoBotao: {
    color: Cores.branco,
    fontSize: 15,
    fontWeight: '600',
  },
  resumo: {
    flexDirection: 'row',
    gap: 12,
  },
  numero: {
    flex: 1,
    backgroundColor: Cores.cartao,
    borderRadius: 16,
    padding: 16,
    gap: 4,
  },
  valorNumero: {
    fontSize: 28,
    fontWeight: '700',
    color: Cores.primaria,
  },
  rotuloNumero: {
    fontSize: 13,
    color: Cores.textoSecundario,
  },
  secao: {
    gap: 12,
  },
  consulta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: Cores.cartao,
    borderRadius: 12,
    padding: 14,
  },
  quando: {
    alignItems: 'center',
    minWidth: 72,
  },
  data: {
    fontSize: 12,
    color: Cores.textoSecundario,
  },
  hora: {
    fontSize: 18,
    fontWeight: '700',
    color: Cores.texto,
  },
  nomeCliente: {
    fontSize: 15,
    fontWeight: '600',
    color: Cores.texto,
  },
  vazio: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Cores.borda,
  },
  textoVazio: {
    fontSize: 14,
    color: Cores.textoSecundario,
    textAlign: 'center',
  },
});
