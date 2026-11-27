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

import { CampoTexto } from '@/components/campo-texto';
import { Cores } from '@/constants/cores';
import { BottomTabInset } from '@/constants/theme';
import { especialidades } from '@/data/home';
import { usuarioLogado } from '@/services/auth.service';
import { buscarEspecialistaDoUsuario, salvarDadosClinica } from '@/services/especialistas.service';
import { lerCoordenadas, type Coordenadas } from '@/utils/local';
import { lerValor, valorParaCampo } from '@/utils/valor';

// Em que situação a tela está
type Situacao = 'carregando' | 'erro' | 'pronto';

// Um erro (opcional) para cada campo que validamos
type Erros = {
  clinica?: string;
  valor?: string;
};

// Função pura: confere os campos antes de enviar
function validar(clinica: string, valor: string): Erros {
  const erros: Erros = {};
  const numero = lerValor(valor);

  if (!clinica.trim()) {
    erros.clinica = 'Informe o nome da clínica.';
  }
  if (numero !== null && (Number.isNaN(numero) || numero < 0)) {
    erros.valor = 'Digite só números, por exemplo 150 ou 150,50.';
  }
  return erros;
}

// Tela do especialista: os dados da clínica que o cliente vê nos detalhes
export default function ClinicaScreen() {
  const [situacao, setSituacao] = useState<Situacao>('carregando');
  const [especialistaId, setEspecialistaId] = useState('');
  const [local, setLocal] = useState<Coordenadas | null>(null); // null = ainda não marcou no mapa

  // Campos do formulário
  const [profissao, setProfissao] = useState('');
  const [especialidade, setEspecialidade] = useState('');
  const [clinica, setClinica] = useState('');
  const [endereco, setEndereco] = useState('');
  const [valor, setValor] = useState('');

  const [erros, setErros] = useState<Erros>({});
  const [mensagem, setMensagem] = useState('');
  const [erroGeral, setErroGeral] = useState('');
  const [salvando, setSalvando] = useState(false);

  // Roda toda vez que a aba aparece na tela
  useFocusEffect(
    useCallback(() => {
      let ativo = true;

      async function carregar() {
        try {
          const usuario = await usuarioLogado();
          const especialista = usuario ? await buscarEspecialistaDoUsuario(usuario.id) : null;
          if (!especialista) {
            throw new Error('Esta conta não é de especialista.');
          }

          if (ativo) {
            setEspecialistaId(especialista.id);
            setLocal(lerCoordenadas(especialista.latitude, especialista.longitude));
            setProfissao(especialista.profissao ?? '');
            setEspecialidade(especialista.especialidade ?? '');
            setClinica(especialista.clinica ?? '');
            setEndereco(especialista.endereco ?? '');
            setValor(valorParaCampo(especialista.valor));
            setSituacao('pronto');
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

  async function handleSalvar() {
    const novosErros = validar(clinica, valor);
    setErros(novosErros);
    setMensagem('');
    setErroGeral('');
    if (Object.keys(novosErros).length > 0) {
      return;
    }

    setSalvando(true);
    try {
      // Campo vazio vai para o banco como null
      await salvarDadosClinica(especialistaId, {
        profissao: profissao.trim() || null,
        especialidade: especialidade || null,
        clinica: clinica.trim(),
        endereco: endereco.trim() || null,
        valor: lerValor(valor),
      });
      setMensagem('Dados da clínica salvos!');
    } catch {
      setErroGeral('Não foi possível salvar. Tente novamente.');
    } finally {
      setSalvando(false);
    }
  }
  function abrirMapa() {
    router.push({
      pathname: '/local-atendimento',
      params: { especialistaId, ...local },
    });
  }
  if (situacao === 'carregando') {
    return (
      <SafeAreaView style={[styles.tela, styles.centro]}>
        <ActivityIndicator size="large" color={Cores.primaria} />
      </SafeAreaView>
    );
  }

  if (situacao === 'erro') {
    return (
      <SafeAreaView style={[styles.tela, styles.centro]}>
        <MaterialDesignIcons name="hospital-box-outline" size={56} color={Cores.primaria} />
        <Text style={styles.tituloAviso}>Não foi possível carregar</Text>
        <Text style={styles.textoAviso}>Confira a conexão e abra esta aba de novo.</Text>
        <Pressable
          onPress={() => router.replace('/home')}
          style={({ pressed }) => [styles.botao, styles.botaoAviso, pressed && styles.botaoPressionado]}>
          <Text style={styles.textoBotao}>Voltar para o início</Text>
        </Pressable>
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
            <Text style={styles.titulo}>Minha clínica</Text>
            <Text style={styles.subtitulo}>
              Esses dados aparecem para o cliente nos detalhes do seu perfil.
            </Text>
          </View>

          <View style={styles.cartao}>
            <Text style={styles.tituloSecao}>Dados da clínica</Text>

            <CampoTexto
              rotulo="Nome da clínica"
              icone="hospital-building"
              placeholder="Clínica MyFisio"
              autoCapitalize="words"
              value={clinica}
              onChangeText={setClinica}
              erro={erros.clinica}
            />

            <CampoTexto
              rotulo="Profissão"
              icone="briefcase-outline"
              placeholder="Fisioterapeuta"
              autoCapitalize="words"
              value={profissao}
              onChangeText={setProfissao}
            />

            <View style={styles.campo}>
              <Text style={styles.rotulo}>Especialidade</Text>
              <View style={styles.chips}>
                {especialidades.map((item) => {
                  const selecionada = item.nome === especialidade;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => setEspecialidade(selecionada ? '' : item.nome)}
                      style={[styles.chip, selecionada && styles.chipSelecionado]}>
                      <MaterialDesignIcons
                        name={item.icone}
                        size={16}
                        color={selecionada ? Cores.branco : item.cor}
                      />
                      <Text style={[styles.textoChip, selecionada && styles.textoChipSelecionado]}>
                        {item.nome}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <CampoTexto
              rotulo="Endereço"
              icone="map-marker-outline"
              placeholder="Av. Paulista, 1000 - Bela Vista"
              value={endereco}
              onChangeText={setEndereco}
            />

            <CampoTexto
              rotulo="Valor da consulta (R$)"
              icone="cash"
              placeholder="150,00"
              keyboardType="decimal-pad"
              value={valor}
              onChangeText={setValor}
              onSubmitEditing={handleSalvar}
              erro={erros.valor}
            />

            {mensagem ? <Text style={styles.sucesso}>{mensagem}</Text> : null}
            {erroGeral ? <Text style={styles.erroGeral}>{erroGeral}</Text> : null}

            <Pressable
              onPress={handleSalvar}
              disabled={salvando}
              style={({ pressed }) => [
                styles.botao,
                (pressed || salvando) && styles.botaoPressionado,
              ]}>
              {salvando ? (
                <ActivityIndicator color={Cores.branco} />
              ) : (
                <>
                  <MaterialDesignIcons name="content-save-outline" size={20} color={Cores.branco} />
                  <Text style={styles.textoBotao}>Salvar dados</Text>
                </>
              )}
            </Pressable>
          </View>

          <View style={styles.cartao}>
            <Text style={styles.tituloSecao}>Local de atendimento</Text>
            <Text style={styles.subtitulo}>
              {local ? 'Local salvo no mapa.' : 'Ainda não marcado no mapa.'}
            </Text>

            <Pressable
                onPress={abrirMapa}
                style={({ pressed }) => [styles.botao, pressed && styles.botaoPressionado]}>
              <MaterialDesignIcons name="map-marker-radius-outline" size={20} color={Cores.branco} />
              <Text style={styles.textoBotao}>{local ? 'Alterar no mapa' : 'Marcar no mapa'}</Text>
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
  centro: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 32,
  },
  flex: {
    flex: 1,
  },
  conteudo: {
    padding: 20,
    gap: 20,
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
  campo: {
    gap: 6,
  },
  rotulo: {
    fontSize: 13,
    fontWeight: '600',
    color: Cores.texto,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Cores.borda,
    backgroundColor: Cores.branco,
  },
  chipSelecionado: {
    backgroundColor: Cores.primaria,
    borderColor: Cores.primaria,
  },
  textoChip: {
    fontSize: 13,
    color: Cores.texto,
  },
  textoChipSelecionado: {
    color: Cores.branco,
    fontWeight: '600',
  },
  sucesso: {
    fontSize: 13,
    color: Cores.sucesso,
    textAlign: 'center',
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
