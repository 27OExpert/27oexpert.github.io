// Positions and velocities use the same world units at every screen size.
function createBattle(width, height, effect = () => {}, random = Math.random) {
  const tau = Math.PI * 2;
  const range = (a, b) => a + (b - a) * random();
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const distance = (u, v) => Math.hypot(u.x - v.x, u.y - v.y);
  const types = {
    falcon:  { team: 0, sprite: 0, size: 96,  hp: 425, speed: 113, reach: 453, power: 15, delay: 1.25, flight: 660 },
    xwing:   { team: 0, sprite: 1, size: 67,  hp: 182, speed: 153, reach: 355, power: 10, delay: 1.09, flight: 870 },
    yoda:   { team: 0, sprite: 6, size: 80,  hp: 345, speed: 183, reach: 21, power: 26, delay: 1.21, melee: true },
    vader:   { team: 1, sprite: 2, size: 79,  hp: 249, speed: 165, reach: 23, power: 30, delay: 1.36, melee: true },
    station: { team: 1, sprite: 3, size: 178, hp: 720, speed: 45, reach: 0 },
    tie:     { team: 1, sprite: 4, size: 63,  hp: 134, speed: 147, reach: 360, power: 10, delay: 1.03, flight: 930 },
    destroyer: { team: 1, sprite: 5, size: 132, hp: 244, speed: 70, reach: 519, power: 19, delay: 1.83, flight: 527 }
  };
  const units = [];
  const shots = [];
  function spawn(kind, x, y) {
    const type = types[kind];
    if (height > width) [x, y] = [1 - y, 1 - x];
    const heading = range(0, tau);
    const u = {
      ...type, kind, id: units.length, max: type.hp, radius: type.size * .46,
      x: (x + range(-.027, .027)) * width, y: (y + range(-.025, .025)) * height,
      vx: Math.cos(heading) * type.speed * .62, vy: Math.sin(heading) * type.speed * .62,
      heading, turn: 0, rethink: 0, aim: null, cool: range(.3, 1.2),
      bank: 0, swing: -1, hurt: -1, bearing: 0, side: random() < .5 ? -1 : 1
    };
    units.push(u);
    bound(u);
    return u;
  }
  function bound(u) {
    const margin = u.radius + (u.melee ? 23 : 9);
    u.x = clamp(u.x, margin, width - margin);
    u.y = clamp(u.y, margin + 9, height - margin - 6);
  }
  spawn('falcon', .135, .23);
  spawn('xwing', .15, .66);
  spawn('xwing', .32, .38);
  spawn('xwing', .41, .13);
  spawn('xwing', .42, .60);
  spawn('yoda', .31, .835);
  const station = spawn('station', .82, .25);
  spawn('tie', .57, .29);
  spawn('tie', .59, .63);
  spawn('tie', .865, .76);
  spawn('destroyer', .692, .84);
  spawn('vader', .69, .49);

  const round = {
    units, shots, station, time: 0, phase: 'fight', elapsed: 0, charge: 0,
    duration: 28, targets: [], targetIndex: 0, winner: null, step, resize
  };
  function resize(w, h) {
    for (const p of [...units, ...shots]) {
      p.x *= w / width;
      p.y *= h / height;
    }
    width = w;
    height = h;
    units.forEach(bound);
  }
  // Change course independently. Some Republic pilots make a run at the station.
  function choose(u) {
    u.rethink = range(1.4, 3.7);
    u.heading = range(0, tau);
    u.turn = range(-1.55, 1.55);
    if (random() < .37) u.side *= -1;
    if (u === station) return;
    if (!u.team && random() < (u.melee ? .17 : .40)) {
      u.aim = station;
      return;
    }
    u.aim = null;
    let best = Infinity;
    for (const v of units) {
      if (v.team === u.team || !v.hp) continue;
      const score = (distance(u, v) - v.radius) * range(.62, 1.6);
      if (score < best) { best = score; u.aim = v; }
    }
  }
  function steer(u, dt) {
    u.rethink -= dt;
    if (u.rethink <= 0 || (u.aim && !u.aim.hp)) choose(u);
    u.heading += dt * u.turn;
    let vx = Math.cos(u.heading), vy = Math.sin(u.heading);
    const v = u.aim;
    if (v) {
      const d = distance(u, v) || 1;
      const gap = d - u.radius - v.radius;
      const dx = (v.x - u.x) / d, dy = (v.y - u.y) / d;
      const follow = u.melee ? (gap > 12 ? 1.7 : .48) : clamp((gap - u.reach * .55) / 138, -.87, 1.42);
      const strafe = u.side * (u.melee ? .13 : .68);
      const drift = u.melee ? .31 : .73;
      vx = vx * drift + dx * follow - dy * strafe;
      vy = vy * drift + dy * follow + dx * strafe;
    }
    // Steer back into open space before reaching an edge.
    const pad = u.radius + 85;
    vx += (Math.max(0, pad-u.x) - Math.max(0, u.x+pad-width)) / 51;
    vy += (Math.max(0, pad-u.y) - Math.max(0, u.y+pad-height)) / 51;
    const s = u.speed / Math.max(1, Math.hypot(vx, vy));
    const blend = 1 - Math.exp(-dt * (u.melee ? 6 : 3.3));
    u.vx += (vx * s - u.vx) * blend;
    u.vy += (vy * s - u.vy) * blend;
    u.x += u.vx * dt;
    u.y += u.vy * dt;
    u.bank += ((u.vx / u.speed) * .48 - u.bank) * blend;
  }
  function separate() {
    for (const u of units) {
      if (!u.hp) continue;
      for (const v of units) {
        if (!v.hp || v.id >= u.id) continue;
        const d = distance(u, v) || .1;
        const gap = u.team !== v.team && (u.melee || v.melee) ? 7 : 24;
        const push = u.radius + v.radius + gap - d;
        if (push <= 0) continue;
        const share = v.size ** 2 / (u.size ** 2 + v.size ** 2);
        const x = (u.x - v.x) / d * push, y = (u.y - v.y) / d * push;
        u.x += x * share;
        u.y += y * share;
        v.x -= x * (1-share);
        v.y -= y * (1-share);
      }
    }
    for (const u of units) if (u.hp) bound(u);
  }
  function attack(u) {
    let target, best = Infinity;
    for (const v of units) {
      if (!v.hp || u.team === v.team) continue;
      const gap = distance(u, v) - u.radius - v.radius;
      if (gap > u.reach) continue;
      const score = v === u.aim ? -1 : gap;
      if (score < best) { best = score; target = v; }
    }
    if (!target) return;
    const a = Math.atan2(target.y-u.y, target.x-u.x);
    u.cool = u.delay * range(.83, 1.2);
    const windup = u.kind === 'yoda' ? .16 : .135;
    if (u.melee) { u.swing = round.time; u.bearing = a; }
    const x = u.x + Math.cos(a) * u.radius * .83;
    const y = u.y + Math.sin(a) * u.radius * .83;
    const travel = u.melee ? windup : Math.max(u.kind === 'destroyer' ? .48 : .14, (distance(u, target)-u.radius-target.radius*.8) / u.flight);
    shots.push({ from: u, target, x, y, a, age: 0, travel, damage: u.power * range(.74,1.26) });
    if (!u.melee) effect('fire', u, x, y);
  }
  function kill(u) {
    u.hp = 0;
    effect('burst', u, u.x, u.y);
  }
  function phase(value) {
    round.phase = value;
    round.elapsed = 0;
    shots.length = 0;
  }
  function hit(s) {
    const {target: v, from: u} = s;
    if (!v.hp) return;
    if (u.melee && (!u.hp || distance(u,v) > u.radius + v.radius + u.reach + 9)) return;
    v.hp = Math.max(0, v.hp - s.damage);
    v.hurt = round.time;
    const a = Math.atan2(v.y-s.y, v.x-s.x);
    effect('hit',u,v.x-Math.cos(a)*v.radius*.84,v.y-Math.sin(a)*v.radius*.84);
    if (!v.hp) {
      kill(v);
      if (v === station) {
        round.winner = 0;
        phase('collapse');
      }
    }
  }
  function step(dt) {
    if (round.phase === 'over') return;
    round.elapsed += dt;
    if (round.phase === 'collapse' || round.phase === 'aftermath') {
      if (round.elapsed >= 1.52) phase('over');
      return;
    }
    // The fleet keeps drifting in slow motion as the beam tracks one target.
    if (round.phase === 'lock' || round.phase === 'beam') {
      for (const u of units) if (u.hp) steer(u,dt*.36);
      separate();
    }
    if (round.phase === 'lock') {
      if (round.elapsed >= (round.targetIndex === 0 ? 1.03 : .52)) phase('beam');
      return;
    }
    if (round.phase === 'beam') {
      const target = round.targets[round.targetIndex];
      if (target.hp && round.elapsed >= .29) kill(target);
      if (round.elapsed >= .71) {
        round.targetIndex++;
        phase(round.targetIndex < round.targets.length ? 'lock' : 'aftermath');
      }
      return;
    }
    round.time += dt;
    for (const u of units) if (u.hp) steer(u,dt);
    separate();
    for (let i = shots.length-1; i >= 0; i--) {
      const s = shots[i];
      s.age += dt;
      if (s.age < s.travel) continue;
      shots.splice(i,1);
      hit(s);
      if (round.phase !== 'fight') return;
    }
    for (const u of units) {
      if (u === station || !u.hp) continue;
      u.cool -= dt;
      if (u.cool <= 0) attack(u);
    }
    round.charge = Math.min(1, round.time / round.duration);
    if (round.charge >= 1) {
      round.targets = units.filter(u => !u.team && u.hp);
      round.winner = 1;
      // Visit targets in angular order around the station's dish.
      const angle = u => Math.atan2(u.y-station.y, u.x-station.x);
      round.targets.sort((a,b) => angle(a) - angle(b));
      phase(round.targets.length ? 'lock' : 'aftermath');
    }
  }
  return round;
}
