# Aula: Local de atendimento no mapa 📍

Nesta aula o especialista **toca no mapa onde atende**, o **pino** aparece ali, e o app salva a **latitude** e a **longitude** desse pino na tabela `especialistas`.

O especialista não digita nada: os dois números vêm do pino. Então o que vai para o banco já está certo.

## Por que salvar latitude e longitude?

O endereço em texto (`Rua Augusta, 500`) serve para **pessoas** lerem. O app não consegue fazer conta com ele.

Latitude e longitude são **dois números** que dizem exatamente onde fica um ponto. Com eles o app consegue:

- calcular a **distância** até o cliente ("a 2 km de você");
- mostrar primeiro os especialistas **mais perto**;
- mostrar o **pino** no mapa.

## O que já está pronto no projeto

Não precisa mexer nestes arquivos. A aula só **usa** o que eles têm.

| Arquivo                                 | O que tem                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------- |
| `src/app/(tabs)/clinica.tsx`            | A tela Clínica, que já carrega o especialista logado e tem o lugar marcado para o cartão do mapa |
| `src/services/especialistas.service.ts` | `buscarEspecialistaDoUsuario` (já traz `latitude` e `longitude`) e `salvarLocalEspecialista` |
| `src/utils/local.ts`                    | Tipo `Coordenadas`, `CENTRO_PADRAO` (onde o mapa abre) e `lerCoordenadas`                    |
| `app.config.ts`                         | Pega a chave do Google Maps do `.env` e entrega para o app (Passo 2)                         |
| Banco (`docs/banco/recriar-banco.sql`)  | As tabelas e a permissão para o especialista salvar a latitude e a longitude do próprio local |

A função que salva o pino no banco (já está no service):

```ts
export async function salvarLocalEspecialista(especialistaId: string, coordenadas: Coordenadas) {
    const { data, error } = await supabase
        .from('especialistas')
        .update({
            latitude: coordenadas.latitude,
            longitude: coordenadas.longitude,
        })
        .eq('id', especialistaId)
        .select('id');

    if (error) throw error;

    // Quando o banco não deixa alterar, ele não dá erro: só não altera nada
    if (data.length === 0) {
        throw new Error('Especialista não encontrado ou sem permissão para alterar.');
    }
}
```

## Antes da aula

- [ ] O **banco recriado** com o [`docs/banco/recriar-banco.sql`](../banco/recriar-banco.sql) (rodar uma vez no SQL Editor do Studio).
- [ ] Uma **conta de especialista**: cadastre pelo app, confirme o e-mail e, no Studio, em **Table Editor → perfis**, mude o `tipo` da conta para `especialista`. Depois saia e entre de novo no app: aparecem as abas **Agenda** e **Clínica**.
- [ ] Um **emulador Android** (ou celular) para rodar o app. O mapa **não funciona no Expo Go**.
- [ ] Uma **chave do Google Maps** (Passo 2). Vale o professor criar uma para a turma antes.

## Como vai funcionar

1. Na aba **Clínica**, o especialista toca em **Marcar no mapa**.
2. Abre a tela do mapa.
3. Ele toca no lugar onde atende e o pino aparece ali. Tocar de novo muda o pino de lugar.
4. Ele toca em **Salvar local**: o app grava a latitude e a longitude do pino e volta para a tela Clínica.

## Arquivos da aula

| Passo | Arquivo                                    | O que fazer                       |
| ----- | ------------------------------------------ | --------------------------------- |
| 1 a 3 | `package.json` e `.env`                    | instalar o mapa e colocar a chave |
| 4     | `src/components/clinica/mapa-local.tsx`     | **criar**: o mapa com o pino      |
| 5     | `src/components/clinica/mapa-local.web.tsx` | **criar**: aviso para a web       |
| 6     | `src/app/local-atendimento.tsx`            | **criar**: a tela do mapa         |
| 7     | `src/app/(tabs)/clinica.tsx`               | cartão **Local de atendimento**   |

---

## Passo 1: Instalar o `expo-maps`

Na pasta do projeto:

```bash
npx expo install expo-maps
```

- Use `npx expo install`, e não `npm install`: ele escolhe a versão certa para o SDK do projeto.
- O `expo-maps` mostra o **Google Maps no Android** e o **Apple Maps no iOS**.

## Passo 2: Chave do Google Maps

No Android o mapa é o Google Maps, e ele só funciona com uma chave.

1. Entre no [Google Cloud Console](https://console.cloud.google.com/) e crie um projeto. O Google pode pedir uma conta de faturamento.
2. Em **APIs e serviços → Biblioteca**, ative o **Maps SDK for Android**.
3. Em **APIs e serviços → Credenciais**, clique em **Criar credenciais → Chave de API** e copie a chave.

No arquivo `.env` (na raiz do projeto, junto das variáveis do Supabase), adicione a linha com a chave:

```bash
GOOGLE_MAPS_API_KEY=cole-a-chave-aqui
```

O projeto já tem um `app.config.ts` que lê essa variável e coloca a chave onde o Google Maps espera (`android.config.googleMaps.apiKey`):

```ts
import type { ConfigContext } from 'expo/config';

// O Expo lê o app.json primeiro e entrega tudo em `config`.
// Aqui só acrescentamos a chave do Google Maps, que vem do .env (o .env não vai para o Git).
export default ({ config }: ConfigContext) => ({
  ...config,
  android: {
    ...config.android,
    config: {
      ...config.android?.config,
      googleMaps: {
        apiKey: process.env.GOOGLE_MAPS_API_KEY,
      },
    },
  },
});
```

- **Por que no `.env`?** O `.env` está no `.gitignore`, então a chave não vai para o repositório. Cada um coloca a sua no próprio `.env`.
- **`app.config.ts`**: o Expo lê o `app.json` e passa tudo para essa função em `config`. Ela devolve o mesmo `config` com a chave acrescentada. Não precisa mexer no `app.json`.
- **Sem `EXPO_PUBLIC_`**: esse prefixo é para variáveis que o código do app lê, como as do Supabase. A chave do mapa só é usada na hora de gerar o app.
- **Mudou a chave no `.env`?** Gere o app de novo (Passo 3). A chave entra no build, e recarregar com `r` não resolve.

> Depois da aula, restrinja a chave no Cloud Console a **apps Android** com o pacote `com.juancjc.app_agendamento`. Mesmo fora do Git, a chave vai dentro do app instalado.

## Passo 3: Gerar o app de novo

```bash
npx expo prebuild --clean --platform android
npx expo run:android
```

- O `expo-maps` tem **código nativo**. O app que está no emulador foi gerado antes, sem ele. Por isso precisa gerar de novo. Recarregar com `r` não resolve.
- O `prebuild --clean` refaz a pasta `android/` a partir do `app.json` e do `app.config.ts`, e é assim que a chave do `.env` chega no app. Nunca edite a pasta `android/` à mão.
- Esse build demora alguns minutos. Dá para ir escrevendo o Passo 4 enquanto ele roda.

## Passo 4: O mapa com o pino

Crie `src/components/clinica/mapa-local.tsx`:

```tsx
import { AppleMaps, GoogleMaps, type Coordinates } from 'expo-maps';
import { useState } from 'react';
import { Platform, StyleSheet } from 'react-native';

import { CENTRO_PADRAO, type Coordenadas } from '@/utils/local';

type MapaLocalProps = {
  pino: Coordenadas | null; // onde o pino está (null = ainda não marcou)
  aoEscolher: (coordenadas: Coordenadas) => void; // avisa a tela onde a pessoa tocou
};

export function MapaLocal({ pino, aoEscolher }: MapaLocalProps) {
  // Onde o mapa abre: no pino salvo ou no centro da cidade.
  // Fica num useState para não mudar a cada toque (senão o mapa pula de volta).
  const [camera] = useState({
    coordinates: pino ?? CENTRO_PADRAO,
    zoom: pino ? 16 : 12,
  });

  // O pino que aparece no mapa (lista vazia = nenhum pino)
  const marcadores = pino ? [{ id: 'local', coordinates: pino }] : [];

  // Tocou no mapa: o pino vai para esse ponto
  function handleToque({ coordinates }: { coordinates: Coordinates }) {
    if (coordinates.latitude === undefined || coordinates.longitude === undefined) {
      return;
    }
    aoEscolher({ latitude: coordinates.latitude, longitude: coordinates.longitude });
  }

  // iOS usa o Apple Maps
  if (Platform.OS === 'ios') {
    return (
      <AppleMaps.View
        style={styles.mapa}
        cameraPosition={camera}
        markers={marcadores}
        onMapClick={handleToque}
      />
    );
  }

  // Android usa o Google Maps
  return (
    <GoogleMaps.View
      style={styles.mapa}
      cameraPosition={camera}
      markers={marcadores}
      onMapClick={handleToque}
      onPOIClick={handleToque} // toque em cima do nome de um lugar (farmácia, clínica...)
      uiSettings={{ zoomControlsEnabled: true }} // botões + e -
    />
  );
}

const styles = StyleSheet.create({
  mapa: {
    flex: 1,
  },
});
```

- **`onMapClick`**: o mapa chama essa função com a `latitude` e a `longitude` do ponto tocado. Esses são os números que vamos salvar.
- **`onPOIClick`**: tocar em cima do **nome de um lugar** (farmácia, clínica...) não chama o `onMapClick`, chama este. Usamos a mesma função para os dois.
- **`markers`**: a lista de pinos do mapa. A nossa tem um pino ou nenhum.
- **O `if` do `undefined`**: no `expo-maps` a latitude e a longitude podem vir vazias, e o TypeScript exige essa conferência.
- **Quem guarda o pino é a tela**: o mapa só avisa onde a pessoa tocou (`aoEscolher`), igual ao `SeletorDias` da Agenda.

## Passo 5: Aviso para a web

O `expo-maps` não existe no navegador. Se a web tentar carregá-lo, o app quebra. Crie `src/components/clinica/mapa-local.web.tsx`:

```tsx
import { StyleSheet, Text, View } from 'react-native';

import { Cores } from '@/constants/cores';
import type { Coordenadas } from '@/utils/local';

// As mesmas props do mapa-local.tsx
type MapaLocalProps = {
  pino: Coordenadas | null;
  aoEscolher: (coordenadas: Coordenadas) => void;
};

// No navegador o expo-maps não existe: o Expo usa este arquivo no lugar do mapa-local.tsx
export function MapaLocal(_props: MapaLocalProps) {
  return (
    <View style={styles.aviso}>
      <Text style={styles.texto}>O mapa só funciona no celular (Android ou iOS).</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  aviso: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  texto: {
    fontSize: 16,
    color: Cores.textoSecundario,
    textAlign: 'center',
  },
});
```

- **`.web.tsx`**: é o mesmo truque do `app-tabs.web.tsx`. No navegador o Expo usa este arquivo, e no celular usa o `mapa-local.tsx`.
- **`_props`**: o `_` avisa que o componente recebe as props, mas não usa.

## Passo 6: A tela do mapa

Crie `src/app/local-atendimento.tsx`:

```tsx
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MapaLocal } from '@/components/clinica/mapa-local';
import { Cores } from '@/constants/cores';
import { salvarLocalEspecialista } from '@/services/especialistas.service';
import type { Coordenadas } from '@/utils/local';

// O que a tela Clínica manda para esta tela (parâmetros de rota sempre chegam como texto)
type Parametros = {
  especialistaId: string;
  latitude?: string;
  longitude?: string;
};

export default function LocalAtendimentoScreen() {
  const { especialistaId, latitude, longitude } = useLocalSearchParams<Parametros>();

  // Se o especialista já salvou um local, o pino começa nele
  const [pino, setPino] = useState<Coordenadas | null>(
    latitude && longitude ? { latitude: Number(latitude), longitude: Number(longitude) } : null,
  );
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  async function handleSalvar() {
    if (!pino) {
      return;
    }

    setSalvando(true);
    setErro('');
    try {
      await salvarLocalEspecialista(especialistaId, pino); // grava a latitude e a longitude do pino
      router.back(); // volta para a tela Clínica
    } catch {
      setErro('Não foi possível salvar. Tente novamente.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <View style={styles.tela}>
      {/* Cada toque no mapa troca o pino de lugar */}
      <MapaLocal pino={pino} aoEscolher={setPino} />

      <SafeAreaView style={styles.painel} edges={['bottom']}>
        <Text style={styles.texto}>
          {pino ? 'Local marcado! Toque em Salvar local.' : 'Toque no mapa onde você atende.'}
        </Text>

        {erro ? <Text style={styles.erro}>{erro}</Text> : null}

        <View style={styles.botoes}>
          <Pressable onPress={() => router.back()} style={[styles.botao, styles.botaoCancelar]}>
            <Text style={styles.textoCancelar}>Cancelar</Text>
          </Pressable>

          <Pressable
            onPress={handleSalvar}
            disabled={!pino || salvando}
            style={[styles.botao, styles.botaoSalvar, (!pino || salvando) && styles.desativado]}>
            {salvando ? (
              <ActivityIndicator color={Cores.branco} />
            ) : (
              <Text style={styles.textoSalvar}>Salvar local</Text>
            )}
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: Cores.fundo,
  },
  painel: {
    backgroundColor: Cores.cartao,
    padding: 20,
    gap: 12,
  },
  texto: {
    fontSize: 16,
    color: Cores.texto,
  },
  erro: {
    fontSize: 13,
    color: Cores.erro,
  },
  botoes: {
    flexDirection: 'row',
    gap: 12,
  },
  botao: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoCancelar: {
    borderWidth: 1,
    borderColor: Cores.borda,
    backgroundColor: Cores.branco,
  },
  botaoSalvar: {
    backgroundColor: Cores.primaria,
  },
  desativado: {
    opacity: 0.5,
  },
  textoCancelar: {
    color: Cores.texto,
    fontSize: 15,
    fontWeight: '600',
  },
  textoSalvar: {
    color: Cores.branco,
    fontSize: 15,
    fontWeight: '600',
  },
});
```

- **Fica em `src/app/`, fora de `(tabs)`**: a tela abre por cima das abas e a barra de abas some.
- **`useLocalSearchParams`**: lê o que a tela Clínica mandou (Passo 7). Chega como **texto**, por isso o `Number(...)`.
- **`aoEscolher={setPino}`**: o mapa devolve o ponto tocado e ele vai direto para o estado `pino`.
- **Tocar não salva**: o banco só é chamado no **Salvar local**. Até lá a pessoa pode trocar o pino quantas vezes quiser.
- **`disabled={!pino || salvando}`**: o botão fica apagado até ter um pino.

## Passo 7: Cartão na tela Clínica

Em `src/app/(tabs)/clinica.tsx`, faça estas 5 mudanças:

**7.1** Nos imports, logo depois do import de `@/utils/valor`:

```tsx
import { lerCoordenadas, type Coordenadas } from '@/utils/local';
```

**7.2** Logo abaixo do `useState` do `especialistaId`:

```tsx
const [local, setLocal] = useState<Coordenadas | null>(null); // null = ainda não marcou no mapa
```

**7.3** Dentro do `carregar` (no `useFocusEffect`), logo depois do `setEspecialistaId(especialista.id);`:

```tsx
setLocal(lerCoordenadas(especialista.latitude, especialista.longitude));
```

**7.4** Logo **antes** do `if (situacao === 'carregando')`:

```tsx
// Abre a tela do mapa levando o id do especialista e o local salvo (se tiver)
function abrirMapa() {
  router.push({
    pathname: '/local-atendimento',
    params: { especialistaId, ...local },
  });
}
```

**7.5** No JSX, **no lugar do comentário** `AULA DO MAPA` (logo depois do cartão "Dados da clínica"):

```tsx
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
```

- **`lerCoordenadas`**: o banco devolve `null` enquanto o especialista não marcou. A função devolve o ponto, ou `null`.
- **`...local`**: copia a `latitude` e a `longitude` para os parâmetros. Se `local` for `null`, vai só o `especialistaId`.
- **Os estilos já existem** na tela Clínica (`cartao`, `tituloSecao`, `subtitulo`, `botao`), então não precisa criar nenhum.
- **Atualiza sozinha**: quando a tela do mapa volta, a Clínica roda o `useFocusEffect` de novo e já mostra "Local salvo no mapa."

> **TypeScript reclamou de `'/local-atendimento'`?** Pare o `npx expo start` (`Ctrl + C`) e rode de novo. Ele gera os tipos das rotas novas.

## Passo 8: Testar

Entre no app com a conta de especialista e abra a aba **Clínica**.

| O que fazer                                | O que tem que acontecer                                    |
| ------------------------------------------ | ---------------------------------------------------------- |
| Abrir a aba                                | Cartão "Local de atendimento" com "Ainda não marcado no mapa." |
| Tocar em **Marcar no mapa**                | Abre o mapa na cidade, sem pino, e o **Salvar local** apagado |
| Tocar em uma rua                           | O pino aparece ali e o **Salvar local** acende              |
| Tocar em outro lugar                       | O pino muda de lugar                                        |
| **Salvar local**                           | Volta para a Clínica, que mostra "Local salvo no mapa."     |
| Abrir a aba **Início**                     | O cartão da clínica mostra "Local marcado no mapa"          |
| Tocar em **Alterar no mapa**               | O mapa abre já no pino salvo                                |

Confira no Studio, em **Table Editor → especialistas**: a linha do especialista logado está com `latitude` e `longitude` preenchidas.

Por fim, rode:

```bash
npx expo lint
npx tsc --noEmit
```

> O erro do `tsc` em `app-tabs.web.tsx` (`TabButton`) e o do lint em `use-color-scheme.web.ts` já existiam antes e não têm relação com a aula.

## Problemas comuns

| Problema                                       | Solução                                                                                              |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| O mapa aparece **cinza** no Android            | A chave não chegou no app. Confira o **Maps SDK for Android** ativado e a linha `GOOGLE_MAPS_API_KEY=` no `.env` (o nome tem que ser igual). Rode `npx expo config --type prebuild` e procure `googleMaps`: a chave tem que aparecer ali. Depois refaça o Passo 3. |
| `Cannot find native module 'ExpoMaps'`         | Está abrindo no **Expo Go** ou num build antigo. Refaça o Passo 3 e abra o app instalado por ele.      |
| O mesmo erro, mas na **web**                   | O nome do arquivo do Passo 5 tem que ser exatamente `mapa-local.web.tsx`, na mesma pasta do `mapa-local.tsx`. |
| "Não foi possível salvar. Tente novamente."    | O banco não foi recriado com o `docs/banco/recriar-banco.sql`, ou o Supabase está parado.             |
| A aba **Clínica** não aparece                  | A conta ainda está como cliente. Em **Table Editor → perfis**, mude o `tipo` para `especialista`. No app, saia e entre de novo: as abas são escolhidas no login. |
| Tocar no mapa não faz nada                     | Tocou em cima do próprio pino. Toque um pouco ao lado.                                               |
| O mapa volta para o lugar inicial a cada toque | A câmera foi escrita direto no `cameraPosition`. Use o `useState` do Passo 4.                         |

## Próxima aula (sugestão)

**Especialistas perto de você**: pegar a localização do cliente com o `expo-location`, calcular a distância até cada especialista com a latitude e a longitude salvas hoje e mostrar os mais perto primeiro.
