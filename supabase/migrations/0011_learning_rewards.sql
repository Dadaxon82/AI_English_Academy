-- ============================================================================
-- 0011 — Dars mukofoti bir foydalanuvchi va bir dars uchun BIR marta.
--
-- HOLATI: yozilgan, ishlab turgan bazaga QO'LLANMAGAN (egasining tasdig'i kerak).
--
-- Nega kerak: A0 harf darsi birinchi marta mustaqil yakunlanganda +1 yurak va
-- dars XP si beriladi. Ikki qurilma oflayn bo'lsa, har biri mukofotni o'zi
-- hisoblaydi. Urinishlar jadvali (`exercise_attempts`) hodisaning qayta
-- yuborilishini ID bo'yicha to'sadi, lekin ikki XIL urinishda ikki marta
-- yakunlangan darsni to'smaydi. Bu jadval birinchi kelgan yakunni qayd etadi,
-- mijozlar qolganini mukofotsiz hisoblaydi (`mergeLedgers`).
--
-- Navbat: alohida navbat yo'q. Urinish oflayn navbatdan odatdagidek keladi,
-- mukofot satrini trigger yozadi — mijoz bu jadvalga yoza olmaydi.
--
-- Moslik: mavjud jadval, ustun va siyosatlar o'zgarmaydi. Eski ilova versiyalari
-- bu jadvalni bilmaydi va avvalgidek ishlaydi. Yangi mijoz jadval bo'lmasa ham
-- ishlaydi (mukofot belgisi `learning_plans.path.passedTests` da ham turadi).
--
-- Ortga qaytarish:
--   drop trigger if exists learning_rewards_grant on public.exercise_attempts;
--   drop function if exists public.grant_learning_reward();
--   drop table if exists public.learning_rewards;
-- ============================================================================

create table if not exists public.learning_rewards (
  user_id uuid not null references public.profiles (id) on delete cascade,
  task_id text not null check (task_id ~ '^[a-z0-9-]{3,60}$'),
  -- Urinish o'chirilsa (foydalanuvchi ma'lumotini o'chirsa) mukofot satri ham o'chadi.
  event_id text not null references public.exercise_attempts (id) on delete cascade,
  granted_at timestamptz not null default now(),
  primary key (user_id, task_id)
);
create index if not exists learning_rewards_event_idx on public.learning_rewards (event_id);

alter table public.learning_rewards enable row level security;
revoke all on public.learning_rewards from anon, authenticated;
grant select on public.learning_rewards to authenticated;

drop policy if exists learning_rewards_select_own on public.learning_rewards;
create policy learning_rewards_select_own on public.learning_rewards
  for select to authenticated using (user_id = auth.uid());

-- Hodisa ID si: le:<dars>:<urinish>:<savol>:<tartib>:<rejim>:task
-- (qoidasi `src/lib/learningEvents.ts` da). Noto'g'ri shakldagi ID urinishning
-- saqlanishiga xalaqit bermaydi, faqat mukofot yozilmaydi.
create or replace function public.grant_learning_reward() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if split_part(new.id, ':', 2) ~ '^[a-z0-9-]{3,60}$' then
    insert into public.learning_rewards (user_id, task_id, event_id)
    values (new.user_id, split_part(new.id, ':', 2), new.id)
    on conflict (user_id, task_id) do nothing;
  end if;
  return new;
end;
$$;
revoke all on function public.grant_learning_reward() from public, anon, authenticated;

drop trigger if exists learning_rewards_grant on public.exercise_attempts;
create trigger learning_rewards_grant
  after insert or update of correct, partial_score on public.exercise_attempts
  for each row
  when (new.id like 'le:%:task' and new.correct and new.partial_score >= 1)
  execute function public.grant_learning_reward();
