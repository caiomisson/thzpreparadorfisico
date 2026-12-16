-- =====================================================================
-- THZ - Preparador Físico · Etapa 2 · Banco de dados (Supabase / Postgres)
-- Rode este arquivo inteiro no SQL Editor do Supabase (uma vez).
-- Modalidades: musculacao, corrida, mobilidade (+ dias de descanso / leve).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. Configuração e administradores
-- ---------------------------------------------------------------------

-- E-mails que entram como TREINADOR/ADMIN. O login é por código/link enviado
-- ao e-mail, então o endereço precisa receber mensagens. Para trocar, veja o
-- README (seção "Trocar o e-mail do treinador").
create table public.admin_emails (
  email text primary key check (email = lower(email))
);
insert into public.admin_emails (email) values ('caiocmzs@gmail.com');

-- Configurações gerais (uma linha só). Tudo que o briefing deixou em aberto
-- fica aqui, editável pelo treinador.
create table public.configuracoes (
  id int primary key default 1 check (id = 1),
  checkin_limite_baixo int not null default 2 check (checkin_limite_baixo between 1 and 5),
  aviso_vencimento_dias int not null default 7 check (aviso_vencimento_dias between 1 and 60),
  chat_expira_horas int not null default 24 check (chat_expira_horas = 24),
  chat_video_max_seg int not null default 15 check (chat_video_max_seg = 15),
  updated_at timestamptz not null default now()
);
insert into public.configuracoes (id) values (1);

-- ---------------------------------------------------------------------
-- 2. Perfis (treinador e alunos)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'aluno' check (role in ('admin', 'aluno')),
  nome text not null default '',
  email text not null unique check (email = lower(email)),
  data_nascimento date,
  altura_cm numeric(5,1) check (altura_cm is null or altura_cm between 50 and 250),
  modalidades text[] not null default '{}'
    check (modalidades <@ array['musculacao','corrida','mobilidade']::text[]),
  lesoes_restricoes text,
  -- Gráficos da aba Progresso habilitados pelo treinador
  graficos text[] not null default array['consistencia','peso','atividade']::text[]
    check (graficos <@ array['consistencia','peso','atividade',
                              'forca_carga_total','forca_prs',
                              'corrida_km','corrida_pace','corrida_prs']::text[]),
  distancias_pace_km numeric[] not null default array[5,10,21]::numeric[],
  tema text not null default 'claro' check (tema in ('claro','escuro')),
  calendario_token uuid not null default gen_random_uuid() unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Idade calculada (nunca armazenada)
create or replace function public.idade(p_nascimento date)
returns int language sql immutable set search_path = '' as $$
  select case when p_nascimento is null then null
              else extract(year from age(current_date, p_nascimento))::int end
$$;

-- Ao criar um usuário no Auth, cria o perfil e define o papel
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, role, nome)
  values (
    new.id,
    lower(new.email),
    case when exists (select 1 from public.admin_emails a where a.email = lower(new.email))
         then 'admin' else 'aluno' end,
    coalesce(new.raw_user_meta_data->>'nome', '')
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helpers de permissão (security definer evita recursão nas policies)
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
$$;

-- ---------------------------------------------------------------------
-- 3. Peso (histórico) e metas / competições
-- ---------------------------------------------------------------------
create table public.peso_historico (
  id bigint generated always as identity primary key,
  aluno_id uuid not null references public.profiles (id) on delete cascade,
  peso_kg numeric(5,1) not null check (peso_kg between 20 and 400),
  registrado_por uuid references public.profiles (id) on delete set null default auth.uid(),
  registrado_em timestamptz not null default now()
);
create index on public.peso_historico (aluno_id, registrado_em desc);

create table public.metas (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.profiles (id) on delete cascade,
  tipo text not null default 'competicao' check (tipo in ('competicao','meta')),
  titulo text not null,
  descricao text,
  data date not null,
  ativa boolean not null default true,
  criado_por uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index on public.metas (aluno_id, data);

-- ---------------------------------------------------------------------
-- 4. Planos, assinaturas (vencimento) e bloqueio manual
-- ---------------------------------------------------------------------
create table public.planos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  valor numeric(10,2) not null default 0 check (valor >= 0),   -- 0 = gratuito
  duracao_dias int check (duracao_dias is null or duracao_dias > 0),
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

-- Cada período contratado é uma linha. Renovar = nova linha.
-- "Entradas" em Finanças = soma de valor por mês de início.
create table public.assinaturas (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.profiles (id) on delete cascade,
  plano_id uuid references public.planos (id) on delete set null,
  plano_nome text not null,
  valor numeric(10,2) not null default 0 check (valor >= 0),
  inicio date not null default current_date,
  vencimento date,                       -- null = sem vencimento
  bloqueada boolean not null default false,  -- SÓ o treinador altera
  bloqueada_em timestamptz,
  created_at timestamptz not null default now()
);
create index on public.assinaturas (aluno_id, inicio desc);

-- Assinatura atual de cada aluno + status calculado
create or replace view public.assinatura_atual
with (security_invoker = true) as
select distinct on (a.aluno_id)
  a.*,
  case
    when a.bloqueada then 'bloqueado'
    when a.valor = 0 and a.vencimento is null then 'gratuito'
    when a.vencimento is not null and a.vencimento < current_date then 'vencido'
    when a.vencimento is not null
         and a.vencimento <= current_date + (select aviso_vencimento_dias from public.configuracoes where id = 1)
      then 'a_vencer'
    else 'ativo'
  end as status
from public.assinaturas a
order by a.aluno_id, a.inicio desc, a.created_at desc;

create or replace function public.plano_bloqueado(p_aluno uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select a.bloqueada from public.assinaturas a
    where a.aluno_id = p_aluno
    order by a.inicio desc, a.created_at desc limit 1), false)
$$;

-- ---------------------------------------------------------------------
-- 5. Banco de exercícios / vídeos
-- ---------------------------------------------------------------------
create table public.exercicios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  modalidade text not null check (modalidade in ('musculacao','corrida','mobilidade')),
  grupo_muscular text,                    -- para gráficos de carga por músculo/região
  descricao text,
  video_url text,                         -- fase 1: link / embed
  video_storage_path text,                -- fase 2: upload direto (bucket exercicios)
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 6. Prescrição: blocos de 1–4 semanas, treinos por dia
-- ---------------------------------------------------------------------
create table public.blocos (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.profiles (id) on delete cascade,
  titulo text,
  inicio date not null,
  semanas int not null check (semanas between 1 and 4),
  publicado boolean not null default false,
  created_at timestamptz not null default now()
);

-- Um dia pode ter vários treinos (um por card/modalidade), ou descanso / leve.
create table public.treinos (
  id uuid primary key default gen_random_uuid(),
  bloco_id uuid not null references public.blocos (id) on delete cascade,
  aluno_id uuid not null references public.profiles (id) on delete cascade,
  data date not null,
  modalidade text not null
    check (modalidade in ('musculacao','corrida','mobilidade','descanso','leve')),
  titulo text not null,
  descricao text,
  duracao_min int,
  ordem int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.treinos (aluno_id, data);

create table public.treino_musculacao (
  id uuid primary key default gen_random_uuid(),
  treino_id uuid not null references public.treinos (id) on delete cascade,
  exercicio_id uuid references public.exercicios (id) on delete set null,
  ordem int not null default 0,
  series int check (series is null or series > 0),
  reps text,              -- "8–10", "12", "até a falha"
  carga text,             -- sugestão do treinador: "40 kg", "RPE 8"
  descanso_seg int,
  cadencia text,
  observacao text
);

create table public.treino_corrida (
  id uuid primary key default gen_random_uuid(),
  treino_id uuid not null references public.treinos (id) on delete cascade,
  ordem int not null default 0,
  nome text not null,                     -- Aquecimento, Tiros, Rodagem...
  descricao text,
  alvo_tipo text not null check (alvo_tipo in ('pace','zona_fc','pse')),
  alvo_valor text not null,               -- "4:30/km", "Z2", "7"
  repeticoes int,
  distancia_m int,
  duracao_seg int,
  recuperacao text
);

create table public.treino_mobilidade (
  id uuid primary key default gen_random_uuid(),
  treino_id uuid not null references public.treinos (id) on delete cascade,
  exercicio_id uuid references public.exercicios (id) on delete set null,
  ordem int not null default 0,
  duracao_seg int not null default 30 check (duracao_seg > 0),
  lado text,
  observacao text
);

-- ---------------------------------------------------------------------
-- 7. Execução: progresso, cargas, PSE, corridas
-- ---------------------------------------------------------------------
create table public.execucoes (
  id uuid primary key default gen_random_uuid(),
  treino_id uuid not null unique references public.treinos (id) on delete cascade,
  aluno_id uuid not null references public.profiles (id) on delete cascade,
  iniciado_em timestamptz not null default now(),
  concluido_em timestamptz,
  progresso numeric(5,2) not null default 0 check (progresso between 0 and 100),
  pse int check (pse is null or pse between 1 and 10),
  comentario text
);

create table public.series_registradas (
  id bigint generated always as identity primary key,
  execucao_id uuid not null references public.execucoes (id) on delete cascade,
  item_id uuid not null references public.treino_musculacao (id) on delete cascade,
  serie int not null check (serie > 0),
  reps int,
  carga_kg numeric(6,2),
  concluida boolean not null default true,
  registrado_em timestamptz not null default now(),
  unique (execucao_id, item_id, serie)
);

-- Corridas: do treino, manuais ou importadas (Strava/Garmin preparados)
create table public.atividades_corrida (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.profiles (id) on delete cascade,
  execucao_id uuid references public.execucoes (id) on delete set null,
  data date not null,
  distancia_km numeric(6,2) not null check (distancia_km > 0),
  duracao_seg int not null check (duracao_seg > 0),
  origem text not null default 'treino' check (origem in ('treino','manual','strava','garmin')),
  origem_id text,
  created_at timestamptz not null default now(),
  unique (origem, origem_id)
);
create index on public.atividades_corrida (aluno_id, data);

create table public.integracoes (
  aluno_id uuid not null references public.profiles (id) on delete cascade,
  provedor text not null check (provedor in ('strava','garmin')),
  status text not null default 'pendente' check (status in ('pendente','conectado','erro')),
  dados jsonb not null default '{}'::jsonb,   -- tokens ficam fora daqui (Etapa 5)
  updated_at timestamptz not null default now(),
  primary key (aluno_id, provedor)
);

-- ---------------------------------------------------------------------
-- 8. Check-in de prontidão (1 = ruim · 5 = ótimo)
-- ---------------------------------------------------------------------
create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  data date not null default current_date,
  sono int not null check (sono between 1 and 5),
  energia int not null check (energia between 1 and 5),
  fadiga int not null check (fadiga between 1 and 5),
  baixo boolean not null default false,       -- calculado no trigger
  created_at timestamptz not null default now(),
  unique (aluno_id, data)
);

-- ---------------------------------------------------------------------
-- 9. Chat com o treinador (expira em 24h) e Central de Alertas
-- ---------------------------------------------------------------------
create table public.chat_mensagens (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.profiles (id) on delete cascade,  -- dono da conversa
  autor_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  texto text,
  video_path text,                        -- bucket chat-videos: {aluno_id}/{arquivo}
  video_duracao_seg numeric(4,1) check (video_duracao_seg is null or video_duracao_seg <= 15),
  contexto jsonb,                         -- treino/exercício/série no momento do envio
  created_at timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '24 hours',
  check (texto is not null or video_path is not null)
);
create index on public.chat_mensagens (aluno_id, created_at);
create index on public.chat_mensagens (expira_em);

create table public.alertas (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('checkin_baixo','video_chat','plano_a_vencer','plano_vencido')),
  aluno_id uuid not null references public.profiles (id) on delete cascade,
  titulo text not null,
  detalhe text,
  urgente boolean not null default false,
  reavaliar_hoje boolean not null default false,
  ref_id uuid,
  lido boolean not null default false,
  notificado_em timestamptz,              -- e-mail/push enviado (Etapa 4)
  created_at timestamptz not null default now()
);
create index on public.alertas (lido, created_at desc);
-- evita alertas de plano duplicados para a mesma assinatura
create unique index alertas_plano_unico on public.alertas (tipo, ref_id)
  where tipo in ('plano_a_vencer','plano_vencido');

-- ---------------------------------------------------------------------
-- 10. Triggers de regra de negócio
-- ---------------------------------------------------------------------

-- Check-in baixo → marca, e gera alerta urgente "reavaliar hoje"
create or replace function public.tg_checkin_alerta()
returns trigger language plpgsql security definer set search_path = public as $$
declare lim int; nome_aluno text;
begin
  select checkin_limite_baixo into lim from public.configuracoes where id = 1;
  new.baixo := (new.sono <= lim or new.energia <= lim or new.fadiga <= lim);
  if new.baixo then
    select nome into nome_aluno from public.profiles where id = new.aluno_id;
    insert into public.alertas (tipo, aluno_id, titulo, detalhe, urgente, reavaliar_hoje, ref_id)
    values ('checkin_baixo', new.aluno_id,
            coalesce(nullif(nome_aluno,''),'Aluno') || ' · prontidão baixa',
            format('Sono %s · Energia %s · Fadiga %s', new.sono, new.energia, new.fadiga),
            true, true, new.id);
  end if;
  return new;
end $$;
create trigger checkin_alerta before insert on public.checkins
  for each row execute function public.tg_checkin_alerta();

-- Vídeo enviado pelo aluno no chat → alerta
create or replace function public.tg_chat_video_alerta()
returns trigger language plpgsql security definer set search_path = public as $$
declare nome_aluno text;
begin
  if new.video_path is not null and new.autor_id = new.aluno_id then
    select nome into nome_aluno from public.profiles where id = new.aluno_id;
    insert into public.alertas (tipo, aluno_id, titulo, detalhe, urgente, ref_id)
    values ('video_chat', new.aluno_id,
            coalesce(nullif(nome_aluno,''),'Aluno') || ' enviou um vídeo',
            coalesce(new.contexto->>'resumo', 'Correção de movimento'), false, new.id);
  end if;
  return new;
end $$;
create trigger chat_video_alerta after insert on public.chat_mensagens
  for each row execute function public.tg_chat_video_alerta();

-- Aluno só pode mudar o próprio tema/nome no perfil; o resto é do treinador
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
     or new.calendario_token is distinct from old.calendario_token then
    raise exception 'Somente o treinador pode alterar estes dados';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger profiles_protege before update on public.profiles
  for each row execute function public.tg_profiles_protege();

-- Alertas diários de plano a vencer / vencido (o sistema AVISA; quem bloqueia é o treinador)
create or replace function public.gerar_alertas_planos()
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.alertas (tipo, aluno_id, titulo, detalhe, urgente, ref_id)
  select case when s.status = 'vencido' then 'plano_vencido' else 'plano_a_vencer' end,
         s.aluno_id,
         case when s.status = 'vencido'
              then 'Plano de ' || coalesce(nullif(p.nome,''),'aluno') || ' venceu'
              else 'Plano de ' || coalesce(nullif(p.nome,''),'aluno') || ' vence em '
                   || (s.vencimento - current_date) || ' dia(s)' end,
         s.plano_nome || ' · R$ ' || replace(to_char(s.valor, 'FM999990.00'), '.', ',') || ' · vencimento ' || to_char(s.vencimento,'DD/MM'),
         s.status = 'vencido',
         s.id
  from public.assinatura_atual s
  join public.profiles p on p.id = s.aluno_id
  where s.status in ('a_vencer','vencido')
  on conflict do nothing;
  -- quando vence, o alerta "a vencer" vira "vencido" (índice único é por tipo)
end $$;

-- ---------------------------------------------------------------------
-- 11. Row Level Security
-- ---------------------------------------------------------------------
alter table public.admin_emails        enable row level security;
alter table public.configuracoes       enable row level security;
alter table public.profiles            enable row level security;
alter table public.peso_historico      enable row level security;
alter table public.metas               enable row level security;
alter table public.planos              enable row level security;
alter table public.assinaturas         enable row level security;
alter table public.exercicios          enable row level security;
alter table public.blocos              enable row level security;
alter table public.treinos             enable row level security;
alter table public.treino_musculacao   enable row level security;
alter table public.treino_corrida      enable row level security;
alter table public.treino_mobilidade   enable row level security;
alter table public.execucoes           enable row level security;
alter table public.series_registradas  enable row level security;
alter table public.atividades_corrida  enable row level security;
alter table public.integracoes         enable row level security;
alter table public.checkins            enable row level security;
alter table public.chat_mensagens      enable row level security;
alter table public.alertas             enable row level security;

-- Treinador: acesso total em tudo
do $$
declare t text;
begin
  foreach t in array array['admin_emails','configuracoes','profiles','peso_historico','metas',
    'planos','assinaturas','exercicios','blocos','treinos','treino_musculacao','treino_corrida',
    'treino_mobilidade','execucoes','series_registradas','atividades_corrida','integracoes',
    'checkins','chat_mensagens','alertas']
  loop
    execute format('create policy "admin_total" on public.%I for all to authenticated
                    using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Aluno
create policy "aluno_le_config" on public.configuracoes for select to authenticated using (true);

create policy "aluno_le_proprio_perfil" on public.profiles for select to authenticated
  using (id = auth.uid());
create policy "aluno_atualiza_proprio_perfil" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "aluno_peso" on public.peso_historico for select to authenticated
  using (aluno_id = auth.uid());
create policy "aluno_registra_peso" on public.peso_historico for insert to authenticated
  with check (aluno_id = auth.uid());

create policy "aluno_metas" on public.metas for all to authenticated
  using (aluno_id = auth.uid()) with check (aluno_id = auth.uid());

create policy "aluno_le_planos" on public.planos for select to authenticated using (true);
create policy "aluno_le_assinatura" on public.assinaturas for select to authenticated
  using (aluno_id = auth.uid());

create policy "todos_leem_exercicios" on public.exercicios for select to authenticated using (true);

-- Treinos só aparecem se o bloco estiver publicado e o plano não estiver bloqueado
create policy "aluno_le_blocos" on public.blocos for select to authenticated
  using (aluno_id = auth.uid() and publicado and not public.plano_bloqueado(auth.uid()));
create policy "aluno_le_treinos" on public.treinos for select to authenticated
  using (aluno_id = auth.uid() and not public.plano_bloqueado(auth.uid())
         and exists (select 1 from public.blocos b where b.id = bloco_id and b.publicado));
create policy "aluno_le_musc" on public.treino_musculacao for select to authenticated
  using (exists (select 1 from public.treinos t where t.id = treino_id));
create policy "aluno_le_corrida" on public.treino_corrida for select to authenticated
  using (exists (select 1 from public.treinos t where t.id = treino_id));
create policy "aluno_le_mob" on public.treino_mobilidade for select to authenticated
  using (exists (select 1 from public.treinos t where t.id = treino_id));

create policy "aluno_execucoes" on public.execucoes for all to authenticated
  using (aluno_id = auth.uid())
  with check (aluno_id = auth.uid() and not public.plano_bloqueado(auth.uid()));
create policy "aluno_series" on public.series_registradas for all to authenticated
  using (exists (select 1 from public.execucoes e where e.id = execucao_id and e.aluno_id = auth.uid()))
  with check (exists (select 1 from public.execucoes e where e.id = execucao_id and e.aluno_id = auth.uid()));
create policy "aluno_corridas" on public.atividades_corrida for all to authenticated
  using (aluno_id = auth.uid()) with check (aluno_id = auth.uid());
create policy "aluno_integracoes" on public.integracoes for select to authenticated
  using (aluno_id = auth.uid());

create policy "aluno_checkins" on public.checkins for select to authenticated
  using (aluno_id = auth.uid());
create policy "aluno_faz_checkin" on public.checkins for insert to authenticated
  with check (aluno_id = auth.uid() and not public.plano_bloqueado(auth.uid()));

-- Chat: só a própria conversa e só o que ainda não expirou
create policy "aluno_le_chat" on public.chat_mensagens for select to authenticated
  using (aluno_id = auth.uid() and expira_em > now());
create policy "aluno_envia_chat" on public.chat_mensagens for insert to authenticated
  with check (aluno_id = auth.uid() and autor_id = auth.uid()
              and not public.plano_bloqueado(auth.uid()));

-- ---------------------------------------------------------------------
-- 12. Storage: vídeos do chat (privado) e vídeos de exercícios
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-videos', 'chat-videos', false, 52428800,
        array['video/mp4','video/webm','video/quicktime'])
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('exercicios', 'exercicios', false, 104857600,
        array['video/mp4','video/webm','video/quicktime'])
on conflict (id) do nothing;

create policy "chat_videos_aluno_envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-videos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "chat_videos_aluno_le" on storage.objects for select to authenticated
  using (bucket_id = 'chat-videos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "chat_videos_admin" on storage.objects for all to authenticated
  using (bucket_id = 'chat-videos' and public.is_admin())
  with check (bucket_id = 'chat-videos' and public.is_admin());

create policy "exercicios_todos_leem" on storage.objects for select to authenticated
  using (bucket_id = 'exercicios');
create policy "exercicios_admin" on storage.objects for all to authenticated
  using (bucket_id = 'exercicios' and public.is_admin())
  with check (bucket_id = 'exercicios' and public.is_admin());

-- ---------------------------------------------------------------------
-- 13. Rotinas agendadas (pg_cron)
--   * Mensagens expiradas já ficam invisíveis na hora (policy expira_em > now()).
--   * A rota /api/cron/limpar-chat do site apaga os VÍDEOS do Storage e as
--     linhas expiradas (o Storage precisa ser limpo pela API, não por SQL).
--   * Alertas de vencimento de plano: todo dia às 8h (Brasília = 11h UTC).
--   Ative a extensão pg_cron em Database > Extensions antes desta parte.
-- ---------------------------------------------------------------------
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

select cron.schedule('thz-alertas-planos', '0 11 * * *', $$ select public.gerar_alertas_planos(); $$);

-- Rede de segurança: remove do banco mensagens com mais de 48h mesmo se a rota falhar
select cron.schedule('thz-chat-backstop', '30 * * * *',
  $$ delete from public.chat_mensagens where expira_em < now() - interval '24 hours'; $$);

-- ---------------------------------------------------------------------
-- 14. Permissões das funções (funções internas fora da API pública)
-- ---------------------------------------------------------------------
revoke execute on function public.gerar_alertas_planos() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.tg_checkin_alerta() from public, anon, authenticated;
revoke execute on function public.tg_chat_video_alerta() from public, anon, authenticated;
revoke execute on function public.tg_profiles_protege() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.plano_bloqueado(uuid) from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.plano_bloqueado(uuid) to authenticated;
