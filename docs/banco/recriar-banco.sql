-- =====================================================================
-- RECRIAR O BANCO DO APP DE AGENDAMENTO DO ZERO
--
-- ATENÇÃO: apaga TODOS os dados, inclusive os usuários (logins).
-- Rode o arquivo inteiro de uma vez no SQL Editor do Studio.
--
-- Como fica:
--   auth.users     login (e-mail e senha), cuidado pelo Supabase
--   perfis         1 por usuário, criado sozinho no cadastro.
--                  A coluna "tipo" diz se é cliente ou especialista.
--   especialistas  dados da clínica de quem é especialista.
--                  A linha é criada sozinha quando o tipo vira 'especialista'.
--   horarios       dias e horários em que o especialista atende
--   agendamentos   consultas marcadas pelos clientes
--
-- Para transformar alguém em especialista: Table Editor → perfis →
-- mude a coluna "tipo" para especialista. Só isso.
-- (No app, a pessoa precisa sair e entrar de novo para ver as abas de especialista.)
--
-- Quer dados de exemplo? Depois deste arquivo, rode o dados-fake.sql.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Apagar tudo
-- ---------------------------------------------------------------------
drop trigger if exists ao_criar_usuario on auth.users;

drop table if exists public.agendamentos cascade;
drop table if exists public.horarios cascade;
drop table if exists public.especialistas cascade;
drop table if exists public.perfis cascade;
drop table if exists public.auth_users cascade; -- só existe se o SQL do diagrama foi rodado no banco

drop function if exists public.criar_perfil_novo_usuario() cascade;
drop function if exists public.criar_dados_especialista() cascade;
drop function if exists public.atende_cliente(uuid) cascade;
drop function if exists public.horarios_ocupados(uuid, date) cascade;
drop type if exists public.tipo_perfil;

-- Apaga todos os logins (as sessões e identidades vão junto)
delete from auth.users;


-- ---------------------------------------------------------------------
-- 2. Tabelas
-- ---------------------------------------------------------------------

-- Os dois tipos de conta. No Table Editor a coluna "tipo" vira uma lista para escolher.
create type public.tipo_perfil as enum ('cliente', 'especialista');

-- Um perfil por usuário. O id do perfil é o MESMO id do usuário em auth.users.
create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text,
  telefone text,
  tipo public.tipo_perfil not null default 'cliente',
  foto_url text,
  created_at timestamptz not null default now()
);

-- Os dados da clínica. Cada perfil tem no máximo uma linha aqui (unique).
create table public.especialistas (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null unique references public.perfis (id) on delete cascade,
  profissao text,
  especialidade text,
  clinica text,
  endereco text,
  latitude double precision,  -- vem do pino no mapa
  longitude double precision, -- vem do pino no mapa
  valor numeric(10, 2),
  created_at timestamptz not null default now()
);

-- Os horários de atendimento de cada especialista
create table public.horarios (
  id bigint generated always as identity primary key,
  especialista_id uuid not null references public.especialistas (id) on delete cascade,
  dia_semana text not null
    check (dia_semana in ('domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado')),
  hora_inicio time not null,
  hora_fim time not null,
  check (hora_fim > hora_inicio)
);

-- As consultas marcadas (para a aula do cliente agendar)
create table public.agendamentos (
  id bigint generated always as identity primary key,
  cliente_id uuid not null references public.perfis (id) on delete cascade,
  especialista_id uuid not null references public.especialistas (id) on delete cascade,
  data date not null,
  hora time not null,
  status text not null default 'agendado'
    check (status in ('agendado', 'cancelado', 'concluido')),
  created_at timestamptz not null default now()
);

-- O mesmo especialista não pode ter duas consultas no mesmo dia e hora
-- (as canceladas não contam: o horário volta a ficar livre)
create unique index agendamentos_horario_ocupado
  on public.agendamentos (especialista_id, data, hora)
  where status <> 'cancelado';


-- ---------------------------------------------------------------------
-- 3. Automático
-- ---------------------------------------------------------------------

-- Cadastro: todo usuário novo ganha um perfil de cliente,
-- com o nome e o telefone mandados pelo app (options.data do signUp)
create function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.perfis (id, nome, telefone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nome', new.email),
    new.raw_user_meta_data ->> 'telefone'
  );
  return new;
end;
$$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_novo_usuario();

-- Virou especialista: cria a linha dele em especialistas (se ainda não tiver)
create function public.criar_dados_especialista()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if new.tipo = 'especialista' then
    insert into public.especialistas (perfil_id)
    values (new.id)
    on conflict (perfil_id) do nothing;
  end if;
  return new;
end;
$$;

create trigger ao_virar_especialista
  after insert or update of tipo on public.perfis
  for each row execute function public.criar_dados_especialista();

-- O especialista logado atende esse cliente? (tem consulta marcada com ele)
-- Usada no RLS de perfis para o especialista ver o nome e o telefone dos seus clientes.
create function public.atende_cliente(cliente uuid)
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
-- O cliente não vê as consultas dos outros, mas precisa saber quais horas estão ocupadas:
-- esta função devolve só as horas, sem dizer de quem é a consulta.
-- No app: supabase.rpc('horarios_ocupados', { p_especialista, p_data })
create function public.horarios_ocupados(p_especialista uuid, p_data date)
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


-- ---------------------------------------------------------------------
-- 4. Segurança (RLS): quem pode ver e mudar o quê pelo app
-- ---------------------------------------------------------------------
alter table public.perfis enable row level security;
alter table public.especialistas enable row level security;
alter table public.horarios enable row level security;
alter table public.agendamentos enable row level security;

grant select on public.perfis, public.especialistas, public.horarios to anon, authenticated;
grant insert, delete on public.horarios to authenticated;
grant select, insert on public.agendamentos to authenticated;

-- Pelo app, cada tabela só deixa mudar estas colunas.
-- Assim ninguém troca o próprio "tipo" para virar especialista sozinho.
revoke update on public.perfis, public.especialistas, public.horarios, public.agendamentos
  from anon, authenticated;
grant update (nome, telefone, foto_url) on public.perfis to authenticated;
grant update (profissao, especialidade, clinica, endereco, latitude, longitude, valor)
  on public.especialistas to authenticated;
grant update (dia_semana, hora_inicio, hora_fim) on public.horarios to authenticated;
grant update (status) on public.agendamentos to authenticated;

-- perfis ------------------------------------------------------------
create policy "perfis: ver o seu, os especialistas e os seus clientes"
  on public.perfis for select
  to anon, authenticated
  using (
    id = (select auth.uid())        -- o próprio perfil
    or tipo = 'especialista'        -- todo mundo vê os especialistas
    or public.atende_cliente(id)    -- o especialista vê quem marcou consulta com ele
  );

create policy "perfis: alterar o seu"
  on public.perfis for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- especialistas -----------------------------------------------------
-- Só aparece quem está com tipo = 'especialista' no perfil.
-- Voltou para cliente? Some do app, mas os dados ficam guardados.
create policy "especialistas: todos veem os especialistas"
  on public.especialistas for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.perfis p
      where p.id = especialistas.perfil_id and p.tipo = 'especialista'
    )
  );

create policy "especialistas: alterar os seus dados"
  on public.especialistas for update
  to authenticated
  using (perfil_id = (select auth.uid()))
  with check (perfil_id = (select auth.uid()));

-- horarios ----------------------------------------------------------
create policy "horarios: todos podem ver"
  on public.horarios for select
  to anon, authenticated
  using (true);

create policy "horarios: especialista cria os seus"
  on public.horarios for insert
  to authenticated
  with check (
    especialista_id in (
      select id from public.especialistas where perfil_id = (select auth.uid())
    )
  );

create policy "horarios: especialista altera os seus"
  on public.horarios for update
  to authenticated
  using (
    especialista_id in (
      select id from public.especialistas where perfil_id = (select auth.uid())
    )
  )
  with check (
    especialista_id in (
      select id from public.especialistas where perfil_id = (select auth.uid())
    )
  );

create policy "horarios: especialista remove os seus"
  on public.horarios for delete
  to authenticated
  using (
    especialista_id in (
      select id from public.especialistas where perfil_id = (select auth.uid())
    )
  );

-- agendamentos ------------------------------------------------------
create policy "agendamentos: cliente e especialista veem os seus"
  on public.agendamentos for select
  to authenticated
  using (
    cliente_id = (select auth.uid())
    or especialista_id in (
      select id from public.especialistas where perfil_id = (select auth.uid())
    )
  );

create policy "agendamentos: cliente marca para si"
  on public.agendamentos for insert
  to authenticated
  with check (cliente_id = (select auth.uid()));

create policy "agendamentos: cliente e especialista mudam o status"
  on public.agendamentos for update
  to authenticated
  using (
    cliente_id = (select auth.uid())
    or especialista_id in (
      select id from public.especialistas where perfil_id = (select auth.uid())
    )
  )
  with check (
    cliente_id = (select auth.uid())
    or especialista_id in (
      select id from public.especialistas where perfil_id = (select auth.uid())
    )
  );


-- ---------------------------------------------------------------------
-- 5. Avisa a API do Supabase que as tabelas mudaram
-- ---------------------------------------------------------------------
notify pgrst, 'reload schema';
