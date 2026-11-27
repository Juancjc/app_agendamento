// Os tipos de fisioterapia da Home (filtro da lista de especialistas).
// O "nome" é o mesmo texto que fica salvo em especialistas.especialidade.
import type { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import type { ComponentProps } from 'react';

// Só aceita nomes de ícones que existem na biblioteca
export type NomeIcone = ComponentProps<typeof MaterialDesignIcons>['name'];

export type TipoFisioterapia = {
  id: string;
  nome: string;
  icone: NomeIcone;
  cor: string;
};

// "todos" não é uma especialidade: é o filtro que mostra a lista inteira
export const TODOS = 'todos';

export const tiposFisioterapia: TipoFisioterapia[] = [
  { id: TODOS, nome: 'Todos', icone: 'view-grid-outline', cor: '#14213D' },
  { id: 'esportiva', nome: 'Esportiva', icone: 'dumbbell', cor: '#1A7FE8' },
  { id: 'ortopedica', nome: 'Ortopédica', icone: 'bone', cor: '#16A37F' },
  { id: 'reumatologica', nome: 'Reumatológica', icone: 'hand-back-right-outline', cor: '#E0A800' },
  { id: 'trauma', nome: 'Trauma', icone: 'bandage', cor: '#3B6FD8' },
];

// As especialidades que o especialista pode escolher na tela Clínica (todas menos "Todos")
export const especialidades = tiposFisioterapia.filter((tipo) => tipo.id !== TODOS);
