import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ItemHorario } from '@/components/agenda/item-horario';
import { SeletorDias } from '@/components/agenda/seletor-dias';
import { CampoTexto } from '@/components/campo-texto';
import { Cores } from '@/constants/cores';
import { nomeDoDia, type DiaSemana } from '@/constants/dias-semana';
import { BottomTabInset } from '@/constants/theme';
import { usuarioLogado } from '@/services/auth.service';
import { buscarEspecialistaDoUsuario } from '@/services/especialistas.service';
import { criarHorario, deletarHorario, listarHorarios } from '@/services/horarios.service';
import { formatarHora, horaValida, temConflito, type Horario } from '@/utils/horarios';

// Em que situação a tela está: cada uma mostra uma coisa diferente
type Situacao = 'carregando' | 'deslogado' | 'cliente' | 'erro' | 'especialista';

// Um erro (opcional) para cada campo do formulário
type Erros = {
  inicio?: string;
  fim?: string;
};

// Função pura: confere o formato, a ordem e o conflito com os horários do mesmo dia
function validar(inicio: string, fim: string, horariosDoDia: Horario[]): Erros {
  const erros: Erros = {};

  if (!horaValida(inicio)) {
    erros.inicio = 'Use HH:MM (ex.: 08:00).';
  }
  if (!horaValida(fim)) {
    erros.fim = 'Use HH:MM (ex.: 12:00).';
  }
  if (erros.inicio || erros.fim) {
    return erros;
  }

  if (fim <= inicio) {
    erros.fim = 'Precisa ser depois do início.';
  } else if (temConflito(inicio, fim, horariosDoDia)) {
    erros.fim = 'Bate com outro horário do dia.';
  }

  return erros;
}

// O Supabase devolve as mensagens em inglês: traduzimos as mais comuns
function traduzirErro(mensagem: string) {
  const texto = mensagem.toLowerCase();

  if (texto.includes('row-level security') || texto.includes('sem permissão')) {
    return 'Você não tem permissão para alterar estes horários.';
  }
  if (texto.includes('check constraint')) {
    return 'Horário inválido. Confira o início e o fim.';
  }
  if (texto.includes('network') || texto.includes('fetch')) {
    return 'Sem conexão com a internet.';
  }
  return 'Não foi possível salvar. Tente novamente.';
}

// O que mostrar quando o formulário não aparece
const AVISOS = {
  deslogado: {
    icone: 'login',
    titulo: 'Entre na sua conta',
    texto: 'Faça login como especialista para cadastrar seus horários.',
  },
  cliente: {
    icone: 'account-clock-outline',
    titulo: 'Área do especialista',
    texto: 'Aqui o especialista cadastra os dias e horários em que atende.',
  },
  erro: {
    icone: 'wifi-off',
    titulo: 'Não foi possível carregar',
    texto: 'Confira a conexão com o Supabase e abra esta aba de novo.',
  },
} as const;

export default function AgendaScreen() {
  // Quem está usando a tela
  const [situacao, setSituacao] = useState<Situacao>('carregando');
  const [especialistaId, setEspecialistaId] = useState('');

  // Dados da agenda
  const [horarios, setHorarios] = useState<Horario[]>([]);
  const [diaSelecionado, setDiaSelecionado] = useState<DiaSemana>('segunda');

  // Formulário
  const [inicio, setInicio] = useState('');
  const [fim, setFim] = useState('');
  const [erros, setErros] = useState<Erros>({});
  const [erroGeral, setErroGeral] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [removendoId, setRemovendoId] = useState<number | null>(null);

  // Roda toda vez que a aba Agenda aparece na tela
  useFocusEffect(
    useCallback(() => {
      let ativo = true;

      async function carregar() {
        try {
          const usuario = await usuarioLogado();
          if (!usuario) {
            if (ativo) {
              setSituacao('deslogado');
            }
            return;
          }

          const especialista = await buscarEspecialistaDoUsuario(usuario.id);
          if (!especialista) {
            if (ativo) {
              setSituacao('cliente');
            }
            return;
          }

          const lista = await listarHorarios(especialista.id);
          if (ativo) {
            setEspecialistaId(especialista.id);
            setHorarios(lista);
            setSituacao('especialista');
          }
        } catch {
          if (ativo) {
            setSituacao('erro');
          }
        }
      }

      carregar();

      // Se a pessoa sair da aba antes da resposta chegar, a resposta é ignorada
      return () => {
        ativo = false;
      };
    }, []),
  );

  // Valores calculados a partir do estado (não precisam de useState)
  const horariosDoDia = horarios
    .filter((horario) => horario.dia_semana === diaSelecionado)
    .sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio));
  const diasComHorario = horarios.map((horario) => horario.dia_semana);

  function trocarDia(dia: DiaSemana) {
    setDiaSelecionado(dia);
    setErros({});
    setErroGeral('');
  }

  async function handleAdicionar() {
    const novosErros = validar(inicio, fim, horariosDoDia);
    setErros(novosErros);
    setErroGeral('');

    if (Object.keys(novosErros).length > 0) {
      return;
    }

    setSalvando(true);
    try {
      const novo = await criarHorario(especialistaId, diaSelecionado, inicio, fim);
      setHorarios((atuais) => [...atuais, novo]);
      setInicio('');
      setFim('');
    } catch (erro) {
      setErroGeral(traduzirErro(erro instanceof Error ? erro.message : ''));
    } finally {
      setSalvando(false);
    }
  }

  async function handleRemover(id: number) {
    setErroGeral('');
    setRemovendoId(id);
    try {
      await deletarHorario(id);
      setHorarios((atuais) => atuais.filter((horario) => horario.id !== id));
    } catch (erro) {
      setErroGeral(traduzirErro(erro instanceof Error ? erro.message : ''));
    } finally {
      setRemovendoId(null);
    }
  }

  if (situacao === 'carregando') {
    return (
      <SafeAreaView style={[styles.tela, styles.centro]}>
        <ActivityIndicator size="large" color={Cores.primaria} />
      </SafeAreaView>
    );
  }

  if (situacao !== 'especialista') {
    const aviso = AVISOS[situacao];

    return (
      <SafeAreaView style={[styles.tela, styles.centro]}>
        <MaterialDesignIcons name={aviso.icone} size={56} color={Cores.primaria} />
        <Text style={styles.tituloAviso}>{aviso.titulo}</Text>
        <Text style={styles.textoAviso}>{aviso.texto}</Text>

        {situacao === 'deslogado' ? (
          <Pressable
            onPress={() => router.replace('/')}
            style={({ pressed }) => [
              styles.botao,
              styles.botaoAviso,
              pressed && styles.botaoPressionado,
            ]}>
            <Text style={styles.textoBotao}>Ir para o login</Text>
          </Pressable>
        ) : null}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.tela} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
          <View>
            <Text style={styles.titulo}>Meus horários</Text>
            <Text style={styles.subtitulo}>
              Escolha um dia e cadastre os horários em que você atende.
            </Text>
          </View>

          <SeletorDias
            selecionado={diaSelecionado}
            aoSelecionar={trocarDia}
            diasComHorario={diasComHorario}
          />

          <View style={styles.secao}>
            <Text style={styles.tituloSecao}>{nomeDoDia(diaSelecionado)}</Text>

            {horariosDoDia.length === 0 ? (
              <View style={styles.vazio}>
                <MaterialDesignIcons
                  name="calendar-remove-outline"
                  size={32}
                  color={Cores.textoSecundario}
                />
                <Text style={styles.textoVazio}>Nenhum horário neste dia.</Text>
              </View>
            ) : (
              horariosDoDia.map((horario) => (
                <ItemHorario
                  key={horario.id}
                  horario={horario}
                  aoRemover={() => handleRemover(horario.id)}
                  removendo={removendoId === horario.id}
                />
              ))
            )}
          </View>

          <View style={styles.cartao}>
            <Text style={styles.tituloSecao}>Novo horário</Text>

            <View style={styles.linhaCampos}>
              <View style={styles.flex}>
                <CampoTexto
                  rotulo="Início"
                  icone="clock-start"
                  placeholder="08:00"
                  keyboardType="number-pad"
                  maxLength={5}
                  value={inicio}
                  onChangeText={(texto) => setInicio(formatarHora(texto))}
                  erro={erros.inicio}
                />
              </View>
              <View style={styles.flex}>
                <CampoTexto
                  rotulo="Fim"
                  icone="clock-end"
                  placeholder="12:00"
                  keyboardType="number-pad"
                  maxLength={5}
                  value={fim}
                  onChangeText={(texto) => setFim(formatarHora(texto))}
                  onSubmitEditing={handleAdicionar}
                  erro={erros.fim}
                />
              </View>
            </View>

            {erroGeral ? <Text style={styles.erroGeral}>{erroGeral}</Text> : null}

            <Pressable
              onPress={handleAdicionar}
              disabled={salvando}
              style={({ pressed }) => [
                styles.botao,
                (pressed || salvando) && styles.botaoPressionado,
              ]}>
              {salvando ? (
                <ActivityIndicator color={Cores.branco} />
              ) : (
                <>
                  <MaterialDesignIcons name="plus" size={20} color={Cores.branco} />
                  <Text style={styles.textoBotao}>Adicionar horário</Text>
                </>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: Cores.fundo,
  },
  flex: {
    flex: 1,
  },
  centro: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  conteudo: {
    padding: 20,
    gap: 24,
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
  secao: {
    gap: 12,
  },
  tituloSecao: {
    fontSize: 18,
    fontWeight: '700',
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
  },
  cartao: {
    backgroundColor: Cores.cartao,
    borderRadius: 16,
    padding: 20,
    gap: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  linhaCampos: {
    flexDirection: 'row',
    gap: 12,
  },
  erroGeral: {
    fontSize: 13,
    color: Cores.erro,
    textAlign: 'center',
  },
  botao: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: Cores.primaria,
    borderRadius: 10,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoAviso: {
    alignSelf: 'stretch',
    marginTop: 12,
  },
  botaoPressionado: {
    opacity: 0.8,
  },
  textoBotao: {
    color: Cores.branco,
    fontSize: 15,
    fontWeight: '600',
  },
  tituloAviso: {
    fontSize: 20,
    fontWeight: '700',
    color: Cores.texto,
    textAlign: 'center',
  },
  textoAviso: {
    fontSize: 14,
    color: Cores.textoSecundario,
    textAlign: 'center',
  },
});
