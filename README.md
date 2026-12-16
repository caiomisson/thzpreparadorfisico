# THZ - Preparador Físico

Web App (PWA) da assessoria **THZ - Preparador Físico**: app mobile-first do aluno + painel desktop do treinador.
Musculação, Corrida e Mobilidade. Tema claro por padrão; cada usuário pode escolher o escuro no Perfil.

- **Frontend:** Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 + Lucide + Recharts
- **Backend:** Supabase (Postgres, Auth, Storage)
- **Hospedagem:** Vercel — `https://thzpreparadorfisico.vercel.app`

## Estrutura

```
supabase/migrations/0001_etapa2_schema.sql   tabelas, RLS, triggers, buckets, agendamentos
supabase/migrations/0002_cron_limpeza.sql    limpeza horária do chat (rodar após o deploy)
src/proxy.ts                                 sessão + proteção das rotas
src/app/login                                login por código/link no e-mail
src/app/(aluno)/                             Home, Treinos, Progresso, Perfil, Chat (4 abas + botão flutuante)
src/app/admin/                               Alunos, Planos, Prescrição, Exercícios, Finanças, Alertas
src/app/api/cron/limpar-chat                 apaga vídeos/mensagens com mais de 24h
```

## Regras implementadas no banco (Etapa 2)

- **Login:** o aluno entra digitando só o e-mail que o treinador cadastrou (sem senha, sem código, sem e-mail de confirmação).
  O treinador entra com e-mail + senha. E-mails da tabela `admin_emails` são treinadores; os demais são alunos.
- **Idade** calculada da data de nascimento; **peso** com histórico (`peso_historico`, aluno ou treinador).
- **Metas/competições** criadas pelo aluno → contagem regressiva na Home.
- **Planos:** valor livre (inclusive R$ 0), vencimento, status calculado (ativo, gratuito, a vencer, vencido, bloqueado).
  O sistema só avisa; **o bloqueio é manual**, feito pelo treinador. Plano bloqueado esconde os treinos.
- **Check-in** (sono, energia, fadiga de 1 a 5): abaixo do limite configurável → alerta urgente "reavaliar hoje".
- **Chat:** vídeo de no máximo 15 s; mensagens somem da tela 24 h após o envio e são apagadas (banco + Storage) de hora em hora.
- **RLS:** cada aluno só vê os próprios dados; o treinador vê tudo.

## Prescrição de corrida (Etapa 4 · parte 1)

- **Ciclo** (ex.: Meia Maratona 2027) → **blocos** de 1 a 4 semanas com fase → **treinos por dia** (vários por dia, descanso ou leve).
- **Testes de corrida** por aluno: o pace de cada treino vem do teste mais recente até a data do treino,
  convertido para 3 km (`tempo × (3000/distância)^1,06`). Cadastrou um teste novo, os ritmos seguintes se atualizam.
- **Estímulos** (Leve, Limiar, Intervalado curto…) são faixas em % da velocidade de referência (`estimulos_corrida`).
- **Zonas de FC** por Karvonen (FC repouso e pico do aluno).
- **Sessão estruturada**: aquecimento, estímulos, pausas, desaquecimento; o km total é calculado.
- **Escala de esforço por aluno**: PSE 1–10 ou Borg 6–20. O aluno registra km, tempo, FC média/pico, esforço e recuperação.
- `supabase/migrations/0003_corrida_ciclos.sql` cria essa estrutura.

## Colocar no ar (uma vez)

1. **Supabase** → crie um projeto (região São Paulo). Em *SQL Editor*, cole e rode `0001_etapa2_schema.sql`.
   - Antes, em *Database › Extensions*, ative **pg_cron** e **pg_net**.
   - O e-mail do treinador já vem configurado (ver "Trocar o e-mail do treinador").
   - *Authentication › Sign In / Providers › Email*: deixe ativo. *Authentication › URL Configuration*:
     Site URL = `https://thzpreparadorfisico.vercel.app`, e adicione `https://thzpreparadorfisico.vercel.app/**` em Redirect URLs.
   - *Authentication › Users › Add user › Create new user*: crie o treinador com e-mail + senha e marque *Auto Confirm User*.
2. **Vercel** → projeto `thzpreparadorfisico`, em *Settings › Environment Variables* adicione as 4 variáveis de `.env.example`
   (valores em Supabase › Project Settings › API). Faça *Redeploy*.
3. **Limpeza do chat** → no SQL Editor rode `0002_cron_limpeza.sql` com a URL do site e o mesmo `CRON_SECRET`.
4. Entre em `/login` com o e-mail e a senha do treinador e cadastre o primeiro aluno em **Novo aluno**.

> Planos gratuitos: o Supabase Free pausa projetos sem atividade por 1 semana; a Vercel Hobby é para uso não comercial.
> Para operar com alunos pagantes, migre a Vercel para o plano Pro.

## Trocar o e-mail do treinador

O jeito mais fácil: peça ao Claude ("troque o e-mail do treinador para X") — ele faz isso pelo conector do Supabase.
Para fazer sozinho, no Supabase › SQL Editor:

```sql
-- 1) autoriza o novo e-mail como treinador
insert into admin_emails values ('novo@email.com');
-- 2) crie a conta em Authentication › Users › Add user (e-mail + senha, Auto Confirm).
--    se ele já existia como aluno, promova:
update profiles set role = 'admin' where email = 'novo@email.com';
-- 3) remova o e-mail antigo
delete from admin_emails where email = 'caiocmzs@gmail.com';
update profiles set role = 'aluno' where email = 'caiocmzs@gmail.com';
-- (ou apague o usuário antigo em Authentication › Users)
```

## Desenvolvimento

```bash
cp .env.example .env.local   # preencha
npm install
npm run dev
```

## Próximas etapas

- **Etapa 3:** execução dos treinos, PSE, gráficos do Progresso, chat com vídeo.
- **Etapa 4:** prescrição por blocos, banco de exercícios, e-mail/push dos alertas.
- **Etapa 5:** PWA completo (offline/instalação), calendário `.ics`, Strava/Garmin.
