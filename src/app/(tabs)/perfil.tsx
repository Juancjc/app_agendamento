import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import { usePerfilLogado } from '@/hooks/use-perfil-logado';
import { sair } from '@/services/auth.service';
import { atualizarPerfil } from '@/services/perfis.service';
import { verificarSupabase, type SaudeSupabase } from '@/services/saude.service';
import { formatarTelefone, somenteDigitos, telefoneValido } from '@/utils/telefone';

type Erros = {
  nome?: string;
  telefone?: string;
};

function validar(nome: string, telefone: string): Erros {
  const erros: Erros = {};
  if (!nome.trim()) {
    erros.nome = 'O nome é obrigatório.';
  }
  if (telefone && !telefoneValido(telefone)) {
    erros.telefone = 'Digite o telefone com DDD.';
  }
  return erros;
}

// Aba Perfil (cliente e especialista): dados da conta, editar nome e telefone, e sair
export default function PerfilScreen() {
  const { usuario, perfil, recarregar } = usePerfilLogado();

  const [nome, setNome] = useState(perfil?.nome ?? '');
  const [telefone, setTelefone] = useState(formatarTelefone(perfil?.telefone ?? ''));
  const [erros, setErros] = useState<Erros>({});
  const [mensagem, setMensagem] = useState('');
  const [erroGeral, setErroGeral] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [conexao, setConexao] = useState<SaudeSupabase>({ ok: false, mensagem: 'Verificando conexão...' });

  // Confere se o servidor do Supabase está no ar
  useEffect(() => {
    let ativo = true;

    verificarSupabase().then((resultado) => {
      if (ativo) {
        setConexao(resultado);
      }
    });

    return () => {
      ativo = false;
    };
  }, []);

  async function handleSalvar() {
    if (!usuario) {
      return;
    }

    const novosErros = validar(nome, telefone);
    setErros(novosErros);
    setMensagem('');
    setErroGeral('');
    if (Object.keys(novosErros).length > 0) {
      return;
    }

    setSalvando(true);
    try {
      await atualizarPerfil(usuario.id, { nome: nome.trim(), telefone: somenteDigitos(telefone) });
      recarregar(); // as outras telas (ex.: a saudação da Home) recebem o nome novo
      setMensagem('Dados salvos!');
    } catch {
      setErroGeral('Não foi possível salvar. Tente novamente.');
    } finally {
      setSalvando(false);
    }
  }

  async function handleSair() {
    try {
      await sair();
    } finally {
      router.replace('/');
    }
  }

  if (!usuario) {
    return (
      <SafeAreaView style={[styles.tela, styles.centro]}>
        <MaterialDesignIcons name="login" size={56} color={Cores.primaria} />
        <Text style={styles.nome}>Entre na sua conta</Text>
        <Pressable
          onPress={() => router.replace('/')}
          style={({ pressed }) => [styles.botao, styles.botaoLargo, pressed && styles.pressionado]}>
          <Text style={styles.textoBotao}>Ir para o login</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const especialista = perfil?.tipo === 'especialista';
  const inicial = (perfil?.nome ?? usuario.email ?? '?').charAt(0).toUpperCase();

  return (
    <SafeAreaView style={styles.tela} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
          {/* Cabeçalho */}
          <View style={styles.cabecalho}>
            {perfil?.foto_url ? (
              <Image source={{ uri: perfil.foto_url }} style={styles.foto} />
            ) : (
              <View style={styles.foto}>
                <Text style={styles.inicial}>{inicial}</Text>
              </View>
            )}
            <Text style={styles.nome}>{perfil?.nome ?? 'Sem nome'}</Text>
            <Text style={styles.email}>{usuario.email}</Text>
            <View style={[styles.selo, especialista && styles.seloEspecialista]}>
              <MaterialDesignIcons
                name={especialista ? 'stethoscope' : 'account-outline'}
                size={14}
                color={especialista ? Cores.branco : Cores.primaria}
              />
              <Text style={[styles.textoSelo, especialista && styles.textoSeloEspecialista]}>
                {especialista ? 'Especialista' : 'Cliente'}
              </Text>
            </View>
          </View>

          {/* Dados */}
          <View style={styles.cartao}>
            <Text style={styles.tituloSecao}>Meus dados</Text>

            <CampoTexto
              rotulo="Nome completo"
              icone="account-outline"
              placeholder="Seu nome"
              autoCapitalize="words"
              value={nome}
              onChangeText={setNome}
              erro={erros.nome}
            />

            <CampoTexto
              rotulo="Telefone"
              icone="phone-outline"
              placeholder="(11) 91234-5678"
              keyboardType="phone-pad"
              maxLength={15}
              value={telefone}
              onChangeText={(texto) => setTelefone(formatarTelefone(texto))}
              erro={erros.telefone}
            />

            {mensagem ? <Text style={styles.sucesso}>{mensagem}</Text> : null}
            {erroGeral ? <Text style={styles.erroGeral}>{erroGeral}</Text> : null}

            <Pressable
              onPress={handleSalvar}
              disabled={salvando}
              style={({ pressed }) => [styles.botao, (pressed || salvando) && styles.pressionado]}>
              {salvando ? (
                <ActivityIndicator color={Cores.branco} />
              ) : (
                <Text style={styles.textoBotao}>Salvar</Text>
              )}
            </Pressable>
          </View>

          <Pressable
            onPress={handleSair}
            style={({ pressed }) => [styles.botaoSair, pressed && styles.pressionado]}>
            <MaterialDesignIcons name="logout" size={20} color={Cores.erro} />
            <Text style={styles.textoSair}>Sair da conta</Text>
          </Pressable>

          <Text style={[styles.conexao, conexao.ok && styles.conexaoOk]} accessibilityLiveRegion="polite">
            {conexao.mensagem}
          </Text>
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
  cabecalho: {
    alignItems: 'center',
    gap: 6,
  },
  foto: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Cores.primaria,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  inicial: {
    fontSize: 40,
    fontWeight: '700',
    color: Cores.branco,
  },
  nome: {
    fontSize: 22,
    fontWeight: '700',
    color: Cores.texto,
    textAlign: 'center',
  },
  email: {
    fontSize: 14,
    color: Cores.textoSecundario,
  },
  selo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Cores.primaria,
    marginTop: 4,
  },
  seloEspecialista: {
    backgroundColor: Cores.primaria,
  },
  textoSelo: {
    fontSize: 12,
    fontWeight: '600',
    color: Cores.primaria,
  },
  textoSeloEspecialista: {
    color: Cores.branco,
  },
  cartao: {
    backgroundColor: Cores.cartao,
    borderRadius: 16,
    padding: 20,
    gap: 16,
  },
  tituloSecao: {
    fontSize: 18,
    fontWeight: '700',
    color: Cores.texto,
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
    backgroundColor: Cores.primaria,
    borderRadius: 10,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoLargo: {
    alignSelf: 'stretch',
    marginTop: 12,
  },
  pressionado: {
    opacity: 0.8,
  },
  textoBotao: {
    color: Cores.branco,
    fontSize: 15,
    fontWeight: '600',
  },
  botaoSair: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Cores.erro,
  },
  textoSair: {
    color: Cores.erro,
    fontSize: 15,
    fontWeight: '600',
  },
  conexao: {
    fontSize: 12,
    color: Cores.textoSecundario,
    textAlign: 'center',
  },
  conexaoOk: {
    color: Cores.sucesso,
  },
});
