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
