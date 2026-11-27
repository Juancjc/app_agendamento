import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Cores } from '@/constants/cores';
import { BottomTabInset } from '@/constants/theme';
import { usePerfilLogado } from '@/hooks/use-perfil-logado';
import {
  cancelarConsulta,
  listarConsultasDoCliente,
  type ConsultaDoCliente,
  type StatusConsulta,
} from '@/services/agendamentos.service';
import { exibirData, hoje } from '@/utils/datas';
import { exibirHora } from '@/utils/horarios';

type Situacao = 'carregando' | 'pronto' | 'erro';

const NOME_STATUS: Record<StatusConsulta, string> = {
  agendado: 'Agendada',
  cancelado: 'Cancelada',
  concluido: 'Concluída',
};

// Aba do cliente: as consultas que ele marcou
export default function ConsultasScreen() {
  const { usuario } = usePerfilLogado();
  const usuarioId = usuario?.id ?? null;

  const [consultas, setConsultas] = useState<ConsultaDoCliente[]>([]);
  const [situacao, setSituacao] = useState<Situacao>('carregando');
  const [cancelandoId, setCancelandoId] = useState<number | null>(null);
  const [erroGeral, setErroGeral] = useState('');

  // Recarrega sempre que a aba aparece (ex.: depois de marcar uma consulta)
  useFocusEffect(
    useCallback(() => {
      let ativo = true;

      async function carregar(id: string) {
        try {
          const lista = await listarConsultasDoCliente(id);
          if (ativo) {
            setConsultas(lista);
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

  async function handleCancelar(id: number) {
    setErroGeral('');
    setCancelandoId(id);
    try {
      await cancelarConsulta(id);
      // Atualiza só a consulta cancelada, sem buscar a lista de novo
      setConsultas((atuais) =>
        atuais.map((consulta) => (consulta.id === id ? { ...consulta, status: 'cancelado' } : consulta)),
      );
    } catch {
      setErroGeral('Não foi possível cancelar. Tente novamente.');
    } finally {
      setCancelandoId(null);
    }
  }

  // Próximas = marcadas de hoje em diante. O resto (passadas e canceladas) vai para o histórico.
  const dataDeHoje = hoje();
  const proximas = consultas.filter((consulta) => consulta.status === 'agendado' && consulta.data >= dataDeHoje);
  const historico = consultas.filter((consulta) => !proximas.includes(consulta)).reverse();

  if (situacao === 'carregando') {
    return (
      <SafeAreaView style={[styles.tela, styles.centro]}>
        <ActivityIndicator size="large" color={Cores.primaria} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.tela} edges={['top']}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View>
          <Text style={styles.titulo}>Minhas consultas</Text>
          <Text style={styles.subtitulo}>As consultas que você marcou com os especialistas.</Text>
        </View>

        {situacao === 'erro' ? (
          <View style={styles.vazio}>
            <MaterialDesignIcons name="wifi-off" size={32} color={Cores.textoSecundario} />
            <Text style={styles.textoVazio}>Não foi possível carregar as consultas.</Text>
          </View>
        ) : consultas.length === 0 ? (
          <View style={styles.vazio}>
            <MaterialDesignIcons name="calendar-blank-outline" size={32} color={Cores.textoSecundario} />
            <Text style={styles.textoVazio}>Você ainda não marcou nenhuma consulta.</Text>
            <Pressable
              onPress={() => router.navigate('/home')}
              style={({ pressed }) => [styles.botao, pressed && styles.pressionado]}>
              <Text style={styles.textoBotao}>Encontrar um especialista</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {erroGeral ? <Text style={styles.erroGeral}>{erroGeral}</Text> : null}

            <Text style={styles.tituloSecao}>Próximas</Text>
            {proximas.length === 0 ? (
              <Text style={styles.textoVazio}>Nenhuma consulta marcada para os próximos dias.</Text>
            ) : (
              proximas.map((consulta) => (
                <CartaoConsulta
                  key={consulta.id}
                  consulta={consulta}
                  cancelando={cancelandoId === consulta.id}
                  aoCancelar={() => handleCancelar(consulta.id)}
                />
              ))
            )}

            {historico.length > 0 ? (
              <>
                <Text style={styles.tituloSecao}>Histórico</Text>
                {historico.map((consulta) => (
                  <CartaoConsulta key={consulta.id} consulta={consulta} />
                ))}
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

type CartaoConsultaProps = {
  consulta: ConsultaDoCliente;
  cancelando?: boolean;
  aoCancelar?: () => void; // sem essa função, o botão de cancelar não aparece
};

function CartaoConsulta({ consulta, cancelando = false, aoCancelar }: CartaoConsultaProps) {
  const ativa = consulta.status === 'agendado';

  return (
    <View style={[styles.cartao, !ativa && styles.cartaoApagado]}>
      <View style={styles.quando}>
        <Text style={styles.data}>{exibirData(consulta.data)}</Text>
        <Text style={styles.hora}>{exibirHora(consulta.hora)}</Text>
      </View>

      <View style={styles.info}>
        <Text style={styles.clinica}>{consulta.especialista?.clinica ?? 'Clínica'}</Text>
        <Text style={styles.detalhe}>{consulta.especialista?.perfil?.nome ?? 'Especialista'}</Text>
        {consulta.especialista?.endereco ? (
          <Text style={styles.detalhe}>{consulta.especialista.endereco}</Text>
        ) : null}
        <Text style={[styles.status, ativa && styles.statusAtivo]}>{NOME_STATUS[consulta.status]}</Text>

        {aoCancelar ? (
          <Pressable
            onPress={aoCancelar}
            disabled={cancelando}
            style={({ pressed }) => [styles.botaoCancelar, pressed && styles.pressionado]}>
            {cancelando ? (
              <ActivityIndicator color={Cores.erro} />
            ) : (
              <Text style={styles.textoCancelar}>Cancelar consulta</Text>
            )}
          </Pressable>
        ) : null}
      </View>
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
  },
  conteudo: {
    padding: 20,
    gap: 16,
    paddingBottom: BottomTabInset + 24,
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
  cartao: {
    flexDirection: 'row',
    gap: 14,
    backgroundColor: Cores.cartao,
    borderRadius: 16,
    padding: 16,
  },
  cartaoApagado: {
    opacity: 0.6,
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
    fontSize: 20,
    fontWeight: '700',
    color: Cores.texto,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  clinica: {
    fontSize: 15,
    fontWeight: '600',
    color: Cores.texto,
  },
  detalhe: {
    fontSize: 13,
    color: Cores.textoSecundario,
  },
  status: {
    fontSize: 12,
    fontWeight: '600',
    color: Cores.textoSecundario,
    marginTop: 4,
  },
  statusAtivo: {
    color: Cores.sucesso,
  },
  botaoCancelar: {
    marginTop: 8,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Cores.erro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoCancelar: {
    color: Cores.erro,
    fontSize: 13,
    fontWeight: '600',
  },
  vazio: {
    alignItems: 'center',
    gap: 12,
    padding: 24,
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
  erroGeral: {
    fontSize: 13,
    color: Cores.erro,
    textAlign: 'center',
  },
  botao: {
    alignSelf: 'stretch',
    backgroundColor: Cores.primaria,
    borderRadius: 10,
    height: 48,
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
});
