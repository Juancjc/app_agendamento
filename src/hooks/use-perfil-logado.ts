import { useContext } from 'react';

import { PerfilContexto } from '@/contexts/perfil-context';

// Dados de quem está logado (tabela perfis), em qualquer tela.
// Quem busca é o PerfilProvider (src/contexts/perfil-context.tsx), uma vez só para o app todo.
// perfil fica null se ninguém estiver logado.
export function usePerfilLogado() {
  const contexto = useContext(PerfilContexto);

  if (!contexto) {
    throw new Error('usePerfilLogado precisa estar dentro do PerfilProvider.');
  }

  return contexto;
}
