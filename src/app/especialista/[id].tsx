import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Cores } from '@/constants/cores';
import { DIAS_SEMANA } from '@/constants/dias-semana';
import { buscarEspecialista, type Especialista } from '@/services/especialistas.service';
import { listarHorarios } from '@/services/horarios.service';
import { exibirHora, type Horario } from '@/utils/horarios';
import { formatarTelefone } from '@/utils/telefone';
import { exibirValor } from '@/utils/valor';

type NomeIcone = ComponentProps<typeof MaterialDesignIcons>['name'];

type Situacao = 'carregando' | 'pronto' | 'naoEncontrado' | 'erro';

// Detalhes de um especialista (o cliente chega aqui pelo botão "Detalhes" da Home)
export default function EspecialistaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [especialista, setEspecialista] = useState<Especialista | null>(null);
  const [horarios, setHorarios] = useState<Horario[]>([]);
  const [situacao, setSituacao] = useState<Situacao>('carregando');

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        const [dados, lista] = await Promise.all([buscarEspecialista(id), listarHorarios(id)]);
        if (ativo) {
          setEspecialista(dados);
          setHorarios(lista);
          setSituacao(dados ? 'pronto' : 'naoEncontrado');
        }
      } catch {
        if (ativo) {
          setSituacao('erro');
        }
      }
    }

    carregar();

    return () => {
      ativo = false;
    };
  }, [id]);

  function voltar() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/home');
    }
  }

  if (situacao !== 'pronto' || !especialista) {
    return (
      <SafeAreaView style={[styles.tela, styles.centro]}>
        {situacao === 'carregando' ? (
          <ActivityIndicator size="large" color={Cores.primaria} />
        ) : (
          <>
            <MaterialDesignIcons name="account-question-outline" size={56} color={Cores.primaria} />
            <Text style={styles.textoAviso}>
              {situacao === 'erro' ? 'Não foi possível carregar.' : 'Especialista não encontrado.'}
            </Text>
            <Pressable onPress={voltar} style={({ pressed }) => [styles.botao, pressed && styles.pressionado]}>
              <Text style={styles.textoBotao}>Voltar</Text>
            </Pressable>
          </>
        )}
      </SafeAreaView>
    );
  }

  const nome = especialista.perfil?.nome ?? 'Especialista';
  const foto = especialista.perfil?.foto_url;
  const telefone = especialista.perfil?.telefone;

  // Os dias da semana que têm horário, na ordem de domingo a sábado
  const dias = DIAS_SEMANA.map((dia) => ({
    nome: dia.nome,
    horarios: horarios
      .filter((horario) => horario.dia_semana === dia.valor)
      .sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio)),
  })).filter((dia) => dia.horarios.length > 0);

  return (
    <SafeAreaView style={styles.tela} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Pressable
          onPress={voltar}
          hitSlop={8}
          style={styles.voltar}
          accessibilityRole="button"
          accessibilityLabel="Voltar">
          <MaterialDesignIcons name="arrow-left" size={24} color={Cores.texto} />
        </Pressable>

        {/* Cabeçalho */}
        <View style={styles.cabecalho}>
          {foto ? (
            <Image source={{ uri: foto }} style={styles.foto} />
          ) : (
            <View style={styles.foto}>
              <Text style={styles.inicial}>{nome.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <Text style={styles.nome}>{nome}</Text>
          <Text style={styles.profissao}>
            {[especialista.profissao, especialista.especialidade].filter(Boolean).join(' · ')}
          </Text>
        </View>

        {/* Clínica */}
        <View style={styles.cartao}>
          <Text style={styles.tituloSecao}>{especialista.clinica ?? 'Clínica'}</Text>
          <Linha icone="map-marker-outline" texto={especialista.endereco ?? 'Endereço não informado'} />
          <Linha icone="cash" texto={exibirValor(especialista.valor)} />
          {telefone ? <Linha icone="phone-outline" texto={formatarTelefone(telefone)} /> : null}
        </View>

        {/*
          AULA DO MAPA: aqui pode entrar um mapa pequeno com o pino da clínica
          (especialista.latitude e especialista.longitude).
        */}

        {/* Horários */}
        <View style={styles.cartao}>
          <Text style={styles.tituloSecao}>Horários de atendimento</Text>
          {dias.length === 0 ? (
            <Text style={styles.textoAviso}>Este especialista ainda não cadastrou horários.</Text>
          ) : (
            dias.map((dia) => (
              <View key={dia.nome} style={styles.dia}>
                <Text style={styles.nomeDia}>{dia.nome}</Text>
                <Text style={styles.horasDia}>
                  {dia.horarios
                    .map((horario) => `${exibirHora(horario.hora_inicio)} às ${exibirHora(horario.hora_fim)}`)
                    .join('  ·  ')}
                </Text>
              </View>
            ))
          )}
        </View>

          <Pressable
              onPress={() => router.push({ pathname: '/agendar/[id]', params: { id: especialista.id } })}
              disabled={dias.length === 0}
              style={({ pressed }) => [styles.botao, (pressed || dias.length === 0) && styles.pressionado]}>
              <Text style={styles.textoBotao}>Agendar horário</Text>
          </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

type LinhaProps = {
  icone: NomeIcone;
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
    padding: 32,
  },
  conteudo: {
    padding: 20,
    gap: 20,
  },
  voltar: {
    alignSelf: 'flex-start',
  },
  cabecalho: {
    alignItems: 'center',
    gap: 6,
  },
  foto: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Cores.primaria,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  inicial: {
    fontSize: 48,
    fontWeight: '700',
    color: Cores.branco,
  },
  nome: {
    fontSize: 22,
    fontWeight: '700',
    color: Cores.texto,
    textAlign: 'center',
  },
  profissao: {
    fontSize: 14,
    color: Cores.primaria,
  },
  cartao: {
    backgroundColor: Cores.cartao,
    borderRadius: 16,
    padding: 20,
    gap: 12,
  },
  tituloSecao: {
    fontSize: 18,
    fontWeight: '700',
    color: Cores.texto,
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
  dia: {
    gap: 2,
  },
  nomeDia: {
    fontSize: 14,
    fontWeight: '600',
    color: Cores.texto,
  },
  horasDia: {
    fontSize: 14,
    color: Cores.textoSecundario,
  },
  textoAviso: {
    fontSize: 14,
    color: Cores.textoSecundario,
    textAlign: 'center',
  },
  botao: {
    alignSelf: 'stretch',
    backgroundColor: Cores.primaria,
    borderRadius: 10,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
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
