-- Fichas de precificação: uma linha por pessoa, identificada por um código secreto.
create table public."precificação" (
  codigo uuid primary key,
  dados jsonb not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint dados_validos check (jsonb_typeof(dados) = 'object' and octet_length(dados::text) <= 200000)
);

-- Sem políticas: ninguém lê nem lista a tabela direto pelo site, só pelas funções abaixo.
alter table public."precificação" enable row level security;
revoke all on public."precificação" from anon, authenticated;

create function public.precificacao_abrir(p_codigo uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select dados from public."precificação" where codigo = p_codigo;
$$;

create function public.precificacao_salvar(p_codigo uuid, p_dados jsonb)
returns void
language sql security definer set search_path = ''
as $$
  insert into public."precificação" (codigo, dados) values (p_codigo, p_dados)
  on conflict (codigo) do update set dados = excluded.dados, atualizado_em = now();
$$;

revoke all on function public.precificacao_abrir(uuid) from public;
revoke all on function public.precificacao_salvar(uuid, jsonb) from public;
grant execute on function public.precificacao_abrir(uuid) to anon, authenticated;
grant execute on function public.precificacao_salvar(uuid, jsonb) to anon, authenticated;
