-- =====================================================================
-- THZ · Etapa 4 (parte 1) · Prescrição de corrida por ciclo
-- Ciclos com fases (blocos de 1–4 semanas), testes de corrida, biblioteca
-- de estímulos (% da velocidade de referência), zonas de FC (Karvonen),
-- sessões estruturadas e registro do realizado. Escala de esforço por aluno.
-- =====================================================================

-- Perfil do aluno: escala de esforço escolhida pelo treinador + FC
alter table public.profiles
  add column escala_esforco text not null default 'pse10' check (escala_esforco in ('pse10','borg20')),
  add column fc_repouso int check (fc_repouso is null or fc_repouso between 25 and 120),
  add column fc_pico int check (fc_pico is null or fc_pico between 120 and 230);

-- Aluno continua sem poder alterar estes campos
create or replace function public.tg_profiles_protege()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() or auth.uid() is null then return new; end if;
  if new.role is distinct from old.role
     or new.email is distinct from old.email
     or new.modalidades is distinct from old.modalidades
     or new.graficos is distinct from old.graficos
     or new.distancias_pace_km is distinct from old.distancias_pace_km
     or new.data_nascimento is distinct from old.data_nascimento
     or new.altura_cm is distinct from old.altura_cm
     or new.lesoes_restricoes is distinct from old.lesoes_restricoes
     or new.calendario_token is distinct from old.calendario_token
     or new.escala_esforco is distinct from old.escala_esforco
     or new.fc_repouso is distinct from old.fc_repouso
     or new.fc_pico is distinct from old.fc_pico then
    raise exception 'Somente o treinador pode alterar estes dados';
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.tg_profiles_protege() from public, anon, authenticated;

-- Biblioteca de estímulos: faixa em % da velocidade de referência (equivalente 3 km)
create table public.estimulos_corrida (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  pct_min numeric(4,3) check (pct_min is null or pct_min > 0),
  pct_max numeric(4,3) check (pct_max is null or pct_max > 0),
  fc_preferencial text,
  ordem int not null default 0,
  ativo boolean not null default true,
  check ((pct_min is null) = (pct_max is null)),
  check (pct_min is null or pct_min <= pct_max)
);
insert into public.estimulos_corrida (nome, pct_min, pct_max, fc_preferencial, ordem) values
  ('Leve', 0.65, 0.75, 'Z2; conversa confortável', 1),
  ('Trote recuperação', 0.60, 0.65, 'Sem alvo obrigatório', 2),
  ('Ritmo prova estimado', 0.80, 0.85, 'Z3–Z4 indicativa', 3),
  ('Limiar estimado', 0.85, 0.90, 'Z4 indicativa', 4),
  ('Intervalado longo', 0.95, 1.05, 'Observar FC; sem alvo obrigatório', 5),
  ('Intervalado curto', 1.05, 1.10, 'Sem alvo obrigatório', 6),
  ('Autosselecionado', null, null, 'Registrar pico', 7);

-- Zonas de FC por % da FC de reserva (Karvonen)
create table public.zonas_fc (
  zona text primary key,
  pct_min numeric(4,3) not null,
  pct_max numeric(4,3) not null
);
insert into public.zonas_fc values ('Z1',0.5,0.6),('Z2',0.6,0.7),('Z3',0.7,0.8),('Z4',0.8,0.9),('Z5',0.9,1.0);

-- Testes de corrida. A velocidade de referência de um treino vem do teste
-- mais recente até a data do treino, convertido para 3 km:
--   tempo_3km = tempo × (3000 / distância)^1,06
create table public.testes_corrida (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.profiles (id) on delete cascade,
  data date not null,
  distancia_m int not null check (distancia_m between 400 and 42195),
  tempo_seg numeric(7,1) not null check (tempo_seg > 0),
  fc_pico int,
  condicoes text,
  created_at timestamptz not null default now()
);
create index on public.testes_corrida (aluno_id, data);

-- Ciclo (macro): agrupa fases/blocos até uma prova ou meta
create table public.ciclos (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.profiles (id) on delete cascade,
  titulo text not null,
  inicio date not null,
  prova_data date,
  prova_distancia_km numeric(7,4),
  metodo_referencia text,
  orientacoes text,                 -- segurança, calor, progressão (aparecem para o aluno)
  created_at timestamptz not null default now()
);
create index on public.ciclos (aluno_id, inicio);

alter table public.blocos
  add column ciclo_id uuid references public.ciclos (id) on delete cascade,
  add column fase text;            -- ex.: Potência aeróbica, Resistência aeróbica, Polimento

-- Dados da sessão
alter table public.treinos
  add column metodo text,          -- ex.: Fracionado intervalado intensivo
  add column objetivo text,
  add column fc_preferencial text,
  add column indicador text,       -- indicador prioritário: Pace, FC + pace...
  add column km_planejado numeric(7,3);

-- Segmentos estruturados da corrida
alter table public.treino_corrida
  add column tipo text not null default 'continuo'
    check (tipo in ('aquecimento','estimulo','pausa','desaquecimento','continuo')),
  add column estimulo_id uuid references public.estimulos_corrida (id) on delete set null,
  alter column alvo_tipo drop not null,
  alter column alvo_valor drop not null;

-- Registro do realizado
alter table public.execucoes
  add column km_real numeric(6,2),
  add column min_reais numeric(6,1),
  add column fc_media int,
  add column fc_pico int,
  add column esforco int,
  add column escala text check (escala is null or escala in ('pse10','borg20')),
  add column recuperacao int check (recuperacao is null or recuperacao between 1 and 5),
  add constraint execucoes_esforco_faixa check (
    esforco is null
    or (escala = 'pse10' and esforco between 1 and 10)
    or (escala = 'borg20' and esforco between 6 and 20));

-- RLS
alter table public.estimulos_corrida enable row level security;
alter table public.zonas_fc enable row level security;
alter table public.testes_corrida enable row level security;
alter table public.ciclos enable row level security;

create policy "admin_total" on public.estimulos_corrida for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin_total" on public.zonas_fc for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin_total" on public.testes_corrida for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin_total" on public.ciclos for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "todos_leem_estimulos" on public.estimulos_corrida for select to authenticated using (true);
create policy "todos_leem_zonas" on public.zonas_fc for select to authenticated using (true);
create policy "aluno_le_testes" on public.testes_corrida for select to authenticated using (aluno_id = auth.uid());
create policy "aluno_le_ciclos" on public.ciclos for select to authenticated using (aluno_id = auth.uid());
