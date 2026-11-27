import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Cores } from '@/constants/cores';
import type { Especialista } from '@/services/especialistas.service';
import { exibirValor } from '@/utils/valor';

type CardEspecialistaProps = {
  especialista: Especialista;
  aoVerDetalhes: () => void;
};

// Cartão com foto à esquerda e informações + botão à direita
export function CardEspecialista({ especialista, aoVerDetalhes }: CardEspecialistaProps) {
  const nome = especialista.perfil?.nome ?? 'Especialista';
  const foto = especialista.perfil?.foto_url;

  return (
    <View style={styles.cartao}>
      {foto ? (
        <Image source={{ uri: foto }} style={styles.foto} />
      ) : (
        <View style={[styles.foto, styles.semFoto]}>
          <Text style={styles.inicial}>{nome.charAt(0).toUpperCase()}</Text>
        </View>
      )}

      <View style={styles.info}>
        <Text style={styles.profissao}>
          {[especialista.profissao, especialista.especialidade].filter(Boolean).join(' · ')}
        </Text>
        <Text style={styles.nome}>{nome}</Text>

        {especialista.clinica ? (
          <View style={styles.linha}>
            <MaterialDesignIcons name="hospital-building" size={14} color={Cores.textoSecundario} />
            <Text style={styles.detalhe} numberOfLines={1}>
              {especialista.clinica}
            </Text>
          </View>
        ) : null}

        <View style={styles.linha}>
          <MaterialDesignIcons name="cash" size={14} color={Cores.textoSecundario} />
          <Text style={styles.detalhe}>{exibirValor(especialista.valor)}</Text>
        </View>

        <Pressable
          style={({ pressed }) => [styles.botao, pressed && styles.pressionado]}
          onPress={aoVerDetalhes}>
          <Text style={styles.textoBotao}>Detalhes</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cartao: {
    flexDirection: 'row',
    gap: 14,
    backgroundColor: Cores.cartao,
    borderRadius: 16,
    padding: 12,
  },
  foto: {
    width: 110,
    height: 120,
    borderRadius: 10,
  },
  semFoto: {
    backgroundColor: Cores.primaria,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inicial: {
    fontSize: 36,
    fontWeight: '700',
    color: Cores.branco,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  profissao: {
    fontSize: 11,
    color: Cores.primaria,
  },
  nome: {
    fontSize: 15,
    fontWeight: '600',
    color: Cores.texto,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detalhe: {
    flex: 1,
    fontSize: 12,
    color: Cores.textoSecundario,
  },
  botao: {
    marginTop: 6,
    backgroundColor: Cores.primaria,
    borderRadius: 6,
    paddingVertical: 10,
    alignItems: 'center',
  },
  pressionado: {
    opacity: 0.8,
  },
  textoBotao: {
    color: Cores.branco,
    fontSize: 13,
  },
});
