-- =====================================================================
-- ATUALIZAR O BANCO (sem apagar nada)
--
-- Para quem rodou uma versão antiga do recriar-banco.sql.
-- Acrescenta as duas funções que faltavam e a regra para o especialista
-- ver o nome dos seus clientes. Não mexe nos dados.
-- Rode no SQL Editor do Studio. Pode rodar mais de uma vez.
-- =====================================================================

-- O especialista logado atende esse cliente? (tem consulta marcada com ele)
create or replace function public.atende_cliente(cliente uuid)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.agendamentos a
    join public.especialistas e on e.id = a.especialista_id
    where a.cliente_id = cliente
      and e.perfil_id = (select auth.uid())
  );
$$;

-- Horas já marcadas de um especialista num dia (as canceladas não contam).
-- Usada na tela de agendar: supabase.rpc('horarios_ocupados', { p_especialista, p_data })
create or replace function public.horarios_ocupados(p_especialista uuid, p_data date)
returns table (hora time)
language sql
stable
security definer set search_path = ''
as $$
  select a.hora
  from public.agendamentos a
  where a.especialista_id = p_especialista
    and a.data = p_data
    and a.status <> 'cancelado';
$$;

grant execute on function public.horarios_ocupados(uuid, date) to anon, authenticated;

-- Troca a regra de leitura de perfis: agora o especialista também vê os seus clientes
drop policy if exists "perfis: ver o seu e os dos especialistas" on public.perfis;
drop policy if exists "perfis: ver o seu, os especialistas e os seus clientes" on public.perfis;
create policy "perfis: ver o seu, os especialistas e os seus clientes"
  on public.perfis for select
  to anon, authenticated
  using (
    id = (select auth.uid())        -- o próprio perfil
    or tipo = 'especialista'        -- todo mundo vê os especialistas
    or public.atende_cliente(id)    -- o especialista vê quem marcou consulta com ele
  );

-- Avisa a API do Supabase que tem função nova
notify pgrst, 'reload schema';
