-- Gren: tabloların ve bütün kuralların tek kaynağı. Supabase > SQL Editor'a olduğu gibi yapıştırılır; tekrar çalıştırmak zararsızdır.
-- Bilgisayardaki deneme veritabanı da (lib/server/local.ts) bu dosyayı kullanır.
-- İsim, not ve fotoğraf hep şifreli gelir; anahtar hiç gelmez. access/secret/host sütunları yalnızca SHA-256 özetidir.

create table if not exists public.gren_rolls(
  id text primary key, access text not null, host text not null, meta text not null,
  poses int not null check (poses between 1 and 50), peek text not null check (peek in ('none','own','all')),
  open_at bigint not null, created_at bigint not null, rev bigint not null default 1);
create table if not exists public.gren_guests(
  roll text not null references public.gren_rolls(id) on delete cascade, guest text not null,
  secret text not null, name text, primary key(roll, guest));
create table if not exists public.gren_shots(
  roll text not null references public.gren_rolls(id) on delete cascade, id text not null, guest text not null,
  at bigint not null, info text not null, note text, file text not null, primary key(roll, id));
-- Rulo açma sınırı. who internet adresinin gizli anahtarla alınmış özetidir, adres geri çıkarılamaz.
-- Hangi ruloyu açtığı yazılmaz, saat 10 dakikaya yuvarlanır, kayıt bir gün sonra silinir.
create table if not exists public.gren_hits(who text not null, at bigint not null);
create index if not exists gren_hits_who on public.gren_hits(who, at);
create index if not exists gren_hits_at on public.gren_hits(at);
-- Yanlış şifre denemeleri. who adres ve rulonun birlikte alınmış özetidir; kayıt bir gün sonra silinir.
create table if not exists public.gren_tries(who text not null, tried text not null, at bigint not null, primary key(who, tried));
create index if not exists gren_tries_at on public.gren_tries(at);
-- "Rulo açılınca haber ver" isteyen telefonların bildirim adresi. Bildirim gidince satır silinir; içinde rulo adı ya da isim yoktur.
create table if not exists public.gren_push(
  roll text not null, guest text not null, endpoint text not null, p256dh text not null, auth text not null,
  tries int not null default 0, claimed bigint, primary key(roll, guest),
  foreign key(roll, guest) references public.gren_guests(roll, guest) on delete cascade);
create index if not exists gren_rolls_open on public.gren_rolls(open_at);
create index if not exists gren_shots_guest on public.gren_shots(roll, guest);

-- Politika yok: herkese açık anahtarla tablolardan tek satır okunamaz. Yalnızca sunucumuz (service_role) erişir.
alter table public.gren_rolls enable row level security;
alter table public.gren_guests enable row level security;
alter table public.gren_shots enable row level security;
alter table public.gren_hits enable row level security;
alter table public.gren_tries enable row level security;
alter table public.gren_push enable row level security;

create or replace function public.gren_now() returns bigint language sql volatile set search_path = '' as
$$ select floor(extract(epoch from clock_timestamp()) * 1000)::bigint $$;

create or replace function public.gren_fail(p_status int, p_why text) returns void language plpgsql set search_path = '' as
$$ begin raise exception 'gren:%:%', p_status, p_why; end $$;

-- Saklama süresi: açılıştan 90 gün sonra. Ekranda yazan süre lib/time.ts içindeki KEEP_DAYS; ikisi birlikte değişir, testler denetler.
create or replace function public.gren_over(p_open bigint) returns boolean language sql volatile set search_path = '' as
$$ select public.gren_now() >= p_open + 90 * 86400000::bigint $$;

-- c = {roll, access, guest, secret, host}. Linki bilmeyen, rulonun var olduğunu bile öğrenemez: yanlış anahtar da 404 alır.
-- Katılmış misafir ve ev sahibi doğrudan geçer. Diğerleri önce gren_try'dan geçer (gate); 428 yalnızca sunucumuza "önce onu sor" der.
create or replace function public.gren_who(c jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare r public.gren_rolls; s text; ok boolean; known boolean := false; boss boolean;
begin
  select * into r from public.gren_rolls where id = c->>'roll';
  -- Süresi dolan rulo, günlük temizlik gecikse bile o anda kapanır.
  ok := found and r.access is not distinct from c->>'access' and not public.gren_over(r.open_at);
  boss := ok and coalesce(r.host = c->>'host', false);
  if ok and c->>'guest' is not null then
    select secret into s from public.gren_guests where roll = r.id and guest = c->>'guest';
    known := found;
  end if;
  if not (boss or (known and s is not distinct from c->>'secret')) and c->>'gate' is distinct from 'true' then perform public.gren_fail(428, 'gate'); end if;
  if not ok then perform public.gren_fail(404, 'roll'); end if;
  if known and s is distinct from c->>'secret' then perform public.gren_fail(403, 'guest'); end if;
  return jsonb_build_object('guest', case when known then c->>'guest' end, 'host', boss,
    'open', public.gren_now() >= r.open_at, 'peek', r.peek, 'createdAt', r.created_at);
end $$;

-- Şifre denemesi: aynı internetten aynı ruloya 15 dakikada 20, günde 60 farklı yanlış. Sonrasında doğru şifre de bekletilir, yoksa deneyen anlardı.
-- Aynı yanlışın tekrarı bir kez sayılır. Kontrol ve kayıt kilit altında tek iştir: aynı anda yüzlerce deneme de sınırı aşamaz.
create or replace function public.gren_try(c jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare t bigint := public.gren_now(); q int; d int; a text;
begin
  perform pg_advisory_xact_lock(hashtextextended('gren-try:' || (c->>'from'), 0));
  delete from public.gren_tries where at < t - 86400000;
  select count(*) filter (where at > t - 900000), count(*) into q, d from public.gren_tries where who = c->>'from';
  if q >= 20 or d >= 60 then return '{"ok": false}'; end if;
  select access into a from public.gren_rolls where id = c->>'roll';
  if found and a is distinct from c->>'access' then
    insert into public.gren_tries(who, tried, at) values (c->>'from', c->>'access', t) on conflict do nothing;
  end if;
  return '{"ok": true}';
end $$;

-- Açılış saatinden önce kimin neyi görebileceğine sunucu karar verir, telefondaki saat değil.
create or replace function public.gren_may(w jsonb, p_owner text) returns boolean language sql immutable set search_path = '' as
$$ select (w->>'open')::boolean or w->>'peek' = 'all' or (w->>'peek' = 'own' and coalesce(w->>'guest' = p_owner, false)) $$;

-- Aynı internetten saatte 10, günde 30 rulo. Mekândaki herkes aynı wifi'da olabilir; katılmak ve çekmek sınıra girmez.
create or replace function public.gren_create(p jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare w text := coalesce(p->>'from', '?'); t bigint := public.gren_now(); h int; d int;
begin
  perform pg_advisory_xact_lock(hashtextextended('gren:' || w, 0)); -- aynı anda gelenler sıraya girer
  delete from public.gren_hits where at < t - 86400000;
  select count(*) filter (where at > t - 3600000), count(*) into h, d from public.gren_hits where who = w;
  if h >= 10 or d >= 30 then perform public.gren_fail(429, 'many'); end if;
  insert into public.gren_hits(who, at) values (w, t - t % 600000);
  insert into public.gren_rolls(id, access, host, meta, poses, peek, open_at, created_at)
    values (p->>'id', p->>'access', p->>'host', p->>'meta', (p->>'poses')::int, p->>'peek', (p->>'openAt')::bigint, public.gren_now())
    on conflict do nothing;
  if not found then perform public.gren_fail(409, 'exists'); end if;
  return '{}';
end $$;

create or replace function public.gren_join(c jsonb, p_name text) returns jsonb language plpgsql set search_path = '' as $$
declare w jsonb; n int;
begin
  -- Rulo satırı kilitlenir: aynı anda gelen istekler sıraya girer, misafir ve poz sınırı aşılmaz.
  perform 1 from public.gren_rolls where id = c->>'roll' for update;
  w := public.gren_who(c);
  if c->>'guest' is null then perform public.gren_fail(400, 'guest'); end if;
  if w->>'guest' is not null then
    if p_name is not null then update public.gren_guests set name = p_name where roll = c->>'roll' and guest = c->>'guest'; end if;
  else
    select count(*) into n from public.gren_guests where roll = c->>'roll';
    if n >= 200 then perform public.gren_fail(409, 'full'); end if;
    insert into public.gren_guests(roll, guest, secret, name) values (c->>'roll', c->>'guest', c->>'secret', p_name);
  end if;
  if p_name is not null then update public.gren_rolls set rev = rev + 1 where id = c->>'roll'; end if;
  return '{}';
end $$;

create or replace function public.gren_view(c jsonb, p_rev text) returns jsonb language plpgsql set search_path = '' as $$
declare w jsonb := public.gren_who(c); r public.gren_rolls; v text;
begin
  select * into r from public.gren_rolls where id = c->>'roll';
  v := r.rev || '.' || case when (w->>'open')::boolean then 1 else 0 end;
  if v = p_rev then return jsonb_build_object('same', true, 'now', public.gren_now()); end if;
  return jsonb_build_object('rev', v, 'now', public.gren_now(),
    'roll', jsonb_build_object('id', r.id, 'meta', r.meta, 'poses', r.poses, 'peek', r.peek, 'openAt', r.open_at, 'createdAt', r.created_at),
    'guests', coalesce((select jsonb_agg(jsonb_build_object('guest', g.guest, 'name', g.name)) from public.gren_guests g where g.roll = r.id and g.name is not null), '[]'),
    'shots', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'guest', s.guest, 'at', s.at, 'info', s.info)
      || case when s.note is not null and public.gren_may(w, s.guest) then jsonb_build_object('note', s.note) else '{}' end order by s.at)
      from public.gren_shots s where s.roll = r.id), '[]'));
end $$;

-- Dosya önce depoya konur, sonra buraya yazılır. kept=false ise kare zaten vardı, yeni dosya gereksizdir.
create or replace function public.gren_add(c jsonb, p jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare r public.gren_rolls; w jsonb; o text; n int; t bigint := public.gren_now();
begin
  select * into r from public.gren_rolls where id = c->>'roll' for update;
  w := public.gren_who(c);
  if w->>'guest' is null then perform public.gren_join(c, null); end if;
  select guest into o from public.gren_shots where roll = r.id and id = p->>'id';
  if found then -- yanıtı kaybolmuş gönderimin tekrarı
    if o <> c->>'guest' then perform public.gren_fail(403, 'guest'); end if;
    if p->>'note' is not null then perform public.gren_note(c, p->>'id', p->>'note'); end if;
    return '{"kept": false}';
  end if;
  -- İnternetsiz çekilen kareler açılıştan sonra bir hafta daha kabul edilir.
  if t > r.open_at + 7 * 86400000::bigint or (t >= r.open_at and (p->>'at')::bigint > r.open_at) then perform public.gren_fail(410, 'closed'); end if;
  select count(*) into n from public.gren_shots where roll = r.id and guest = c->>'guest';
  if n >= r.poses then perform public.gren_fail(409, 'poses'); end if;
  insert into public.gren_shots(roll, id, guest, at, info, note, file)
    values (r.id, p->>'id', c->>'guest', least((p->>'at')::bigint, t), p->>'info', p->>'note', p->>'file');
  update public.gren_rolls set rev = rev + 1 where id = r.id;
  return '{"kept": true}';
end $$;

create or replace function public.gren_read(c jsonb, p_id text) returns jsonb language plpgsql set search_path = '' as $$
declare w jsonb := public.gren_who(c); s public.gren_shots;
begin
  select * into s from public.gren_shots where roll = c->>'roll' and id = p_id;
  if not found then perform public.gren_fail(404, 'shot'); end if;
  if not public.gren_may(w, s.guest) then perform public.gren_fail(403, 'locked'); end if;
  return jsonb_build_object('file', s.file);
end $$;

create or replace function public.gren_note(c jsonb, p_id text, p_note text) returns jsonb language plpgsql set search_path = '' as $$
declare w jsonb := public.gren_who(c); o text;
begin
  select guest into o from public.gren_shots where roll = c->>'roll' and id = p_id;
  if not found then perform public.gren_fail(404, 'shot'); end if;
  if w->>'guest' is distinct from o then perform public.gren_fail(403, 'guest'); end if;
  update public.gren_shots set note = p_note where roll = c->>'roll' and id = p_id;
  update public.gren_rolls set rev = rev + 1 where id = c->>'roll';
  return '{}';
end $$;

-- Silme iki adımlıdır: önce p_done=false ile yetki sorulur, dosya silinir, sonra p_done=true ile kayıt kalkar.
-- Dosya silinemezse kayıt durur ve telefon yeniden dener; sahipsiz fotoğraf kalmaz.
create or replace function public.gren_drop_shot(c jsonb, p_id text, p_done boolean) returns jsonb language plpgsql set search_path = '' as $$
declare w jsonb := public.gren_who(c); s public.gren_shots;
begin
  select * into s from public.gren_shots where roll = c->>'roll' and id = p_id;
  if not found then perform public.gren_fail(404, 'shot'); end if;
  if not (w->>'host')::boolean and s.guest is distinct from w->>'guest' then perform public.gren_fail(403, 'guest'); end if;
  if p_done then
    delete from public.gren_shots where roll = c->>'roll' and id = p_id;
    update public.gren_rolls set rev = rev + 1 where id = c->>'roll';
  end if;
  return jsonb_build_object('file', s.file);
end $$;
create or replace function public.gren_drop_roll(c jsonb, p_done boolean) returns jsonb language plpgsql set search_path = '' as $$
begin
  if not (public.gren_who(c)->>'host')::boolean then perform public.gren_fail(403, 'host'); end if;
  if p_done then delete from public.gren_rolls where id = c->>'roll'; end if;
  return '{}';
end $$;

-- Açılış bildirimi: kişi başı tek adres, yalnızca rulo açılmadan.
create or replace function public.gren_push_add(c jsonb, p jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare w jsonb := public.gren_who(c);
begin
  if (w->>'open')::boolean then perform public.gren_fail(410, 'open'); end if;
  if w->>'guest' is null then perform public.gren_join(c, null); end if;
  insert into public.gren_push(roll, guest, endpoint, p256dh, auth) values (c->>'roll', c->>'guest', p->>'endpoint', p->>'p256dh', p->>'auth')
    on conflict (roll, guest) do update set endpoint = excluded.endpoint, p256dh = excluded.p256dh, auth = excluded.auth, tries = 0, claimed = null;
  return '{}';
end $$;
create or replace function public.gren_push_drop(c jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare w jsonb := public.gren_who(c);
begin delete from public.gren_push where roll = c->>'roll' and guest = w->>'guest'; return '{}'; end $$;
-- Gönderilecek bildirim var mı? İçinde fotoğraf olmayan rulo için kimse rahatsız edilmez.
create or replace function public.gren_ring() returns boolean language sql volatile set search_path = '' as $$
  select exists(select 1 from public.gren_push p join public.gren_rolls r on r.id = p.roll
    where r.open_at <= public.gren_now() and exists(select 1 from public.gren_shots s where s.roll = r.id)) $$;
-- Sırayı alan satırlar 5 dakika başkasına verilmez: aynı anda iki istek gelse de bildirim iki kez gitmez.
create or replace function public.gren_push_due(p_limit int) returns jsonb language plpgsql set search_path = '' as $$
declare t bigint := public.gren_now(); v jsonb;
begin
  delete from public.gren_push p using public.gren_rolls r where r.id = p.roll and r.open_at < t - 86400000; -- bir gün gönderilemeyen bildirim artık bayattır
  delete from public.gren_push where tries >= 5 and claimed < t - 300000;
  with d as (select p.roll, p.guest from public.gren_push p join public.gren_rolls r on r.id = p.roll
      where r.open_at <= t and (p.claimed is null or p.claimed < t - 300000) and exists(select 1 from public.gren_shots s where s.roll = r.id)
      order by r.open_at limit p_limit for update of p skip locked),
    u as (update public.gren_push p set claimed = t, tries = p.tries + 1 from d where p.roll = d.roll and p.guest = d.guest returning p.roll, p.guest, p.endpoint, p.p256dh, p.auth)
  select coalesce(jsonb_agg(to_jsonb(u)), '[]') into v from u;
  return v;
end $$;
create or replace function public.gren_push_done(p_list jsonb) returns jsonb language plpgsql set search_path = '' as $$
begin
  delete from public.gren_push p using jsonb_array_elements(p_list) x where p.roll = x->>'roll' and p.guest = x->>'guest';
  return '{}';
end $$;

-- Günlük temizlik: önce süresi dolanlar sorulur, dosyaları silinir, sonra kayıtları kalkar.
create or replace function public.gren_expired(p_limit int) returns jsonb language plpgsql set search_path = '' as $$
begin
  delete from public.gren_hits where at < public.gren_now() - 86400000;
  delete from public.gren_tries where at < public.gren_now() - 86400000;
  return (select coalesce(jsonb_agg(x.id), '[]') from (select id from public.gren_rolls where public.gren_over(open_at) order by open_at limit p_limit) x);
end $$;
create or replace function public.gren_expire(p_roll text) returns jsonb language plpgsql set search_path = '' as
$$ begin delete from public.gren_rolls where id = p_roll and public.gren_over(open_at); return '{}'; end $$;

-- Yetkiler: herkese açık anahtarlar (anon, authenticated) hiçbirini çağıramaz.
revoke all on public.gren_rolls, public.gren_guests, public.gren_shots, public.gren_hits, public.gren_tries, public.gren_push from public, anon, authenticated;
grant select, insert, update, delete on public.gren_rolls, public.gren_guests, public.gren_shots, public.gren_hits, public.gren_tries, public.gren_push to service_role;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'gren\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  -- Fotoğraf kovası: kapalı, kare başına en çok 4 MB. Bilgisayardaki denemede storage şeması yoktur.
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets(id, name, public, file_size_limit) values ('gren', 'gren', false, 4000000)
      on conflict (id) do update set public = false, file_size_limit = 4000000;
  end if;
end $$;

-- Zamanlayıcı: dakikada bir bakar, yalnızca gönderilecek bildirim varsa siteyi uyandırır. Adresi değiştirirsen burayı da değiştir.
-- Bilgisayardaki denemede bu eklentiler yoktur, blok atlanır.
do $$ begin
  if (select count(*) from pg_available_extensions where name in ('pg_cron', 'pg_net')) = 2 then
    create extension if not exists pg_cron;
    create extension if not exists pg_net;
    perform cron.schedule('gren-bildirim', '* * * * *',
      $c$ select net.http_post(url := 'https://grencamera.com/api/notify', body := '{}'::jsonb, timeout_milliseconds := 30000) where public.gren_ring() $c$);
    perform cron.schedule('gren-cron-temizlik', '17 3 * * *', $c$ delete from cron.job_run_details where end_time < now() - interval '2 days' $c$);
  end if;
end $$;
