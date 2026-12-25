-- 덕질 수첩: 테이블 7개와 접근 규칙(RLS)
--
-- 이 DB는 monthly-bills 앱과 함께 쓴다. 이름이 겹치지 않게 모두 hobby_로 시작한다.
-- monthly-bills의 bills, payments 테이블은 건드리지 않는다. 로그인 계정(auth.users)만 공유한다.
--
-- hobby_games          게임과 초기화 시각
-- hobby_tasks          할 일의 "정의".  예) 원신, 주간 보스, 매주 3회
-- hobby_task_logs      할 일 × 기간마다 한 줄인 "기록".  예) 주간 보스의 w2026-12-21 주에 2회
-- hobby_schedules      픽업, 티켓팅, 생일 같은 일정
-- hobby_expenses       지출
-- hobby_subscriptions  월정액 같은 정기 결제
-- hobby_budgets        한 사람에 한 줄인 월 예산

create table public.hobby_games (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  name           text not null check (char_length(name) between 1 and 40),
  color          text not null check (color ~ '^#[0-9a-f]{6}$'),
  reset_hour     smallint not null default 5 check (reset_hour between 0 and 23),
  reset_weekday  smallint not null default 1 check (reset_weekday between 0 and 6), -- 0 = 일요일
  paused         boolean not null default false, -- 쉬는 중이면 오늘 목록에서 숨긴다
  archived       boolean not null default false, -- 지운 게임. 지출 기록에 이름을 보여 주려고 남겨 둔다
  sort_order     bigint not null,
  created_at     timestamptz not null default now(),
  unique (id, user_id) -- 아래 외래키들이 사용한다
);

create table public.hobby_tasks (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  game_id       uuid, -- 비어 있으면 "게임 밖 덕질"
  title         text not null check (char_length(title) between 1 and 80),
  cycle         text not null check (cycle in ('daily', 'weekly', 'monthly', 'every', 'event')),
  goal          smallint not null default 1 check (goal between 1 and 999),
  month_day     smallint not null default 1 check (month_day between 1 and 28),    -- monthly: 매월 며칠에 초기화
  every_days    smallint not null default 42 check (every_days between 1 and 365), -- every: 며칠마다
  start_date    date,                                                              -- every, event
  end_date      date,                                                              -- event
  once_per_day  boolean not null default false, -- event: 출석형이면 true. goal은 출석 일수가 된다
  link          text not null default '' check (link = '' or (link ~ '^https://' and char_length(link) <= 500)),
  memo          text not null default '' check (char_length(memo) <= 200),
  active_from   date not null, -- 도장판에서 이 날짜 전에는 세지 않는다
  sort_order    bigint not null,
  created_at    timestamptz not null default now(),
  check (end_date >= start_date),
  unique (id, user_id),
  -- (id, user_id)를 함께 가리켜서, 남의 게임에 할 일을 붙이는 일을 DB가 막는다.
  foreign key (game_id, user_id) references public.hobby_games (id, user_id) on delete cascade
);

create table public.hobby_task_logs (
  task_id     uuid not null,
  user_id     uuid not null default auth.uid(),
  -- 어느 기간의 기록인지: 2026-12-25(하루), w…(주), m…(달), c…(N일), all(이벤트 전체)
  period      text not null check (period = 'all' or period ~ '^[wmc]?\d{4}-\d{2}-\d{2}$'),
  count       smallint not null check (count between 0 and 999),
  updated_at  timestamptz not null default now(),
  primary key (task_id, period),
  foreign key (task_id, user_id) references public.hobby_tasks (id, user_id) on delete cascade
);

create table public.hobby_schedules (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  game_id        uuid,
  title          text not null check (char_length(title) between 1 and 80),
  type           text not null,
  start_date     date not null,
  end_date       date,
  start_time     time,
  yearly         boolean not null default false,
  expected_cost  bigint check (expected_cost >= 0),
  paid           boolean not null default false, -- 예상 비용을 지출로 옮겼는지
  memo           text not null default '' check (char_length(memo) <= 200),
  created_at     timestamptz not null default now(),
  check (end_date >= start_date),
  foreign key (game_id, user_id) references public.hobby_games (id, user_id) on delete set null (game_id)
);

create table public.hobby_expenses (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users on delete cascade,
  game_id          uuid,
  title            text not null check (char_length(title) between 1 and 80),
  category         text not null,
  amount           bigint not null check (amount >= 0),              -- 원화로 바꾼 금액. 합계는 이 값으로 낸다
  original_amount  numeric(14, 2) not null check (original_amount >= 0),
  currency         text not null default 'KRW' check (currency in ('KRW', 'JPY', 'USD', 'CNY', 'TWD')),
  rate             numeric(12, 4) not null default 1 check (rate > 0), -- JPY는 100엔당 원
  spent_on         date not null,
  memo             text not null default '' check (char_length(memo) <= 200),
  created_at       timestamptz not null default now(),
  foreign key (game_id, user_id) references public.hobby_games (id, user_id) on delete set null (game_id)
);

create table public.hobby_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  game_id     uuid,
  title       text not null check (char_length(title) between 1 and 80),
  category    text not null,
  amount      bigint not null check (amount >= 0),
  every       text not null check (every in ('month', 'd30', 'year')),
  next_on     date not null,
  bill_day    smallint not null check (bill_day between 1 and 31), -- 31일 결제가 2월을 지나도 31일로 돌아오게 한다
  created_at  timestamptz not null default now(),
  foreign key (game_id, user_id) references public.hobby_games (id, user_id) on delete set null (game_id)
);

create table public.hobby_budgets (
  user_id      uuid primary key default auth.uid() references auth.users on delete cascade,
  total        bigint not null default 0 check (total >= 0), -- 0 = 정하지 않음
  by_category  jsonb not null default '{}' check (jsonb_typeof(by_category) = 'object')
);

-- 외래키와 RLS 조건이 쓰는 인덱스
create index on public.hobby_games (user_id);
create index on public.hobby_tasks (user_id);
create index on public.hobby_tasks (game_id, user_id);
create index on public.hobby_task_logs (user_id, updated_at);
create index on public.hobby_task_logs (task_id, user_id);
create index on public.hobby_schedules (user_id);
create index on public.hobby_schedules (game_id, user_id);
create index on public.hobby_expenses (user_id, spent_on);
create index on public.hobby_expenses (game_id, user_id);
create index on public.hobby_subscriptions (user_id);
create index on public.hobby_subscriptions (game_id, user_id);

-- RLS(행 단위 보안): 로그인한 사람은 자기 줄만 읽고 쓸 수 있다.
alter table public.hobby_games enable row level security;
alter table public.hobby_tasks enable row level security;
alter table public.hobby_task_logs enable row level security;
alter table public.hobby_schedules enable row level security;
alter table public.hobby_expenses enable row level security;
alter table public.hobby_subscriptions enable row level security;
alter table public.hobby_budgets enable row level security;

create policy "내 게임만" on public.hobby_games for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "내 할 일만" on public.hobby_tasks for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "내 체크 기록만" on public.hobby_task_logs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "내 일정만" on public.hobby_schedules for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "내 지출만" on public.hobby_expenses for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "내 정기 결제만" on public.hobby_subscriptions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "내 예산만" on public.hobby_budgets for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 로그인하지 않은 사람(anon)은 테이블에 아예 접근하지 못한다.
revoke all on public.hobby_games, public.hobby_tasks, public.hobby_task_logs, public.hobby_schedules,
  public.hobby_expenses, public.hobby_subscriptions, public.hobby_budgets from anon, authenticated;
grant select, insert, update, delete on public.hobby_games, public.hobby_tasks, public.hobby_task_logs,
  public.hobby_schedules, public.hobby_expenses, public.hobby_subscriptions, public.hobby_budgets to authenticated;
