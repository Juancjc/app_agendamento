import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BannerBusca } from '@/components/home/banner-busca';
import { CardEspecialista } from '@/components/home/card-especialista';
import { ListaTipos } from '@/components/home/lista-tipos';
import { MapaClinicas, type ClinicaNoMapa } from '@/components/home/mapa-clinicas';
import { Saudacao } from '@/components/home/saudacao';
import { TituloSecao } from '@/components/home/titulo-secao';
import { Cores } from '@/constants/cores';
import { BottomTabInset } from '@/constants/theme';
import { TODOS, tiposFisioterapia } from '@/data/home';
import { usePerfilLogado } from '@/hooks/use-perfil-logado';
import { sair } from '@/services/auth.service';
import { listarEspecialistas, type Especialista } from '@/services/especialistas.service';

type Situacao = 'carregando' | 'pronto' | 'erro';

// Minúsculo e sem acento: assim "ortopedica" acha "Ortopédica"
function normalizar(texto: string) {
  return texto
    .toLowerCase()
    .replace(/[áàâã]/g, 'a')
    .replace(/[éê]/g, 'e')
    .replace(/í/g, 'i')
    .replace(/[óôõ]/g, 'o')
    .replace(/ú/g, 'u')
    .replace(/ç/g, 'c');
}

// Home de quem é cliente: busca, filtro por tipo e a lista de especialistas do banco
export function HomeCliente() {
  const { perfil, carregando } = usePerfilLogado();
  const nome = perfil?.nome ?? (carregando ? '' : 'Visitante');

  const [busca, setBusca] = useState('');
  const [tipoSelecionado, setTipoSelecionado] = useState(TODOS);
  const [especialistas, setEspecialistas] = useState<Especialista[]>([]);
  const [situacao, setSituacao] = useState<Situacao>('carregando');

  // Busca de novo toda vez que a Home aparece (ex.: voltando dos detalhes)
  useFocusEffect(
    useCallback(() => {
      let ativo = true;

      async function carregar() {
        try {
          const lista = await listarEspecialistas();
          if (ativo) {
            setEspecialistas(lista);
            setSituacao('pronto');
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
    }, []),
  );

  // Filtro calculado a partir do estado (não precisa de useState)
  const tipo = tiposFisioterapia.find((item) => item.id === tipoSelecionado);
  const termo = normalizar(busca.trim());
  const filtrados = especialistas.filter((especialista) => {
    const doTipo = tipoSelecionado === TODOS || especialista.especialidade === tipo?.nome;
    const texto = normalizar(
      [especialista.perfil?.nome, especialista.clinica, especialista.especialidade, especialista.endereco]
        .filter(Boolean)
        .join(' '),
    );
    return doTipo && texto.includes(termo);
  });

  // Só entra no mapa quem já marcou o local (latitude e longitude preenchidas)
  const clinicasNoMapa: ClinicaNoMapa[] = filtrados.flatMap((especialista) =>
    especialista.latitude !== null && especialista.longitude !== null
      ? [
          {
            id: especialista.id,
            nome: especialista.clinica ?? especialista.perfil?.nome ?? 'Clínica',
            coordenadas: { latitude: especialista.latitude, longitude: especialista.longitude },
          },
        ]
      : [],
  );

  function abrirDetalhes(id: string) {
    router.push({ pathname: '/especialista/[id]', params: { id } });
  }

  // Botão de sair no canto da saudação (também tem na aba Perfil)
  async function handleSair() {
    try {
      await sair();
    } finally {
      router.replace('/');
    }
  }

  return (
    <SafeAreaView style={styles.tela} edges={['top']}>
      <ScrollView contentContainerStyle={styles.conteudo} showsVerticalScrollIndicator={false}>
        <Saudacao nome={nome} foto={perfil?.foto_url} aoSair={handleSair} />

        <BannerBusca busca={busca} aoBuscar={setBusca} />

        <View style={styles.secao}>
          <TituloSecao titulo="Tipos de fisioterapia" />
          <ListaTipos
            tipos={tiposFisioterapia}
            selecionadoId={tipoSelecionado}
            aoSelecionar={setTipoSelecionado}
          />
        </View>

        {/* Um pino por clínica que já marcou o local (segue a busca e o filtro de tipo) */}
        <MapaClinicas clinicas={clinicasNoMapa} aoAbrir={abrirDetalhes} />

        <View style={styles.secao}>
          <TituloSecao titulo={`Especialistas (${filtrados.length})`} />

          {situacao === 'carregando' ? (
            <ActivityIndicator color={Cores.primaria} style={styles.carregando} />
          ) : situacao === 'erro' ? (
            <View style={styles.vazio}>
              <MaterialDesignIcons name="wifi-off" size={32} color={Cores.textoSecundario} />
              <Text style={styles.textoVazio}>Não foi possível carregar os especialistas.</Text>
            </View>
          ) : filtrados.length === 0 ? (
            <View style={styles.vazio}>
              <MaterialDesignIcons name="account-search-outline" size={32} color={Cores.textoSecundario} />
              <Text style={styles.textoVazio}>Nenhum especialista encontrado.</Text>
            </View>
          ) : (
            filtrados.map((especialista) => (
              <CardEspecialista
                key={especialista.id}
                especialista={especialista}
                aoVerDetalhes={() => abrirDetalhes(especialista.id)}
              />
            ))
          )}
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
  carregando: {
    paddingVertical: 24,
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
});
