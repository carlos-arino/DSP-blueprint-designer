// Qué productos llegan a cada sitio del blueprint (sin ritmos todavía): se propagan por cintas, divisores,
// clasificadores, máquinas, almacenes y estaciones hasta que no cambia nada.
//
//   DSPFlow.analyze(buildings) → {
//     items:    Map(índice → Set de objetos) en cintas, almacenes y estaciones
//     supplied: Map(índice de máquina → Set de objetos que le llegan)
//     moves:    Map(índice de clasificador → Set de objetos que mueve)
//     issues:   [{ level: 'error' | 'warn', kind, i, msg, items }]   (msg en el idioma de js/i18n.js)
//     inc:      proliferado (niveles 0 = nada, 1…3 = Mk.I…Mk.III):
//                 belts    Map(cinta → { objeto: nivel }) con el que sale de esa casilla
//                 machines Map(máquina → nivel) el menor de sus entradas (así lo aplica el juego)
//                 coaters  Map(pulverizador → { belt, feed, item, level, own, spray: Set de objetos que rocía })
//   }
//
// Pulverizador: rocía lo que pasa por la cinta de su casilla (a su altura) con el proliferador que lleva la
// cinta que lo cruza un nivel más arriba, a una casilla del centro. No rebaja lo que ya viene rociado igual o mejor.
// Lo que sale de una máquina, de una estación, de un monitor o de un distribuidor va sin proliferar.
//
// Fuentes de productos: cintas con etiqueta (se supone que traen ese producto), puertos de salida de
// estaciones (el producto elegido), salidas de máquinas (su receta), almacenes (lo que les entra, sus filtros y
// el producto del distribuidor logístico que tengan encima, si no lo ofrece), almacenes sobre un divisor (vacían en sus salidas)
// y monitores de tráfico en modo «generar». Un monitor en modo «consumir» retira de la cinta lo filtrado (o todo):
// lo que le llega queda en sinks.
(function (root) {
  const IT = root.DSPItems, R = root.DSPRecipes || {}, P = root.DSPProps, RT = root.DSPRates;
  const L = root.DSPI18n, t = (k, v) => (L ? L.t(k, v) : k);
  const fmt = (v) => (L ? L.num(Math.round(v * 10) / 10) : String(Math.round(v * 10) / 10));
  const isBelt = (b) => b && b.itemId >= 2001 && b.itemId <= 2003;
  const isSorter = (b) => b && b.itemId >= 2011 && b.itemId <= 2014;
  const DEPOT = new Set([2101, 2102, 2106]);
  const recipeOf = (b) => (b && b.recipeId && R[b.recipeId] && R[b.recipeId].in ? R[b.recipeId] : null);
  const name = (id) => (IT ? IT.itemName(id) : '#' + id);
  const names = (s) => [...s].map(name).join(', ');

  function analyze(bs) {
    // laboratorios apilados: una sola máquina (la de abajo), con la receta de la pila y todos sus clasificadores
    const labs = RT ? RT.labStacks(bs) : null;
    if (labs) bs = labs.view;
    const stackN = (i) => (labs && labs.count.get(i)) || 1;
    const items = new Map(), supplied = new Map(), sinks = new Map(), moves = new Map(), issues = [];
    const get = (m, i) => { if (!m.has(i)) m.set(i, new Set()); return m.get(i); };
    let changed = true;
    const addAll = (m, i, src) => { const s = get(m, i); for (const x of src) if (x && !s.has(x)) { s.add(x); changed = true; } };

    // almacenes apilados: un solo contenedor (el de abajo)
    const base = (i) => { let b = bs[i], n = 0; while (b && DEPOT.has(b.itemId) && bs[b.inputObjIdx] && DEPOT.has(bs[b.inputObjIdx].itemId) && n++ < 20) { i = b.inputObjIdx; b = bs[i]; } return i; };
    // columna divisor + almacén (+ distribuidor): lo que entra al divisor cae al almacén y del almacén sale
    // por las salidas del divisor, como un pequeño PLS (divisor → almacén de encima)
    const colDepot = new Map();
    bs.forEach((b, i) => { if (DEPOT.has(b.itemId) && bs[b.inputObjIdx] && bs[b.inputObjIdx].itemId === 2020) colDepot.set(b.inputObjIdx, i); });
    // conexiones de cada edificio con cintas por puerto
    const beltsIn = new Map(), beltsOut = new Map();   // edificio → [[slot, cinta]]
    bs.forEach((b, i) => {
      if (!isBelt(b)) return;
      const o = bs[b.outputObjIdx], f = bs[b.inputObjIdx];
      if (o && !isBelt(o)) get(beltsIn, b.outputObjIdx).add([b.outputToSlot, i]);
      if (f && !isBelt(f)) get(beltsOut, b.inputObjIdx).add([b.inputFromSlot, i]);
    });

    // monitores de tráfico: van encima de una cinta (misma casilla y nivel)
    const beltAtCell = new Map();
    bs.forEach((b, i) => { if (isBelt(b)) beltAtCell.set(`${Math.round(b.x)},${Math.round(b.y)},${Math.round(b.z)}`, i); });
    const consumers = new Map();   // cinta → monitor que consume
    bs.forEach((b, i) => {
      if (b.itemId !== 2030 || !P) return;
      const p = P.read(b);
      if (p.mode === 'none') return;
      const bi = beltAtCell.get(`${Math.round(b.x)},${Math.round(b.y)},${Math.round(b.z)}`);
      if (bi === undefined) { issues.push({ level: 'warn', kind: 'monitor', i, msg: t('flow.monitorNoBelt'), items: [] }); return; }
      if (p.mode === 'generate') {
        if (p.item) addAll(items, bi, [p.item]);
        else issues.push({ level: 'warn', kind: 'monitor', i, msg: t('flow.monitorNoItem'), items: [] });
      } else consumers.set(bi, { i, item: p.item });
    });
    // lo que sigue por la cinta después de pasar por un monitor que consume
    const after = (bi) => {
      const s = get(items, bi), c = consumers.get(bi);
      if (!c) return s;
      addAll(sinks, c.i, c.item ? [...s].filter((x) => x === c.item) : s);
      return c.item ? new Set([...s].filter((x) => x !== c.item)) : new Set();
    };

    // fuentes fijas
    bs.forEach((b, i) => {
      if (isBelt(b) && b.parameters && b.parameters[0] > 0) addAll(items, i, [b.parameters[0]]);
      if (DEPOT.has(b.itemId) && P) { const p = P.read(b); if (p && p.filters) addAll(items, base(i), p.filters.filter(Boolean)); }
      // distribuidor sobre almacén: trae su producto, salvo que lo ofrezca a otros distribuidores (entonces lo saca)
      if (b.itemId === 2107 && b.filterId && bs[b.inputObjIdx] && DEPOT.has(bs[b.inputObjIdx].itemId) && !(P && P.read(b).distributors === 1)) addAll(items, base(b.inputObjIdx), [b.filterId]);
      if (P && P.STATION_SLOTS[b.itemId]) {
        const p = P.read(b);
        for (const [slot, bi] of beltsOut.get(i) || []) {
          const st = p.ports[slot] && p.ports[slot].storage, it = st && p.slots[st - 1] ? p.slots[st - 1].item : 0;
          if (it) addAll(items, bi, [it]);
          else issues.push({ level: 'warn', kind: 'port', i, msg: t('flow.portNoItem', { slot }), items: [] });
        }
      }
    });

    // lo que un clasificador coge de su origen
    const take = (s) => {
      const src = bs[s.inputObjIdx]; if (!src) return new Set();
      let out;
      if (isBelt(src)) out = new Set(get(items, s.inputObjIdx));
      else if (DEPOT.has(src.itemId)) out = new Set(get(items, base(s.inputObjIdx)));
      else { const r = recipeOf(src); out = new Set(r ? r.out.map(([id]) => id) : []); }
      if (s.filterId) out = new Set(out.has(s.filterId) ? [s.filterId] : []);
      // hacia una máquina solo coge lo que pide su receta
      const dst = bs[s.outputObjIdx], r = recipeOf(dst);
      if (r && !isBelt(dst)) { const need = new Set(r.in.map(([id]) => id)); out = new Set([...out].filter((x) => need.has(x))); }
      return out;
    };

    for (let it = 0; changed && it < 500; it++) {
      changed = false;
      bs.forEach((b, i) => {
        if (isBelt(b)) {
          const o = bs[b.outputObjIdx];
          if (isBelt(o)) addAll(items, b.outputObjIdx, after(i));
          else after(i);
        } else if (isSorter(b)) {
          const got = take(b), dst = bs[b.outputObjIdx];
          addAll(moves, i, got);
          if (!dst) return;
          if (isBelt(dst)) addAll(items, b.outputObjIdx, got);
          else if (DEPOT.has(dst.itemId)) addAll(items, base(b.outputObjIdx), got);
          else addAll(supplied, b.outputObjIdx, got);
        } else if (beltsIn.has(i) || beltsOut.has(i)) {
          // edificios con puertos de cinta
          const inSet = new Set(); for (const [, bi] of beltsIn.get(i) || []) for (const x of after(bi)) inSet.add(x);
          if (P && P.STATION_SLOTS[b.itemId]) { addAll(supplied, i, inSet); return; }
          let pass = inSet;
          if (colDepot.has(i)) { const d = colDepot.get(i); addAll(items, d, inSet); pass = new Set(get(items, d)); }
          if (b.itemId === 2314) { const r = recipeOf(b); pass = new Set([...inSet, ...(r && [...inSet].some((x) => r.in.some(([id]) => id === x)) ? r.out.map(([id]) => id) : [])]); }
          const outs = [...(beltsOut.get(i) || [])];
          if (b.itemId === 2020 && b.filterId && P) {
            // divisor con filtro: lo filtrado va a la salida con prioridad; el resto, a las demás
            const pr = P.read(b).priority;
            for (const [slot, bi] of outs) addAll(items, bi, pr[slot] ? [...pass].filter((x) => x === b.filterId) : pass);
          } else for (const [, bi] of outs) addAll(items, bi, pass);
        }
      });
    }

    // ------------------------------------------------------------ proliferado
    const PRO = (RT && RT.PROLIF) || {};
    const coaters = new Map(), coaterOn = new Map();   // pulverizador → datos; cinta del producto → nivel con el que rocía
    bs.forEach((b, i) => {
      if (b.itemId !== 2313) return;
      const a = (b.yaw || 0) * Math.PI / 180, z = Math.round(b.z || 0);
      const belt = beltAtCell.get(`${Math.round(b.x)},${Math.round(b.y)},${z}`);
      const feed = beltAtCell.get(`${Math.round(b.x - Math.sin(a))},${Math.round(b.y - Math.cos(a))},${z + 1}`);
      let item = 0;
      if (feed !== undefined) for (const x of get(items, feed)) if (PRO[x] && (PRO[x] > (PRO[item] || 0))) item = x;
      const level = PRO[item] || 0;
      coaters.set(i, { belt: belt === undefined ? -1 : belt, feed: feed === undefined ? -1 : feed, item, level, own: 0, spray: new Set() });
      if (belt !== undefined && level) coaterOn.set(belt, Math.max(coaterOn.get(belt) || 0, level));
      if (belt === undefined) issues.push({ level: 'warn', kind: 'coater', i, msg: t('flow.coaterNoBelt'), items: [] });
      else if (!level) issues.push({ level: 'warn', kind: 'coater', i, msg: t('flow.coaterNoFeed'), items: [] });
    });
    // nivel con el que llega y sale cada objeto de cada cinta: se empieza por arriba (3) y se baja hasta que cuadra
    const lin = new Map(), dlv = new Map();            // cinta → { objeto: nivel de llegada }; almacén → { objeto: nivel }
    bs.forEach((b, i) => { if (isBelt(b)) { const o = {}; for (const x of get(items, i)) o[x] = 3; lin.set(i, o); } });
    const outLv = (i, x) => Math.max((lin.get(i) || {})[x] || 0, coaterOn.get(i) || 0);
    const predsOf = new Map(), dropsOn = new Map(), intoDepot = new Map(), intoMachine = new Map();
    bs.forEach((b, i) => {
      if (isBelt(b) && isBelt(bs[b.outputObjIdx])) get(predsOf, b.outputObjIdx).add(i);
      if (!isSorter(b)) return;
      const dst = bs[b.outputObjIdx]; if (!dst) return;
      if (isBelt(dst)) get(dropsOn, b.outputObjIdx).add(i);
      else if (DEPOT.has(dst.itemId)) get(intoDepot, base(b.outputObjIdx)).add(i);
      else get(intoMachine, b.outputObjIdx).add(i);
    });
    const depotOfCol = new Map([...colDepot].map(([sp, d]) => [sp, base(d)]));
    const depotLv = (k, x) => { const o = dlv.get(k); return o && o[x] !== undefined ? o[x] : 3; };
    // nivel de lo que mueve un clasificador según de dónde lo coge
    const srcLv = (s, x) => {
      const src = bs[s.inputObjIdx];
      if (!src) return 0;
      if (isBelt(src)) return outLv(s.inputObjIdx, x);
      if (DEPOT.has(src.itemId)) return depotLv(base(s.inputObjIdx), x);
      return 0;   // lo que fabrica una máquina sale sin proliferar
    };
    const depotFixed = new Map();                       // almacén → objetos que le trae un distribuidor (sin proliferar)
    bs.forEach((b) => { if (b.itemId === 2107 && b.filterId && bs[b.inputObjIdx] && DEPOT.has(bs[b.inputObjIdx].itemId)) get(depotFixed, base(b.inputObjIdx)).add(b.filterId); });
    for (let pass = 0, moved = true; moved && pass < 200; pass++) {
      moved = false;
      // almacenes: el peor nivel de lo que les entra
      for (const k of new Set([...intoDepot.keys(), ...depotOfCol.values()])) {
        const o = dlv.get(k) || dlv.set(k, {}).get(k);
        for (const x of get(items, k)) {
          let v = 3, any = false;
          for (const si of intoDepot.get(k) || []) if (get(moves, si).has(x)) { v = Math.min(v, srcLv(bs[si], x)); any = true; }
          for (const [sp, d] of depotOfCol) if (d === k) for (const [, bi] of beltsIn.get(sp) || []) if (get(items, bi).has(x)) { v = Math.min(v, outLv(bi, x)); any = true; }
          if (!any || (depotFixed.get(k) || new Set()).has(x)) v = 0;
          if (o[x] !== v) { o[x] = v; moved = true; }
        }
      }
      for (const [i, o] of lin) {
        const b = bs[i], from = bs[b.inputObjIdx];
        for (const k in o) {
          const x = +k;
          let v = 3, any = false;
          for (const p of predsOf.get(i) || []) if (get(items, p).has(x)) { v = Math.min(v, outLv(p, x)); any = true; }
          for (const si of dropsOn.get(i) || []) if (get(moves, si).has(x)) { v = Math.min(v, srcLv(bs[si], x)); any = true; }
          if (from && !isBelt(from)) {
            if (depotOfCol.has(b.inputObjIdx)) { v = Math.min(v, depotLv(depotOfCol.get(b.inputObjIdx), x)); any = true; }
            else if (P && P.STATION_SLOTS[from.itemId]) { v = 0; any = true; }
            else {
              // divisor, apilador, fraccionador…: lo que entra por sus cintas; lo que fabrica el edificio, sin proliferar
              let got = false;
              for (const [, bi] of beltsIn.get(b.inputObjIdx) || []) if (get(items, bi).has(x)) { v = Math.min(v, outLv(bi, x)); got = true; }
              if (!got) v = 0;
              any = true;
            }
          }
          if (!any) v = 0;   // principio de la cinta (etiqueta, monitor que genera): llega sin proliferar
          if (o[x] !== v) { o[x] = v; moved = true; }
        }
      }
    }
    const incBelts = new Map([...lin].map(([i, o]) => [i, Object.fromEntries(Object.keys(o).map((k) => [k, outLv(i, +k)]))]));
    for (const c of coaters.values()) {
      if (c.belt < 0 || !c.level) continue;
      for (const k in lin.get(c.belt) || {}) if (lin.get(c.belt)[k] < c.level) c.spray.add(+k);
      c.own = c.feed >= 0 ? outLv(c.feed, c.item) : 0;   // el proliferador rociado da más rociados
    }
    const incMachines = new Map();
    bs.forEach((b, i) => {
      const r = recipeOf(b);
      if (!r || isBelt(b) || isSorter(b) || (P && P.STATION_SLOTS[b.itemId]) || b.itemId === 2314) return;
      let lo = 3, hi = 0;
      for (const [x] of r.in) {
        let v = 3, any = false;
        for (const si of intoMachine.get(i) || []) if (get(moves, si).has(x)) { v = Math.min(v, srcLv(bs[si], x)); any = true; }
        if (!any) v = 0;
        lo = Math.min(lo, v); hi = Math.max(hi, v);
      }
      incMachines.set(i, lo);
      if (hi > lo) issues.push({ level: 'warn', kind: 'inc', i, msg: t(lo ? 'flow.incMixed' : 'flow.incPartial', { level: lo }), items: [] });
    });
    if (labs) for (const [k, list] of labs.members) for (const i of list) {
      if (incMachines.has(k)) incMachines.set(i, incMachines.get(k));
      if (i !== k && supplied.has(k)) supplied.set(i, supplied.get(k));   // a toda la pila le llega lo que entra por la base
    }
    const inc = { belts: incBelts, machines: incMachines, coaters };

    // comprobaciones
    bs.forEach((b, i) => {
      const r = recipeOf(b);
      if (r && !isBelt(b) && !isSorter(b) && !(P && P.STATION_SLOTS[b.itemId]) && b.itemId !== 2314) {
        const got = get(supplied, i), miss = r.in.map(([id]) => id).filter((id) => !got.has(id));
        if (miss.length) issues.push({ level: 'error', kind: 'missing', i, msg: t('flow.missing', { items: names(miss) }), items: miss });
        const outSorters = bs.some((s) => isSorter(s) && s.inputObjIdx === i);
        if (!outSorters) issues.push({ level: 'warn', kind: 'noout', i, msg: t('flow.noOut'), items: r.out.map(([id]) => id) });
        // ¿dan abasto los clasificadores? (lo que pide o fabrica la máquina por minuto contra lo que pueden mover)
        const m = RT && RT.machine(b, incMachines.get(i) || 0);
        if (m) {
          const cap = (list, id) => list.filter((s) => get(moves, bs.indexOf(s)).has(id)).reduce((a, s) => a + RT.sorter(s), 0);
          const ins = bs.filter((s) => isSorter(s) && s.outputObjIdx === i), outs = bs.filter((s) => isSorter(s) && s.inputObjIdx === i);
          const slow = (rows, list, key) => rows.forEach(([id, need]) => {
            const c = cap(list, id);
            if (c > 0 && c + 1e-6 < need) issues.push({ level: 'warn', kind: 'sorter', i, items: [id],
              msg: t(key, { item: name(id), cap: fmt(c), need: fmt(need), pct: Math.floor(c / need * 100) }) });
          });
          const n = stackN(i), all = (rows) => rows.map(([id, v]) => [id, v * n]);
          slow(all(m.in), ins, 'flow.sorterIn');
          if (outSorters) slow(all(m.out), outs, 'flow.sorterOut');
        }
      }
      if (P && P.STATION_SLOTS[b.itemId]) {
        const p = P.read(b), have = new Set(p.slots.map((s) => s.item).filter(Boolean));
        const bad = [...get(supplied, i)].filter((x) => !have.has(x));
        if (bad.length) issues.push({ level: 'error', kind: 'station', i, msg: t('flow.station', { items: names(bad) }), items: bad });
      }
    });
    // mezclas: una entrada por línea de cinta (la primera cinta de la línea donde aparece la mezcla)
    const seen = new Set();
    bs.forEach((b, i) => {
      if (!isBelt(b)) return;
      const s = get(items, i);
      if (s.size < 2) return;
      const prev = bs.find((x, j) => isBelt(x) && x.outputObjIdx === i && get(items, j).size === s.size);
      const key = [...s].sort().join(',');
      if (prev || seen.has(key + ':' + (b.outputObjIdx))) return;
      seen.add(key + ':' + b.outputObjIdx);
      const label = b.parameters && b.parameters[0];
      issues.push({ level: 'warn', kind: 'mix', i, msg: t('flow.mix', { items: names(s), label: label ? t('flow.mixLabel', { name: name(label) }) : '' }), items: [...s] });
    });
    // cintas repetidas (dos en la misma casilla y nivel): un solo aviso, en la primera
    const cellBelts = new Map();
    let dup = 0, firstDup = -1;
    bs.forEach((b, i) => {
      if (!isBelt(b)) return;
      const k = `${Math.round(b.x)},${Math.round(b.y)},${Math.max(0, Math.round(b.z || 0))}`;
      const l = cellBelts.get(k) || cellBelts.set(k, []).get(k);
      // 0,1: las cintas de dos puertos de un divisor comparten casilla (a 0,2 del centro) y no están repetidas
      if (l.some((a) => Math.abs(a.x - b.x) < 0.1 && Math.abs(a.y - b.y) < 0.1)) { dup++; if (firstDup < 0) firstDup = i; }
      l.push(b);
    });
    if (dup) issues.unshift({ level: 'warn', kind: 'dup', i: firstDup, msg: t('flow.dup', { n: dup }), items: [] });
    // finales de cinta sin unir que apuntan a otra cinta del mismo nivel (el juego los une al construir)
    let ends = 0, firstEnd = -1;
    const SPL = root.DSPSplitter || {}, SIDE = { N: [0, 1], E: [1, 0], S: [0, -1], W: [-1, 0] };
    const count = (i) => { ends++; if (firstEnd < 0) firstEnd = i; };
    bs.forEach((b, i) => {
      if (!isBelt(b)) return;
      // cinta que llega desde otra casilla a la cinta de salida de un divisor: enlace imposible (no pasa nada por él)
      const o = bs[b.outputObjIdx];
      if (isBelt(o) && bs[o.inputObjIdx] && bs[o.inputObjIdx].itemId === 2020) { count(i); return; }
      if (o) return;
      const a = b.yaw * Math.PI / 180, x = Math.round(b.x + Math.sin(a)), y = Math.round(b.y + Math.cos(a));
      const lv = Math.max(0, Math.round(b.z || 0));
      // final que apunta a un puerto libre de un divisor
      const sp = bs.find((c) => c.itemId === 2020 && Math.abs(c.x - x) < 0.1 && Math.abs(c.y - y) < 0.1), si = bs.indexOf(sp);
      if (sp && SPL[sp.modelIndex]) {
        const ya = (sp.yaw || 0) * Math.PI / 180, dx = Math.round(Math.sin(a)), dy = Math.round(Math.cos(a));
        const free = SPL[sp.modelIndex].ports.some(([slot, side, level]) => {
          const [lx, ly] = SIDE[side], wx = Math.round(lx * Math.cos(ya) + ly * Math.sin(ya)), wy = Math.round(-lx * Math.sin(ya) + ly * Math.cos(ya));
          return wx === -dx && wy === -dy && Math.round(sp.z || 0) + level === lv &&
            !bs.some((c) => isBelt(c) && ((c.inputObjIdx === si && c.inputFromSlot === slot) || (c.outputObjIdx === si && c.outputToSlot === slot)));
        });
        if (free) count(i);
        return;
      }
      const ahead = (c) => { const a2 = c.yaw * Math.PI / 180; return Math.abs(Math.round(c.x + Math.sin(a2)) - b.x) < 0.3 && Math.abs(Math.round(c.y + Math.cos(a2)) - b.y) < 0.3; };
      const tg = bs.find((c) => c !== b && isBelt(c) && Math.abs(c.x - x) < 0.3 && Math.abs(c.y - y) < 0.3 && Math.max(0, Math.round(c.z || 0)) === lv);
      if (!tg || bs[tg.outputObjIdx] === b || ahead(tg)) return;
      ends++; if (firstEnd < 0) firstEnd = i;
    });
    if (ends) issues.unshift({ level: 'warn', kind: 'ends', i: firstEnd, msg: t('flow.ends', { n: ends }), items: [] });
    return { items, supplied, sinks, moves, issues, inc };
  }

  root.DSPFlow = { analyze };
  if (typeof module !== 'undefined') module.exports = root.DSPFlow;
})(typeof window !== 'undefined' ? window : globalThis);
