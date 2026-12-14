import { sync, db, leaderboard } from './core/online';
import type { Submission } from './core/submission';
import Phaser from 'phaser';
import { counts, score, timeBonus, stars, challenge } from './core/score';
import { init, ctx, skin, clouds } from './core/draw';
import { Session, Point } from './core/play';
import { titles, help, skins } from './i18n/ja';
import { sort } from './games/sort';
import { other } from './games/other';
import { rng } from './core/rng';
const ui = document.querySelector('section')!,
  key = 'anokoji.save.v1';
type RecordData = {
  best: number;
  stars: number;
  fails: number;
  skipped: boolean;
  timeMs: number;
};
const blank = (): RecordData => ({
  best: 0,
  stars: 0,
  fails: 0,
  skipped: false,
  timeMs: 0,
});
const initial = {
  version: 1,
  playerId: crypto.randomUUID?.() || Date.now().toString(),
  nickname: '名無しのコージ',
  named: false,
  coins: 0,
  skin: 0,
  ownedSkins: [0],
  settings: { bgm: 0.3, se: 0.7, vibration: true },
  games: counts.map(() => ({
    unlocked: 1,
    stages: {} as Record<number, RecordData>,
  })),
  daily: {} as Record<string, RecordData>,
  pendingSubmissions: [] as Submission[],
};
let data: typeof initial = structuredClone(initial);
try {
  const saved = JSON.parse(localStorage.getItem(key) || 'null');
  if (saved?.version === 1 && Array.isArray(saved.games)) data = saved;
} catch {
  console.warn('セーブを読み込めませんでした');
}
let warned = false;
const save = () => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    if (!warned) alert('このブラウザでは記録を保存できません');
    warned = true;
  }
};
const flush = () => sync(data, save);
window.addEventListener('online', flush);
if (data.named && data.pendingSubmissions.length) flush();
setInterval(() => {
  if (data.pendingSubmissions.length) flush();
}, 65000);
let g = 1,
  n = 1,
  page = 0,
  day = '',
  session: Session | undefined,
  paused = false,
  demo = false,
  timer = 0,
  audio: AudioContext,
  used = false;
const game = () => data.games[g],
  records = (i: number) => Object.values(data.games[i].stages);
const total = (i: number) => records(i).reduce((a, v) => a + v.best, 0);
const power = () =>
  Math.floor(
    counts.slice(1).reduce((a, c, i) => a + (total(i + 1) * 100) / c, 0),
  );
const pose = (i: number) =>
  '<div class="pose" style="background-position:' +
  ((i % 4) * 100) / 3 +
  '% ' +
  (Math.floor(i / 4) * 100) / 3 +
  '%"></div>';
let handlers: (() => void)[] = [];
function btn(t: string, f: () => void, cl = '', disabled = false) {
  return (
    '<button class="' +
    cl +
    '" data-id="' +
    (handlers.push(f) - 1) +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    t +
    '</button>'
  );
}
function view(html: string, cl = '') {
  clearTimeout(timer);
  ui.className = cl;
  ui.innerHTML = html;
  if (!cl) {
    ui.style.pointerEvents = '';
    session = undefined;
    demo = false;
  }
  const actions = handlers;
  handlers = [];
  ui.querySelectorAll('button').forEach(
    (b) =>
      (b.onclick = () => {
        audio ??= new AudioContext();
        audio.resume();
        sound(520);
        actions[+b.dataset.id!]();
      }),
  );
}
function sound(f: number, music = false) {
  if (!audio) return;
  let o = audio.createOscillator(),
    v = audio.createGain();
  o.frequency.value = f;
  v.gain.value = music ? data.settings.bgm * 0.06 : data.settings.se * 0.12;
  v.gain.exponentialRampToValueAtTime(
    0.0001,
    audio.currentTime + (music ? 0.42 : 0.18),
  );
  o.connect(v).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + 0.43);
}
let beat = 0;
setInterval(() => {
  if (session && !paused)
    sound([196, 247, 294, 392, 330, 294, 247, 220][beat++ % 8], true);
}, 360);
function title() {
  view(
    '<div class="cover"><div class="logo">どこかでみたあのゲームを<b>Animal<i>★</i>コージ</b><span>で作ってみた</span></div><small>99%がクリアできない！？</small>' +
      btn(
        '▶ タップでスタート',
        () => (data.named ? hub() : nameForm()),
        'primary',
      ) +
      '</div>',
  );
  timer = window.setTimeout(() => {
    demo = true;
    day = '';
    g = [2, 6, 10][rng(Date.now())(3)];
    n = 1;
    play();
  }, 10000);
}
function nameForm() {
  const done = () => {
    data.named = true;
    save();
    if (db) flush();
    hub();
  };
  view(
    pose(11) +
      '<h2>キミの名前は？</h2><input maxlength="12" placeholder="2〜12文字">' +
      btn(
        '決定',
        () => {
          let name = ui.querySelector('input')!.value.trim();
          if (name.length < 2 || /[<>&]|死ね|殺す|くそ|バカ/i.test(name))
            return alert('別の名前を入力してください');
          data.nickname = name;
          done();
        },
        'primary',
      ) +
      btn(data.named ? 'もどる' : 'あとで', done),
  );
}
function hub() {
  day = '';
  view(
    '<div class="row">' +
      btn('★', title) +
      '<b>コージ力 <em>' +
      power() +
      '</em></b><b>◉ ' +
      data.coins +
      '</b></div><h2>ゲームを選ぼう！</h2><small>99%がクリアできない！？</small><div class="grid">' +
      titles
        .map((t, i) =>
          i
            ? btn(
                pose([0, 4, 5, 12, 11, 10, 5, 9, 13, 2, 8][i]) +
                  '<b>' +
                  t +
                  '</b><small>' +
                  records(i).filter((r) => r.best).length +
                  ' / ' +
                  counts[i] +
                  '　★' +
                  records(i).reduce((a, v) => a + v.stars, 0) +
                  '</small>',
                () => {
                  g = i;
                  page = 0;
                  stages();
                },
                'tile',
              )
            : '',
        )
        .join('') +
      '</div><nav>' +
      btn('ランキング', ranking) +
      btn('デイリー', daily, 'primary') +
      btn('スキン', wardrobe) +
      btn('設定', settings) +
      '</nav>',
  );
  ui.querySelectorAll<HTMLElement>('.tile').forEach((b, i) =>
    b.style.setProperty('--color', 'hsl(' + i * 47 + ' 100% 71%)'),
  );
}
function stages() {
  if (day) return hub();
  view(
    '<h2>' +
      titles[g] +
      '</h2><small>' +
      help[g] +
      '</small><div class="grid levels">' +
      Array.from({ length: 25 }, (_, i) => {
        const j = page * 25 + i + 1,
          r = game().stages[j] || blank(),
          locked = j > game().unlocked;
        return btn(
          j +
            '<small>' +
            (locked
              ? '◆'
              : '★'.repeat(r.stars) +
                '☆'.repeat(3 - r.stars) +
                '<br>' +
                (r.skipped ? 'SKIP' : r.best)) +
            '</small>',
          () => {
            n = j;
            play();
          },
          j === game().unlocked ? 'primary' : '',
          locked,
        );
      }).join('') +
      '</div><div class="row">' +
      btn(
        '◀',
        () => {
          page--;
          stages();
        },
        '',
        !page,
      ) +
      (page + 1) +
      ' / ' +
      counts[g] / 25 +
      btn(
        '▶',
        () => {
          page++;
          stages();
        },
        '',
        page + 1 >= counts[g] / 25,
      ) +
      '</div>' +
      btn('ゲーム選択へ', hub),
  );
}
function daily() {
  day = challenge();
  g = [2, 3, 4, 5, 8, 9][rng(+day)(6)];
  n = Math.ceil(counts[g] / 2);
  view(
    pose(6) +
      '<h2>デイリーチャレンジ</h2>' +
      day +
      '・日本時間 0時更新<h2>' +
      titles[g] +
      '</h2>' +
      help[g] +
      btn('挑戦する', play, 'primary') +
      btn('もどる', hub),
  );
}
function ranking() {
  if (db) return onlineRank(0);
  view(
    '<h2>ランキング</h2><small>オフライン・自己ベスト</small>' +
      data.nickname +
      '　― 位<div>総合　' +
      power() +
      '<br>' +
      titles
        .slice(1)
        .map((t, i) => t + '　' + total(i + 1))
        .join('<br>') +
      '<br>デイリー　' +
      (data.daily[challenge()]?.best || 0) +
      '</div>' +
      btn('もどる', hub),
  );
}
function wardrobe() {
  view(
    '<h2>スキン　◉ ' +
      data.coins +
      '</h2>' +
      pose([4, 15, 14, 11, 6][data.skin]) +
      skins
        .map((t, i) => {
          const owned = data.ownedSkins.includes(i),
            price = [0, 3000, 6000, 0, 0][i];
          const ok =
            i < 3
              ? data.coins >= price
              : i === 3
                ? counts.some(
                    (c, k) =>
                      k > 0 &&
                      records(k).filter((r) => r.stars === 3).length === c,
                  )
                : data.games
                    .flatMap((v) => Object.values(v.stages))
                    .filter((r) => r.best).length === 500;
          return btn(
            t +
              (owned
                ? ''
                : price
                  ? '　◉ ' + price
                  : i === 3
                    ? '　1ゲーム全★3'
                    : '　全500面クリア'),
            () => {
              if (!owned) {
                data.coins -= price;
                data.ownedSkins.push(i);
              }
              data.skin = i;
              save();
              wardrobe();
            },
            data.skin === i ? 'primary' : '',
            !owned && !ok,
          );
        })
        .join('') +
      btn('もどる', hub),
  );
}
function settings() {
  view(
    '<h2>設定</h2>' +
      (['bgm', 'se'] as const)
        .map(
          (k) =>
            k.toUpperCase() +
            '<input id="' +
            k +
            '" type="range" step=".05" min="0" max="1" value="' +
            data.settings[k] +
            '">',
        )
        .join('') +
      btn('振動 ' + (data.settings.vibration ? 'ON' : 'OFF'), () => {
        data.settings.vibration = !data.settings.vibration;
        save();
        settings();
      }) +
      btn('名前変更', nameForm) +
      btn('端末の記録を削除', () => {
        if (
          confirm('記録を削除しますか？') &&
          confirm('元に戻せません。本当に削除しますか？')
        ) {
          localStorage.removeItem(key);
          location.reload();
        }
      }) +
      btn('もどる', hub),
  );
  ui.querySelectorAll('input').forEach(
    (e) =>
      (e.oninput = () => {
        data.settings[e.id as 'bgm' | 'se'] = +e.value;
        save();
      }),
  );
}
function hud() {
  const s = session!;
  paused = false;
  view(
    '<div class="row">' +
      btn('Ⅱ', pause) +
      '<b>' +
      titles[g] +
      '<small id="status"></small></b>' +
      btn('↻', play) +
      (s.hint
        ? btn(
            '？',
            () => {
              used = true;
              s.hint?.();
            },
            'primary',
          )
        : '') +
      '</div><p>' +
      (demo
        ? '広告デモ ・ タップで戻る'
        : g === 1 && n % 3 === 0
          ? '敵にマグマを落としてから水で冷やそう'
          : help[g]) +
      '</p>',
    'play',
  );
  ui.style.pointerEvents = demo ? 'auto' : '';
}
function pause() {
  if (!session || demo) return;
  paused = true;
  session.pointer = undefined;
  view(
    '<h2>一時停止</h2>' +
      btn('つづける', hud, 'primary') +
      btn('やりなおす', play) +
      btn('ステージ選択へ', stages),
    'pause',
  );
}
function play() {
  used = false;
  skin(data.skin);
  const s: Session = {
    stage: n,
    seed: day ? +day : g * 100000 + n,
    time: 0,
    par: 25,
    status: '',
    hits: 0,
    replay: [],
    sound,
    frame: () => {},
    end: (win, skill = 200) => {
      if (s === session) result(s, win, skill);
    },
  };
  session = s;
  if (g === 5) sort(s);
  else other(g, s);
  hud();
}
function result(s: Session, win: boolean, skill: number) {
  if (demo) {
    view(pose(7) + '<h2>キミならどうする？</h2>' + btn('タイトルへ', title));
    timer = window.setTimeout(title, 3500);
    return;
  }
  const r = day
    ? (data.daily[day] ??= blank())
    : (game().stages[n] ??= blank());
  const t =
    g === 4 || g === 9
      ? Math.max(0, 300 - s.hits * 100)
      : timeBonus(s.time, s.par);
  const points = win ? score(t, skill, used) : 0,
    bonus = day ? 0 : Math.max(0, Math.floor((points - r.best) / 10));
  function unlock() {
    if (!day)
      game().unlocked = Math.max(game().unlocked, Math.min(n + 1, counts[g]));
    save();
  }
  function next() {
    if (day || n === counts[g]) return hub();
    n++;
    page = Math.floor((n - 1) / 25);
    play();
  }
  if (win) {
    if (points > r.best || (points === r.best && s.time * 1000 < r.timeMs))
      Object.assign(r, {
        best: points,
        timeMs: Math.round(s.time * 1000),
        stars: stars(points),
        skipped: false,
      });
    if (db) {
      data.pendingSubmissions.push({
        g,
        n,
        day,
        time: s.time,
        used,
        hits: s.hits,
        skill: Math.max(0, Math.min(200, skill)),
        moves: s.replay,
      });
      flush();
    }
    data.coins += bonus;
    unlock();
    [523, 659, 784].forEach((f, i) => setTimeout(() => sound(f), 100 * i));
  } else {
    r.fails++;
    save();
    sound(100);
    if (data.settings.vibration) navigator.vibrate?.(60);
  }
  view(
    pose(win ? 6 : 7) +
      '<h2>' +
      (win ? 'ステージクリア！' : 'コージ、まさかの敗北……') +
      '</h2>' +
      (win
        ? '<h1>' +
          '★'.repeat(stars(points)) +
          '☆'.repeat(3 - stars(points)) +
          '<br>' +
          points +
          ' pt</h1><small>基本 500　タイム ' +
          t +
          '　スキル ' +
          Math.max(0, Math.min(200, Math.floor(skill))) +
          (used ? '　上限700' : '') +
          '</small>ベスト ' +
          r.best +
          '　◉ +' +
          bonus +
          btn(
            day
              ? 'ゲーム選択へ'
              : n === counts[g]
                ? '全ステージ終了'
                : '次のステージへ',
            next,
            'primary',
          )
        : !day && r.fails >= 3
          ? btn('スキップ', () => {
              if (!r.best) r.skipped = true;
              unlock();
              next();
            })
          : '') +
      btn('やりなおす', play) +
      btn(day ? 'ゲーム選択へ' : 'ステージ選択へ', stages),
  );
  ui.classList.add(win ? 'victory' : 'defeat');
  if (win && (data.skin === 1 || data.skin === 2)) {
    const e = ui.querySelector<HTMLElement>('.pose')!;
    e.style.backgroundImage = 'url(/assets/outfits.png)';
    e.style.backgroundPosition =
      data.skin === 1 ? '33.33% 100%' : '33.33% 66.67%';
  }
}
let clock = 0;
function render(dt: number) {
  const s = session;
  if (!s || paused) return;
  s.time += dt;
  const bg = ctx.createLinearGradient(0, 0, 0, 640);
  bg.addColorStop(0, '#2589ff');
  bg.addColorStop(0.62, '#bffaff');
  bg.addColorStop(1, '#728aff');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 360, 640);
  if ([2, 4, 5, 8, 9, 10].includes(g)) clouds(s.time);
  s.frame(dt);
  if (session !== s) return;
  if (demo && s.time >= 1 && s.time - dt < 1) {
    if (g === 2) s.down?.({ x: 151, y: 510 });
    else if (g === 10) {
      s.down?.({ x: 40, y: 400 });
      s.move?.({ x: 70, y: 400 });
      s.up?.({ x: 40, y: 400 }, { x: 70, y: 400 });
    } else s.up?.({ x: 160, y: 300 }, { x: 260, y: 300 });
  }
  if (demo && s.time > 5) return result(s, false, 0);
  const el = document.getElementById('status');
  if (el) el.textContent = (day ? 'DAILY' : 'STAGE ' + n) + '　' + s.status;
}
new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'game',
  width: 1080,
  height: 1920,
  banner: false,
  scene: {
    preload(this: Phaser.Scene) {
      this.load.image('outfits', '/assets/outfits.png');
      this.load.image('poses', '/assets/poses.png');
      this.load.image('run', '/assets/run.png');
      this.load.on(
        'progress',
        (v: number) => (document.querySelector('progress')!.value = v),
      );
    },
    create(this: Phaser.Scene) {
      const tex = this.textures.createCanvas('screen', 1080, 1920)!;
      this.add.image(0, 0, 'screen').setOrigin(0);
      init(
        tex.context,
        this.textures.get('poses').getSourceImage() as HTMLImageElement,
        this.textures.get('run').getSourceImage() as HTMLImageElement,
        this.textures.get('outfits').getSourceImage() as HTMLImageElement,
      );
      ctx.scale(3, 3);
      title();
      const c = this.game.canvas;
      function pos(e: PointerEvent): Point {
        let b = c.getBoundingClientRect();
        return {
          x: ((e.clientX - b.left) * 360) / b.width,
          y: ((e.clientY - b.top) * 640) / b.height,
        };
      }
      c.onpointerdown = (e) => {
        const s = session;
        if (!s || paused) return;
        c.setPointerCapture(e.pointerId);
        s.start = s.pointer = pos(e);
        s.down?.(s.start);
      };
      c.onpointermove = (e) => {
        const s = session;
        if (s?.pointer) {
          s.pointer = pos(e);
          s.move?.(s.pointer);
        }
      };
      c.onpointerup = (e) => {
        const s = session;
        if (s?.pointer && s.start) {
          s.pointer = undefined;
          s.up?.(s.start, pos(e));
        }
      };
      c.onpointercancel = pause;
      ui.addEventListener('pointerdown', () => {
        if (demo) {
          ui.style.pointerEvents = '';
          title();
        }
      });
      window.onkeydown = (e) => {
        if (!paused) session?.key?.(e.key);
      };
      document.onvisibilitychange = () => {
        if (document.hidden) pause();
      };
    },
    update(_: number, ms: number) {
      clock += Math.min(ms, 80);
      if (clock >= 15) {
        render(clock / 1000);
        clock = 0;
      }
    },
  },
});
async function onlineRank(id: number) {
  view(
    '<h2>ランキング</h2><select>' +
      ['総合', ...titles.slice(1), 'デイリー']
        .map(
          (t, i) =>
            '<option value="' +
            i +
            '" ' +
            (id === i ? 'selected' : '') +
            '>' +
            t +
            '</option>',
        )
        .join('') +
      '</select><div id="scores">通信中…</div>' +
      btn('もどる', hub),
  );
  const el = ui.querySelector<HTMLElement>('#scores')!;
  ui.querySelector('select')!.onchange = (e) =>
    onlineRank(+(e.target as HTMLSelectElement).value);
  await flush();
  const rows = await leaderboard(id).catch(() => undefined);
  el.textContent = rows
    ? rows.length
      ? ''
      : 'まだ記録がありません'
    : 'オフライン　― 位　' +
      (id === 11
        ? data.daily[challenge()]?.best || 0
        : id
          ? total(id)
          : power());
  for (const r of rows || []) {
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = pose([4, 15, 14, 11, 6][+r.skin] || 4);
    row.append(
      document.createTextNode(r.pos + ' 位　' + r.nickname + '　' + r.points),
    );
    if (r.mine) row.style.color = 'gold';
    el.append(row);
  }
}
