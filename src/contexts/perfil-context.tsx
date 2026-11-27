import type { User } from '@supabase/supabase-js';
import { createContext, useCallback, useEffect, useState, type ReactNode } from 'react';

import { supabase } from '@/lib/supabase';
import { buscarPerfil, type Perfil } from '@/services/perfis.service';

export type PerfilContextoValor = {
  usuario: User | null; // quem está logado (null = ninguém)
  perfil: Perfil | null; // a linha dele na tabela perfis
  carregando: boolean; // true enquanto ainda não sabemos quem é
  recarregar: () => void; // busca o perfil de novo (ex.: depois de editar)
};

export const PerfilContexto = createContext<PerfilContextoValor | null>(null);

// Fica em volta do app inteiro (no _layout.tsx raiz).
// Sempre que alguém entra ou sai, busca o perfil de novo.
export function PerfilProvider({ children }: { children: ReactNode }) {
  const [sessaoLida, setSessaoLida] = useState(false);
  const [usuario, setUsuario] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [perfilDe, setPerfilDe] = useState<string | null>(null); // de qual usuário é o perfil guardado
  const [versao, setVersao] = useState(0); // muda para forçar uma nova busca

  // O Supabase avisa quando a sessão muda: ao abrir o app, ao entrar e ao sair
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      setUsuario(sessao?.user ?? null);
      setSessaoLida(true);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const usuarioId = usuario?.id ?? null;

  // Busca o perfil de quem está logado
  useEffect(() => {
    if (!usuarioId) {
      return;
    }

    let ativo = true;

    async function carregar(id: string) {
      let dados: Perfil | null = null;
      try {
        dados = await buscarPerfil(id);
      } catch {
        // Sem conexão: o app segue como cliente, sem os dados do perfil
      }
      if (ativo) {
        setPerfil(dados);
        setPerfilDe(id);
      }
    }

    carregar(usuarioId);

    return () => {
      ativo = false;
    };
  }, [usuarioId, versao]);

  const recarregar = useCallback(() => setVersao((atual) => atual + 1), []);

  // Só vale o perfil que é de quem está logado agora
  const perfilAtual = usuarioId && perfilDe === usuarioId ? perfil : null;
  const carregando = !sessaoLida || (usuarioId !== null && perfilDe !== usuarioId);

  return (
    <PerfilContexto.Provider value={{ usuario, perfil: perfilAtual, carregando, recarregar }}>
      {children}
    </PerfilContexto.Provider>
  );
}
