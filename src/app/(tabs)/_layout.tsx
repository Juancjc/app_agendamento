import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { Cores } from '@/constants/cores';
import { usePerfilLogado } from '@/hooks/use-perfil-logado';

export default function TabLayout() {
  const { perfil, carregando } = usePerfilLogado();

  // As abas dependem do tipo do perfil: esperamos saber quem é antes de montar
  if (carregando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={Cores.primaria} />
      </View>
    );
  }

  return <Abas especialista={perfil?.tipo === 'especialista'} />;
}

// As abas são escolhidas UMA vez, quando aparecem.
// Trocar as abas com elas na tela reinicia a navegação (aviso da doc do Expo Router):
// isso acontecia ao tocar em "Sair", quando o perfil vira null antes de voltar para o login.
function Abas({ especialista }: { especialista: boolean }) {
  const [abasDeEspecialista] = useState(especialista);
  return <AppTabs especialista={abasDeEspecialista} />;
}

const styles = StyleSheet.create({
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Cores.fundo,
  },
});
