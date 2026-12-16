-- THZ · Intervalado em grupos de repetição (tiro + recuperação)
-- Trechos com o mesmo "grupo" formam um bloco "Repetir N×":
--   estimulo.repeticoes = N; pausa.repeticoes = N (com recuperação após o último) ou N−1 (sem).
-- Tiro e recuperação podem ser por distância (distancia_m) ou por tempo (duracao_seg).
alter table public.treino_corrida add column grupo int;

-- Treinos já existentes: estímulo seguido de pausa viram o grupo 1
update public.treino_corrida p set grupo = 1
where p.tipo = 'pausa' and exists (select 1 from public.treino_corrida e where e.treino_id = p.treino_id and e.tipo = 'estimulo' and e.ordem = p.ordem - 1);
update public.treino_corrida e set grupo = 1
where e.tipo = 'estimulo' and exists (select 1 from public.treino_corrida p where p.treino_id = e.treino_id and p.tipo = 'pausa' and p.ordem = e.ordem + 1);
