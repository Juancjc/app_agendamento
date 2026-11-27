-- =====================================================================
-- DADOS DE EXEMPLO (FAKE)
--
-- Rode DEPOIS do recriar-banco.sql, no SQL Editor do Studio.
-- Cria 10 especialistas com clínica, local no mapa e horários,
-- 3 clientes e algumas consultas já marcadas nos próximos dias.
--
-- Todas as contas usam e-mails @exemplo.test e NÃO servem para entrar no app
-- (não têm senha). Elas existem só para ter o que mostrar nas telas.
-- Pode rodar de novo: as contas fake antigas são apagadas antes.
-- =====================================================================

-- Apaga as contas fake anteriores (o perfil, a clínica, os horários e as consultas vão junto)
delete from auth.users where email like '%@exemplo.test';

-- ---------------------------------------------------------------------
-- Especialistas
-- ---------------------------------------------------------------------
do $$
declare
  e record;
  novo_id uuid;
begin
  for e in
    select *
    from (values
      ('carla@exemplo.test', 'Dra. Carla Rodríguez', '11987650001', 'https://randomuser.me/api/portraits/women/44.jpg',
       'Fisioterapeuta', 'Ortopédica', 'Clínica MyFisio', 'Av. Paulista, 1578 - Bela Vista', -23.5614, -46.6559, 150.00,
       array['segunda', 'quarta', 'sexta']),
      ('rafael@exemplo.test', 'Dr. Rafael Lima', '11987650002', 'https://randomuser.me/api/portraits/men/32.jpg',
       'Fisioterapeuta', 'Esportiva', 'Movimento Fisio Esportiva', 'Rua Augusta, 2203 - Jardins', -23.5627, -46.6634, 180.00,
       array['segunda', 'terca', 'quinta']),
      ('juliana@exemplo.test', 'Dra. Juliana Alves', '11987650003', 'https://randomuser.me/api/portraits/women/65.jpg',
       'Fisioterapeuta', 'Reumatológica', 'Clínica Equilíbrio', 'Rua Vergueiro, 1000 - Paraíso', -23.5735, -46.6413, 140.00,
       array['terca', 'quinta', 'sabado']),
      ('marcos@exemplo.test', 'Dr. Marcos Pereira', '11987650004', 'https://randomuser.me/api/portraits/men/46.jpg',
       'Fisioterapeuta', 'Trauma', 'Reabilita Faria Lima', 'Av. Brigadeiro Faria Lima, 2232 - Jardim Paulistano', -23.5771, -46.6869, 220.00,
       array['segunda', 'quarta', 'quinta', 'sexta']),
      ('beatriz@exemplo.test', 'Dra. Beatriz Costa', '11987650005', 'https://randomuser.me/api/portraits/women/12.jpg',
       'Fisioterapeuta', 'Ortopédica', 'Fisio Consolação', 'Rua da Consolação, 2300 - Consolação', -23.5531, -46.6598, 130.00,
       array['terca', 'quarta', 'sexta']),
      ('lucas@exemplo.test', 'Dr. Lucas Martins', '11987650006', 'https://randomuser.me/api/portraits/men/75.jpg',
       'Fisioterapeuta', 'Esportiva', 'Atleta Fisio Moema', 'Av. Ibirapuera, 2907 - Moema', -23.6031, -46.6650, 200.00,
       array['segunda', 'quinta', 'sabado']),
      ('fernanda@exemplo.test', 'Dra. Fernanda Rocha', '11987650007', 'https://randomuser.me/api/portraits/women/29.jpg',
       'Fisioterapeuta', 'Reumatológica', 'Viver Bem Pinheiros', 'Rua Teodoro Sampaio, 1500 - Pinheiros', -23.5608, -46.6857, 160.00,
       array['segunda', 'terca', 'quarta']),
      ('gustavo@exemplo.test', 'Dr. Gustavo Nunes', '11987650008', 'https://randomuser.me/api/portraits/men/11.jpg',
       'Fisioterapeuta', 'Trauma', 'Clínica Santana Reabilitação', 'Rua Voluntários da Pátria, 1500 - Santana', -23.5039, -46.6271, 120.00,
       array['quarta', 'quinta', 'sexta']),
      ('patricia@exemplo.test', 'Dra. Patrícia Souza', '11987650009', 'https://randomuser.me/api/portraits/women/50.jpg',
       'Fisioterapeuta', 'Ortopédica', 'Fisio Mooca', 'Av. Paes de Barros, 1200 - Mooca', -23.5597, -46.5902, 110.00,
       array['segunda', 'terca', 'sexta']),
      ('thiago@exemplo.test', 'Dr. Thiago Ribeiro', '11987650010', 'https://randomuser.me/api/portraits/men/58.jpg',
       'Fisioterapeuta', 'Esportiva', 'Tatuapé Fisio Center', 'Rua Tuiuti, 1000 - Tatuapé', -23.5402, -46.5761, 170.00,
       array['terca', 'quarta', 'sabado'])
    ) as t(email, nome, telefone, foto, profissao, especialidade, clinica, endereco, latitude, longitude, valor, dias)
  loop
    novo_id := gen_random_uuid();

    -- A conta (o trigger do recriar-banco.sql já cria o perfil de cliente)
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', novo_id, 'authenticated', 'authenticated', e.email, '', now(),
      '{"provider": "email", "providers": ["email"]}', jsonb_build_object('nome', e.nome, 'telefone', e.telefone),
      now(), now(), '', '', '', ''
    );

    -- Vira especialista (o trigger cria a linha em especialistas) e ganha uma foto
    update public.perfis set tipo = 'especialista', foto_url = e.foto where id = novo_id;

    -- Os dados da clínica
    update public.especialistas
    set profissao = e.profissao,
        especialidade = e.especialidade,
        clinica = e.clinica,
        endereco = e.endereco,
        latitude = e.latitude,
        longitude = e.longitude,
        valor = e.valor
    where perfil_id = novo_id;

    -- Atende de manhã e à tarde nos dias da lista
    insert into public.horarios (especialista_id, dia_semana, hora_inicio, hora_fim)
    select esp.id, dia, turno.inicio, turno.fim
    from public.especialistas esp
    cross join unnest(e.dias) as dia
    cross join (values ('08:00'::time, '12:00'::time), ('14:00'::time, '18:00'::time)) as turno (inicio, fim)
    where esp.perfil_id = novo_id;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- Clientes
-- ---------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
select
  '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', c.email, '', now(),
  '{"provider": "email", "providers": ["email"]}', jsonb_build_object('nome', c.nome, 'telefone', c.telefone),
  now(), now(), '', '', '', ''
from (values
  ('cliente.ana@exemplo.test', 'Ana Paula Ferreira', '11976540001'),
  ('cliente.bruno@exemplo.test', 'Bruno Carvalho', '11976540002'),
  ('cliente.camila@exemplo.test', 'Camila Duarte', '11976540003')
) as c(email, nome, telefone);

-- ---------------------------------------------------------------------
-- Consultas já marcadas nos próximos 7 dias
-- (no primeiro horário de cada turno, em dias alternados).
-- Na tela de agendar, essas horas aparecem como ocupadas.
-- ---------------------------------------------------------------------
with clientes as (
  select id, row_number() over (order by email) - 1 as n
  from auth.users
  where email like 'cliente.%@exemplo.test'
),
vagas as (
  select h.especialista_id, d::date as data, h.hora_inicio as hora,
         row_number() over (order by h.especialista_id, d, h.hora_inicio) as n
  from public.horarios h
  join public.especialistas e on e.id = h.especialista_id
  join auth.users u on u.id = e.perfil_id and u.email like '%@exemplo.test'
  cross join generate_series(current_date + 1, current_date + 7, interval '1 day') as d
  where h.dia_semana = (array['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'])[extract(dow from d)::int + 1]
)
insert into public.agendamentos (cliente_id, especialista_id, data, hora)
select c.id, v.especialista_id, v.data, v.hora
from vagas v
join clientes c on c.n = v.n % 3
where v.n % 2 = 0;

-- Conferir
select p.nome, e.clinica, e.especialidade, e.valor,
       (select count(*) from public.horarios h where h.especialista_id = e.id) as horarios,
       (select count(*) from public.agendamentos a where a.especialista_id = e.id) as consultas
from public.especialistas e
join public.perfis p on p.id = e.perfil_id
order by e.clinica;
