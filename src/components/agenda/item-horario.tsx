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
