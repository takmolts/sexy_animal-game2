create table profiles (
  id uuid primary key references auth.users(id),
  nickname text not null check (char_length(nickname) between 2 and 12),
  skin text not null default 'fighter',
  koji_power int not null default 0,
  koji_power_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table stage_bests (
  player_id uuid references profiles(id) on delete cascade,
  game_id text not null,            -- 'G1'〜'G10'
  stage int not null,
  score int not null check (score between 0 and 1000),
  stars int not null check (stars between 0 and 3),
  time_ms int not null,
  verified boolean not null default false,  -- リプレイ再計算で確認済みか
  updated_at timestamptz not null default now(),
  primary key (player_id, game_id, stage)
);

create table game_totals (
  player_id uuid references profiles(id) on delete cascade,
  game_id text not null,
  total int not null,
  reached_at timestamptz not null,
  primary key (player_id, game_id)
);

create table daily_scores (
  player_id uuid references profiles(id) on delete cascade,
  day date not null,                -- 日本時間の日付
  game_id text not null,
  score int not null,
  time_ms int not null,
  primary key (player_id, day)
);

create index on profiles (koji_power desc, koji_power_at asc);
create index on game_totals (game_id,total desc,reached_at);
create index on daily_scores(day,score desc,time_ms);
alter table profiles enable row level security;
alter table game_totals enable row level security;
alter table stage_bests enable row level security;
alter table daily_scores enable row level security;
create policy read_profiles on profiles for select using(true);
create policy read_games on game_totals for select using(true);
create policy read_stages on stage_bests for select using(true);
create policy read_daily on daily_scores for select using(true);
create table score_limits(uid uuid primary key,started timestamptz,n int);
alter table score_limits enable row level security;
create function allow_request(u uuid) returns boolean language sql as $$
 insert into score_limits values(u,now(),1) on conflict(uid) do update
 set started=case when score_limits.started<now()-interval '1 minute' then now() else score_limits.started end,
 n=case when score_limits.started<now()-interval '1 minute' then 1 else score_limits.n+1 end returning n<=30
$$;
revoke all on function allow_request(uuid) from public,anon,authenticated;
grant execute on function allow_request(uuid) to service_role;
create function record_result(u uuid,g text,s int,d date,p int,ms int,verified_input boolean) returns void language plpgsql as $$
declare points integer;
begin
 perform 1 from profiles where id=u for update;
 if d is not null then
 insert into daily_scores values(u,d,g,p,ms) on conflict(player_id,day) do update set score=p,time_ms=ms
 where daily_scores.score<p or (daily_scores.score=p and daily_scores.time_ms>ms);
 return;
 end if;
 insert into stage_bests values(u,g,s,p,case when p>=900 then 3 when p>=700 then 2 else 1 end,ms,verified_input,now())
 on conflict(player_id,game_id,stage) do update set score=p,stars=excluded.stars,time_ms=ms,verified=verified_input,updated_at=now()
 where stage_bests.score<p;
 if not found then return; end if;
 select sum(score) into points from stage_bests where player_id=u and game_id=g;
 insert into game_totals values(u,g,points,now()) on conflict(player_id,game_id) do update set total=points,reached_at=now();
 update profiles set koji_power=(select sum(total*case when game_id in ('G1','G6') then 1 when game_id in ('G3','G4','G8','G9') then 4 else 2 end) from game_totals where player_id=u),koji_power_at=now() where id=u;
end $$;
revoke all on function record_result(uuid,text,int,date,int,int,boolean) from public,anon,authenticated;
grant execute on function record_result(uuid,text,int,date,int,int,boolean) to service_role;
create function get_leaderboard(kind text,g text,d date) returns table(pos bigint,nickname text,skin text,points int,mine boolean)
language sql stable as $$
 with entries as (
 select id u,koji_power pts,koji_power_at stamp,0 ms from profiles where kind='total'
 union all select player_id,total,reached_at,0 from game_totals where kind='game' and game_id=g
 union all select player_id,score,null,time_ms from daily_scores where kind='daily' and day=d
 ), ranked as (select row_number() over(order by pts desc,ms,stamp,u) rn,u,pts from entries)
 select rn,p.nickname,p.skin,pts,u=auth.uid() from ranked join profiles p on id=u where rn<=100 or u=auth.uid() order by rn
$$;
