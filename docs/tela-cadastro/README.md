# Aula: Tela de Cadastro e Login 📝

Passo a passo para criar a tela de **cadastro de usuário** do app de agendamento, fazer o **login de verdade** e mostrar os **dados de quem está logado**, usando **Expo Router** para a navegação e **Supabase Auth** para as contas.

Ao final da aula, o botão **"Cadastre-se"** da tela de login abre uma tela nova, que valida os dados, cria a conta no Supabase e grava o perfil do usuário na tabela `perfis`. Depois de confirmar o e-mail, o usuário entra pelo login, continua logado ao abrir o app de novo e vê o **próprio nome** na Home, com um botão para sair.

A aula é dividida em três partes:

1. **[Parte 1: Front-end](#parte-1-front-end)** (Passos 1 a 6): a tela de cadastro completa (layout, navegação e validação), ainda **sem** Supabase.
2. **[Parte 2: Back-end](#parte-2-back-end-supabase)** (Passos 7 a 12): conectar a tela ao Supabase para criar a conta de verdade.
3. **[Parte 3: Login e dados do usuário](#parte-3-login-e-dados-do-usuário)** (Passos 13 a 17): o login chama o Supabase e a Home mostra os dados do perfil.

## O que você vai aprender

- Criar uma rota nova com **file-based routing** (`src/app/cadastro.tsx` → `/cadastro`)
- Navegar entre telas com `router.push`, `router.replace` e `router.back`
- Criar um **componente reutilizável** com props tipadas (`CampoTexto`)
- Controlar formulários com `useState`
- **Validar** os dados antes de enviar
- Chamar uma função **assíncrona** (`async/await`) com `try/catch/finally`
- Mostrar **carregando**, **erro** e **sucesso** na tela (renderização condicional)
- Usar um **trigger** no banco para criar o perfil automaticamente
- Testar a **confirmação de e-mail** localmente com o **Mailpit**
- Fazer **login** com `signInWithPassword` e **continuar logado** ao abrir o app de novo
- Criar um **hook próprio** (`usePerfilLogado`) para buscar os dados de quem está logado
- Mostrar os dados do usuário na Home e **sair** da conta (`signOut`)

## Resultado final

```
┌───────────────────────────────────┐
│ ←                                 │
│                                   │
│ Crie sua conta                    │
│ Cadastre-se para agendar com o    │
│ seu Especialista                  │
│ ┌───────────────────────────────┐ │
│ │ Nome completo                 │ │
│ │ ┌───────────────────────────┐ │ │
│ │ │ (ícone)  Seu nome         │ │ │
│ │ └───────────────────────────┘ │ │
│ │ E-mail                        │ │
│ │ ┌───────────────────────────┐ │ │
│ │ │ (ícone)  seuemail@...     │ │ │
│ │ └───────────────────────────┘ │ │
│ │ Senha                         │ │
│ │ ┌───────────────────────────┐ │ │
│ │ │ (ícone)  ••••••     (olho)│ │ │
│ │ └───────────────────────────┘ │ │
│ │ Confirmar senha               │ │
│ │ ┌───────────────────────────┐ │ │
│ │ │ (ícone)  ••••••     (olho)│ │ │
│ │ └───────────────────────────┘ │ │
│ │ ┌───────────────────────────┐ │ │
│ │ │         Cadastrar         │ │ │
│ │ └───────────────────────────┘ │ │
│ └───────────────────────────────┘ │
│     Já tem uma conta? Entrar      │
└───────────────────────────────────┘
```

## Pré-requisitos

- Projeto rodando com `npx expo start` (veja o [README principal](../../README.md)).
- Para a Parte 2: Supabase **local** rodando (pela CLI com `supabase start` ou pelo Docker com `docker compose up -d`) e o **Studio** (painel do Supabase) aberto no navegador.
- Para a Parte 2: **Mailpit** para receber os e-mails de confirmação (configuração no Passo 9.1).

## Arquivos que vamos mexer

| Parte | Passo | Arquivo                          | O que muda                                                  |
| ----- | ----- | -------------------------------- | ----------------------------------------------------------- |
| 1     | 1     | `src/app/cadastro.tsx`           | **novo**: esqueleto da tela (rota `/cadastro`)              |
| 1     | 2     | `src/app/index.tsx`              | o link "Cadastre-se" do login passa a abrir o cadastro      |
| 1     | 3     | `src/constants/cores.ts`         | três cores novas: borda, erro e sucesso                     |
| 1     | 4     | `src/components/campo-texto.tsx` | **novo**: componente de campo reutilizável                  |
| 1     | 5 e 6 | `src/app/cadastro.tsx`           | layout completo e validação dos campos                      |
| 2     | 7     | `.env` e `src/lib/supabase.ts`   | conexão com o Supabase                                      |
| 2     | 8     | `src/services/auth.service.ts`   | função `cadastrar` (chama o `signUp`)                       |
| 2     | 9     | Supabase local + Mailpit         | confirmação de e-mail pelo Mailpit e trigger que cria o perfil |
| 2     | 10    | `src/app/cadastro.tsx`           | o botão "Cadastrar" passa a chamar o Supabase               |
| 3     | 13    | `src/services/auth.service.ts`   | função `usuarioLogado` (quem está logado?)                  |
| 3     | 14    | `src/app/index.tsx`              | login de verdade com `CampoTexto`, validação e Supabase     |
| 3     | 15    | `src/services/perfis.service.ts` | tipo `Perfil` e limpeza de dois imports sem uso             |
| 3     | 15    | `src/hooks/use-perfil-logado.ts` | **novo**: hook que busca o perfil de quem está logado       |
| 3     | 16    | `src/components/home/saudacao.tsx` e `src/app/(tabs)/home.tsx` | nome, foto (ou inicial) e botão sair na Home |

## Como o cadastro funciona

```mermaid
flowchart TD
    A[Tela de login] -->|"Cadastre-se"| B[Tela de cadastro]
    B --> C{Campos válidos?}
    C -->|não| B
    C -->|sim| D["supabase.auth.signUp()"]
    D -->|erro| E[Mostra a mensagem de erro]
    D -->|sucesso| F["Cartão: confirme seu e-mail"]
    D -.->|trigger no banco| H[(tabela perfis)]
    D -.->|envia o e-mail| M[Mailpit]
    M -->|clicar no link| N[Conta confirmada]
    N --> A
```

---

# Parte 1: Front-end

Nesta parte construímos **toda a tela** sem falar com o servidor. Assim dá para focar em layout, navegação e estado, e testar tudo sem depender de internet ou de conta no Supabase.

## Passo 1: Criar a rota `/cadastro`

No Expo Router, **todo arquivo dentro de `src/app/` vira uma tela**. Crie o arquivo `src/app/cadastro.tsx` com um esqueleto simples:

```tsx
import { StyleSheet, Text, View } from 'react-native';

export default function CadastroScreen() {
  return (
    <View style={styles.tela}>
      <Text>Tela de cadastro</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
```

Pontos importantes:

- O nome do arquivo define a rota: `cadastro.tsx` → `/cadastro`.
- A tela **precisa** ser o `export default` do arquivo.
- Não precisa registrar a tela em lugar nenhum. O `<Stack>` do `src/app/_layout.tsx` já encontra a rota sozinho, e como ele usa `headerShown: false`, a tela aparece sem cabeçalho.

**Teste:** com o app aberto no navegador (tecla `w` no terminal do Expo), acesse `http://localhost:8081/cadastro`.

## Passo 2: Ligar o botão "Cadastre-se" do login

Hoje o "Cadastre-se" em `src/app/index.tsx` chama `handleLogin` e vai direto para a Home. Troque pelo `router.push`:

```tsx
// src/app/index.tsx (no rodapé da tela)
<View style={styles.footer}>
  <Text style={styles.footerText}>Não tem uma conta? </Text>
  <Pressable onPress={() => router.push('/cadastro')}>
    <Text style={styles.link}>Cadastre-se</Text>
  </Pressable>
</View>
```

O `router` já está importado no arquivo (`import { router } from 'expo-router'`).

| Função                | O que faz                                                        | Quando usar                          |
| --------------------- | ---------------------------------------------------------------- | ------------------------------------ |
| `router.push('/x')`   | **empilha** a tela nova: dá para voltar                          | login → cadastro                     |
| `router.replace('/x')`| **troca** a tela atual: não dá para voltar                       | cadastro concluído → home            |
| `router.back()`       | volta para a tela anterior da pilha                              | botão "voltar"                       |

> **TypeScript reclamou de `'/cadastro'`?** O projeto usa *typed routes* (`"typedRoutes": true` no `app.json`): os tipos das rotas são gerados pelo `npx expo start`. Se ele já estava rodando antes de você criar o arquivo, pare (`Ctrl + C`) e rode de novo.

**Teste:** na tela de login, toque em "Cadastre-se". Deve abrir a tela "Tela de cadastro".

## Passo 3: Adicionar cores na paleta

A paleta do app fica centralizada em `src/constants/cores.ts`. Adicione três cores no final do objeto:

```ts
// Paleta de cores do app, centralizada para reaproveitar em todos os componentes
export const Cores = {
  primaria: '#1A7FE8',
  fundo: '#E3EAF2',
  cartao: '#F4F7FA',
  campo: '#DCE5EE',
  texto: '#14213D',
  textoSecundario: '#6B7280',
  estrela: '#F5B301',
  branco: '#FFFFFF',
  borda: '#CBD4DF', // novo: borda dos campos
  erro: '#DC2626', // novo: mensagens e borda de erro
  sucesso: '#15803D', // novo: ícone de sucesso
} as const;
```

## Passo 4: Criar o componente `CampoTexto`

Na tela de login, cada campo repete o mesmo bloco (rótulo + caixa + ícone + input). O cadastro tem **quatro** campos, então vamos criar um componente para não repetir código.

Crie `src/components/campo-texto.tsx`:

```tsx
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Cores } from '@/constants/cores';

// Pega o tipo dos nomes de ícone direto do componente: assim o TypeScript avisa se o nome não existir
type NomeIcone = ComponentProps<typeof MaterialDesignIcons>['name'];

// Recebe todas as props normais de um TextInput + as nossas
type CampoTextoProps = TextInputProps & {
  rotulo: string;
  icone: NomeIcone;
  erro?: string;
  senha?: boolean;
};

// Campo de formulário: rótulo em cima, ícone à esquerda, olho para senha e mensagem de erro embaixo
export function CampoTexto({ rotulo, icone, erro, senha = false, ...inputProps }: CampoTextoProps) {
  const [mostrarSenha, setMostrarSenha] = useState(false);

  return (
    <View style={styles.campo}>
      <Text style={styles.rotulo}>{rotulo}</Text>

      <View style={[styles.caixa, erro ? styles.caixaComErro : null]}>
        <MaterialDesignIcons name={icone} size={20} color={Cores.primaria} />

        <TextInput
          style={styles.input}
          placeholderTextColor={Cores.textoSecundario}
          secureTextEntry={senha && !mostrarSenha}
          {...inputProps}
        />

        {senha && (
          <Pressable
            onPress={() => setMostrarSenha((valorAtual) => !valorAtual)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}>
            <MaterialDesignIcons
              name={mostrarSenha ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={Cores.textoSecundario}
            />
          </Pressable>
        )}
      </View>

      {erro ? <Text style={styles.erro}>{erro}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  campo: {
    gap: 4,
  },
  rotulo: {
    fontSize: 13,
    fontWeight: '600',
    color: Cores.texto,
  },
  caixa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Cores.branco,
    borderWidth: 1,
    borderColor: Cores.borda,
    borderRadius: 10,
    paddingHorizontal: 16,
    height: 48,
  },
  caixaComErro: {
    borderColor: Cores.erro,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: Cores.texto,
  },
  erro: {
    fontSize: 12,
    color: Cores.erro,
  },
});
```

O que explicar neste passo:

- **`TextInputProps & { ... }`**: o componente aceita tudo que um `TextInput` aceita (`value`, `onChangeText`, `placeholder`, `keyboardType`...) **mais** as nossas props (`rotulo`, `icone`, `erro`, `senha`).
- **`...inputProps`** (rest/spread): separa as nossas props e repassa "o resto" direto para o `TextInput`. Como ele vem **depois** de `secureTextEntry` e `placeholderTextColor`, quem usa o componente ainda pode sobrescrever esses valores.
- **Estado local**: `mostrarSenha` vive dentro do componente. Cada campo de senha tem o seu próprio olho, independente dos outros.
- **Renderização condicional**: `{senha && (...)}` só desenha o olho em campos de senha, e `{erro ? ... : null}` só mostra o texto vermelho quando existe erro.
- **`NomeIcone`**: em vez de `string`, usamos o tipo dos nomes que o pacote de ícones aceita. Se alguém digitar um ícone que não existe, o TypeScript avisa. Os nomes podem ser pesquisados em https://pictogrammers.com/library/mdi/.
- **Acessibilidade**: `accessibilityRole` e `accessibilityLabel` fazem o leitor de tela anunciar "Mostrar senha, botão". O `hitSlop` aumenta a área de toque do ícone.

## Passo 5: Montar o layout da tela

Agora substitua **todo** o conteúdo de `src/app/cadastro.tsx`. Nesta versão a tela já tem o visual completo, mas o botão só escreve no terminal:

```tsx
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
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
import { MaxContentWidth, Spacing } from '@/constants/theme';

export default function CadastroScreen() {
  // Valores digitados
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');

  // Se veio do login, volta. Se abriu direto (ex.: web), substitui pela tela de login.
  function voltarParaLogin() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  function handleCadastrar() {
    // Por enquanto só mostra no terminal. Nos próximos passos vamos validar e enviar ao Supabase.
    console.log('Cadastrar:', nome, email);
  }

  return (
    <SafeAreaView style={styles.tela}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
          <Pressable
            onPress={voltarParaLogin}
            hitSlop={8}
            style={styles.voltar}
            accessibilityRole="button"
            accessibilityLabel="Voltar">
            <MaterialDesignIcons name="arrow-left" size={24} color={Cores.texto} />
          </Pressable>

          <View>
            <Text style={styles.titulo}>Crie sua conta</Text>
            <Text style={styles.subtitulo}>
              Cadastre-se para agendar com o seu <Text style={styles.destaque}>Especialista</Text>
            </Text>
          </View>

          <View style={styles.cartao}>
            <CampoTexto
              rotulo="Nome completo"
              icone="account-outline"
              placeholder="Seu nome"
              autoCapitalize="words"
              autoComplete="name"
              value={nome}
              onChangeText={setNome}
            />

            <CampoTexto
              rotulo="E-mail"
              icone="email-outline"
              placeholder="seuemail@exemplo.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              value={email}
              onChangeText={setEmail}
            />

            <CampoTexto
              rotulo="Senha"
              icone="lock-outline"
              placeholder="Mínimo de 6 caracteres"
              senha
              autoComplete="new-password"
              value={senha}
              onChangeText={setSenha}
            />

            <CampoTexto
              rotulo="Confirmar senha"
              icone="lock-check-outline"
              placeholder="Repita a senha"
              senha
              autoComplete="new-password"
              value={confirmarSenha}
              onChangeText={setConfirmarSenha}
              onSubmitEditing={handleCadastrar}
            />

            <Pressable
              onPress={handleCadastrar}
              style={({ pressed }) => [styles.botao, pressed && styles.botaoPressionado]}>
              <Text style={styles.textoBotao}>Cadastrar</Text>
            </Pressable>
          </View>

          <View style={styles.rodape}>
            <Text style={styles.textoRodape}>Já tem uma conta? </Text>
            <Pressable onPress={voltarParaLogin}>
              <Text style={styles.link}>Entrar</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Já deixamos prontos os estilos do Passo 10 (mensagem de erro e cartão de sucesso)
const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: Cores.fundo,
  },
  flex: {
    flex: 1,
  },
  conteudo: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.four,
    width: '100%',
    maxWidth: MaxContentWidth / 2,
    alignSelf: 'center',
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
    marginTop: Spacing.one,
  },
  destaque: {
    color: Cores.primaria,
    fontWeight: '700',
  },
  cartao: {
    backgroundColor: Cores.cartao,
    borderRadius: Spacing.three,
    padding: Spacing.four,
    gap: Spacing.three,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cartaoSucesso: {
    alignItems: 'center',
  },
  tituloSucesso: {
    fontSize: 20,
    fontWeight: '700',
    color: Cores.texto,
  },
  textoSucesso: {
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
  botaoPressionado: {
    opacity: 0.8,
  },
  textoBotao: {
    color: Cores.branco,
    fontSize: 15,
    fontWeight: '600',
  },
  rodape: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  textoRodape: {
    fontSize: 13,
    color: Cores.textoSecundario,
  },
  link: {
    fontSize: 13,
    fontWeight: '600',
    color: Cores.primaria,
  },
});
```

O que explicar neste passo:

- **Componente controlado**: cada campo tem um `useState`. O `value` mostra o estado e o `onChangeText` atualiza o estado a cada letra digitada.
- **`SafeAreaView`**: evita que o conteúdo fique embaixo do notch e da barra de status.
- **`KeyboardAvoidingView` + `ScrollView`**: o teclado não cobre os campos e dá para rolar em telas pequenas. O `keyboardShouldPersistTaps="handled"` faz o botão funcionar no **primeiro** toque mesmo com o teclado aberto.
- **Props do teclado**: `keyboardType="email-address"` mostra o `@` no teclado, `autoCapitalize="none"` evita "Joao@..." com letra maiúscula e `autoComplete="new-password"` faz o gerenciador de senhas sugerir uma senha forte.
- **`voltarParaLogin`**: no celular sempre existe uma tela anterior (o login). Na web, se alguém abrir `/cadastro` direto pela URL, não existe tela para voltar, por isso o `canGoBack()`.
- **`maxWidth: MaxContentWidth / 2`**: em tablet e web o formulário não estica a tela inteira. É o mesmo padrão da tela de login.

**Teste:** digite nos campos, toque no olho das senhas e no botão "Cadastrar" (veja o `console.log` no terminal do Expo). Teste também a seta de voltar e o link "Entrar".

## Passo 6: Validar os campos

Antes de chamar o Supabase, conferimos os dados no próprio app. É mais rápido para o usuário e evita requisições à toa. O Supabase valida de novo no servidor, então a validação do app é só para a experiência do usuário, não é segurança.

**6.1** Acima do `export default function CadastroScreen()`, adicione o tipo dos erros e a função de validação:

```tsx
// Um erro (opcional) para cada campo do formulário
type Erros = {
  nome?: string;
  email?: string;
  senha?: string;
  confirmarSenha?: string;
};

// texto@texto.texto (validação simples, o Supabase valida de novo no servidor)
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Função pura: recebe os valores e devolve os erros encontrados
function validar(nome: string, email: string, senha: string, confirmarSenha: string): Erros {
  const erros: Erros = {};

  if (nome.trim().length < 3) {
    erros.nome = 'Informe seu nome completo.';
  }
  if (!REGEX_EMAIL.test(email.trim())) {
    erros.email = 'Informe um e-mail válido.';
  }
  if (senha.length < 6) {
    erros.senha = 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (confirmarSenha !== senha) {
    erros.confirmarSenha = 'As senhas não conferem.';
  }

  return erros;
}
```

**6.2** Dentro do componente, logo abaixo dos estados dos campos, crie o estado dos erros:

```tsx
const [erros, setErros] = useState<Erros>({});
```

**6.3** Troque o `handleCadastrar` por:

```tsx
function handleCadastrar() {
  const novosErros = validar(nome, email, senha, confirmarSenha);
  setErros(novosErros);

  // Se tiver qualquer erro, para aqui
  if (Object.keys(novosErros).length > 0) {
    return;
  }

  console.log('Formulário válido!', nome, email);
}
```

**6.4** Passe o erro de cada campo para o `CampoTexto` com a prop `erro`:

```tsx
<CampoTexto rotulo="Nome completo" /* ...props que já existiam... */ erro={erros.nome} />
<CampoTexto rotulo="E-mail" /* ... */ erro={erros.email} />
<CampoTexto rotulo="Senha" /* ... */ erro={erros.senha} />
<CampoTexto rotulo="Confirmar senha" /* ... */ erro={erros.confirmarSenha} />
```

O que explicar neste passo:

- **Função pura**: `validar` não mexe em estado nem na tela, só recebe valores e devolve um objeto. Por isso fica **fora** do componente e é fácil de testar.
- **`Object.keys(novosErros).length > 0`**: se o objeto tem alguma chave, algum campo está errado.
- O `CampoTexto` já sabe mostrar a borda vermelha e a mensagem (Passo 4). A tela só precisa passar o texto.

**Teste:** toque em "Cadastrar" com tudo vazio (os quatro campos ficam vermelhos), depois com um e-mail sem `@`, uma senha de 3 letras e senhas diferentes.

### ✅ Fim da Parte 1

O front-end está pronto: a tela abre pelo login, volta, mostra e oculta a senha e valida todos os campos. Com o formulário correto, aparece `Formulário válido!` no terminal do Expo. Só falta criar a conta de verdade.

---

# Parte 2: Back-end (Supabase)

Agora ligamos a tela ao Supabase, de baixo para cima: **conexão → função de cadastro → banco de dados → tela**.

## Passo 7: Variáveis de ambiente e cliente do Supabase

O app conversa com o Supabase por um **cliente** criado uma única vez em `src/lib/supabase.ts` (já existe no projeto). Ele lê a URL e a chave do projeto a partir do arquivo `.env`.

1. Pegue a **URL da API** e a **chave pública** (*anon* / *publishable*) do Supabase local:
   - **CLI**: rode `supabase status` (a API usa a porta `54321` por padrão);
   - **Docker**: veja o `.env` da pasta `docker` do Supabase (`ANON_KEY`; a API usa a porta `8000` por padrão).
2. Na raiz do projeto do app, crie o arquivo `.env` (copie o `.env.example`) e cole os valores:

   ```env
   # IP do computador que roda o Supabase + porta da API
   EXPO_PUBLIC_SUPABASE_URL=http://192.168.0.10:54321
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sua-chave-publica
   ```

3. Reinicie o servidor limpando o cache: `npx expo start --clear`.

> **Use o IP do computador, e não `localhost`.** O app roda no celular (ou no emulador), e para ele `localhost` é o **próprio celular**, não o computador onde o Supabase está. Descubra o IP com `ipconfig` (Windows) ou `ip a` (Linux/Mac) e deixe celular e computador na **mesma rede Wi-Fi**. Se o Supabase roda só no computador do professor, a turma toda usa o IP dele.

O cliente em `src/lib/supabase.ts`:

```ts
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const chave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !chave) {
  throw new Error("Variáveis de ambiente do Supabase não estão definidas.");
}
export const supabase = createClient(url, chave, {
  auth: {
    ...Platform.OS !== "web" ? { storage: AsyncStorage } : {},
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});
```

O que explicar neste passo:

- **Prefixo `EXPO_PUBLIC_`**: só as variáveis com esse prefixo chegam no código do app. Elas vão **dentro** do app instalado, então use apenas a chave **pública**, nunca a chave secreta (*service_role*).
- **`.env` fica fora do Git** (está no `.gitignore`). O `.env.example` mostra quais variáveis existem, sem os valores.
- **`storage: AsyncStorage`**: no celular a sessão fica salva no aparelho, e o usuário continua logado depois de fechar o app.

**Teste:** a Home já verifica a conexão. Entre pelo botão "Entrar" do login: deve aparecer **"Conexão com o Supabase verificada."**

## Passo 8: Função `cadastrar` no service

Toda conversa com o Supabase fica na pasta `src/services/`, e **não** dentro da tela. A tela só chama `cadastrar(nome, email, senha)` e não precisa saber como o Supabase funciona por dentro.

A função já existe em `src/services/auth.service.ts`. Se for criar do zero na aula, o código é este:

```ts
import { supabase } from '@/lib/supabase';

export async function cadastrar(nome: string, email: string, senha: string) {
    const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: senha,
        options: {
            data: {
                nome,
            },
        },
    });
    if (error) {
        throw new Error(error.message);
    }

    return data;
}
```

O que explicar neste passo:

- **`supabase.auth.signUp`** cria o usuário no **Supabase Auth** (tabela interna `auth.users`) com e-mail e senha. A senha é guardada criptografada pelo próprio Supabase.
- **`options.data`**: dados extras do usuário, os *metadados*. Mandamos o `nome` aqui para o banco copiar para a tabela `perfis` no próximo passo.
- **`throw new Error(...)`**: se o Supabase devolver erro, a função **lança** o erro. Quem chamou (a tela) vai tratar com `try/catch`.
- **Retorno `data`**: um objeto `{ user, session }`. Com a confirmação de e-mail ligada (Passo 9.1), a `session` vem **vazia** até o usuário clicar no link do e-mail. A tela usa isso no Passo 10.

## Passo 9: Configurar o Supabase

### 9.1 Confirmação de e-mail com Mailpit

O Supabase local não manda e-mail para a internet. Para testar a confirmação usamos o **[Mailpit](https://mailpit.axllent.org/)**, um servidor de e-mail **de mentira**: ele recebe tudo o que o Supabase envia e mostra numa caixa de entrada no navegador. Nenhum e-mail sai de verdade, então dá para cadastrar `joao@teste.com` sem problema.

```
App → signUp → Supabase Auth → (SMTP) → Mailpit → clique no link → conta confirmada
```

#### Supabase pela CLI (`supabase start`)

A CLI já vem com o Mailpit embutido. Só ligue a confirmação no `supabase/config.toml`:

```toml
[auth.email]
enable_confirmations = true
```

Rode `supabase stop` e `supabase start`. A caixa de entrada fica no endereço que aparece no `supabase status` (por padrão `http://127.0.0.1:54324`).

#### Supabase pelo Docker (`docker compose`)

1. Na pasta `docker` do Supabase, crie o arquivo `docker-compose.override.yml`. O `docker compose` junta esse arquivo com o principal sozinho, sem precisar editar o original:

   ```yaml
   services:
     mailpit:
       container_name: supabase-mailpit
       image: axllent/mailpit
       restart: unless-stopped
       ports:
         - "8025:8025" # caixa de entrada no navegador
       environment:
         MP_SMTP_AUTH_ACCEPT_ANY: 1 # aceita qualquer usuário/senha SMTP
         MP_SMTP_AUTH_ALLOW_INSECURE: 1 # sem TLS (só para desenvolvimento)

     auth:
       environment:
         GOTRUE_RATE_LIMIT_EMAIL_SENT: 1000 # limite de e-mails por hora (a turma toda cadastrando)
   ```

2. No `.env` da pasta `docker`, ligue a confirmação e aponte o envio de e-mail para o Mailpit:

   ```env
   ENABLE_EMAIL_AUTOCONFIRM=false
   SMTP_ADMIN_EMAIL=nao-responda@agendamento.local
   SMTP_HOST=mailpit
   SMTP_PORT=1025
   SMTP_USER=mailpit
   SMTP_PASS=mailpit
   SMTP_SENDER_NAME=App Agendamento
   ```

3. Rode `docker compose up -d`. A caixa de entrada fica em `http://IP-DO-COMPUTADOR:8025`.

> **Turma usando o Supabase do computador do professor?** O link do e-mail usa o endereço de `API_EXTERNAL_URL` (no `.env` da pasta `docker`). Se estiver `localhost`, o link só funciona no computador do professor. Coloque o IP (ex.: `API_EXTERNAL_URL=http://192.168.0.10:8000`, com a porta da sua API) e rode `docker compose up -d` de novo.

#### Conferir e confirmar uma conta

Peça as configurações de autenticação para a API (no PowerShell do Windows, escreva `curl.exe`):

```bash
curl http://192.168.0.10:54321/auth/v1/settings -H "apikey: sua-chave-publica"
```

A resposta precisa ter `"mailer_autoconfirm":false` (ou seja, a confirmação está **ligada**).

Depois de um cadastro, abra o Mailpit, abra o e-mail de confirmação e clique no link. O link passa pelo Supabase, confirma a conta e redireciona para o *site URL* configurado (por padrão `http://localhost:3000`). Se o navegador mostrar "não foi possível acessar a página", **é normal**: a conta já foi confirmada.

### 9.2 Criar o perfil automaticamente (trigger)

O `signUp` cria o usuário na tabela interna `auth.users`, mas o app usa a tabela **`perfis`** (nome, telefone, tipo, foto) ligada pelo mesmo `id` (veja o diagrama no [README principal](../../README.md#banco-de-dados)).

A melhor forma de criar o perfil é com um **trigger** no banco: toda vez que um usuário novo é criado, o próprio banco insere a linha em `perfis`. Assim o perfil nasce junto com a conta, mesmo antes de o e-mail ser confirmado. Nesse momento ainda não existe sessão, então o app nem teria permissão para gravar em `perfis` sozinho.

> Se o seu projeto **já** cria o perfil automaticamente, pule esta parte.

Abra o **SQL Editor** no Studio e rode o SQL abaixo. O Studio fica no endereço que aparece no `supabase status` (CLI) ou na mesma URL da API, com o usuário e a senha do painel definidos no `.env` (Docker).

> **Usando a CLI?** O que é rodado direto no SQL Editor some no `supabase db reset`. Para não perder, salve como *migration*: `supabase migration new criar_perfil`, cole o SQL no arquivo criado em `supabase/migrations/` e rode `supabase migration up`.

```sql
-- Função que copia o usuário novo para a tabela perfis
create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.perfis (id, nome, tipo)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', new.email), 'cliente')
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Executa a função depois de cada usuário criado no Auth
drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute procedure public.criar_perfil_novo_usuario();

-- Contas criadas ANTES do trigger também ganham o perfil
insert into public.perfis (id, nome, tipo)
select id, coalesce(raw_user_meta_data ->> 'nome', email), 'cliente'
from auth.users
where id not in (select id from public.perfis);
```

- `new` é a linha que acabou de ser inserida em `auth.users`.
- `raw_user_meta_data ->> 'nome'` lê o `nome` que mandamos em `options.data` na função `cadastrar` (Passo 8). Se ele não vier, o `coalesce` usa o e-mail no lugar.
- `'cliente'` é o `tipo` de toda conta nova. Quem for especialista é trocado depois, pelo Studio.
- `security definer` faz a função rodar com permissão do dono dela, e não do usuário anônimo que está se cadastrando. Isso é obrigatório: o RLS da tabela `perfis` **não deixa** o próprio usuário criar a linha dele (testamos: dá `new row violates row-level security policy`).
- `drop trigger if exists` e `on conflict (id) do nothing`: o bloco pode ser rodado de novo sem dar erro de "já existe" e sem duplicar perfis.
- O último `insert` cria o perfil das contas que já existiam antes do trigger (as dos primeiros testes da turma).

**Conferir:** cadastre uma conta nova pelo app e veja em **Table Editor → perfis** se apareceu uma linha com o mesmo `id` e o nome digitado.

## Passo 10: Conectar a tela ao Supabase

Agora o botão "Cadastrar" da tela da Parte 1 passa a chamar a função `cadastrar`.

**10.1** Atualize os imports: adicione o `ActivityIndicator` no import do `react-native` e importe a função `cadastrar`:

```tsx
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
// ...
import { cadastrar } from '@/services/auth.service';
```

**10.2** Abaixo da função `validar`, adicione uma função que traduz as mensagens do Supabase (elas vêm em inglês):

```tsx
// O Supabase devolve as mensagens em inglês: traduzimos as mais comuns
function traduzirErro(mensagem: string) {
  const texto = mensagem.toLowerCase();

  if (texto.includes('already registered')) {
    return 'Este e-mail já está cadastrado.';
  }
  if (texto.includes('password should be')) {
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (texto.includes('rate limit')) {
    return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  }
  if (texto.includes('network') || texto.includes('fetch')) {
    return 'Sem conexão com a internet.';
  }
  return 'Não foi possível concluir o cadastro. Tente novamente.';
}
```

**10.3** Junto do estado `erros`, crie mais três estados:

```tsx
// Estado da tela
const [erros, setErros] = useState<Erros>({});
const [erroGeral, setErroGeral] = useState('');
const [carregando, setCarregando] = useState(false);
const [cadastroConcluido, setCadastroConcluido] = useState(false);
```

**10.4** Troque o `handleCadastrar` pela versão final, agora **assíncrona**:

```tsx
async function handleCadastrar() {
  const novosErros = validar(nome, email, senha, confirmarSenha);
  setErros(novosErros);
  setErroGeral('');

  // Se tiver qualquer erro, para aqui e não chama o Supabase
  if (Object.keys(novosErros).length > 0) {
    return;
  }

  setCarregando(true);
  try {
    const { user, session } = await cadastrar(nome.trim(), email, senha);

    // Com "Confirm email" ligado, o Supabase não diz que o e-mail já existe:
    // devolve um usuário "falso" sem identidades.
    if (user && user.identities?.length === 0) {
      setErroGeral('Este e-mail já está cadastrado.');
      return;
    }

    if (session) {
      // Confirmação de e-mail desligada: o usuário já está logado
      router.replace('/home');
    } else {
      // Confirmação de e-mail ligada: precisa clicar no link do e-mail antes de entrar
      setCadastroConcluido(true);
    }
  } catch (erro) {
    setErroGeral(traduzirErro(erro instanceof Error ? erro.message : ''));
  } finally {
    setCarregando(false);
  }
}
```

**10.5** No JSX, logo **antes** do botão, mostre o erro geral. Depois troque o botão por uma versão que mostra o carregando:

```tsx
{erroGeral ? <Text style={styles.erroGeral}>{erroGeral}</Text> : null}

<Pressable
  onPress={handleCadastrar}
  disabled={carregando}
  style={({ pressed }) => [
    styles.botao,
    (pressed || carregando) && styles.botaoPressionado,
  ]}>
  {carregando ? (
    <ActivityIndicator color={Cores.branco} />
  ) : (
    <Text style={styles.textoBotao}>Cadastrar</Text>
  )}
</Pressable>
```

**10.6** Quando o cadastro der certo, mostramos um cartão de sucesso **no lugar** do formulário, pedindo para confirmar o e-mail. Envolva o `<View style={styles.cartao}>` do formulário em um ternário:

```tsx
{cadastroConcluido ? (
  <View style={[styles.cartao, styles.cartaoSucesso]}>
    <MaterialDesignIcons name="email-check-outline" size={48} color={Cores.sucesso} />
    <Text style={styles.tituloSucesso}>Cadastro realizado!</Text>
    <Text style={styles.textoSucesso}>
      Enviamos um link de confirmação para {email.trim()}. Confirme o e-mail e depois
      faça o login.
    </Text>
    <Pressable
      onPress={voltarParaLogin}
      style={({ pressed }) => [styles.botao, pressed && styles.botaoPressionado]}>
      <Text style={styles.textoBotao}>Ir para o login</Text>
    </Pressable>
  </View>
) : (
  <View style={styles.cartao}>
    {/* os 4 CampoTexto, o erroGeral e o botão "Cadastrar" continuam aqui, sem mudança */}
  </View>
)}
```

O que explicar neste passo:

- **`async/await`**: `cadastrar` faz uma requisição pela internet e demora. O `await` espera a resposta sem travar o app.
- **`try/catch/finally`**: o `try` tenta cadastrar, o `catch` recebe o erro que o `auth.service.ts` lança com `throw new Error(...)` e o `finally` roda **sempre** (deu certo ou não), por isso é ali que desligamos o carregando.
- **`disabled={carregando}`**: impede o usuário de tocar duas vezes e criar duas requisições.
- **`session` existe ou não?** Depende da confirmação de e-mail (Passo 9.1):
  - **ligada** (nosso caso, com o Mailpit): o `signUp` cria a conta mas **não** devolve `session`. Mostramos o cartão "Cadastro realizado!" e o usuário confirma pelo link que chegou no Mailpit;
  - **desligada**: já vem a `session`, o usuário está logado e vai direto para a Home com `router.replace` (o `replace` troca a tela em vez de empilhar, então o botão voltar não leva de volta ao cadastro). O código já fica pronto para os dois casos.
- **E-mail repetido**: com a confirmação ligada, por segurança o Supabase **não** avisa que o e-mail já existe (assim ninguém descobre quais e-mails têm conta) e devolve um usuário com `identities` vazio. É isso que o primeiro `if` confere. Com a confirmação desligada, vem o erro `User already registered`, que o `traduzirErro` resolve.

## Passo 11: Testar

| Cenário                                         | Resultado esperado                                       |
| ----------------------------------------------- | -------------------------------------------------------- |
| Tocar em "Cadastrar" com tudo vazio             | Os quatro campos ficam vermelhos com mensagem            |
| E-mail `joao@`                                  | "Informe um e-mail válido."                              |
| Senha `123`                                     | "A senha precisa ter pelo menos 6 caracteres."           |
| Senha e confirmação diferentes                  | "As senhas não conferem."                                |
| Dados válidos                                   | Cartão "Cadastro realizado!"                             |
| Abrir o Mailpit                                 | Chegou o e-mail de confirmação para o endereço cadastrado |
| Clicar no link do e-mail                        | Conta confirmada (veja no Studio, abaixo)                |
| Cadastrar de novo um e-mail **já confirmado**   | "Este e-mail já está cadastrado."                        |
| Supabase parado (`supabase stop` / `docker compose stop`) | Mensagem de erro em vermelho, e o app não trava |
| Botão durante o envio                           | Mostra o carregando e não aceita um segundo toque        |

Depois confira no Studio:

- **Authentication → Users**: o usuário novo aparece na lista e, depois do clique no link, aparece como confirmado.
- **Table Editor → perfis**: existe uma linha com o mesmo `id` e o `nome` preenchido.

## Passo 12: Lint e typecheck

Antes de dar a tarefa por concluída:

```bash
npx expo lint      # padrão de código (ESLint)
npx tsc --noEmit   # erros de tipo (TypeScript)
```

Não pode aparecer nenhum erro nos arquivos desta aula (`cadastro.tsx`, `campo-texto.tsx`, `index.tsx` e `cores.ts`).

---

# Parte 3: Login e dados do usuário

Com a conta criada e confirmada, falta o usuário **entrar** no app e **ver os próprios dados**. Nesta parte o botão "Entrar" passa a chamar o Supabase, o app lembra quem está logado e a Home mostra o nome e a foto do perfil, com um botão para sair.

Quase tudo aqui a turma já conhece da tela de cadastro: `CampoTexto`, validação, `try/catch/finally`, carregando e erro. Por isso esta parte é mais rápida.

```mermaid
flowchart TD
    A([App abre no login]) --> B{Já tem sessão salva?}
    B -->|sim| H[Home]
    B -->|não| L[Tela de login]
    L --> C{Campos válidos?}
    C -->|não| L
    C -->|sim| D["supabase.auth.signInWithPassword()"]
    D -->|erro| E[Mostra a mensagem de erro]
    D -->|sucesso| H
    H --> P["usePerfilLogado(): busca a linha em perfis"]
    P --> S["Saudação: 'Olá, Ana' + foto ou inicial"]
    H -->|botão sair| X["supabase.auth.signOut()"]
    X --> L
```

## Passo 13: Saber quem está logado

Quando o login dá certo, o Supabase **guarda a sessão no aparelho**: no `AsyncStorage` do celular ou no `localStorage` do navegador, como configuramos no `src/lib/supabase.ts` (Passo 7). Ela continua lá mesmo depois de fechar o app.

No final de `src/services/auth.service.ts`, adicione uma função que lê essa sessão:

```ts
// Quem está logado? Lê a sessão salva no aparelho (não vai ao servidor). null = ninguém.
export async function usuarioLogado() {
    const { data } = await supabase.auth.getSession();
    return data.session?.user ?? null;
}
```

- **`getSession()`** não faz requisição: só lê o que está salvo. Por isso é rápido.
- Devolve o **`user`** do Supabase Auth. O que mais importa é o `user.id`, que é o **mesmo id** da linha em `perfis` (o trigger do Passo 9.2 usa o `new.id`).
- **`?.` e `??`**: se não houver sessão, `data.session` é `null` e a função devolve `null`.

## Passo 14: Login de verdade

Hoje a tela de login (`src/app/index.tsx`) tem uma paleta e campos próprios, e o "Entrar" vai direto para a Home sem falar com o Supabase. Vamos reescrevê-la com o que já construímos no cadastro. Substitua **todo** o conteúdo de `src/app/index.tsx`:

```tsx
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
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
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { entrar, usuarioLogado } from '@/services/auth.service';

// Um erro (opcional) para cada campo do formulário
type Erros = {
  email?: string;
  senha?: string;
};

// texto@texto.texto (validação simples, o Supabase valida de novo no servidor)
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Função pura: no login só conferimos se os campos foram preenchidos direito
function validar(email: string, senha: string): Erros {
  const erros: Erros = {};

  if (!REGEX_EMAIL.test(email.trim())) {
    erros.email = 'Informe um e-mail válido.';
  }
  if (senha.length === 0) {
    erros.senha = 'Informe sua senha.';
  }

  return erros;
}

// O Supabase devolve as mensagens em inglês: traduzimos as mais comuns
function traduzirErro(mensagem: string) {
  const texto = mensagem.toLowerCase();

  if (texto.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos.';
  }
  if (texto.includes('email not confirmed')) {
    return 'Confirme seu e-mail antes de entrar. O link está na sua caixa de entrada.';
  }
  if (texto.includes('rate limit')) {
    return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  }
  if (texto.includes('network') || texto.includes('fetch')) {
    return 'Sem conexão com a internet.';
  }
  return 'Não foi possível entrar. Tente novamente.';
}

export default function LoginScreen() {
  // Valores digitados
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');

  // Estado da tela
  const [erros, setErros] = useState<Erros>({});
  const [erroGeral, setErroGeral] = useState('');
  const [carregando, setCarregando] = useState(false);

  // Se já existe uma sessão salva no aparelho, pula o login
  useEffect(() => {
    usuarioLogado().then((usuario) => {
      if (usuario) {
        router.replace('/home');
      }
    });
  }, []);

  async function handleEntrar() {
    const novosErros = validar(email, senha);
    setErros(novosErros);
    setErroGeral('');

    // Se tiver qualquer erro, para aqui e não chama o Supabase
    if (Object.keys(novosErros).length > 0) {
      return;
    }

    setCarregando(true);
    try {
      await entrar(email.trim(), senha);
      router.replace('/home');
    } catch (erro) {
      setErroGeral(traduzirErro(erro instanceof Error ? erro.message : ''));
    } finally {
      setCarregando(false);
    }
  }

  return (
    <SafeAreaView style={styles.tela}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
          <View style={styles.cabecalho}>
            <View style={styles.logo}>
              <MaterialDesignIcons name="walk" size={40} color={Cores.branco} />
            </View>
            <Text style={styles.marca}>
              My<Text style={styles.destaque}>Fisio</Text>
            </Text>
          </View>

          <View style={styles.cartao}>
            <View>
              <Text style={styles.titulo}>Bem-vindo de volta!</Text>
              <Text style={styles.subtitulo}>
                Entre para encontrar o seu <Text style={styles.destaque}>Especialista</Text>
              </Text>
            </View>

            <CampoTexto
              rotulo="E-mail"
              icone="email-outline"
              placeholder="seuemail@exemplo.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              value={email}
              onChangeText={setEmail}
              erro={erros.email}
            />

            <CampoTexto
              rotulo="Senha"
              icone="lock-outline"
              placeholder="Digite sua senha"
              senha
              autoComplete="current-password"
              value={senha}
              onChangeText={setSenha}
              onSubmitEditing={handleEntrar}
              erro={erros.senha}
            />

            <Pressable style={styles.esqueceu}>
              <Text style={styles.link}>Esqueceu a senha?</Text>
            </Pressable>

            {erroGeral ? <Text style={styles.erroGeral}>{erroGeral}</Text> : null}

            <Pressable
              onPress={handleEntrar}
              disabled={carregando}
              style={({ pressed }) => [
                styles.botao,
                (pressed || carregando) && styles.botaoPressionado,
              ]}>
              {carregando ? (
                <ActivityIndicator color={Cores.branco} />
              ) : (
                <Text style={styles.textoBotao}>Entrar</Text>
              )}
            </Pressable>
          </View>

          <View style={styles.rodape}>
            <Text style={styles.textoRodape}>Não tem uma conta? </Text>
            <Pressable onPress={() => router.push('/cadastro')}>
              <Text style={styles.link}>Cadastre-se</Text>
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
  conteudo: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.four,
    width: '100%',
    maxWidth: MaxContentWidth / 2,
    alignSelf: 'center',
  },
  cabecalho: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 18,
    backgroundColor: Cores.primaria,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marca: {
    fontSize: 28,
    fontWeight: '700',
    color: Cores.texto,
  },
  destaque: {
    color: Cores.primaria,
    fontWeight: '700',
  },
  cartao: {
    backgroundColor: Cores.cartao,
    borderRadius: Spacing.three,
    padding: Spacing.four,
    gap: Spacing.three,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  titulo: {
    fontSize: 22,
    fontWeight: '700',
    color: Cores.texto,
  },
  subtitulo: {
    fontSize: 14,
    color: Cores.textoSecundario,
    marginTop: Spacing.one,
  },
  esqueceu: {
    alignSelf: 'flex-end',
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
  botaoPressionado: {
    opacity: 0.8,
  },
  textoBotao: {
    color: Cores.branco,
    fontSize: 15,
    fontWeight: '600',
  },
  rodape: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  textoRodape: {
    fontSize: 13,
    color: Cores.textoSecundario,
  },
  link: {
    fontSize: 13,
    fontWeight: '600',
    color: Cores.primaria,
  },
});
```

O que explicar neste passo (compare com o `cadastro.tsx` lado a lado):

- **Igual ao cadastro**: `CampoTexto`, `validar`, `traduzirErro`, `erroGeral`, `carregando`, `try/catch/finally` e o botão com `ActivityIndicator`. É para isso que criamos o componente no Passo 4: a segunda tela sai muito mais rápido.
- **Validação mais simples**: no login só conferimos se o e-mail tem formato válido e se a senha foi digitada. Não conferimos o tamanho da senha: quem decide se ela está certa é o Supabase.
- **`entrar(email.trim(), senha)`**: chama o `signInWithPassword` que já existe no `auth.service.ts`. O `.trim()` tira o espaço que o teclado do celular às vezes coloca no fim do e-mail.
- **As duas mensagens mais comuns do Supabase no login**:
  - `Invalid login credentials`: e-mail ou senha errados. O Supabase **não diz qual dos dois**, de propósito: assim ninguém descobre quais e-mails têm conta.
  - `Email not confirmed`: a conta existe, mas ainda ninguém clicou no link que chegou no Mailpit.
- **`router.replace('/home')`**: troca o login pela Home. Com o `replace`, o botão voltar do Android não leva de volta ao login.
- **`useEffect` que pula o login**: quando a tela abre, ele confere se já existe sessão salva. Se existir, vai direto para a Home. É isso que faz o usuário **continuar logado** ao fechar e abrir o app.
- **`autoComplete="current-password"`**: avisa o celular que é a senha de uma conta que já existe (no cadastro usamos `new-password`). Assim o gerenciador de senhas consegue preencher sozinho.
- **Logo com `MaterialDesignIcons`**: o `SymbolView` deu lugar ao ícone `walk`, do mesmo pacote dos outros ícones do app.

**Teste:** entre com a conta confirmada no Passo 11. Deve abrir a Home. Recarregue o app (`r` no terminal do Expo): ele abre no login e logo pula para a Home, porque a sessão ficou salva. (A Home ainda mostra o nome de mentira: isso muda no Passo 16.)

## Passo 15: Buscar os dados de quem está logado

### 15.1 Arrumar o `perfis.service.ts`

O `src/services/perfis.service.ts` já tem a função `buscarPerfil`, mas falta dizer ao TypeScript o formato de um perfil. E no topo do arquivo há duas linhas que a IDE colocou sozinha, que não são usadas e geram aviso no lint:

```ts
import {Icon} from "@expo/ui";
import select = Icon.select;
```

Substitua **todo** o conteúdo do arquivo (as duas linhas acima somem):

```ts
import { supabase } from '@/lib/supabase';

// Um perfil, no mesmo formato da tabela "perfis" do banco
export type Perfil = {
    id: string;
    nome: string | null;
    telefone: string | null;
    tipo: string | null;
    foto_url: string | null;
};

type AtualizarPefil = {
    nome?: string;
    telefone?: string;
    foto_url?: string;
};

export async function buscarPerfil(id: string) {
    const { data, error } = await supabase
        .from('perfis')
        .select('id, nome, telefone, tipo, foto_url')
        .eq('id', id)
        .maybeSingle();
    if (error) {
        throw new Error(error.message);
    }
    return data as Perfil | null;
}
export async function atualizarPerfil(id: string, perfil: AtualizarPefil) {
    const { data, error } = await supabase
        .from('perfis')
        .update(perfil)
        .eq('id', id)
        .select('id, nome, telefone, tipo, foto_url')
        .single();
    if (error) {
        throw new Error(error.message);
    }
    return data as Perfil;
}
```

- **`Perfil`**: o mesmo formato da tabela `perfis`. As colunas podem vir `null` do banco (quem acabou de se cadastrar ainda não tem foto nem telefone), por isso o `| null`.
- **`as Perfil | null`**: o `maybeSingle()` devolve `null` quando não acha a linha. O `as` diz ao TypeScript o formato do que veio do banco.

### 15.2 Criar o hook `usePerfilLogado`

Um **hook** é uma função que usa outros hooks (`useState`, `useEffect`...) e pode ser reaproveitada em qualquer tela. O nome **precisa** começar com `use`. Crie `src/hooks/use-perfil-logado.ts`:

```ts
import { useEffect, useState } from 'react';

import { usuarioLogado } from '@/services/auth.service';
import { buscarPerfil, type Perfil } from '@/services/perfis.service';

// Busca na tabela "perfis" os dados de quem está logado.
// perfil fica null se ninguém estiver logado.
export function usePerfilLogado() {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        const usuario = await usuarioLogado();
        if (!usuario) {
          return; // ninguém logado: perfil continua null
        }

        // Se a conta ainda não tem linha em perfis (ex.: criada antes do trigger),
        // usamos o nome que foi salvo no cadastro (options.data da função cadastrar)
        const dados = (await buscarPerfil(usuario.id)) ?? {
          id: usuario.id,
          nome: usuario.user_metadata.nome ?? null,
          telefone: null,
          tipo: null,
          foto_url: null,
        };
        if (ativo) {
          setPerfil(dados);
        }
      } catch {
        // Sem conexão: a tela continua funcionando, só sem os dados do perfil
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    carregar();

    // Se a tela fechar antes da resposta chegar, a resposta é ignorada
    return () => {
      ativo = false;
    };
  }, []);

  return { perfil, carregando };
}
```

O que explicar neste passo:

- **Por que um hook?** Buscar o perfil precisa de dois estados (`perfil` e `carregando`) e de um `useEffect`. Direto na Home, isso deixaria a tela enorme. E outras telas (perfil, agendamentos) vão precisar dos mesmos dados: com o hook, basta uma linha, `const { perfil } = usePerfilLogado();`.
- **Duas etapas em sequência**: primeiro `usuarioLogado()` descobre o id, depois `buscarPerfil(id)` busca a linha em `perfis`. Se ninguém estiver logado, o `return` sai antes e nem chega a chamar o banco.
- **Plano B com `??`**: se a conta não tem linha em `perfis` (foi criada antes do trigger do Passo 9.2, ou o trigger não foi criado), o `buscarPerfil` devolve `null`. Aí montamos um perfil com o nome que o próprio Supabase Auth guardou no cadastro (`user_metadata.nome`, que veio do `options.data` do Passo 8). Assim a Home mostra o nome mesmo nesse caso.
- **`return` dentro do `try`**: o `finally` roda mesmo assim, então o `carregando` sempre termina.
- **`finally` com `setCarregando(false)`**: dando certo ou errado, o carregamento termina.
- **`catch` vazio com comentário**: se faltar internet, a Home continua funcionando, só sem o nome. O comentário explica por que o erro é ignorado de propósito.
- **A variável `ativo`**: é o mesmo padrão do `verificarSupabase` que já existe na Home. Se a tela fechar antes de a resposta chegar, a resposta é ignorada.

## Passo 16: Mostrar os dados na Home

### 16.1 `Saudacao` com nome, foto e botão sair

Substitua **todo** o conteúdo de `src/components/home/saudacao.tsx`:

```tsx
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { TextoInicio } from '@/components/texto-inicio';
import { Cores } from '@/constants/cores';

type SaudacaoProps = {
  nome: string;
  foto?: string | null; // sem foto, mostra a inicial do nome
  aoSair?: () => void; // sem essa função, o botão de sair não aparece
};

// Cabeçalho: "Olá" + nome do usuário à esquerda, botão de sair e foto à direita
export function Saudacao({ nome, foto, aoSair }: SaudacaoProps) {
  const inicial = nome.trim().charAt(0).toUpperCase();

  return (
    <TextoInicio
      esquerda={
        <View>
          <Text style={styles.ola}>👋 Olá,</Text>
          <Text style={styles.nome}>{nome}</Text>
        </View>
      }
      direita={
        <View style={styles.direita}>
          {aoSair ? (
            <Pressable
              onPress={aoSair}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Sair da conta"
              style={({ pressed }) => [styles.sair, pressed && styles.pressionado]}>
              <MaterialDesignIcons name="logout" size={22} color={Cores.primaria} />
            </Pressable>
          ) : null}

          {foto ? (
            <Image source={{ uri: foto }} style={styles.foto} />
          ) : (
            <View style={styles.foto}>
              <Text style={styles.inicial}>{inicial}</Text>
            </View>
          )}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  ola: {
    fontSize: 14,
    color: Cores.texto,
  },
  nome: {
    fontSize: 26,
    fontWeight: '700',
    color: Cores.texto,
  },
  direita: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sair: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Cores.cartao,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressionado: {
    opacity: 0.7,
  },
  foto: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: Cores.primaria,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inicial: {
    fontSize: 22,
    fontWeight: '700',
    color: Cores.branco,
  },
});
```

- **Props opcionais (`?`)**: `foto` e `aoSair` podem não ser enviadas. O componente continua funcionando em qualquer lugar em que já era usado.
- **Inicial no lugar da foto**: quem acabou de se cadastrar ainda não tem `foto_url`. Em vez de um quadrado vazio, mostramos a primeira letra do nome (`charAt(0).toUpperCase()`).
- **`{aoSair ? (...) : null}`**: o botão de sair só aparece se a tela mandar a função.

### 16.2 Usar o hook na Home

Agora a Home troca o usuário de mentira (`usuario` de `src/data/home.ts`) pelo perfil de verdade. Em `src/app/(tabs)/home.tsx`:

**16.2.1** Atualize os imports. Entram `router`, `Alert`, o hook e a função `sair`. Aproveite para juntar o `Text` no mesmo import do `react-native` (ele estava em uma linha separada, o que gera aviso no lint), e tire o `usuario` do import de `@/data/home`:

```tsx
import {router} from 'expo-router';
import {useEffect, useState} from 'react';
import {Alert, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {verificarSupabase} from '@/services/saude.service';
import {BannerBusca} from '@/components/home/banner-busca';
import {CardEspecialista} from '@/components/home/card-especialista';
import {ListaTipos} from '@/components/home/lista-tipos';
import {Saudacao} from '@/components/home/saudacao';
import {TituloSecao} from '@/components/home/titulo-secao';
import {Cores} from '@/constants/cores';
import {BottomTabInset} from '@/constants/theme';
import {especialistas, tiposFisioterapia} from '@/data/home';
import {usePerfilLogado} from '@/hooks/use-perfil-logado';
import {sair} from '@/services/auth.service';
```

**16.2.2** Dentro de `HomeScreen`, logo depois dos `useState`, use o hook e crie a função de sair:

```tsx
// Dados de quem está logado (tabela perfis)
const {perfil, carregando} = usePerfilLogado();
const nome = perfil?.nome ?? (carregando ? '' : 'Visitante');

async function handleSair() {
    try {
        await sair();
        router.replace('/');
    } catch {
        Alert.alert('Não foi possível sair', 'Confira a conexão e tente de novo.');
    }
}
```

**16.2.3** Troque a linha do `Saudacao`:

```tsx
// Antes
<Saudacao nome={usuario.nome} foto={usuario.foto}/>

// Depois
<Saudacao nome={nome} foto={perfil?.foto_url} aoSair={handleSair}/>
```

O que explicar neste passo:

- **`perfil?.nome ?? (carregando ? '' : 'Visitante')`**: enquanto carrega, o nome fica vazio (não pisca "Visitante" na tela). Depois mostra o nome do perfil. "Visitante" só aparece se ninguém estiver logado.
- **O nome vem do cadastro**: foi digitado na tela de cadastro, viajou em `options.data` (Passo 8) e o trigger copiou para a tabela `perfis` (Passo 9.2). Agora ele volta para a tela. Desenhe esse caminho no quadro: é o ciclo completo do dado.
- **`sair()`** chama o `signOut` do Supabase, que apaga a sessão salva no aparelho. Depois o `router.replace('/')` volta para o login, que não pula mais para a Home, porque a sessão sumiu.
- **`Alert.alert`**: mostra uma caixa de mensagem nativa no celular. No navegador o `Alert` do React Native não aparece.

## Passo 17: Testar

| Cenário                                               | Resultado esperado                                               |
| ----------------------------------------------------- | ---------------------------------------------------------------- |
| Tocar em "Entrar" com tudo vazio                      | Os dois campos ficam vermelhos com mensagem                      |
| E-mail `joao@`                                        | "Informe um e-mail válido."                                      |
| Senha errada                                          | "E-mail ou senha incorretos."                                    |
| E-mail que não tem conta                              | "E-mail ou senha incorretos." (a mesma mensagem, de propósito)   |
| Conta cadastrada **sem** clicar no link do Mailpit    | "Confirme seu e-mail antes de entrar..."                         |
| Conta confirmada e senha certa                        | Abre a Home com "Olá," + o nome do cadastro e a inicial no quadrado azul |
| Recarregar o app (`r` no terminal do Expo)            | Abre direto na Home (a sessão ficou salva)                       |
| Tocar no botão de sair                                | Volta para o login. Recarregar o app **não** leva mais para a Home |
| Botão "Entrar" durante o envio                        | Mostra o carregando e não aceita um segundo toque                |

Depois confira no Studio, em **Authentication → Users**: a coluna do último login (*Last sign in*) da conta mostra a hora em que você entrou.

Rode de novo o lint e o typecheck (Passo 12). Agora os arquivos da Parte 3 (`index.tsx`, `auth.service.ts`, `perfis.service.ts`, `use-perfil-logado.ts`, `saudacao.tsx` e `home.tsx`) também não podem ter erro.

> **O `npx expo lint` acusa `use-color-scheme.web.ts` e `explore.tsx`?** São arquivos do template do Expo e os avisos já existiam antes desta aula. O `npx tsc --noEmit` também acusa um erro antigo em `app-tabs.web.tsx` (no `TabButton`). Nenhum deles tem relação com o cadastro ou o login.

---

## Problemas comuns

| Problema | Causa / solução |
| --- | --- |
| `Argument of type '"/cadastro"' is not assignable...` | Os tipos das rotas ainda não foram gerados. Pare e rode `npx expo start` de novo. |
| `Variáveis de ambiente do Supabase não estão definidas.` | Falta o `.env` na raiz ou o servidor foi iniciado antes dele existir. Crie o arquivo e rode `npx expo start --clear`. |
| `Database error saving new user` | O trigger do Passo 9.2 falhou. Geralmente é uma coluna obrigatória de `perfis` que não está no `insert`. |
| Na web funciona, mas no celular dá "Sem conexão com a internet." | O `.env` está com `localhost` ou `127.0.0.1`. Use o IP do computador (Passo 7), deixe celular e computador na mesma rede Wi-Fi e libere a porta da API no Firewall do Windows. |
| Sempre aparece "Não foi possível concluir o cadastro. Tente novamente." | Coloque `console.log(erro)` dentro do `catch` para ver a mensagem original. Se for `Error sending confirmation email`, o Supabase não conseguiu falar com o Mailpit: confira `SMTP_HOST` e `SMTP_PORT` e se o container está rodando (`docker compose ps`). |
| Vai direto para a Home e nenhum e-mail chega no Mailpit | A confirmação está desligada (`"mailer_autoconfirm":true`). Ligue no Passo 9.1. |
| Aparece "Muitas tentativas..." | O Supabase limita quantos e-mails envia por hora. Aumente o limite: `GOTRUE_RATE_LIMIT_EMAIL_SENT` (Docker, Passo 9.1) ou `email_sent` na seção `[auth.rate_limit]` do `config.toml` (CLI). |
| O link do e-mail não abre no computador do aluno | O link aponta para `localhost`. Coloque o IP do computador do Supabase em `API_EXTERNAL_URL` (Passo 9.1). |
| O trigger sumiu depois do `supabase db reset` | Ele foi criado só pelo SQL Editor. Salve como *migration* (Passo 9.2). |
| O botão precisa de dois toques com o teclado aberto | Falta `keyboardShouldPersistTaps="handled"` no `ScrollView`. |
| Ícone não aparece / erro de tipo no `icone` | O nome não existe no Material Design Icons. Confira em https://pictogrammers.com/library/mdi/. |
| "E-mail ou senha incorretos." com a senha certa | A conta foi criada em outro Supabase (confira o `EXPO_PUBLIC_SUPABASE_URL` do `.env`) ou a senha foi digitada diferente no cadastro. Para testar, crie uma conta nova pela tela de cadastro. |
| "Confirme seu e-mail antes de entrar." | Falta abrir o e-mail no Mailpit e clicar no link (Passo 9.1). |
| O cadastro funciona, mas a tabela `perfis` continua sem a conta nova | O trigger do Passo 9.2 não foi criado (o app ainda mostra o nome na Home, porque usa o nome salvo no cadastro, mas outras telas precisam da linha em `perfis`). Rode o SQL do Passo 9.2 inteiro: ele cria o trigger e também o perfil das contas antigas. || O login abre e logo pula para a Home | É o esperado quando já existe sessão salva (Passo 14). Use o botão de sair da Home para testar o login de novo. |
| Depois de sair, o app ainda abre direto na Home | O `sair()` deu erro (ex.: Supabase parado) e a sessão continuou salva. Confira a conexão e saia de novo. |

## Desafios para os alunos

1. **Telefone**: adicione o campo telefone (`keyboardType="phone-pad"`, ícone `phone-outline`). Mande o valor em `options.data` na função `cadastrar` e salve na coluna `telefone` pelo trigger.
2. **Limpar o erro ao digitar**: quando o usuário corrigir um campo, o vermelho daquele campo deve sumir na hora.
3. **Próximo campo**: com `returnKeyType="next"` e `useRef`, o "Enter" do teclado deve pular para o campo seguinte.
4. **Reenviar a confirmação**: quando o login mostrar "Confirme seu e-mail...", mostre também um botão "Reenviar e-mail" que chama `supabase.auth.resend({ type: 'signup', email })`. Confira no Mailpit. O Supabase só deixa reenviar depois de 60 segundos: traduza o erro `For security purposes, you can only request this after...`.
5. **Esqueceu a senha?**: faça o link do login chamar `supabase.auth.resetPasswordForEmail(email)` e confira o e-mail que chega no Mailpit.
6. **Força da senha**: mostre "fraca / média / forte" embaixo do campo de senha conforme o usuário digita.
7. **Editar o perfil**: crie uma tela para mudar o nome e o telefone com a função `atualizarPerfil` do `perfis.service.ts`. Ao voltar para a Home, o nome novo deve aparecer. Dica: troque o `useEffect` do hook por `useFocusEffect` (do `expo-router`) para ele buscar de novo sempre que a tela aparecer.

## Resumo dos conceitos

| Conceito | Onde apareceu |
| --- | --- |
| File-based routing | `src/app/cadastro.tsx` virou a rota `/cadastro` |
| `router.push` / `replace` / `back` / `canGoBack` | Login → cadastro, cadastro → home, botão voltar |
| Componente reutilizável com props tipadas | `CampoTexto` |
| Rest/spread de props | `...inputProps` no `CampoTexto` |
| Estado com `useState` | Valores dos campos, erros, carregando, cadastro concluído |
| Renderização condicional | Mensagens de erro, olho da senha, carregando, cartão de sucesso |
| Função pura | `validar` e `traduzirErro` |
| `async/await` + `try/catch/finally` | `handleCadastrar` |
| Supabase Auth (`signUp`) | `cadastrar` em `auth.service.ts` |
| Trigger no Postgres | Criação automática do perfil |
| Supabase Auth (`signInWithPassword`) | `entrar` em `auth.service.ts`, chamada pelo login |
| Sessão salva no aparelho (`getSession`) | `usuarioLogado` e o login que pula direto para a Home |
| Hook próprio | `usePerfilLogado` em `src/hooks/use-perfil-logado.ts` |
| Props opcionais | `foto?` e `aoSair?` no `Saudacao` |
| Supabase Auth (`signOut`) | Botão de sair da Home |

---

## Código final completo

Use para conferir caso algo não funcione.

<details>
<summary><code>src/app/cadastro.tsx</code></summary>

```tsx
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { router } from 'expo-router';
import { useState } from 'react';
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
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { cadastrar } from '@/services/auth.service';

// Um erro (opcional) para cada campo do formulário
type Erros = {
  nome?: string;
  email?: string;
  senha?: string;
  confirmarSenha?: string;
};

// texto@texto.texto (validação simples, o Supabase valida de novo no servidor)
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Função pura: recebe os valores e devolve os erros encontrados
function validar(nome: string, email: string, senha: string, confirmarSenha: string): Erros {
  const erros: Erros = {};

  if (nome.trim().length < 3) {
    erros.nome = 'Informe seu nome completo.';
  }
  if (!REGEX_EMAIL.test(email.trim())) {
    erros.email = 'Informe um e-mail válido.';
  }
  if (senha.length < 6) {
    erros.senha = 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (confirmarSenha !== senha) {
    erros.confirmarSenha = 'As senhas não conferem.';
  }

  return erros;
}

// O Supabase devolve as mensagens em inglês: traduzimos as mais comuns
function traduzirErro(mensagem: string) {
  const texto = mensagem.toLowerCase();

  if (texto.includes('already registered')) {
    return 'Este e-mail já está cadastrado.';
  }
  if (texto.includes('password should be')) {
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (texto.includes('rate limit')) {
    return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  }
  if (texto.includes('network') || texto.includes('fetch')) {
    return 'Sem conexão com a internet.';
  }
  return 'Não foi possível concluir o cadastro. Tente novamente.';
}

export default function CadastroScreen() {
  // Valores digitados
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');

  // Estado da tela
  const [erros, setErros] = useState<Erros>({});
  const [erroGeral, setErroGeral] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [cadastroConcluido, setCadastroConcluido] = useState(false);

  // Se veio do login, volta. Se abriu direto (ex.: web), substitui pela tela de login.
  function voltarParaLogin() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  async function handleCadastrar() {
    const novosErros = validar(nome, email, senha, confirmarSenha);
    setErros(novosErros);
    setErroGeral('');

    // Se tiver qualquer erro, para aqui e não chama o Supabase
    if (Object.keys(novosErros).length > 0) {
      return;
    }

    setCarregando(true);
    try {
      const { user, session } = await cadastrar(nome.trim(), email, senha);

      // Com "Confirm email" ligado, o Supabase não diz que o e-mail já existe:
      // devolve um usuário "falso" sem identidades.
      if (user && user.identities?.length === 0) {
        setErroGeral('Este e-mail já está cadastrado.');
        return;
      }

      if (session) {
        // Confirmação de e-mail desligada: o usuário já está logado
        router.replace('/home');
      } else {
        // Confirmação de e-mail ligada: precisa clicar no link do e-mail antes de entrar
        setCadastroConcluido(true);
      }
    } catch (erro) {
      setErroGeral(traduzirErro(erro instanceof Error ? erro.message : ''));
    } finally {
      setCarregando(false);
    }
  }

  return (
    <SafeAreaView style={styles.tela}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
          <Pressable
            onPress={voltarParaLogin}
            hitSlop={8}
            style={styles.voltar}
            accessibilityRole="button"
            accessibilityLabel="Voltar">
            <MaterialDesignIcons name="arrow-left" size={24} color={Cores.texto} />
          </Pressable>

          <View>
            <Text style={styles.titulo}>Crie sua conta</Text>
            <Text style={styles.subtitulo}>
              Cadastre-se para agendar com o seu <Text style={styles.destaque}>Especialista</Text>
            </Text>
          </View>

          {cadastroConcluido ? (
            <View style={[styles.cartao, styles.cartaoSucesso]}>
              <MaterialDesignIcons name="email-check-outline" size={48} color={Cores.sucesso} />
              <Text style={styles.tituloSucesso}>Cadastro realizado!</Text>
              <Text style={styles.textoSucesso}>
                Enviamos um link de confirmação para {email.trim()}. Confirme o e-mail e depois
                faça o login.
              </Text>
              <Pressable
                onPress={voltarParaLogin}
                style={({ pressed }) => [styles.botao, pressed && styles.botaoPressionado]}>
                <Text style={styles.textoBotao}>Ir para o login</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.cartao}>
              <CampoTexto
                rotulo="Nome completo"
                icone="account-outline"
                placeholder="Seu nome"
                autoCapitalize="words"
                autoComplete="name"
                value={nome}
                onChangeText={setNome}
                erro={erros.nome}
              />

              <CampoTexto
                rotulo="E-mail"
                icone="email-outline"
                placeholder="seuemail@exemplo.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                value={email}
                onChangeText={setEmail}
                erro={erros.email}
              />

              <CampoTexto
                rotulo="Senha"
                icone="lock-outline"
                placeholder="Mínimo de 6 caracteres"
                senha
                autoComplete="new-password"
                value={senha}
                onChangeText={setSenha}
                erro={erros.senha}
              />

              <CampoTexto
                rotulo="Confirmar senha"
                icone="lock-check-outline"
                placeholder="Repita a senha"
                senha
                autoComplete="new-password"
                value={confirmarSenha}
                onChangeText={setConfirmarSenha}
                onSubmitEditing={handleCadastrar}
                erro={erros.confirmarSenha}
              />

              {erroGeral ? <Text style={styles.erroGeral}>{erroGeral}</Text> : null}

              <Pressable
                onPress={handleCadastrar}
                disabled={carregando}
                style={({ pressed }) => [
                  styles.botao,
                  (pressed || carregando) && styles.botaoPressionado,
                ]}>
                {carregando ? (
                  <ActivityIndicator color={Cores.branco} />
                ) : (
                  <Text style={styles.textoBotao}>Cadastrar</Text>
                )}
              </Pressable>
            </View>
          )}

          <View style={styles.rodape}>
            <Text style={styles.textoRodape}>Já tem uma conta? </Text>
            <Pressable onPress={voltarParaLogin}>
              <Text style={styles.link}>Entrar</Text>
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
  conteudo: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.four,
    width: '100%',
    maxWidth: MaxContentWidth / 2,
    alignSelf: 'center',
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
    marginTop: Spacing.one,
  },
  destaque: {
    color: Cores.primaria,
    fontWeight: '700',
  },
  cartao: {
    backgroundColor: Cores.cartao,
    borderRadius: Spacing.three,
    padding: Spacing.four,
    gap: Spacing.three,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cartaoSucesso: {
    alignItems: 'center',
  },
  tituloSucesso: {
    fontSize: 20,
    fontWeight: '700',
    color: Cores.texto,
  },
  textoSucesso: {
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
  botaoPressionado: {
    opacity: 0.8,
  },
  textoBotao: {
    color: Cores.branco,
    fontSize: 15,
    fontWeight: '600',
  },
  rodape: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  textoRodape: {
    fontSize: 13,
    color: Cores.textoSecundario,
  },
  link: {
    fontSize: 13,
    fontWeight: '600',
    color: Cores.primaria,
  },
});
```

</details>

<details>
<summary><code>src/app/(tabs)/home.tsx</code> (Parte 3)</summary>

```tsx
import {router} from 'expo-router';
import {useEffect, useState} from 'react';
import {Alert, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {verificarSupabase} from '@/services/saude.service';
import {BannerBusca} from '@/components/home/banner-busca';
import {CardEspecialista} from '@/components/home/card-especialista';
import {ListaTipos} from '@/components/home/lista-tipos';
import {Saudacao} from '@/components/home/saudacao';
import {TituloSecao} from '@/components/home/titulo-secao';
import {Cores} from '@/constants/cores';
import {BottomTabInset} from '@/constants/theme';
import {especialistas, tiposFisioterapia} from '@/data/home';
import {usePerfilLogado} from '@/hooks/use-perfil-logado';
import {sair} from '@/services/auth.service';

// A tela só monta os componentes e guarda o estado (busca e tipo selecionado).
// Cada parte visual está no seu próprio arquivo em src/components/home.
export default function HomeScreen() {
    const [busca, setBusca] = useState('');
    const [tipoSelecionado, setTipoSelecionado] = useState(tiposFisioterapia[0].id);
    const [conexao, setConexao] = useState({
        ok: false,
        mensagem: 'Verificando conexão...',
    });

    // Dados de quem está logado (tabela perfis)
    const {perfil, carregando} = usePerfilLogado();
    const nome = perfil?.nome ?? (carregando ? '' : 'Visitante');

    async function handleSair() {
        try {
            await sair();
            router.replace('/');
        } catch {
            Alert.alert('Não foi possível sair', 'Confira a conexão e tente de novo.');
        }
    }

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
    return (
        <SafeAreaView style={styles.tela} edges={['top']}>
            <ScrollView contentContainerStyle={styles.conteudo} showsVerticalScrollIndicator={false}>
                <Saudacao nome={nome} foto={perfil?.foto_url} aoSair={handleSair}/>

                <BannerBusca busca={busca} aoBuscar={setBusca}/>
              <Text
                  accessibilityLiveRegion="polite"
                  style={{ color: conexao.ok ? '#15803D' : '#64748B' }}
              >
                {conexao.mensagem}
              </Text>
                <View style={styles.secao}>
                    <TituloSecao titulo="Tipos de fisioterapia"/>
                    <ListaTipos
                        tipos={tiposFisioterapia}
                        selecionadoId={tipoSelecionado}
                        aoSelecionar={setTipoSelecionado}
                    />
                </View>

                <View style={styles.secao}>
                    <TituloSecao titulo="O seu especialista" aoVerMais={() => {
                    }}/>
                    {especialistas.map((especialista) => (
                        <CardEspecialista
                            key={especialista.id}
                            especialista={especialista}
                            aoVerDetalhes={() => {
                            }}
                        />
                    ))}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    tela: {
        flex: 1,
        backgroundColor: Cores.fundo,
    },
    conteudo: {
        padding: 20,
        gap: 24,
        paddingBottom: BottomTabInset + 24,
    },
    secao: {
        gap: 12,
    },
});
```

</details>

O `src/components/campo-texto.tsx` final é o mesmo do [Passo 4](#passo-4-criar-o-componente-campotexto) e o `src/constants/cores.ts` é o do [Passo 3](#passo-3-adicionar-cores-na-paleta). Da Parte 3, o `src/app/index.tsx` final é o do [Passo 14](#passo-14-login-de-verdade), o `perfis.service.ts` e o `use-perfil-logado.ts` são os do [Passo 15](#passo-15-buscar-os-dados-de-quem-está-logado) e o `saudacao.tsx` é o do [Passo 16.1](#161-saudacao-com-nome-foto-e-botão-sair).

## Referências

- [Expo Router: navegação](https://docs.expo.dev/router/basics/navigation/)
- [React Native: TextInput](https://reactnative.dev/docs/textinput)
- [React: criando seus próprios hooks](https://react.dev/learn/reusing-logic-with-custom-hooks)
- [Supabase: `signUp`](https://supabase.com/docs/reference/javascript/auth-signup)
- [Supabase: `signInWithPassword`](https://supabase.com/docs/reference/javascript/auth-signinwithpassword)
- [Supabase: `getSession`](https://supabase.com/docs/reference/javascript/auth-getsession) e [`signOut`](https://supabase.com/docs/reference/javascript/auth-signout)
- [Supabase: dados de usuário e triggers](https://supabase.com/docs/guides/auth/managing-user-data)
- [Supabase: desenvolvimento local com a CLI](https://supabase.com/docs/guides/local-development)
- [Supabase: rodando com Docker (self-hosting)](https://supabase.com/docs/guides/self-hosting/docker)
