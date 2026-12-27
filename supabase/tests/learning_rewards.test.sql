-- ============================================================================
-- 0011_learning_rewards.sql — dars mukofoti bir marta. Oxirida «learning_rewards: OK».
-- ============================================================================
\set ON_ERROR_STOP 1
set client_min_messages = warning;

create or replace function public._lr_fail(p_sql text, p_label text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    return;
  end;
  raise exception 'KUTILMAGAN MUVAFFAQIYAT: %', p_label;
end;
$$;
grant execute on function public._lr_fail(text, text) to anon, authenticated;

create or replace function public._lr_eq(p_got text, p_want text, p_label text) returns void
language plpgsql as $$
begin
  if p_got is distinct from p_want then
    raise exception '%: kutilgan %, olingan %', p_label, p_want, p_got;
  end if;
end;
$$;
grant execute on function public._lr_eq(text, text, text) to anon, authenticated;

create or replace function public._lr_try(p_id text, p_correct boolean, p_partial numeric) returns void
language sql as $$
  insert into public.exercise_attempts (id, user_id, exercise_id, skill, level, correct, partial_score, source)
  values (p_id, auth.uid(), 'a0-ex-p1-t4', 'vocabulary', 'A0', p_correct, p_partial, 'section_test')
  on conflict (id) do update set correct = excluded.correct, partial_score = excluded.partial_score
$$;
grant execute on function public._lr_try(text, boolean, numeric) to authenticated;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'la@test'),
  ('00000000-0000-0000-0000-0000000000e2', 'lb@test');

begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';

-- 1) Xato javob, yordam bilan yakun va oddiy javob mukofot bermaydi
select public._lr_try('le:a0-p1-letter-a:u0:a0-ex-p1-t4:4:test:task', false, 0);
select public._lr_try('le:a0-p1-letter-a:u1:a0-ex-p1-t4:4:test:task', true, 0.5);
select public._lr_try('le:a0-p1-letter-a:u1:a0-ex-p1-t1:1:test', true, 1);
select public._lr_try('att-oddiy', true, 1);
select public._lr_eq((select count(*)::text from public.learning_rewards), '0', 'hali mukofot yo''q');

-- 2) Birinchi mustaqil yakun: bitta satr; qayta yuborish va ikkinchi qurilma o'zgartirmaydi
select public._lr_try('le:a0-p1-letter-a:tel:a0-ex-p1-t4:4:test:task', true, 1);
select public._lr_try('le:a0-p1-letter-a:tel:a0-ex-p1-t4:4:test:task', true, 1);
select public._lr_try('le:a0-p1-letter-a:veb:a0-ex-p1-t4:4:test:task', true, 1);
select public._lr_eq((select string_agg(event_id, ',') from public.learning_rewards), 'le:a0-p1-letter-a:tel:a0-ex-p1-t4:4:test:task', 'mukofot bir marta');

-- 3) Mijoz jadvalga o'zi yoza, o'zgartira va o'chira olmaydi, funksiyani chaqira olmaydi
select public._lr_fail($$insert into public.learning_rewards (user_id, task_id, event_id) values (auth.uid(), 'boshqa-dars', 'att-oddiy')$$, 'mijoz mukofot yozishi');
select public._lr_fail($$update public.learning_rewards set task_id = 'boshqa-dars'$$, 'mijoz mukofotni o''zgartirishi');
select public._lr_fail($$delete from public.learning_rewards$$, 'mijoz mukofotni o''chirishi');
select public._lr_fail($$select public.grant_learning_reward()$$, 'trigger funksiyasi RPC');

-- 4) Buzuq ID urinishning saqlanishini to'xtatmaydi
select public._lr_try('le:BUZUQ ID:u:x:1:test:task', true, 1);
select public._lr_eq((select count(*)::text from public.learning_rewards), '1', 'buzuq ID mukofot bermaydi');
commit;

-- 5) Hisoblar ajratilgan: ikkinchi foydalanuvchi o'z mukofotini oladi, birinchisini ko'rmaydi
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e2';
select public._lr_eq((select count(*)::text from public.learning_rewards), '0', 'boshqaning mukofoti yashirin');
select public._lr_try('le:a0-p1-letter-a:lb:a0-ex-p1-t4:4:test:task', true, 1);
select public._lr_eq((select count(*)::text from public.learning_rewards), '1', 'faqat o''zining mukofoti');
commit;

begin;
set local role anon;
select public._lr_fail($$select count(*) from public.learning_rewards$$, 'anon mukofotlarni o''qishi');
commit;

-- 6) Foydalanuvchi urinishlarini o'chirsa mukofot satri ham ketadi, boshqaniki qoladi
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
delete from public.exercise_attempts;
select public._lr_eq((select count(*)::text from public.learning_rewards), '0', 'o''chirilgan urinish mukofoti');
commit;
select public._lr_eq((select count(*)::text from public.learning_rewards), '1', 'boshqa hisob satri joyida');

delete from auth.users where id in ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000e2');
drop function public._lr_fail(text, text);
drop function public._lr_eq(text, text, text);
drop function public._lr_try(text, boolean, numeric);
\echo 'learning_rewards: OK'
