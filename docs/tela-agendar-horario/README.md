# Aula: Agendar horário 📅

Nesta aula o **cliente marca uma consulta**: abre os detalhes de um especialista, escolhe o dia, escolhe uma hora livre e confirma. A consulta vai para a tabela `agendamentos` e aparece na aba **Consultas** do cliente e na **Início** do especialista.

## Como vai funcionar

1. Na Home, o cliente toca em **Detalhes** de um especialista e depois em **Agendar horário**.
2. Aparecem os próximos dias em que o especialista atende (até 14 dias à frente).
3. Ao escolher o dia, o app pergunta ao banco quais horas já estão ocupadas e mostra as livres. Cada consulta dura 1 hora.
4. Ele escolhe a hora e toca em **Confirmar**: o app grava a consulta.

```
┌───────────────────────────────────┐
│ ←                                 │
│ Agendar horário                   │
│ Dra. Carla · Clínica MyFisio · R$ │
│                                   │
│ Escolha o dia                     │
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐       │
│ │Seg │ │Qua │ │Sex │ │Seg │  ...  │
│ │ 30 │ │ 02 │ │ 04 │ │ 07 │       │
│ └────┘ └────┘ └────┘ └────┘       │
│                                   │
│ Escolha o horário                 │
│ [08:00] [09:00] [10:00] [11:00]   │
│ [14:00] [15:00] [16:00] [17:00]   │
│  (as ocupadas aparecem riscadas)  │
├───────────────────────────────────┤
│ [ Confirmar Seg, 30/11 às 09:00 ] │
└───────────────────────────────────┘
```

## O que já está pronto no projeto

| Onde                                       | O que tem                                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Banco (`docs/banco/recriar-banco.sql`)     | Tabela `agendamentos`, a função `horarios_ocupados` e as regras de segurança              |
| `src/app/especialista/[id].tsx`            | Detalhes do especialista, com um comentário onde o botão **Agendar horário** entra          |
| `src/services/agendamentos.service.ts`     | Listar e cancelar consultas, com um comentário onde as funções desta aula entram           |
| `src/services/horarios.service.ts`         | `listarHorarios(especialistaId)`: os dias e horários em que o especialista atende          |
| `src/utils/datas.ts`                       | `paraDataDoBanco` (Date → `"2026-12-01"`) e `exibirData` (`"2026-12-01"` → `"Ter, 01/12"`) |
| `src/app/(tabs)/consultas.tsx`             | A aba **Consultas** do cliente, que lista e cancela                                        |
| `src/components/home/home-especialista.tsx` | A **Início** do especialista, que mostra as próximas consultas                             |

O que o banco já garante sozinho:

- **A mesma hora não pode ser marcada duas vezes** com o mesmo especialista (índice único em `agendamentos`). As consultas canceladas não contam.
- **O cliente só marca consulta para ele mesmo** (RLS: `cliente_id` tem que ser o usuário logado).
- **O cliente não vê as consultas dos outros.** Por isso existe a função `horarios_ocupados`: ela devolve só as horas ocupadas, sem dizer de quem é a consulta.

## Antes da aula

- [ ] O banco recriado com o `docs/banco/recriar-banco.sql` e, depois, o `docs/banco/dados-fake.sql`. Os dados fake têm 10 especialistas com horários e algumas consultas já marcadas, para aparecerem horas ocupadas.
- [ ] Uma **conta de cliente**: é só cadastrar pelo app (toda conta nova é cliente).

## Arquivos da aula

| Passo | Arquivo                                | O que fazer                      |
| ----- | -------------------------------------- | -------------------------------- |
| 1     | `src/utils/agendamento.ts`             | **criar**: dias e horas da agenda |
| 2     | `src/services/agendamentos.service.ts` | 2 funções novas                  |
| 3     | `src/app/agendar/[id].tsx`             | **criar**: a tela de agendar      |
| 4     | `src/app/especialista/[id].tsx`        | botão **Agendar horário**         |
| 6     | `eas.json`                             | gerar o **APK**                   |

---

## Passo 1: Dias e horas (funções puras)

Crie `src/utils/agendamento.ts`:

```ts
import { DIAS_SEMANA, type DiaSemana } from '@/constants/dias-semana';
import { paraDataDoBanco } from '@/utils/datas';
import { exibirHora, type Horario } from '@/utils/horarios';

// Quanto tempo dura cada consulta
export const DURACAO_MINUTOS = 60;

// Um dia que aparece para o cliente escolher
export type DiaDisponivel = {
  data: string; // "2026-12-01" (o formato do banco)
  diaSemana: DiaSemana; // "terca"
  curto: string; // "Ter"
  numero: string; // "01"
};

// Os próximos dias (a partir de hoje) em que o especialista atende
export function proximosDias(horarios: Horario[], quantidade = 14) {
  const diasQueAtende = horarios.map((horario) => horario.dia_semana);
  const dias: DiaDisponivel[] = [];

  for (let i = 0; i < quantidade; i++) {
    const data = new Date();
    data.setDate(data.getDate() + i); // hoje + i dias (o Date vira o mês sozinho)

    const dia = DIAS_SEMANA[data.getDay()]; // getDay(): 0 = domingo ... 6 = sábado
    if (diasQueAtende.includes(dia.valor)) {
      dias.push({
        data: paraDataDoBanco(data),
        diaSemana: dia.valor,
        curto: dia.curto,
        numero: String(data.getDate()).padStart(2, '0'),
      });
    }
  }

  return dias;
}

// "08:30" → 510 (minutos desde a meia-noite)
function paraMinutos(hora: string) {
  const [horas, minutos] = hora.split(':').map(Number);
  return horas * 60 + minutos;
}

// 510 → "08:30"
function paraHora(minutos: number) {
  const horas = String(Math.floor(minutos / 60)).padStart(2, '0');
  const resto = String(minutos % 60).padStart(2, '0');
  return `${horas}:${resto}`;
}

// Quebra os horários do dia em consultas: 08:00 às 12:00 → 08:00, 09:00, 10:00, 11:00
export function gerarHorarios(horariosDoDia: Horario[]) {
  const lista: string[] = [];

  for (const horario of horariosDoDia) {
    const fim = paraMinutos(exibirHora(horario.hora_fim));
    let inicio = paraMinutos(exibirHora(horario.hora_inicio));

    // Só entra se a consulta inteira couber antes do fim
    while (inicio + DURACAO_MINUTOS <= fim) {
      lista.push(paraHora(inicio));
      inicio += DURACAO_MINUTOS;
    }
  }

  return lista.sort();
}

// Hoje, a hora que já passou não pode ser marcada
export function jaPassou(data: string, hora: string) {
  const agora = new Date();
  if (data !== paraDataDoBanco(agora)) {
    return false; // os outros dias da lista são todos no futuro
  }
  return paraMinutos(hora) <= agora.getHours() * 60 + agora.getMinutes();
}
```

- **`proximosDias`**: anda de hoje até 14 dias à frente e guarda só os dias da semana em que o especialista tem horário. O `setDate(getDate() + i)` vira o mês sozinho (30/11 + 2 dias = 02/12).
- **`paraDataDoBanco`** (já existe em `utils/datas.ts`): monta o `"2026-12-01"` com o dia do celular. Não use `toISOString()`: ele usa o horário de Londres e, à noite, a data pula para o dia seguinte.
- **`gerarHorarios`**: a tabela `horarios` guarda faixas (`08:00` às `12:00`). A função quebra a faixa em consultas de 1 hora. A conta é feita em **minutos** desde a meia-noite, que é mais fácil de somar do que texto.
- **`while (inicio + DURACAO_MINUTOS <= fim)`**: só entra a consulta que termina até o fim da faixa. Das `09:30` às `11:00`, sai só `09:30` (a de `10:30` terminaria `11:30`).
- **`jaPassou`**: hoje, uma hora que já passou aparece bloqueada.
- **São funções puras**: recebem dados e devolvem um resultado, sem banco e sem tela. Dá para testar sozinhas.

## Passo 2: Funções no service

Em `src/services/agendamentos.service.ts`:

**2.1** Nos imports, logo depois do import de `@/utils/datas`:

```ts
import { exibirHora } from '@/utils/horarios';
```

**2.2** No fim do arquivo, **no lugar do comentário** `AULA DE AGENDAMENTO`:

```ts
// Horas já ocupadas do especialista naquele dia, de qualquer cliente.
// Usa a função horarios_ocupados do banco: o cliente não vê as consultas dos outros, só as horas.
export async function listarHorariosOcupados(especialistaId: string, data: string) {
    const { data: linhas, error } = await supabase.rpc('horarios_ocupados', {
        p_especialista: especialistaId,
        p_data: data,
    });

    if (error) throw error;

    // O banco devolve [{ hora: "09:00:00" }, ...] → ["09:00", ...]
    return (linhas as { hora: string }[]).map((linha) => exibirHora(linha.hora));
}

// Marca a consulta para o cliente logado.
// Se outra pessoa marcou a mesma hora antes, o banco recusa (erro com code "23505").
export async function criarAgendamento(clienteId: string, especialistaId: string, data: string, hora: string) {
    const { error } = await supabase.from('agendamentos').insert({
        cliente_id: clienteId,
        especialista_id: especialistaId,
        data,
        hora,
    });

    if (error) throw error;
}
```

- **`supabase.rpc(...)`**: chama uma **função do banco** (a `horarios_ocupados`), em vez de uma tabela. Os nomes dos parâmetros (`p_especialista`, `p_data`) são os mesmos da função no SQL.
- **Por que uma função, e não um `select` em `agendamentos`?** O RLS só deixa o cliente ver as consultas **dele**. Um `select` direto voltaria vazio, e o app acharia que tudo está livre. A função roda com permissão do banco e devolve só as horas.
- **`{ data: linhas, error }`**: o parâmetro da função já se chama `data`, então renomeamos o `data` da resposta para `linhas`.
- **`exibirHora`**: o banco devolve `"09:00:00"`, e a tela trabalha com `"09:00"`.
- **`criarAgendamento`**: um `insert` simples. O `status` começa como `agendado` (valor padrão da coluna).
- **`23505`**: é o código do Postgres para "valor repetido em um índice único". Acontece se duas pessoas tentarem a mesma hora quase juntas: a primeira grava, a segunda recebe esse erro. A tela trata esse caso no Passo 3.

## Passo 3: A tela de agendar

Crie a pasta `src/app/agendar/` e, dentro dela, `src/app/agendar/[id].tsx`:

```tsx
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
```

- **`[id].tsx`**: rota com parâmetro, igual à dos detalhes. `/agendar/abc-123` abre esta tela com `id = "abc-123"` (o id do especialista).
- **A tela tem 3 etapas**, cada uma numa função: (1) carregar o especialista e os horários, (2) `escolherDia`, que busca as horas ocupadas, e (3) `handleConfirmar`, que grava.
- **`usePerfilLogado()`**: dá o `usuario` logado. O `usuario.id` é o `cliente_id` da consulta.
- **Valores calculados**: `dias`, `dia` e `vagas` saem do estado em cada render. Não precisam de `useState`.
- **`indisponivel`**: a hora fica riscada e não pode ser tocada se estiver em `ocupados` ou se já passou.
- **Erro `23505`**: avisa que a hora acabou de ser ocupada e busca as horas do dia de novo, para a hora aparecer riscada.
- **`router.dismissAll()`**: fecha esta tela e a de detalhes e volta para as abas.
- **Rodapé fixo**: o botão **Confirmar** fica fora do `ScrollView`, então está sempre visível.

> **TypeScript reclamou de `'/agendar/[id]'` no Passo 4?** Pare o `npx expo start` (`Ctrl + C`) e rode de novo. Ele gera os tipos das rotas novas.

## Passo 4: Botão nos detalhes

Em `src/app/especialista/[id].tsx`, **no lugar do comentário** `AULA DE AGENDAMENTO` (logo depois do cartão "Horários de atendimento"):

```tsx
<Pressable
  onPress={() => router.push({ pathname: '/agendar/[id]', params: { id: especialista.id } })}
  disabled={dias.length === 0}
  style={({ pressed }) => [styles.botao, (pressed || dias.length === 0) && styles.pressionado]}>
  <Text style={styles.textoBotao}>Agendar horário</Text>
</Pressable>
```

- **`router.push`** com `pathname` e `params`: abre `/agendar/<id do especialista>`.
- **`disabled={dias.length === 0}`**: a variável `dias` já existe nessa tela (são os dias que têm horário). Se o especialista não cadastrou nenhum horário, o botão fica apagado.
- **Os estilos já existem** na tela (`botao`, `pressionado`, `textoBotao`).

## Passo 5: Testar

Entre com a **conta de cliente**.

| O que fazer                                          | O que tem que acontecer                                         |
| ---------------------------------------------------- | --------------------------------------------------------------- |
| Home → **Detalhes** de um especialista               | Aparecem os horários e o botão **Agendar horário**             |
| Tocar em **Agendar horário**                         | Aparecem só os dias em que ele atende, a partir de hoje         |
| Escolher um dia                                      | Aparecem as horas; as ocupadas (dados fake) aparecem riscadas   |
| Tocar numa hora livre                                | Ela fica azul e o botão mostra "Confirmar Seg, 30/11 às 09:00"  |
| **Confirmar**                                        | "Consulta marcada!"                                             |
| **Voltar ao início** → aba **Consultas**             | A consulta aparece em **Próximas**                              |
| Agendar de novo, no mesmo dia                        | A hora que você marcou aparece riscada                          |
| Aba **Consultas** → **Cancelar consulta**            | Vai para o **Histórico**, e a hora volta a ficar livre          |

Confira no Studio, em **Table Editor → agendamentos**: a linha nova tem o seu `cliente_id`, a `data`, a `hora` e o `status = agendado`.

**O lado do especialista:** marque uma consulta com o especialista da **sua** conta de especialista (a da aula do mapa). Depois entre com essa conta: a consulta aparece na **Início**, em **Próximas consultas**, com o nome e o telefone do cliente.

Por fim, rode:

```bash
npx expo lint
npx tsc --noEmit
```

> O erro do `tsc` em `app-tabs.web.tsx` (`TabButton`) e o do lint em `use-color-scheme.web.ts` já existiam antes e não têm relação com a aula.

## Passo 6: Gerar o APK

O **APK** é o instalador do app para Android. Quem gera é o **EAS Build**, o serviço de build na nuvem do Expo.

### 6.1 Conta no Expo

1. Crie uma conta grátis em [expo.dev](https://expo.dev).
2. No terminal, na pasta do projeto:

```bash
npx eas-cli@latest login
npx eas-cli@latest build:configure
```

- O `build:configure` liga o projeto à sua conta e cria o arquivo `eas.json`. Escolha **Android** quando ele perguntar.
- Se ele pedir para colocar o `projectId` no app config, copie para o `app.json`, dentro de `"extra": { "eas": { "projectId": "..." } }`. O `app.config.ts` lê o `app.json`, então vale para os dois.

### 6.2 O perfil que gera APK

No `eas.json`, deixe o perfil `preview` assim:

```json
"preview": {
  "distribution": "internal",
  "android": {
    "buildType": "apk"
  }
}
```

- Sem o `"buildType": "apk"`, o EAS gera um `.aab`, o formato da Play Store, que **não** instala direto no celular.

### 6.3 Gerar

```bash
npx eas-cli@latest build -p android --profile preview
```

- O build roda na nuvem e leva alguns minutos. No plano grátis às vezes tem fila.
- No fim, o terminal mostra um **link** para baixar o APK. O mesmo link fica no site, em expo.dev → o projeto → **Builds**.

> Nesta aula o objetivo é só **gerar** o APK. As variáveis do `.env` não vão para a nuvem (o `.env` está no `.gitignore`), então esse APK fecha logo ao abrir: o `src/lib/supabase.ts` não acha a URL do Supabase e para o app.

## Problemas comuns

| Problema                                                   | Solução                                                                                                   |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `Could not find the function public.horarios_ocupados`     | O banco não foi recriado com o `recriar-banco.sql`. Rode o arquivo de novo.                               |
| Nenhum dia aparece                                         | O especialista não tem horários. Rode o `dados-fake.sql` ou cadastre horários na aba **Agenda** da conta de especialista. |
| O dia aparece trocado (um dia a mais)                      | A data foi montada com `toISOString()`. Use o `paraDataDoBanco`.                                          |
| Todas as horas aparecem livres, mesmo as ocupadas          | A tela está buscando com `select` em `agendamentos` (o RLS esconde as consultas dos outros). Use o `listarHorariosOcupados`, que chama a função do banco. |
| "Não foi possível marcar. Tente novamente."                | Você não está logado, ou o Supabase está parado.                                                          |
| "Esse horário acabou de ser ocupado."                      | Outra pessoa marcou a mesma hora antes. É o índice único do banco funcionando: escolha outra hora.         |

## Próxima aula (sugestão)

**O especialista confirma a consulta**: na Início do especialista, botões para marcar a consulta como `concluido` ou cancelar, e um aviso para o cliente.
