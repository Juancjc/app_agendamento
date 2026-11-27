# Aula: Agenda do Especialista 🗓️

Passo a passo para criar a tela em que o **especialista cadastra os dias da semana e os horários em que atende**. Os dados ficam na tabela `horarios` do Supabase, e cada especialista só consegue mexer nos **próprios** horários.

Ao final da aula, o app ganha uma aba nova, **Agenda**. Nela o especialista escolhe um dia (Dom a Sáb), vê os horários daquele dia, adiciona um horário novo (ex.: 08:00 às 12:00) e remove os que não quer mais.

A aula é dividida em duas partes:

1. **[Parte 1: Front-end](#parte-1-front-end)** (Passos 1 a 6): a aba e a tela completas, com dados de mentira, ainda **sem** Supabase.
2. **[Parte 2: Back-end](#parte-2-back-end-supabase)** (Passos 7 a 11): preparar o banco (regras e segurança) e ligar a tela ao Supabase.

## O que você vai aprender

- Criar uma **aba nova** no app (`NativeTabs` no celular e `TabTrigger` na web)
- Usar `as const` para criar uma lista fixa e **gerar um tipo** a partir dela (`DiaSemana`)
- Escrever **funções puras** para formatar e validar horários, e para descobrir se dois horários **batem**
- Criar componentes que recebem **funções como props** (`aoSelecionar`, `aoRemover`)
- Calcular valores **a partir do estado** (`filter`, `sort`, `map`) sem criar `useState` a mais
- Recarregar os dados toda vez que a aba aparece, com `useFocusEffect`
- Atualizar listas no estado com a **forma de função** (`setHorarios((atuais) => ...)`)
- Proteger a tabela com **RLS** para que cada especialista só altere os próprios horários
- Colocar **regras no banco** (`check constraint`) para não aceitar dados errados

## Resultado final

```
┌───────────────────────────────────┐
│ Meus horários                     │
│ Escolha um dia e cadastre os      │
│ horários em que você atende.      │
│                                   │
│ Dom [Seg] Ter  Qua  Qui  Sex  Sáb │
│       •         •         •       │
│                                   │
│ Segunda-feira                     │
│ ┌───────────────────────────────┐ │
│ │ (ícone) 08:00 – 12:00  (lixo) │ │
│ └───────────────────────────────┘ │
│ ┌───────────────────────────────┐ │
│ │ (ícone) 14:00 – 18:00  (lixo) │ │
│ └───────────────────────────────┘ │
│                                   │
│ ┌───────────────────────────────┐ │
│ │ Novo horário                  │ │
│ │ Início         Fim            │ │
│ │ ┌────────────┐ ┌────────────┐ │ │
│ │ │(ícone)08:00│ │(ícone)12:00│ │ │
│ │ └────────────┘ └────────────┘ │ │
│ │ ┌───────────────────────────┐ │ │
│ │ │   +  Adicionar horário    │ │ │
│ │ └───────────────────────────┘ │ │
│ └───────────────────────────────┘ │
│                                   │
│   Home      Explore      Agenda   │
└───────────────────────────────────┘
```

- `[Seg]` é o dia selecionado (fica azul).
- A bolinha `•` embaixo do dia mostra que ele já tem algum horário cadastrado.
- Quem **não** é especialista vê um aviso no lugar do formulário. Quem não está logado vê um botão para ir ao login.

## Pré-requisitos

- **Aula de cadastro e login concluída, com as 3 partes** ([docs/tela-cadastro](../tela-cadastro/README.md)). Esta aula usa o componente `CampoTexto` (Passo 4 de lá), as cores `borda`, `erro` e `sucesso` (Passo 3), o trigger que cria o perfil (Passo 9.2), a função `usuarioLogado` (Passo 13) e o login de verdade (Passo 14).
- Supabase local rodando (CLI ou Docker) e o **Studio** aberto no navegador.
- Uma conta **confirmada** (pelo link do Mailpit) para virar especialista no Passo 7.

## Arquivos que vamos mexer

| Parte | Passo | Arquivo                                                  | O que muda                                                     |
| ----- | ----- | -------------------------------------------------------- | -------------------------------------------------------------- |
| 1     | 1     | `src/app/(tabs)/agenda.tsx`                              | **novo**: esqueleto da tela (rota `/agenda`)                   |
| 1     | 1     | `src/components/app-tabs.tsx` e `app-tabs.web.tsx`       | aba nova "Agenda"                                              |
| 1     | 2     | `src/constants/dias-semana.ts`                           | **novo**: os 7 dias e o tipo `DiaSemana`                       |
| 1     | 3     | `src/utils/horarios.ts`                                  | **novo**: tipo `Horario` e funções puras de horário           |
| 1     | 4     | `src/components/agenda/seletor-dias.tsx`                 | **novo**: linha com os 7 dias                                  |
| 1     | 5     | `src/components/agenda/item-horario.tsx`                 | **novo**: linha "08:00 – 12:00" com a lixeira                  |
| 1     | 6     | `src/app/(tabs)/agenda.tsx`                              | tela completa com dados de mentira                             |
| 2     | 7     | Supabase (SQL Editor do Studio)                          | regras na tabela, RLS e uma conta de especialista              |
| 2     | 8     | `src/services/horarios.service.ts`                       | tipos corrigidos (`dia_semana` é texto) e `deletarHorario` seguro |
| 2     | 8     | `src/services/especialistas.service.ts`                  | nova função `buscarEspecialistaDoUsuario`                      |
| 2     | 9     | `src/app/(tabs)/agenda.tsx`                              | carregar, adicionar e remover no Supabase                      |

## Como a agenda funciona

```mermaid
flowchart TD
    A[Aba Agenda aparece] --> B{Tem alguém logado?}
    B -->|não| C[Aviso + botão 'Ir para o login']
    B -->|sim| D{"É especialista?<br/>(tem linha em especialistas)"}
    D -->|não| E[Aviso: área do especialista]
    D -->|sim| F[Busca os horários no Supabase]
    F --> G[Escolhe o dia]
    G --> H[Digita início e fim]
    H --> I{Formato certo, fim depois do início<br/>e sem bater com outro horário?}
    I -->|não| H
    I -->|sim| J["insert em horarios"]
    G --> L[Toca na lixeira] --> M["delete em horarios"]
    J -.->|RLS confere se o horário é dele| K[(tabela horarios)]
    M -.->|RLS confere se o horário é dele| K
```

A tabela `horarios` já existe no banco (veja o [diagrama no README principal](../../README.md#banco-de-dados)):

| Coluna            | Tipo      | Exemplo                                  |
| ----------------- | --------- | ---------------------------------------- |
| `id`              | `int`     | `1` (o banco gera sozinho)               |
| `especialista_id` | `uuid`    | id da linha em `especialistas`           |
| `dia_semana`      | `varchar` | `'segunda'`                              |
| `hora_inicio`     | `time`    | `'08:00:00'`                             |
| `hora_fim`        | `time`    | `'12:00:00'`                             |

> **Atenção:** o `dia_semana` é **texto** (`'segunda'`, `'quarta'`...), e não número. O `src/services/horarios.service.ts` atual declara `diaSemana: number`, o que está errado. Vamos corrigir no Passo 8.

---

# Parte 1: Front-end

Nesta parte construímos **a tela inteira** com dados de mentira guardados no `useState`. Dá para adicionar e remover horários e ver tudo funcionando, sem depender do banco.

## Passo 1: Criar a aba "Agenda"

**1.1** Abas também são rotas: todo arquivo dentro de `src/app/(tabs)/` vira uma tela. Crie `src/app/(tabs)/agenda.tsx`:

```tsx
import { StyleSheet, Text, View } from 'react-native';

export default function AgendaScreen() {
  return (
    <View style={styles.tela}>
      <Text>Agenda do especialista</Text>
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

**1.2** Agora o botão da aba. No celular as abas são nativas e ficam em `src/components/app-tabs.tsx`. Adicione um terceiro `NativeTabs.Trigger` logo depois do `explore`, antes de fechar o `</NativeTabs>`:

```tsx
<NativeTabs.Trigger name="agenda">
    <NativeTabs.Trigger.Label>Agenda</NativeTabs.Trigger.Label>
    <NativeTabs.Trigger.Icon
        src={{
            default: <NativeTabs.Trigger.VectorIcon family={MaterialDesignIcons} name="calendar-clock-outline" />, // aba inativa
            selected: <NativeTabs.Trigger.VectorIcon family={MaterialDesignIcons} name="calendar-clock" />, // aba ativa
        }}
        renderingMode="template"
    />
</NativeTabs.Trigger>
```

**1.3** Na web as abas são outro arquivo: `src/components/app-tabs.web.tsx`. Adicione o terceiro `TabTrigger` depois do `explore`:

```tsx
<TabTrigger name="agenda" href="/agenda" asChild>
  <TabButton>Agenda</TabButton>
</TabTrigger>
```

O que explicar neste passo:

- **`(tabs)` é um grupo de rotas**: os parênteses não entram no endereço. `src/app/(tabs)/agenda.tsx` vira `/agenda`.
- O `name="agenda"` do `Trigger` precisa ser **igual ao nome do arquivo** (sem o `.tsx`).
- **Dois arquivos de abas**: o Expo escolhe sozinho `app-tabs.web.tsx` no navegador e `app-tabs.tsx` no celular. Por isso a aba nova precisa entrar nos dois.

**Teste:** a barra de baixo ganhou a aba "Agenda" com o ícone de calendário, e ela abre o texto "Agenda do especialista".

> **TypeScript reclamou de `'/agenda'`?** Os tipos das rotas são gerados pelo `npx expo start`. Pare (`Ctrl + C`) e rode de novo.

## Passo 2: Os dias da semana

Crie `src/constants/dias-semana.ts`:

```ts
// Os 7 dias da semana. O "valor" é o texto que fica salvo no banco (coluna horarios.dia_semana).
export const DIAS_SEMANA = [
  { valor: 'domingo', curto: 'Dom', nome: 'Domingo' },
  { valor: 'segunda', curto: 'Seg', nome: 'Segunda-feira' },
  { valor: 'terca', curto: 'Ter', nome: 'Terça-feira' },
  { valor: 'quarta', curto: 'Qua', nome: 'Quarta-feira' },
  { valor: 'quinta', curto: 'Qui', nome: 'Quinta-feira' },
  { valor: 'sexta', curto: 'Sex', nome: 'Sexta-feira' },
  { valor: 'sabado', curto: 'Sáb', nome: 'Sábado' },
] as const;

// 'domingo' | 'segunda' | ... | 'sabado': o TypeScript monta a lista sozinho a partir do array
export type DiaSemana = (typeof DIAS_SEMANA)[number]['valor'];

// nomeDoDia('terca') → 'Terça-feira'
export function nomeDoDia(dia: DiaSemana) {
  return DIAS_SEMANA.find((item) => item.valor === dia)?.nome ?? dia;
}
```

O que explicar neste passo:

- **Três textos por dia**: `valor` vai para o banco, `curto` aparece nos botões e `nome` aparece no título da lista.
- **`valor` sem acento** (`terca`, `sabado`): é o que vai para o banco. Evita problema de digitação e de comparação. O acento fica só no que a pessoa lê.
- **`as const`**: diz ao TypeScript que a lista **nunca muda**. Sem ele, `valor` seria só `string`. Com ele, o TypeScript sabe exatamente quais são os 7 textos.
- **`DiaSemana`**: um tipo **criado a partir do array**. Se alguém escrever `'segunda-feira'` ou `'sabádo'` no código, o TypeScript avisa. E se um dia o array mudar, o tipo muda junto.
- **`?.` e `??`**: o `find` pode não achar nada (`undefined`). O `?.nome` só lê o nome se achou, e o `?? dia` usa o próprio valor como plano B.

## Passo 3: Funções puras de horário

Toda a "inteligência" sobre horários fica em um arquivo separado, sem tela e sem Supabase. Crie `src/utils/horarios.ts`:

```ts
import type { DiaSemana } from '@/constants/dias-semana';

// Um horário de atendimento, no mesmo formato da tabela "horarios" do banco
export type Horario = {
  id: number;
  especialista_id: string;
  dia_semana: DiaSemana;
  hora_inicio: string; // o banco devolve "08:00:00"
  hora_fim: string;
};

// "08:00:00" → "08:00" (para mostrar na tela)
export function exibirHora(hora: string) {
  return hora.slice(0, 5);
}

// Coloca os dois pontos enquanto a pessoa digita: "0830" → "08:30"
export function formatarHora(texto: string) {
  const numeros = texto.replace(/\D/g, '').slice(0, 4);

  if (numeros.length <= 2) {
    return numeros;
  }
  return `${numeros.slice(0, 2)}:${numeros.slice(2)}`;
}

// De 00:00 até 23:59
const REGEX_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export function horaValida(hora: string) {
  return REGEX_HORA.test(hora);
}

// Dois horários batem quando um começa antes do outro terminar.
// Como as horas sempre têm 2 dígitos ("08:00"), dá para comparar como texto.
export function temConflito(inicio: string, fim: string, existentes: Horario[]) {
  return existentes.some(
    (horario) => inicio < exibirHora(horario.hora_fim) && fim > exibirHora(horario.hora_inicio),
  );
}
```

O que explicar neste passo:

- **Função pura**: recebe valores e devolve um resultado, sem mexer em nada fora dela. Fica fácil de testar e de reaproveitar (a próxima aula, do cliente agendando, vai usar as mesmas funções).
- **`formatarHora`**: `replace(/\D/g, '')` apaga tudo que não é número, `slice(0, 4)` limita a 4 dígitos e depois colocamos o `:` no meio. A pessoa digita `0830` e vê `08:30`. O apagar também funciona, porque o `:` some quando sobram 2 dígitos.
- **`REGEX_HORA`**: `[01]\d|2[0-3]` aceita de `00` a `23` e `[0-5]\d` aceita de `00` a `59`. Então `24:00` e `08:60` são recusados.
- **Comparar horas como texto**: `'08:00' < '12:00'` é `true`, porque o JavaScript compara letra por letra. Só funciona porque as horas **sempre** têm 2 dígitos. Com `'8:00'` daria errado, e por isso o `horaValida` exige o zero na frente.
- **`temConflito`**: dois intervalos batem quando **um começa antes do outro terminar**. Desenhe no quadro:

```
Existente:        08:00 ████████ 12:00
Novo 10:00-14:00:          ██████████      → bate (10:00 < 12:00 e 14:00 > 08:00)
Novo 12:00-14:00:                  ████    → não bate (12:00 < 12:00 é falso)
Novo 06:00-08:00:   ████                   → não bate (08:00 > 08:00 é falso)
```

Um horário pode **encostar** no outro (terminar 12:00 e o próximo começar 12:00), mas não pode passar por cima.

## Passo 4: Componente `SeletorDias`

A linha com os 7 dias vira um componente. Crie `src/components/agenda/seletor-dias.tsx`:

```tsx
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Cores } from '@/constants/cores';
import { DIAS_SEMANA, type DiaSemana } from '@/constants/dias-semana';

type SeletorDiasProps = {
  selecionado: DiaSemana;
  aoSelecionar: (dia: DiaSemana) => void;
  diasComHorario: DiaSemana[]; // dias que já têm horário ganham uma bolinha
};

// Linha com os 7 dias da semana. O dia selecionado fica azul.
export function SeletorDias({ selecionado, aoSelecionar, diasComHorario }: SeletorDiasProps) {
  return (
    <View style={styles.linha}>
      {DIAS_SEMANA.map((dia) => {
        const ativo = dia.valor === selecionado;
        const temHorario = diasComHorario.includes(dia.valor);

        return (
          <Pressable
            key={dia.valor}
            onPress={() => aoSelecionar(dia.valor)}
            style={[styles.dia, ativo && styles.diaAtivo]}
            accessibilityRole="button"
            accessibilityLabel={dia.nome}
            accessibilityState={{ selected: ativo }}>
            <Text style={[styles.texto, ativo && styles.textoAtivo]}>{dia.curto}</Text>
            <View
              style={[
                styles.bolinha,
                temHorario && (ativo ? styles.bolinhaAtiva : styles.bolinhaVisivel),
              ]}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  linha: {
    flexDirection: 'row',
    gap: 6,
  },
  dia: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Cores.cartao,
  },
  diaAtivo: {
    backgroundColor: Cores.primaria,
  },
  texto: {
    fontSize: 13,
    fontWeight: '600',
    color: Cores.texto,
  },
  textoAtivo: {
    color: Cores.branco,
  },
  bolinha: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'transparent',
  },
  bolinhaVisivel: {
    backgroundColor: Cores.primaria,
  },
  bolinhaAtiva: {
    backgroundColor: Cores.branco,
  },
});
```

O que explicar neste passo:

- **O componente não guarda qual dia está selecionado**. Ele recebe `selecionado` e avisa a tela pelo `aoSelecionar`. Quem manda é a tela. É o mesmo padrão do `ListaTipos` da Home (`selecionadoId` + `aoSelecionar`).
- **`flex: 1` em cada dia**: os 7 botões dividem a largura em partes iguais, em qualquer tamanho de celular.
- **Estilo condicional**: `[styles.dia, ativo && styles.diaAtivo]`. Se `ativo` for `false`, o React Native ignora o `false` e fica só o estilo base.
- **A bolinha sempre existe**, mas é transparente quando o dia não tem horário. Assim os botões ficam todos com a mesma altura.
- **`accessibilityState={{ selected: ativo }}`**: o leitor de tela fala "Segunda-feira, selecionado".

## Passo 5: Componente `ItemHorario`

Cada horário da lista é uma linha com a faixa de horas e a lixeira. Crie `src/components/agenda/item-horario.tsx`:

```tsx
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Cores } from '@/constants/cores';
import { exibirHora, type Horario } from '@/utils/horarios';

type ItemHorarioProps = {
  horario: Horario;
  aoRemover: () => void;
  removendo?: boolean;
};

// Uma linha da lista: relógio, "08:00 – 12:00" e a lixeira
export function ItemHorario({ horario, aoRemover, removendo = false }: ItemHorarioProps) {
  const faixa = `${exibirHora(horario.hora_inicio)} – ${exibirHora(horario.hora_fim)}`;

  return (
    <View style={styles.item}>
      <MaterialDesignIcons name="clock-outline" size={20} color={Cores.primaria} />
      <Text style={styles.faixa}>{faixa}</Text>

      {removendo ? (
        <ActivityIndicator color={Cores.erro} />
      ) : (
        <Pressable
          onPress={aoRemover}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Remover horário ${faixa}`}>
          <MaterialDesignIcons name="trash-can-outline" size={22} color={Cores.erro} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Cores.branco,
    borderWidth: 1,
    borderColor: Cores.borda,
    borderRadius: 10,
    paddingHorizontal: 16,
    height: 52,
  },
  faixa: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: Cores.texto,
  },
});
```

O que explicar neste passo:

- **`removendo = false`**: valor padrão da prop. Na Parte 1 a tela nem manda essa prop. Na Parte 2 ela mostra o carregando no lugar da lixeira enquanto o Supabase apaga.
- **`flex: 1` no texto**: o texto ocupa o espaço que sobra e empurra a lixeira para a direita.
- **`accessibilityLabel` com a faixa**: o leitor de tela fala "Remover horário 08:00 – 12:00, botão", e não só "botão".

## Passo 6: Montar a tela com dados de mentira

Agora substitua **todo** o conteúdo de `src/app/(tabs)/agenda.tsx`. Nesta versão os horários ficam só na memória (somem quando o app recarrega):

```tsx
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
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

import { ItemHorario } from '@/components/agenda/item-horario';
import { SeletorDias } from '@/components/agenda/seletor-dias';
import { CampoTexto } from '@/components/campo-texto';
import { Cores } from '@/constants/cores';
import { nomeDoDia, type DiaSemana } from '@/constants/dias-semana';
import { BottomTabInset } from '@/constants/theme';
import { formatarHora, horaValida, temConflito, type Horario } from '@/utils/horarios';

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

// Dados de mentira só para montar a tela. Na Parte 2 eles vêm do Supabase.
const HORARIOS_EXEMPLO: Horario[] = [
  { id: 1, especialista_id: 'exemplo', dia_semana: 'segunda', hora_inicio: '08:00:00', hora_fim: '12:00:00' },
  { id: 2, especialista_id: 'exemplo', dia_semana: 'segunda', hora_inicio: '14:00:00', hora_fim: '18:00:00' },
  { id: 3, especialista_id: 'exemplo', dia_semana: 'quarta', hora_inicio: '08:00:00', hora_fim: '12:00:00' },
];

export default function AgendaScreen() {
  // Dados da agenda
  const [horarios, setHorarios] = useState<Horario[]>(HORARIOS_EXEMPLO);
  const [diaSelecionado, setDiaSelecionado] = useState<DiaSemana>('segunda');

  // Formulário
  const [inicio, setInicio] = useState('');
  const [fim, setFim] = useState('');
  const [erros, setErros] = useState<Erros>({});

  // Valores calculados a partir do estado (não precisam de useState)
  const horariosDoDia = horarios
    .filter((horario) => horario.dia_semana === diaSelecionado)
    .sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio));
  const diasComHorario = horarios.map((horario) => horario.dia_semana);

  function trocarDia(dia: DiaSemana) {
    setDiaSelecionado(dia);
    setErros({});
  }

  function handleAdicionar() {
    const novosErros = validar(inicio, fim, horariosDoDia);
    setErros(novosErros);

    if (Object.keys(novosErros).length > 0) {
      return;
    }

    const novo: Horario = {
      id: Math.max(0, ...horarios.map((horario) => horario.id)) + 1, // provisório: na Parte 2 o banco cria o id
      especialista_id: 'exemplo',
      dia_semana: diaSelecionado,
      hora_inicio: `${inicio}:00`,
      hora_fim: `${fim}:00`,
    };
    setHorarios([...horarios, novo]);
    setInicio('');
    setFim('');
  }

  function handleRemover(id: number) {
    setHorarios(horarios.filter((horario) => horario.id !== id));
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

            <Pressable
              onPress={handleAdicionar}
              style={({ pressed }) => [styles.botao, pressed && styles.botaoPressionado]}>
              <MaterialDesignIcons name="plus" size={20} color={Cores.branco} />
              <Text style={styles.textoBotao}>Adicionar horário</Text>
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
  botao: {
    flexDirection: 'row',
    gap: 8,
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
});
```

O que explicar neste passo:

- **Valores calculados**: `horariosDoDia` e `diasComHorario` **não** são `useState`. Eles são recalculados a cada render a partir de `horarios` e `diaSelecionado`. Se fossem estado, teríamos que lembrar de atualizar os dois juntos, e uma hora iam ficar diferentes.
- **`filter` antes do `sort`**: o `sort` **altera** o array em que é chamado. Como o `filter` já devolve um array **novo**, o `sort` não mexe no estado. Nunca faça `horarios.sort(...)` direto: isso alteraria o estado sem o React saber.
- **Nunca alterar o estado direto**: para adicionar usamos `[...horarios, novo]` (array novo com tudo + o novo). Para remover usamos `filter` (array novo sem o item). O `push` e o `splice` alterariam o array antigo, e a tela não atualizaria.
- **`validar` em três etapas**: primeiro o formato, depois se o fim vem depois do início e por último se bate com outro horário **do mesmo dia** (por isso ela recebe só `horariosDoDia`).
- **`onChangeText={(texto) => setInicio(formatarHora(texto))}`**: o valor passa pela função pura **antes** de ir para o estado. O campo nunca guarda nada diferente de `HH:MM`.
- **`keyboardType="number-pad"`** abre o teclado só de números, e o `maxLength={5}` impede digitar além de `HH:MM`.
- **`CampoTexto` reaproveitado**: é o mesmo componente da aula de cadastro, agora com os ícones `clock-start` e `clock-end`. Cada campo fica dentro de uma `View` com `flex: 1` para os dois dividirem a linha.
- **`trocarDia` limpa os erros**: um erro do dia anterior não faz sentido no dia novo.

**Teste:**

| Cenário                                             | Resultado esperado                                  |
| --------------------------------------------------- | --------------------------------------------------- |
| Abrir a aba                                         | Segunda selecionada com 08:00–12:00 e 14:00–18:00   |
| Tocar em "Ter"                                      | "Nenhum horário neste dia."                          |
| Digitar `0730` no início                            | O campo mostra `07:30`                              |
| Início `25:00`                                      | "Use HH:MM (ex.: 08:00)."                           |
| Início `14:00`, fim `10:00`                         | "Precisa ser depois do início."                     |
| Segunda: início `10:00`, fim `15:00`                | "Bate com outro horário do dia."                    |
| Segunda: início `12:00`, fim `14:00`                | Adiciona e aparece **entre** os outros dois (ordenado) |
| Adicionar um horário na terça                       | A bolinha aparece embaixo de "Ter"                  |
| Tocar na lixeira                                    | O horário some                                      |

### ✅ Fim da Parte 1

A tela está completa e testada. Na Parte 2 os horários de mentira saem e entram os do Supabase.

---

# Parte 2: Back-end (Supabase)

## Passo 7: Preparar o banco

Tudo deste passo é feito no **SQL Editor** do Studio. Rode um bloco de cada vez.

> **Usando a CLI?** O que é rodado direto no SQL Editor some no `supabase db reset`. Para não perder, salve como *migration*: `supabase migration new agenda_especialista`, cole os blocos no arquivo criado em `supabase/migrations/` e rode `supabase migration up`.

### 7.1 Regras na tabela

O app já valida tudo antes de enviar, mas o banco é a **última barreira**: alguém pode chamar a API sem passar pelo app. Vamos fazer o banco recusar dias inventados e horários de trás para frente:

```sql
-- Só aceita os 7 dias que o app usa
alter table public.horarios drop constraint if exists horarios_dia_semana_valido;
alter table public.horarios
  add constraint horarios_dia_semana_valido
  check (dia_semana in ('domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'));

-- O fim precisa ser depois do início
alter table public.horarios drop constraint if exists horarios_fim_depois_do_inicio;
alter table public.horarios
  add constraint horarios_fim_depois_do_inicio
  check (hora_fim > hora_inicio);
```

- **`check`**: uma condição que **toda** linha precisa cumprir. Se um `insert` ou `update` quebrar a regra, o banco recusa com o erro `violates check constraint`.
- **`drop constraint if exists`** antes do `add`: assim dá para rodar o bloco de novo sem erro de "já existe".
- Se o `add constraint` falhar dizendo que alguma linha viola a regra, é porque já existe um horário com dia escrito diferente (ex.: `'Segunda'`). Corrija essa linha no Table Editor e rode de novo.

### 7.2 Segurança: cada especialista só mexe nos seus horários (RLS)

O RLS (*Row Level Security*) já está ligado na tabela `horarios`. Sem nenhuma política de escrita, **ninguém** consegue gravar: o app recebe `new row violates row-level security policy`. Vamos dizer ao banco quem pode fazer o quê:

```sql
alter table public.horarios enable row level security;

-- Qualquer pessoa pode VER os horários (o cliente precisa ver para agendar)
drop policy if exists "horarios: todos podem ver" on public.horarios;
create policy "horarios: todos podem ver"
  on public.horarios for select
  to anon, authenticated
  using (true);

-- Só o dono pode CRIAR
drop policy if exists "horarios: especialista cria os seus" on public.horarios;
create policy "horarios: especialista cria os seus"
  on public.horarios for insert
  to authenticated
  with check (
    especialista_id in (
      select id from public.especialistas where perfil_id = (select auth.uid())
    )
  );

-- Só o dono pode ALTERAR
drop policy if exists "horarios: especialista altera os seus" on public.horarios;
create policy "horarios: especialista altera os seus"
  on public.horarios for update
  to authenticated
  using (
    especialista_id in (
      select id from public.especialistas where perfil_id = (select auth.uid())
    )
  )
  with check (
    especialista_id in (
      select id from public.especialistas where perfil_id = (select auth.uid())
    )
  );

-- Só o dono pode APAGAR
drop policy if exists "horarios: especialista remove os seus" on public.horarios;
create policy "horarios: especialista remove os seus"
  on public.horarios for delete
  to authenticated
  using (
    especialista_id in (
      select id from public.especialistas where perfil_id = (select auth.uid())
    )
  );
```

Leia a política de `insert` em voz alta com a turma:

> "Um usuário **logado** (`authenticated`) pode inserir um horário **se** o `especialista_id` desse horário for o id de uma linha de `especialistas` cujo `perfil_id` é **ele mesmo** (`auth.uid()`)."

- **`auth.uid()`**: o id do usuário que fez a requisição. O Supabase tira esse id do token de login, então o app **não tem como mentir** quem é.
- **`using`** filtra as linhas que já existem (quais posso alterar ou apagar). **`with check`** confere a linha nova (o que estou tentando gravar). O `update` usa os dois: só altero os meus, e não posso "passar" um horário para outro especialista.
- **`(select auth.uid())`** entre parênteses: o Postgres calcula uma vez só por consulta, em vez de uma vez por linha. É a forma recomendada pelo Supabase.
- **Por que isso importa?** O app sempre manda o `especialista_id` certo, mas qualquer pessoa com a chave pública pode chamar a API direto. Quem garante a segurança é o banco, e não a tela.

### 7.3 Transformar uma conta em especialista

Uma conta vira especialista quando o perfil tem `tipo = 'especialista'` **e** existe uma linha na tabela `especialistas` apontando para ela. Use a conta confirmada da aula de cadastro e **troque o e-mail nos dois lugares**:

```sql
-- 1. Cria o perfil se ainda não existir, ou só muda o tipo para especialista
insert into public.perfis (id, nome, tipo)
select id, coalesce(raw_user_meta_data ->> 'nome', email), 'especialista'
from auth.users
where email = 'carla@teste.com'
on conflict (id) do update set tipo = 'especialista';

-- 2. Cria a linha em especialistas (só se ainda não existir)
insert into public.especialistas (id, perfil_id, profissao, especialidade, clinica, valor)
select gen_random_uuid(), u.id, 'Fisioterapeuta', 'Ortopedia', 'Clínica MyFisio', 150
from auth.users u
where u.email = 'carla@teste.com'
  and not exists (select 1 from public.especialistas e where e.perfil_id = u.id);
```

- **`on conflict (id) do update`**: se o perfil já existe (criado pelo trigger da aula de cadastro), só muda o `tipo`. Se não existe, cria.
- **`not exists`**: impede criar duas linhas de especialista para a mesma pessoa. Pode rodar de novo sem medo.
- **Turma toda?** Cada aluno pode rodar com o próprio e-mail, ou o professor roda uma vez para cada conta.

### 7.4 Conferir

```sql
select p.nome, p.tipo, e.id as especialista_id, e.profissao
from public.perfis p
join public.especialistas e on e.perfil_id = p.id
join auth.users u on u.id = p.id
where u.email = 'carla@teste.com';
```

Precisa voltar **uma** linha, com `tipo = especialista`.

## Passo 8: Ajustar os services

### 8.1 `horarios.service.ts`

Substitua **todo** o conteúdo de `src/services/horarios.service.ts`:

```ts
import type { DiaSemana } from '@/constants/dias-semana';
import { supabase } from '@/lib/supabase';
import type { Horario } from '@/utils/horarios';

const campos = 'id, especialista_id, dia_semana, hora_inicio, hora_fim';

export async function listarHorarios(especialistaId: string) {
    const { data, error } = await supabase
        .from('horarios')
        .select(campos)
        .eq('especialista_id', especialistaId)
        .order('hora_inicio');

    if (error) throw error;

    return data as Horario[];
}

export async function criarHorario(especialistaId: string, diaSemana: DiaSemana, horaInicio: string, horaFim: string) {
    const { data, error } = await supabase
        .from('horarios')
        .insert({
            especialista_id: especialistaId,
            dia_semana: diaSemana,
            hora_inicio: horaInicio,
            hora_fim: horaFim,
        })
        .select(campos)
        .single();

    if (error) throw error;

    return data as Horario;
}

export async function atualizarHorario(id: number, diaSemana: DiaSemana, horaInicio: string, horaFim: string) {
    const { data, error } = await supabase
        .from('horarios')
        .update({
            dia_semana: diaSemana,
            hora_inicio: horaInicio,
            hora_fim: horaFim,
        })
        .eq('id', id)
        .select(campos)
        .single();

    if (error) throw error;

    return data as Horario;
}

export async function deletarHorario(id: number) {
    const { data, error } = await supabase
        .from('horarios')
        .delete()
        .eq('id', id)
        .select('id');

    if (error) throw error;

    // Com RLS, apagar o horário de outra pessoa não dá erro: o banco só não apaga nada
    if (data.length === 0) {
        throw new Error('Horário não encontrado ou sem permissão para remover.');
    }
}
```

O que mudou e por quê:

- **`diaSemana: DiaSemana`** (antes era `number`): agora bate com o banco, que guarda texto. Se alguém passar `1` ou `'Segunda'`, o TypeScript avisa antes de rodar.
- **`id: number`** (antes era `string`): a coluna `id` de `horarios` é `int`.
- **`as Horario[]`**: o Supabase não conhece os tipos das nossas tabelas, então dizemos ao TypeScript o formato que vem do banco.
- **`.insert(...).select(campos).single()`**: depois de inserir, o banco devolve a linha criada, **com o `id` que ele gerou**. É essa linha que a tela coloca na lista.
- **`deletarHorario` sem `.single()`**: quando o RLS não deixa apagar, o Postgres **não dá erro**. Ele simplesmente não acha nenhuma linha "sua" com aquele id e apaga zero linhas. Por isso pedimos as linhas apagadas com `.select('id')` e conferimos se veio alguma. Sem isso, a tela tiraria o horário da lista, mas ele continuaria no banco.

### 8.2 `especialistas.service.ts`

No final de `src/services/especialistas.service.ts`, adicione:

```ts
// Procura o especialista ligado ao perfil (o id do perfil é o mesmo id do usuário logado)
export async function buscarEspecialistaDoUsuario(perfilId: string) {
    const { data, error } = await supabase
        .from('especialistas')
        .select('id, profissao')
        .eq('perfil_id', perfilId)
        .maybeSingle();

    if (error) throw error;

    return data; // null quando o usuário não é especialista
}
```

- **`maybeSingle()`** em vez de `single()`: o `single()` dá **erro** quando não acha nada. O `maybeSingle()` devolve `null`, que é exatamente a resposta "esse usuário não é especialista".
- **O caminho dos ids**: usuário logado (`auth.users.id`) = `perfis.id` = `especialistas.perfil_id`. E o `especialistas.id` é o que vai em `horarios.especialista_id`.

### 8.3 `auth.service.ts`

A função `usuarioLogado` já foi criada no Passo 13 da aula de cadastro. Confira se ela está no final de `src/services/auth.service.ts` (se não estiver, adicione):

```ts
// Quem está logado? Lê a sessão salva no aparelho (não vai ao servidor). null = ninguém.
export async function usuarioLogado() {
    const { data } = await supabase.auth.getSession();
    return data.session?.user ?? null;
}
```

- **`getSession()`** lê a sessão que o Supabase guardou no aparelho no login (no `AsyncStorage` do celular ou no `localStorage` do navegador). É rápido, porque não faz requisição.
- Usamos só para descobrir o **id** de quem está usando o app. A segurança de verdade continua no RLS do Passo 7.2: o servidor confere o token em toda requisição.

## Passo 9: Conectar a tela ao Supabase

Agora a tela da Parte 1 troca os dados de mentira pelo banco. Faça as mudanças em `src/app/(tabs)/agenda.tsx` na ordem abaixo. Se algo ficar confuso, o [código final completo](#código-final-completo) está no fim da aula.

**9.1** Atualize os imports. Entram `router` e `useFocusEffect` do `expo-router`, `useCallback` do React, `ActivityIndicator` do React Native e as funções dos services:

```tsx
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
```

**9.2** Logo abaixo dos imports, crie o tipo `Situacao`:

```tsx
// Em que situação a tela está: cada uma mostra uma coisa diferente
type Situacao = 'carregando' | 'deslogado' | 'cliente' | 'erro' | 'especialista';
```

**9.3** **Apague** a constante `HORARIOS_EXEMPLO`. No lugar dela (abaixo da função `validar`), coloque a tradução dos erros e os textos dos avisos:

```tsx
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
```

**9.4** Troque os `useState` do começo da tela por estes. A lista agora começa **vazia**, e entram os estados de situação, do envio e da remoção:

```tsx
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
```

**9.5** Logo abaixo dos `useState`, carregue os dados toda vez que a aba aparecer:

```tsx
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
```

**9.6** Troque o `trocarDia`, o `handleAdicionar` e o `handleRemover` pelas versões que falam com o Supabase:

```tsx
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
```

**9.7** Logo **antes** do `return (` principal, mostre o carregando e os avisos:

```tsx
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
```

**9.8** No JSX do formulário, três ajustes:

```tsx
{/* 1. O ItemHorario ganha a prop removendo */}
<ItemHorario
  key={horario.id}
  horario={horario}
  aoRemover={() => handleRemover(horario.id)}
  removendo={removendoId === horario.id}
/>

{/* 2. Antes do botão "Adicionar horário", o erro geral */}
{erroGeral ? <Text style={styles.erroGeral}>{erroGeral}</Text> : null}

{/* 3. O botão mostra o carregando e não aceita dois toques */}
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
```

**9.9** No `StyleSheet`, adicione os estilos novos:

```tsx
centro: {
  alignItems: 'center',
  justifyContent: 'center',
  padding: 32,
  gap: 12,
},
erroGeral: {
  fontSize: 13,
  color: Cores.erro,
  textAlign: 'center',
},
botaoAviso: {
  alignSelf: 'stretch',
  marginTop: 12,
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
```

O que explicar neste passo:

- **`Situacao` em vez de vários booleanos**: com `estaCarregando`, `estaLogado`, `ehEspecialista` e `deuErro` dá para chegar a combinações impossíveis (carregando **e** com erro ao mesmo tempo?). Com um tipo só, a tela está sempre em **exatamente uma** situação.
- **`useFocusEffect` em vez de `useEffect`**: as abas **não são desmontadas** quando você troca de aba. Um `useEffect(..., [])` rodaria só na primeira vez. O `useFocusEffect` roda **toda vez que a aba aparece**. Assim, se o professor transformar a conta em especialista pelo SQL, basta trocar de aba e voltar.
- **`useCallback` em volta**: o `useFocusEffect` precisa receber sempre a **mesma** função, senão ele roda de novo a cada render. O `useCallback(..., [])` cria a função uma vez só.
- **A variável `ativo`**: se a pessoa sair da aba antes de a resposta chegar, a função de limpeza (`return () => { ativo = false }`) roda, e a resposta atrasada é ignorada. É o mesmo padrão do `verificarSupabase` da Home.
- **`setHorarios((atuais) => [...atuais, novo])`**: depois de um `await`, o `horarios` que a função "enxerga" pode estar **velho** (outro horário pode ter sido removido nesse meio tempo). A forma de função recebe sempre a lista **mais recente**.
- **`removendoId`**: guarda **qual** horário está sendo apagado. Só aquela linha mostra o carregando, e as outras continuam normais.
- **`AVISOS[situacao]`**: depois dos dois `if` com `return`, o TypeScript sabe que `situacao` só pode ser `'deslogado'`, `'cliente'` ou `'erro'`, então `AVISOS[situacao]` é seguro. Isso se chama **estreitamento de tipo** (*narrowing*).
- **Hooks antes dos `return`**: todos os `useState` e o `useFocusEffect` ficam **acima** dos `if` que retornam cedo. Hooks precisam ser chamados sempre, na mesma ordem.
- **Mandamos `08:00`, e o banco devolve `08:00:00`**: o Postgres completa os segundos. Por isso o `exibirHora` corta para 5 caracteres.

## Passo 10: Testar

Entre no app com a conta que virou especialista no Passo 7.3 e abra a aba **Agenda**.

| Cenário                                                   | Resultado esperado                                         |
| --------------------------------------------------------- | ---------------------------------------------------------- |
| Abrir a aba logado como especialista                       | Lista vazia em todos os dias (a conta é nova)              |
| Adicionar segunda 08:00–12:00                              | Aparece na lista e a bolinha surge embaixo de "Seg"         |
| Recarregar o app (`r` no terminal do Expo) e voltar à aba  | O horário continua lá (veio do banco)                      |
| Segunda 10:00–15:00                                        | "Bate com outro horário do dia." (nem chega no Supabase)   |
| Tocar na lixeira                                           | Carregando na linha e o horário some                        |
| Botão durante o envio                                      | Mostra o carregando e não aceita um segundo toque          |
| Entrar com uma conta que **não** é especialista            | Aviso "Área do especialista"                               |
| Abrir a aba sem estar logado (ex.: web em aba anônima)     | Aviso "Entre na sua conta" e botão "Ir para o login"       |
| Supabase parado (`docker compose stop` / `supabase stop`)  | Ao adicionar: "Não foi possível salvar..." e o app não trava |

Depois confira no Studio, em **Table Editor → horarios**: as linhas novas têm o `especialista_id` da conta logada e o `dia_semana` em texto (`segunda`).

**Teste de segurança (opcional, para a turma ver o RLS funcionando):** os horários de exemplo (ids 1, 2 e 3) são da especialista Carla, do seed. Mesmo logado como especialista, tente apagar um deles chamando o service direto. Por exemplo, coloque temporariamente `deletarHorario(1)` em um botão. O resultado é "Você não tem permissão para alterar estes horários." e a linha continua no banco.

## Passo 11: Lint e typecheck

Antes de dar a tarefa por concluída:

```bash
npx expo lint      # padrão de código (ESLint)
npx tsc --noEmit   # erros de tipo (TypeScript)
```

Não pode aparecer nenhum erro nos arquivos desta aula.

> **Erro em `app-tabs.web.tsx` no `TabButton` (`Types of property 'ref' are incompatible`)?** Esse erro **já existia** antes desta aula (é do template, na linha do `<Pressable {...props}>`) e não tem relação com a agenda. O mesmo vale para os avisos do lint em `use-color-scheme.web.ts` e `explore.tsx`.

---

## Problemas comuns

| Problema | Causa / solução |
| --- | --- |
| A aba mostra "Área do especialista" mesmo depois do SQL | O `email` do Passo 7.3 está diferente do e-mail da conta, ou o SQL deu erro. Rode a consulta do Passo 7.4. Depois **troque de aba e volte** para recarregar. |
| A aba mostra "Entre na sua conta" mesmo logado | O "Entrar" ainda não chama o Supabase: faça a [Parte 3 da aula de cadastro](../tela-cadastro/README.md#parte-3-login-e-dados-do-usuário). Ou o login foi feito em outro navegador ou celular. |
| "Você não tem permissão para alterar estes horários." ao adicionar | As políticas do Passo 7.2 não foram criadas, ou a conta não tem linha em `especialistas`. Confira em **Authentication → Policies** no Studio e rode o Passo 7.4. |
| `insert or update on table "especialistas" violates foreign key constraint` no Passo 7.3 | Não existe perfil para essa conta. O primeiro `insert` do 7.3 cria o perfil. Rode os dois blocos **na ordem**. |
| `duplicate key value violates unique constraint "horarios_pkey"` | Os dados de exemplo foram inseridos com `id` fixo (1, 2, 3) e o contador do banco ficou para trás. Rode no SQL Editor: `select setval(pg_get_serial_sequence('public.horarios', 'id'), (select max(id) from public.horarios));` |
| `check constraint "horarios_dia_semana_valido" ... is violated by some row` no Passo 7.1 | Já existe um horário com dia escrito de outro jeito (ex.: `'Segunda'` ou `'terça'`). Corrija a linha no Table Editor e rode o bloco de novo. |
| A lixeira tira o horário da tela, mas ele volta ao recarregar | O `deletarHorario` antigo, sem a conferência de `data.length`, está em uso. Use a versão do Passo 8.1. |
| O horário aparece em outro dia ou não aparece | O `dia_semana` no banco está diferente dos valores de `DIAS_SEMANA` (ex.: com acento ou letra maiúscula). Rode o Passo 7.1 para o banco passar a recusar valores errados. |
| Erro de tipo em `diaSemana` ao chamar `criarHorario` | O service antigo (com `number`) ainda está lá. Substitua pelo do Passo 8.1. |
| Na web funciona, mas no celular dá "Sem conexão com a internet." | O `.env` está com `localhost`. Use o IP do computador (Passo 7 da aula de cadastro) e deixe celular e computador na mesma rede Wi-Fi. |
| `Argument of type '"/agenda"' is not assignable...` | Os tipos das rotas ainda não foram gerados. Pare e rode `npx expo start` de novo. |

## Desafios para os alunos

1. **Editar um horário**: ao tocar na faixa de horas, preencha o formulário com os valores e troque o botão para "Salvar alteração". O `atualizarHorario` já está pronto no service. Lembre-se de ignorar o próprio horário na conferência de conflito.
2. **Confirmar antes de apagar**: pergunte "Remover 08:00 – 12:00?" antes de chamar o `deletarHorario`. Dica: no celular use o `Alert.alert` com dois botões. Na web o `Alert` não aparece, então use `window.confirm`.
3. **Copiar para outros dias**: um botão "Copiar para..." que replica os horários do dia selecionado nos dias escolhidos, pulando os que dariam conflito.
4. **Puxar para atualizar**: use o `RefreshControl` no `ScrollView` para recarregar os horários ao puxar a tela para baixo.
5. **Resumo da semana**: mostre embaixo do seletor quantas horas por semana o especialista atende (some `hora_fim - hora_inicio` de todos os horários).
6. **Conflito também no banco** (avançado): hoje só o app impede horários que se sobrepõem. Pesquise *exclusion constraint* no Postgres (`btree_gist` + `tsrange`) para o próprio banco recusar.

## Resumo dos conceitos

| Conceito | Onde apareceu |
| --- | --- |
| Aba nova com `NativeTabs` / `TabTrigger` | `app-tabs.tsx` e `app-tabs.web.tsx` |
| `as const` + tipo derivado | `DIAS_SEMANA` e `DiaSemana` |
| Funções puras | `formatarHora`, `horaValida`, `temConflito`, `validar` |
| Comparar intervalos | `temConflito`: "um começa antes do outro terminar" |
| Props de função (*callbacks*) | `aoSelecionar` no `SeletorDias`, `aoRemover` no `ItemHorario` |
| Valores calculados a partir do estado | `horariosDoDia` e `diasComHorario` |
| Imutabilidade | `[...atuais, novo]`, `filter`, `sort` só em array novo |
| Estado com união de textos | `Situacao`: `'carregando' \| 'deslogado' \| ...` |
| `useFocusEffect` + `useCallback` | Recarregar sempre que a aba aparece |
| Forma de função do `setState` | `setHorarios((atuais) => ...)` depois do `await` |
| Check constraint | O banco recusa dia inventado e fim antes do início |
| RLS com `auth.uid()` | Cada especialista só cria, altera e apaga os próprios horários |
| `maybeSingle` | "Não é especialista" vira `null`, e não erro |

## Próxima aula (sugestão)

Com os horários cadastrados, o próximo passo é o **cliente agendar**: escolher um especialista, ver os dias e horários livres (os da tabela `horarios` menos os já ocupados em `agendamentos`) e reservar. As funções de `src/utils/horarios.ts` serão reaproveitadas.

---

## Código final completo

Use para conferir caso algo não funcione.

<details>
<summary><code>src/app/(tabs)/agenda.tsx</code></summary>

```tsx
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
```

</details>

Os outros arquivos ficam exatamente como nos passos em que foram criados: `dias-semana.ts` (Passo 2), `utils/horarios.ts` (Passo 3), `seletor-dias.tsx` (Passo 4), `item-horario.tsx` (Passo 5) e `horarios.service.ts` (Passo 8.1).

## Referências

- [Expo Router: abas nativas (`NativeTabs`)](https://docs.expo.dev/router/advanced/native-tabs/)
- [Expo Router: referência da API (`useFocusEffect`, `router`)](https://docs.expo.dev/versions/latest/sdk/router/)
- [React: atualizar arrays no estado sem alterar o original](https://react.dev/learn/updating-arrays-in-state)
- [TypeScript: `as const`](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-4.html#const-assertions)
- [Supabase: Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase: `insert`](https://supabase.com/docs/reference/javascript/insert) e [`delete`](https://supabase.com/docs/reference/javascript/delete)
- [PostgreSQL: check constraints](https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-CHECK-CONSTRAINTS)
