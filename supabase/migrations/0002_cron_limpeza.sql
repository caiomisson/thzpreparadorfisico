-- THZ · Limpeza do chat a cada hora (vídeos do Storage + mensagens com mais de 24h)
-- Rode DEPOIS de publicar o site. Troque os dois valores marcados abaixo:
--   <URL_DO_SITE>    ex.: https://thzpreparadorfisico.vercel.app
--   <CRON_SECRET>    o mesmo valor colocado na variável CRON_SECRET da Vercel
-- Ative antes a extensão pg_net (Database > Extensions).

create extension if not exists pg_net;

select cron.schedule(
  'thz-limpar-chat',
  '5 * * * *',
  $$
  select net.http_get(
    url := '<URL_DO_SITE>/api/cron/limpar-chat',
    headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>')
  );
  $$
);
