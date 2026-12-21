// F0lkz original battle.training controller (Armor, Season 3 public ladder).
// Squad idea: three MBTs hold the heavy centre point together at longer
// fighting range, halting before each shot to avoid move dispersion;
// focus fire and objective rotation do the rest.
// Written from scratch for the PromotedBy bot bounty; not a starter copy.
"use strict";

const FP = 65536;
const TAU = Math.PI * 2;

let S = null; // per-match state built in hello()

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function angDiff(a, b) {
  let d = (a - b) % 4096;
  if (d > 2048) d -= 4096;
  if (d < -2048) d += 4096;
  return d;
}
function angTo(x1, y1, x2, y2) {
  return Math.round(Math.atan2(y2 - y1, x2 - x1) / TAU * 4096);
}
function dist(x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

// Dijkstra distance field (in tiles) from a goal tile over passable ground.
// Cost of entering a tile is 1 / terrain-speed-factor, so roads are cheap,
// forest and fords are dear, and impassable classes are never entered.
function distanceField(map, terrainSpeed, gx, gy) {
  const W = map.width, H = map.height, N = W * H;
  const field = new Float64Array(N).fill(Infinity);
  const passable = (i) => (terrainSpeed[map.terrain[i]] || 0) > 0;
  // Nudge the goal to the nearest passable tile if it sits on rock/ruin/water.
  let goal = gy * W + gx;
  if (!passable(goal)) {
    let best = Infinity;
    for (let r = 1; r <= 6 && best === Infinity; r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = gx + dx, y = gy + dy;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const i = y * W + x;
        if (passable(i)) { const d = dx * dx + dy * dy; if (d < best) { best = d; goal = i; } }
      }
    }
  }
  field[goal] = 0;
  // Binary heap of [cost, index] pairs kept in two parallel arrays.
  const heapC = [0], heapI = [goal];
  const push = (c, i) => {
    heapC.push(c); heapI.push(i);
    let k = heapC.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (heapC[p] <= heapC[k]) break;
      [heapC[p], heapC[k]] = [heapC[k], heapC[p]];
      [heapI[p], heapI[k]] = [heapI[k], heapI[p]];
      k = p;
    }
  };
  const pop = () => {
    const topC = heapC[0], topI = heapI[0];
    const lastC = heapC.pop(), lastI = heapI.pop();
    if (heapC.length) {
      heapC[0] = lastC; heapI[0] = lastI;
      let k = 0;
      for (;;) {
        let m = k;
        const l = 2 * k + 1, r = l + 1;
        if (l < heapC.length && heapC[l] < heapC[m]) m = l;
        if (r < heapC.length && heapC[r] < heapC[m]) m = r;
        if (m === k) break;
        [heapC[m], heapC[k]] = [heapC[k], heapC[m]];
        [heapI[m], heapI[k]] = [heapI[k], heapI[m]];
        k = m;
      }
    }
    return [topC, topI];
  };
  let guard = 0;
  while (heapC.length && guard++ < N * 8) {
    const [c, i] = pop();
    if (c > field[i]) continue;
    const x = i % W, y = (i / W) | 0;
    const relax = (j) => {
      if (!passable(j)) return;
      const step = FP / terrainSpeed[map.terrain[j]];
      const nc = c + step;
      if (nc < field[j] - 1e-6) { field[j] = nc; push(nc, j); }
    };
    if (x > 0) relax(i - 1);
    if (x < W - 1) relax(i + 1);
    if (y > 0) relax(i - W);
    if (y < H - 1) relax(i + W);
  }
  return field;
}

globalThis.controller = {
  draft() {
    return ["mbt", "mbt", "mbt"];
  },

  hello(h) {
    const terrainSpeed = h.rules.terrainSpeed;
    const objectives = h.objectives.map((o) => ({
      x: o.x / FP, y: o.y / FP, radius: o.radius / FP, weight: o.weight,
    }));
    const fields = objectives.map((o) =>
      distanceField(h.map, terrainSpeed, Math.round(o.x), Math.round(o.y)));
    const spawn = h.map.spawns[h.side];
    const enemySpawn = h.map.spawns[1 - h.side];
    S = {
      side: h.side,
      rules: h.rules,
      map: h.map,
      objectives,
      fields,
      spawn: { x: spawn[0], y: spawn[1] },
      enemySpawn: { x: enemySpawn[0], y: enemySpawn[1] },
      memory: new Map(), // enemy id -> last known state + velocity estimate
      unstuck: new Map(), // unit id -> tick until which to reverse out
      roles: new Map(), // unit id -> objective index it is responsible for
    };
    // Assign objectives: heaviest point to the MBT (missile shadows it),
    // nearest flank to the scout, the remaining point to the drone.
    const order = objectives.map((_, i) => i)
      .sort((a, b) => objectives[b].weight - objectives[a].weight);
    const heavy = order[0];
    const rest = order.slice(1);
    const bySpawnDist = rest.slice().sort((a, b) =>
      dist(S.spawn.x, S.spawn.y, objectives[a].x, objectives[a].y) -
      dist(S.spawn.x, S.spawn.y, objectives[b].x, objectives[b].y));
    let scoutCount = 0;
    for (const u of h.units) {
      if (u.kind === "mbt" || u.kind === "missile") S.roles.set(u.id, heavy);
      else if (u.kind === "scout") S.roles.set(u.id, bySpawnDist[scoutCount++] ?? heavy);
      else if (u.kind === "drone") S.roles.set(u.id, heavy);
      else S.roles.set(u.id, heavy);
    }
  },

  tick(o) {
    if (!S || !o.canMove) return { units: [] };
    const R = S.rules;
    const mine = o.units.filter((u) => u.alive);
    const pos = (u) => ({ x: u.x / FP, y: u.y / FP });

    // --- contact memory with velocity estimates -------------------------
    const seenNow = new Set();
    for (const c of o.contacts) {
      seenNow.add(c.id);
      const cx = c.x / FP, cy = c.y / FP;
      const prev = S.memory.get(c.id);
      let vx = 0, vy = 0;
      if (prev && o.tick > prev.tick && o.tick - prev.tick <= 20) {
        vx = (cx - prev.x) / (o.tick - prev.tick);
        vy = (cy - prev.y) / (o.tick - prev.tick);
        // Smooth against jitter from rounded hp/position reports.
        vx = vx * 0.6 + prev.vx * 0.4;
        vy = vy * 0.6 + prev.vy * 0.4;
      }
      S.memory.set(c.id, {
        id: c.id, kind: c.kind, x: cx, y: cy, vx, vy,
        hpFrac: c.hpFrac / FP, tick: o.tick, seen: true,
      });
    }
    for (const [id, m] of S.memory) {
      if (!seenNow.has(id)) {
        m.seen = false;
        if (o.tick - m.tick > 400) S.memory.delete(id); // forget after 20 s
      }
    }
    const contacts = [...S.memory.values()].filter((m) => m.seen);
    const remembered = [...S.memory.values()].filter((m) => !m.seen && o.tick - m.tick <= 200);

    // Focus-fire target: prefer fragile high-value kinds, then lowest hp.
    const kindValue = { artillery: 0, missile: 0.1, drone: 0.25, scout: 0.3, engineer: 0.35, apc: 0.45, mbt: 0.6 };
    const pickTarget = (from, maxRange) => {
      let best = null, bestScore = Infinity;
      for (const c of contacts) {
        const d = dist(from.x, from.y, c.x, c.y);
        if (d > maxRange) continue;
        const score = (kindValue[c.kind] ?? 0.5) + c.hpFrac * 0.8 + d / 200;
        if (score < bestScore) { bestScore = score; best = c; }
      }
      return best;
    };

    // Steering helper: drive toward a point, optionally via a distance field.
    const drive = (u, tx, ty, fieldIdx, speedFrac) => {
      const p = pos(u);
      let gx = tx, gy = ty;
      if (fieldIdx !== null && fieldIdx !== undefined && u.kind !== "drone") {
        // Gradient descent: sample a ring around the unit, head for the
        // sample with the lowest remaining field cost (plus a small pull
        // toward the exact goal so we settle inside the radius).
        const field = S.fields[fieldIdx];
        const W = S.map.width;
        let bestScore = Infinity;
        const here = field[clamp(Math.round(p.y), 0, S.map.height - 1) * W +
                           clamp(Math.round(p.x), 0, W - 1)];
        for (let k = 0; k < 16; k++) {
          const a = k / 16 * TAU;
          const sx = p.x + Math.cos(a) * 4, sy = p.y + Math.sin(a) * 4;
          const ix = clamp(Math.round(sx), 0, W - 1);
          const iy = clamp(Math.round(sy), 0, S.map.height - 1);
          const fv = field[iy * W + ix];
          if (!isFinite(fv)) continue;
          // Reject headings whose straight line crosses impassable ground.
          let clear = true;
          for (let t = 1; t < 4; t++) {
            const mx = clamp(Math.round(p.x + (sx - p.x) * t / 4), 0, W - 1);
            const my = clamp(Math.round(p.y + (sy - p.y) * t / 4), 0, S.map.height - 1);
            if (!isFinite(field[my * W + mx])) { clear = false; break; }
          }
          if (!clear) continue;
          const score = fv + dist(sx, sy, tx, ty) * 0.15;
          if (score < bestScore) { bestScore = score; gx = sx; gy = sy; }
        }
        if (isFinite(here) && here < 3) { gx = tx; gy = ty; } // close: go direct
      }
      const want = angTo(p.x, p.y, gx, gy);
      const diff = angDiff(want, u.heading);
      const steer = clamp(Math.round(diff * 160), -FP, FP);
      const align = 1 - Math.min(1, Math.abs(diff) / 1400);
      const throttle = Math.round(FP * speedFrac * (0.25 + 0.75 * align));
      return { throttle, steer };
    };

    const orders = [];
    for (const u of mine) {
      const p = pos(u);
      const gun = R.units[u.kind].gun;
      const maxRange = gun ? gun.maxRange / FP : 0;
      const objIdx = S.roles.get(u.id) ?? 0;
      const obj = S.objectives[objIdx];
      const order = { id: u.id, throttle: 0, steer: 0 };

      // Artillery dodge: if a shell lands near us soon, sidestep hard.
      let dodge = null;
      for (const inc of o.incoming) {
        const ix = inc.x / FP, iy = inc.y / FP;
        if (inc.ticks <= 30 && dist(p.x, p.y, ix, iy) < 5) {
          dodge = { x: p.x + (p.x - ix), y: p.y + (p.y - iy) };
          break;
        }
      }

      // Unstuck: if the engine says we are blocked, reverse and swing.
      if (u.blocked && u.kind !== "drone" && !S.unstuck.has(u.id)) {
        S.unstuck.set(u.id, o.tick + 18);
      }
      const unstuckUntil = S.unstuck.get(u.id);
      if (unstuckUntil !== undefined && o.tick < unstuckUntil) {
        order.throttle = -FP;
        order.steer = FP;
        orders.push(order);
        continue;
      }
      if (unstuckUntil !== undefined) S.unstuck.delete(u.id);

      if (u.kind === "drone") {
        // Spot from above our heavy point, biased toward the enemy; cap its
        // assigned point when nothing hostile is near it.
        const nearThreat = contacts.some((c) => dist(p.x, p.y, c.x, c.y) < 20 && c.kind !== "drone");
        let tx = obj.x, ty = obj.y;
        const objState = o.objectives[objIdx];
        if (objState && objState.owner === S.side && contacts.length) {
          // Already ours: push vision toward the enemy spawn side.
          tx = obj.x + (S.enemySpawn.x - obj.x) * 0.25;
          ty = obj.y + (S.enemySpawn.y - obj.y) * 0.25;
        }
        if (nearThreat) {
          // Flee directly away from the closest threat.
          let threat = null, td = Infinity;
          for (const c of contacts) {
            const d = dist(p.x, p.y, c.x, c.y);
            if (d < td) { td = d; threat = c; }
          }
          tx = p.x + (p.x - threat.x) * 1.5;
          ty = p.y + (p.y - threat.y) * 1.5;
        }
        if (dist(p.x, p.y, tx, ty) > 1.5) Object.assign(order, drive(u, tx, ty, null, 1));
        orders.push(order);
        continue;
      }

      if (u.kind === "missile") {
        const target = pickTarget(p, 44) ||
          (remembered.length ? remembered[0] : null);
        if (u.ammo === 0) {
          // Go home and resupply.
          if (dist(p.x, p.y, S.spawn.x, S.spawn.y) > 2) {
            Object.assign(order, drive(u, S.spawn.x, S.spawn.y, null, 1));
          }
        } else if (target) {
          const d = dist(p.x, p.y, target.x, target.y);
          // Hold a 26-34 tile standoff ring around the target.
          if (d < 24) {
            const away = { x: p.x + (p.x - target.x), y: p.y + (p.y - target.y) };
            Object.assign(order, drive(u, away.x, away.y, null, 1));
          } else if (d > 36) {
            Object.assign(order, drive(u, target.x, target.y, objIdx, 0.9));
          }
          if (target.seen && d >= 7 && d <= 40) {
            order.target = target.id;
            if (u.reload === 0 && u.lockTarget === target.id && u.lockTicks >= (gun.lockTicks || 40)) order.fire = true;
          }
        } else {
          // No contact: shadow the heavy point from our spawn side.
          const tx = obj.x + (S.spawn.x - obj.x) * 0.22;
          const ty = obj.y + (S.spawn.y - obj.y) * 0.22;
          if (dist(p.x, p.y, tx, ty) > 2) Object.assign(order, drive(u, tx, ty, objIdx, 0.9));
        }
        if (dodge) Object.assign(order, drive(u, dodge.x, dodge.y, null, 1));
        orders.push(order);
        continue;
      }

      // MBT and scout: direct-fire units that also hold ground.
      if (u.kind === "mbt" && u.ammo === 0) {
        // Empty main gun: return to spawn and resupply.
        if (dist(p.x, p.y, S.spawn.x, S.spawn.y) > 2) {
          Object.assign(order, drive(u, S.spawn.x, S.spawn.y, null, 1));
        }
        orders.push(order);
        continue;
      }
      const target = pickTarget(p, maxRange + 14);
      const objState = o.objectives[objIdx];
      const insideObj = dist(p.x, p.y, obj.x, obj.y) <= obj.radius * 0.8;

      if (target) {
        const d = dist(p.x, p.y, target.x, target.y);
        const shellSpeed = gun.shellSpeed / FP;
        const lead = d / Math.max(0.5, shellSpeed);
        const aimX = target.x + target.vx * lead;
        const aimY = target.y + target.vy * lead;
        order.aimAt = [Math.round(aimX * FP), Math.round(aimY * FP)];
        const turretDiff = Math.abs(angDiff(angTo(p.x, p.y, aimX, aimY), u.turret));
        if (u.reload === 0 && u.ammo !== 0 && d <= maxRange * 0.99 && turretDiff <= Math.max(10, (gun.aimTolerance || 100) * 0.9)) {
          order.fire = [Math.round(aimX * FP), Math.round(aimY * FP)];
        }
        // Desired fighting range: MBT brawls at mid range, scout kites.
        const wantRange = u.kind === "mbt" ? 24 : 15;
        const hpFrac = u.hp / u.maxHp;
        if (u.kind === "scout" && hpFrac < 0.35) {
          // Hurt scout falls back toward the heavy point.
          const heavy = S.objectives[S.roles.get(mine.find((m) => m.kind === "mbt")?.id) ?? 0];
          Object.assign(order, drive(u, heavy.x, heavy.y, null, 1));
        } else if (d < wantRange - 5) {
          const away = { x: p.x + (p.x - target.x) * 0.8, y: p.y + (p.y - target.y) * 0.8 };
          Object.assign(order, drive(u, away.x, away.y, null, 0.85));
        } else if (d > wantRange + 5 && !(insideObj && objState && objState.owner !== (1 - S.side))) {
          // Close in, unless we are sitting on a point we hold or contest.
          Object.assign(order, drive(u, target.x, target.y, objIdx, 1));
        } else if (!insideObj && u.kind === "mbt" && d > maxRange * 0.9) {
          Object.assign(order, drive(u, obj.x, obj.y, objIdx, 0.8));
        }
        if (u.kind === "mbt" && d <= maxRange && u.reload <= 14) order.throttle = 0;
        // Face the threat with front armor when roughly stationary.
        if (!order.throttle) {
          const want = angTo(p.x, p.y, target.x, target.y);
          order.steer = clamp(Math.round(angDiff(want, u.heading) * 160), -FP, FP);
        }
      } else {
        // No visible enemy: take and hold the assigned point. If it is
        // securely ours and another point is empty/enemy, rotate to it.
        let destIdx = objIdx;
        if (objState && objState.owner === S.side && insideObj) {
          let bestGain = 0;
          o.objectives.forEach((os, i) => {
            if (i === objIdx || os.owner === S.side) return;
            const gain = S.objectives[i].weight - dist(p.x, p.y, S.objectives[i].x, S.objectives[i].y) / 60;
            if (gain > bestGain) { bestGain = gain; destIdx = i; }
          });
        }
        const dest = S.objectives[destIdx];
        if (dist(p.x, p.y, dest.x, dest.y) > dest.radius * 0.55) {
          Object.assign(order, drive(u, dest.x, dest.y, destIdx, 1));
        } else {
          // Parked on the point: face the enemy spawn.
          const want = angTo(p.x, p.y, S.enemySpawn.x, S.enemySpawn.y);
          order.steer = clamp(Math.round(angDiff(want, u.heading) * 160), -FP, FP);
          order.aimAt = [Math.round(S.enemySpawn.x * FP), Math.round(S.enemySpawn.y * FP)];
        }
      }
      if (dodge) Object.assign(order, drive(u, dodge.x, dodge.y, null, 1));
      orders.push(order);
    }

    return { units: orders };
  },
};
