#!/usr/bin/env node
// Aandelenanalyse: opslag in Supabase (tabel portfolio, rij 'aandelen') voor het tabblad Aandelen in de app.
// De rij 'aandelen-eigen' is van de gebruiker (aanpassingen in de app); dit script leest die alleen en schrijft er nooit in.
//
//   node scripts/aandelen.mjs lees                 → samenvatting als JSON (lijsten, koopgrenzen, gescreend, eigen aanpassingen)
//   node scripts/aandelen.mjs koersen              → live koersen + ^TNX voor Hot en Wachtlijst, status en verplaatsingen
//   node scripts/aandelen.mjs kandidaten [aantal] [--nieuw] → voorselectie uit scripts/aandelen-universum.json: koers t.o.v.
//                                                    52-weekshoog, rendement 3 mnd/1 jaar; zonder wat < 90 dagen geleden is gescreend
//                                                    (--nieuw: zonder alles wat ooit is gescreend)
//   node scripts/aandelen.mjs ongescreend [groot] [willekeurig] [--claim] → dekking van de wereldlijst app/aandelen-lijst.json
//                                                    en de nog nooit gescreende bedrijven: de grootste en een willekeurige trekking;
//                                                    --claim reserveert ze 8 uur, zodat een andere run ze niet ook kiest
//   node scripts/aandelen.mjs claim [--vrijgeven] <ticker> [...] → reserveer zelf gekozen bedrijven 8 uur (bijv. de hoge-score-keuzes),
//                                                    of geef ze weer vrij (bijv. als de run stopt)
//   node scripts/aandelen.mjs verzoeken [--claim]  → open verzoeken uit de app: eigen selectie (wensen) en "Nu screenen";
//                                                    --claim markeert een open "Nu screenen" als opgepakt (in de rij 'aandelen')
//   node scripts/aandelen.mjs opslaan <map>        → analyses (<ticker>.json) en run.json uit <map> samenvoegen
//   node scripts/aandelen.mjs seed <bestand> [--force]
//
// Alleen lezen/schrijven van eigen onderzoeksgegevens; dit script koopt of verkoopt nooit iets.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

// In een cloud-omgeving met een HTTP(S)-proxy gebruikt Node's fetch die proxy alleen met NODE_USE_ENV_PROXY=1:
// start het script dan één keer opnieuw met die instelling.
const PROXY = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy;
if (PROXY && !process.env.NODE_USE_ENV_PROXY) {
  const r = spawnSync(process.execPath, process.argv.slice(1), { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' } });
  process.exit(r.status ?? 1);
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAIN = fs.readFileSync(path.join(ROOT, 'app/main.jsx'), 'utf8');
const SB_URL = (MAIN.match(/url:\s*'(https:\/\/[a-z0-9]+\.supabase\.co)'/) || [])[1];
const SB_KEY = (MAIN.match(/anonKey:\s*'([^']+)'/) || [])[1];
const WORKER = 'https://koersen.financieel-chris.workers.dev';
const ROW = 'aandelen', OWN = 'aandelen-eigen';
const BACKUP_DIR = path.join(ROOT, '.aandelen-backups');
const NET_BOVEN = 10;   // % boven de koopgrens dat nog "net erboven" heet; daarboven "ruim erboven"

if (!SB_URL || !SB_KEY) { console.error('Supabase-instellingen niet gevonden in app/main.jsx'); process.exit(1); }
const H = { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json' };

async function readRow(id) {
  const r = await fetch(`${SB_URL}/rest/v1/portfolio?id=eq.${encodeURIComponent(id)}&select=data`, { headers: H });
  if (!r.ok) throw new Error(`Lezen ${id} mislukt: ${r.status} ${await r.text()}`);
  const j = await r.json();
  return j[0] ? j[0].data : null;
}
async function writeRow(id, data) {
  if (id !== ROW) throw new Error('Dit script schrijft alleen de rij ' + ROW);
  const r = await fetch(`${SB_URL}/rest/v1/portfolio?on_conflict=id`, {
    method: 'POST', headers: { ...H, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ id, data }),
  });
  if (!r.ok) throw new Error(`Opslaan mislukt: ${r.status} ${await r.text()}`);
}
function backup(data) {
  if (!data) return;
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const f = path.join(BACKUP_DIR, `aandelen-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(f, JSON.stringify(data));
  const all = fs.readdirSync(BACKUP_DIR).filter(x => x.startsWith('aandelen-')).sort();
  for (const old of all.slice(0, Math.max(0, all.length - 30))) fs.unlinkSync(path.join(BACKUP_DIR, old));
}
const empty = () => ({ version: 1, updatedAt: null, tnx: null, runs: [], companies: {}, screenings: [] });
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// ---- koersen -------------------------------------------------------------
async function yahooChart(sym) {
  const u = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=5d&interval=1d`;
  const tries = [
    () => fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } }),
    () => fetch(`${WORKER}/via?u=${encodeURIComponent(u.replace('query1', 'query2'))}`),
  ];
  for (const t of tries) {
    try {
      const r = await t();
      if (!r.ok) continue;
      const j = await r.json();
      const m = j && j.chart && j.chart.result && j.chart.result[0] && j.chart.result[0].meta;
      if (m && +m.regularMarketPrice > 0) {
        const at = m.regularMarketTime ? new Date(m.regularMarketTime * 1000) : new Date();
        const ageH = (Date.now() - at.getTime()) / 3.6e6;
        let px = +m.regularMarketPrice, cur = m.currency || null;
        const raw = px, rawCur = cur, minor = cur === 'GBp' || cur === 'GBX' || cur === 'ZAc' || cur === 'ILA';
        if (cur === 'GBp' || cur === 'GBX') { px = px / 100; cur = 'GBP'; } else if (cur === 'ZAc') { px = px / 100; cur = 'ZAR'; } else if (cur === 'ILA') { px = px / 100; cur = 'ILS'; }
        return { raw, rawCur, minor, value: Math.round(px * 10000) / 10000, currency: cur, asOf: at.toISOString(), live: ageH < 0.5 || (m.marketState === 'REGULAR'),
          source: 'Yahoo Finance', marketState: m.marketState || null, ageHours: Math.round(ageH * 10) / 10 };
      }
    } catch (e) { /* volgende bron */ }
  }
  return null;
}
const distPct = (price, kg) => (price > 0 && kg > 0 ? (price / kg - 1) * 100 : null);
const statusOf = d => (d == null ? 'onbekend' : d <= 0 ? 'onder koopgrens' : d <= NET_BOVEN ? 'net erboven' : 'ruim erboven');
// Scores (kwaliteitsscore, koopscore, samen; alle 1–5) komen uit app/aandelen-score.js: dezelfde code als in de app.
const scoreCtx = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'app', 'aandelen-score.js'), 'utf8'), scoreCtx);
const AkScoring = scoreCtx.AkScoring;
const r1 = x => Math.round(x * 10) / 10;
const applyScores = (c, kg) => { if (c.scores) c.scores = AkScoring.scoresVoor(c, c.price && c.price.value, kg > 0 ? kg : c.koopgrens); };
// Hot = score samen ≥ 4,0 én door beide harde eisen. Zakt een hot aandeel eronder, dan naar de wachtlijst.
function autoList(c, eff, out) {
  if (eff.userList || c.list === 'afgevallen' || c.tests === false || !c.scores) return;
  const samen = c.scores.totaal, hot = samen != null && samen >= AkScoring.HOT_GRENS;
  const t = samen == null ? '' : String(samen).replace('.', ',');
  if (hot && c.list !== 'hot') {
    const from = c.list;
    moveTo(c, 'hot', `score samen ${t} (≥ 4,0)`);
    if (out) { out.moves.push({ ticker: c.ticker, from, to: 'hot', reason: c.listReason }); out.meldingen.push(`${c.name} heeft nu score samen ${t} en staat in Hot aandelen.`); }
  } else if (!hot && c.list === 'hot') {
    moveTo(c, 'wacht', `score samen ${t} (onder 4,0)`);
    if (out) out.moves.push({ ticker: c.ticker, from: 'hot', to: 'wacht', reason: c.listReason });
  }
}

function effective(c, own) {
  const o = (own && own.overrides && own.overrides[c.ticker]) || {};
  return { list: o.list || c.list, koopgrens: o.koopgrens > 0 ? +o.koopgrens : c.koopgrens, userList: !!o.list, userKg: o.koopgrens > 0 };
}

async function cmdKoersen() {
  const data = (await readRow(ROW)) || empty();
  const own = await readRow(OWN);
  backup(data);
  const out = { date: today(), prices: [], moves: [], meldingen: [], fouten: [] };
  const tnx = await yahooChart('^TNX');
  if (tnx) data.tnx = { value: tnx.value, asOf: tnx.asOf, live: tnx.live };
  out.tnx = data.tnx;
  for (const c of Object.values(data.companies)) {
    const eff = effective(c, own);
    if (!['hot', 'wacht', 'gescreend'].includes(eff.list)) continue;   // afgevallen kan niet hot worden
    const q = await yahooChart(c.ticker);
    if (!q) { out.fouten.push(`${c.ticker}: geen koers`); continue; }
    // Yahoo geeft sommige beurzen in een kleine eenheid (pence, ZAc, agorot); de analyse kan in de grote of de kleine eenheid staan.
    // Kies de eenheid die bij de koopgrens/gewogen waarde van de analyse past, zodat koers en waarde nooit 100× uiteenlopen.
    if (q.minor) {
      const ref = eff.koopgrens > 0 ? eff.koopgrens : (c.fair && c.fair.mid) || c.dcfBase;
      if (ref > 0 && Math.abs(Math.log(q.raw / ref)) < Math.abs(Math.log(q.value / ref))) { q.value = q.raw; q.currency = q.rawCur; c.currency = q.rawCur; }
      else if (q.currency) c.currency = q.currency;
    }
    c.price = { value: q.value, asOf: q.asOf, live: q.live, source: q.source };
    if (q.currency && !c.currency) c.currency = q.currency;
    const d = distPct(q.value, eff.koopgrens);
    const st = statusOf(d);
    const prevSt = c.status;
    c.status = st; c.distPct = d == null ? null : Math.round(d * 10) / 10;
    applyScores(c, eff.koopgrens);
    out.prices.push({ ticker: c.ticker, name: c.name, list: eff.list, price: q.value, currency: c.currency, live: q.live, asOf: q.asOf, koopgrens: eff.koopgrens, distPct: c.distPct, status: st, was: prevSt || null, kwaliteitsscore: c.scores ? c.scores.kwaliteitsscore : null, koopscore: c.scores ? c.scores.koopscore : null, samen: c.scores ? c.scores.totaal : null });
    autoList(c, eff, out);   // lijst door de gebruiker vastgezet: niet verplaatsen
  }
  data.updatedAt = new Date().toISOString();
  data.pricesAt = data.updatedAt;
  await writeRow(ROW, data);
  console.log(JSON.stringify(out, null, 1));
}
function moveTo(c, list, reason) {
  c.log = c.log || [];
  c.log.unshift({ date: today(), text: `Van ${listName(c.list)} naar ${listName(list)}: ${reason}.` });
  c.list = list; c.listSince = today(); c.listReason = reason;
}
const listName = l => ({ hot: 'Hot aandelen', wacht: 'Wachtlijst', afgevallen: 'Afgevallen', gescreend: 'Gescreend' }[l] || l);

// ---- kandidaten (voorselectie) ------------------------------------------------
async function yahooYear(sym) {
  const u = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1y&interval=1d`;
  for (const t of [() => fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } }), () => fetch(`${WORKER}/via?u=${encodeURIComponent(u.replace('query1', 'query2'))}`)]) {
    try {
      const r = await t(); if (!r.ok) continue;
      const res = (await r.json())?.chart?.result?.[0]; if (!res) continue;
      const cl = (res.indicators?.quote?.[0]?.close || []).filter(x => x > 0);
      const px = +res.meta?.regularMarketPrice || cl[cl.length - 1];
      if (!(px > 0) || cl.length < 50) continue;
      const hi = Math.max(...cl, px), lo = Math.min(...cl, px);
      const at = n => cl[Math.max(0, cl.length - 1 - n)];
      const pct = (a, b) => Math.round((a / b - 1) * 1000) / 10;
      return { price: px, currency: res.meta?.currency || null, vanHoog: pct(px, hi), vanLaag: pct(px, lo), r3m: pct(px, at(63)), r1j: pct(px, cl[0]) };
    } catch (e) { /* volgende bron */ }
  }
  return null;
}
async function cmdKandidaten(n, flag) {
  const N = +n > 0 ? +n : 30;
  const alleenNieuw = flag === '--nieuw';
  const uni = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/aandelen-universum.json'), 'utf8')).bedrijven;
  const data = (await readRow(ROW)) || empty();
  const own = await readRow(OWN);
  const now = Date.now();
  const rows = [], fouten = [], overgeslagen = [];
  const ooit = ooitGescreend(data);
  let i = 0;
  async function worker() {
    while (i < uni.length) {
      const [ticker, name, thema, region] = uni[i++];
      if (alleenNieuw && ooit(ticker, name)) { overgeslagen.push(`${ticker} (al gescreend)`); continue; }
      const c = data.companies[ticker];
      const list = c ? effective(c, own).list : null;
      if (list === 'afgevallen') { overgeslagen.push(`${ticker} (afgevallen)`); continue; }
      const last = c && (c.lastScreened || c.analysisDate);
      const dagen = last ? Math.floor((now - new Date(last).getTime()) / 864e5) : null;
      const q = await yahooYear(ticker);
      if (!q) { fouten.push(ticker); continue; }
      const oudePrijs = c && c.price && c.price.value;
      const bewogen = oudePrijs ? Math.round((q.price / oudePrijs - 1) * 1000) / 10 : null;
      if (dagen != null && dagen < 90 && !(bewogen != null && Math.abs(bewogen) > 20)) { overgeslagen.push(`${ticker} (${dagen} d geleden gescreend)`); continue; }
      rows.push({ ticker, name, thema, region, lijst: list || null, dagenGeleden: dagen, koersSindsScreening: bewogen, ...q });
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  rows.sort((a, b) => a.vanHoog - b.vanHoog);
  const perThema = {};
  for (const r of rows) (perThema[r.thema] = perThema[r.thema] || []).length < 3 && perThema[r.thema].push(`${r.ticker} ${r.vanHoog}%`);
  console.log(JSON.stringify({ datum: today(), universum: uni.length, beschikbaar: rows.length,
    uitleg: 'vanHoog = % onder het 52-weekshoog (meest gedaald eerst); r3m/r1j = rendement 3 maanden / 1 jaar.',
    kandidaten: rows.slice(0, N), meestGedaaldPerThema: perThema, overgeslagen, fouten }, null, 1));
}

// ---- dekking van de wereldlijst ------------------------------------------------
const WERELDLIJST = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'app/aandelen-lijst.json'), 'utf8')).lijst;
// Is dit bedrijf (ticker of naam) ooit gescreend, ook onder een andere notering?
const CLAIM_MS = 8 * 3600e3;
const geldigeClaims = data => (data.screenClaims || []).filter(x => x && Date.now() - Date.parse(x.at) < CLAIM_MS);
function ooitGescreend(data) {
  const comps = Object.values(data.companies || {});
  const T = new Set(), N = new Set();
  for (const cl of geldigeClaims(data)) for (const t of cl.tickers || []) T.add(String(t).toUpperCase());   // door een lopende run gereserveerd
  for (const c of comps) { T.add(String(c.ticker).toUpperCase()); if (c.requestedAs) T.add(String(c.requestedAs).toUpperCase()); const k = AkScoring.naamSleutel(c.name); if (k) N.add(k); }
  // ook andere noteringen van hetzelfde bedrijf in de wereldlijst
  for (const g of AkScoring.lijstDekking(WERELDLIJST(), comps).bedrijven) if (g.gescreend) g.tickers.forEach(t => T.add(String(t).toUpperCase()));
  return (ticker, name) => T.has(String(ticker).toUpperCase()) || (!!name && N.has(AkScoring.naamSleutel(name)));
}
async function cmdClaim(tickers) {
  const data = (await readRow(ROW)) || empty();
  const t = tickers.filter(x => x && !x.startsWith('--'));
  if (!t.length) throw new Error('Geef één of meer tickers.');
  if (tickers.includes('--vrijgeven')) {
    const weg = new Set(t.map(x => x.toUpperCase()));
    data.screenClaims = geldigeClaims(data).map(c => ({ ...c, tickers: (c.tickers || []).filter(x => !weg.has(String(x).toUpperCase())) })).filter(c => c.tickers.length);
    await writeRow(ROW, data);
    console.log(JSON.stringify({ vrijgegeven: t }, null, 1));
    return;
  }
  data.screenClaims = [...geldigeClaims(data), { tickers: t, at: new Date().toISOString() }];
  await writeRow(ROW, data);
  console.log(JSON.stringify({ gereserveerd: t, geldigTot: new Date(Date.now() + CLAIM_MS).toISOString() }, null, 1));
}
async function cmdOngescreend(nGroot, nWillekeurig, claim) {
  const G = +nGroot >= 0 && nGroot !== undefined ? +nGroot : 5, W = +nWillekeurig >= 0 && nWillekeurig !== undefined ? +nWillekeurig : 10;
  const data = (await readRow(ROW)) || empty();
  const own = await readRow(OWN);
  const d = AkScoring.lijstDekking(WERELDLIJST(), data.companies);
  const niet = new Set((data.nietTeScreenen || []).map(x => String(x.ticker).toUpperCase()));
  const wens = new Set(openVerzoeken(data, own).wensen.map(w => String(w.ticker).toUpperCase()));
  const bezet = new Set(geldigeClaims(data).flatMap(x => x.tickers || []).map(t => String(t).toUpperCase()));
  const vrij = d.bedrijven.filter(g => !g.gescreend && !g.tickers.some(t => { const u = String(t).toUpperCase(); return niet.has(u) || wens.has(u) || bezet.has(u); }));
  const kort = g => ({ nr: g.nr, ticker: g.tickers[0], andereNoteringen: g.tickers.length > 1 ? g.tickers.slice(1) : undefined, naam: g.naam, land: g.land, beurswaardeMld: g.mld, thema: g.thema || undefined });
  const groot = vrij.slice(0, G);
  const rest = vrij.slice(G);
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  if (claim) {
    // reserveer groot + willekeurig + reserve, zodat een gelijktijdige run (bijv. Nu screenen) andere bedrijven kiest
    const t = [...groot, ...rest.slice(0, W + Math.max(5, W))].map(g => g.tickers[0]);
    data.screenClaims = [...geldigeClaims(data), { tickers: t, at: new Date().toISOString() }];
    await writeRow(ROW, data);
  }
  console.log(JSON.stringify({ gereserveerd: !!claim, geldigeReserveringen: geldigeClaims(data).length,
    datum: today(), wereldlijst: d.totaal, gescreend: d.gescreend, nogNietGescreend: vrij.length, gescreendBuitenLijst: d.buiten.length,
    nietTeScreenen: (data.nietTeScreenen || []).length,
    uitleg: 'groot = de grootste nog nooit gescreende bedrijven (nr = plek in de wereldlijst); willekeurig = echt willekeurige trekking uit alle overige nooit gescreende bedrijven; reserve = voor als een getrokken bedrijf geen koers heeft of niet beursgenoteerd is. Bedrijven met een thema staan op de vaste kandidatenlijst (al globaal door de harde eisen).',
    groot: groot.map(kort), willekeurig: rest.slice(0, W).map(kort), reserve: rest.slice(W, W + Math.max(5, W)).map(kort),
    nietGescreendMetThema: vrij.filter(g => g.thema).map(g => `${g.tickers[0]} ${g.naam} (${g.thema})`),
  }, null, 1));
}

// ---- verzoeken uit de app (rij 'aandelen-eigen', alleen lezen) -----------------
// Een wens is open zolang er geen analyse van dat bedrijf is van ná het verzoek (ticker of requestedAs).
function openVerzoeken(data, own) {
  const comps = Object.values(data.companies || {});
  const doneAt = t => {
    const hits = comps.filter(c => c.ticker === t || c.requestedAs === t);
    return hits.map(c => c.screenedAt || (c.lastScreened ? c.lastScreened + 'T23:59:59Z' : '')).sort().pop() || '';
  };
  const wensen = ((own && own.wensen) || []).filter(w => w && w.ticker && doneAt(w.ticker) < (w.at || ''))
    .map(w => ({ ticker: w.ticker, name: w.name || w.ticker, sinds: w.at, notitie: w.note || undefined }));
  const nuAt = own && own.nuScreenen && own.nuScreenen.at;
  const lastRunAt = ((data.runs || [])[0] || {}).at || '';
  const claimed = data.nuClaim && data.nuClaim.voor === nuAt && Date.now() - Date.parse(data.nuClaim.at) < 3 * 3600e3;
  return { wensen, nu: !!nuAt && nuAt > lastRunAt && !claimed, nuAt: nuAt || null, nuAlOpgepakt: !!claimed };
}
// Achterstand: bedrijven zonder volledige analyse in het nieuwe formaat (geen scores of geen fundamentals).
// Eerst die zonder score, dan Hot, Wachtlijst, Gescreend, Afgevallen. Bedrijven die als open wens klaarstaan
// en bedrijven die een andere heranalyse-run de laatste 2 uur heeft geclaimd, worden overgeslagen.
function achterstand(data, own) {
  const first = n => String(n || '').toLowerCase().split(/[\s(,.]/)[0];
  const wensen = openVerzoeken(data, own).wensen;
  const wensT = new Set(wensen.map(w => w.ticker.split('.')[0].toUpperCase()));
  const wensN = new Set(wensen.map(w => first(w.name)));
  const cl = data.heranalyseClaim;
  const claimed = new Set(cl && Date.now() - Date.parse(cl.at) < 2 * 3600e3 ? cl.tickers : []);
  const order = { hot: 1, wacht: 2, gescreend: 3, afgevallen: 4 };
  // dubbele notering (bijv. GOOGL naast GOOG): overslaan als een bedrijf met dezelfde naam al in het nieuwe formaat staat
  const nieuw = new Set(Object.values(data.companies || {}).filter(c => c.fundamentals).map(c => first(c.name)));
  return Object.values(data.companies || {})
    .filter(c => c.fundamentals || !nieuw.has(first(c.name)))
    .filter(c => !c.fundamentals || !c.scores || c.scores.totaal == null)
    .filter(c => !wensT.has(c.ticker.split('.')[0].toUpperCase()) && !wensN.has(first(c.name)) && !claimed.has(c.ticker))
    .map(c => ({ ticker: c.ticker, name: c.name, list: effective(c, own).list, reden: !c.scores || c.scores.totaal == null ? 'geen score' : 'oud formaat (geen fundamentele analyse)', zonderScore: !c.scores || c.scores.totaal == null }))
    .sort((a, b) => (b.zonderScore - a.zonderScore) || ((order[a.list] || 9) - (order[b.list] || 9)) || a.name.localeCompare(b.name));
}
async function cmdAchterstand(n, flag) {
  const data = (await readRow(ROW)) || empty();
  const own = await readRow(OWN);
  const all = achterstand(data, own);
  const deze = all.slice(0, Math.max(1, +n || 5));
  if (flag === '--claim' && deze.length) {
    data.heranalyseClaim = { tickers: deze.map(d => d.ticker), at: new Date().toISOString() };
    await writeRow(ROW, data);
  }
  console.log(JSON.stringify({ totaal: all.length, deze, opgepakt: flag === '--claim' && deze.length > 0 }, null, 1));
}
async function cmdVerzoeken(flag) {
  const data = (await readRow(ROW)) || empty();
  const own = await readRow(OWN);
  const v = openVerzoeken(data, own);
  if (flag === '--claim' && v.nu) {
    data.nuClaim = { voor: v.nuAt, at: new Date().toISOString() };
    await writeRow(ROW, data);
    v.opgepakt = true;
  }
  console.log(JSON.stringify(v, null, 1));
}

// ---- lezen ---------------------------------------------------------------
async function cmdLees() {
  const data = (await readRow(ROW)) || empty();
  const own = await readRow(OWN);
  const comp = Object.values(data.companies).map(c => {
    const eff = effective(c, own);
    return { ticker: c.ticker, name: c.name, sector: c.sector, region: c.region, list: eff.list, koopgrens: eff.koopgrens,
      price: c.price && c.price.value, status: c.status, scores: c.scores || null, lastAnalysis: c.analysisDate || null,
      lastScreened: c.lastScreened || c.analysisDate || null, eigenAanpassing: eff.userList || eff.userKg || undefined };
  });
  const by = l => comp.filter(c => c.list === l);
  console.log(JSON.stringify({
    updatedAt: data.updatedAt, tnx: data.tnx, lastRun: data.runs[0] || null,
    hot: by('hot'), wacht: by('wacht'), afgevallen: by('afgevallen').map(c => ({ ticker: c.ticker, name: c.name })),
    gescreend: comp.map(c => ({ ticker: c.ticker, name: c.name, lastScreened: c.lastScreened, price: c.price })),
    eigenAanpassingen: (own && own.overrides) || {},
    verzoeken: openVerzoeken(data, own),
  }, null, 1));
}

// ---- opslaan ---------------------------------------------------------------
const LIST_KEYS = ['hot', 'wacht', 'afgevallen', 'gescreend'];
function mergeAnalysis(data, a, date, own) {
  const old = data.companies[a.ticker] || {};
  const eff = old.ticker ? effective(old, own) : { userList: false };
  const c = { ...old, ...a };
  c.log = old.log || [];
  delete c.imported;   // nieuwe eigen analyse: niet meer 'overgenomen uit het dashboard'
  c.analysisDate = date;
  c.lastScreened = date;
  c.screenedAt = new Date().toISOString();
  c.firstScreened = old.firstScreened || date;
  c.tests = !(a.sustainability && a.sustainability.pass === false) && !(a.aiq && a.aiq.pass === false);
  if (!c.list) c.list = 'gescreend';
  if (!eff.userList) {
    let list = c.tests ? (old.list || 'gescreend') : 'afgevallen';
    if (a.list && LIST_KEYS.includes(a.list)) list = a.list;
    if (list !== c.list || !old.ticker) { c.listSince = date; }
    if (old.ticker && list !== old.list) c.log.unshift({ date, text: `Van ${listName(old.list)} naar ${listName(list)}${a.listReason ? ': ' + a.listReason : ''}.` });
    c.list = list;
    if (a.listReason) c.listReason = a.listReason;
    else if (list === 'afgevallen' && !c.listReason) c.listReason = a.oneLiner;
  } else c.list = old.list;
  if (a.price && a.price.value > 0) {
    const d = distPct(a.price.value, effective(c, own).koopgrens);
    c.status = statusOf(d); c.distPct = d == null ? null : Math.round(d * 10) / 10;
  }
  applyScores(c, effective(c, own).koopgrens);
  autoList(c, effective(c, own), null);
  data.companies[a.ticker] = c;
  data.screenings = (data.screenings || []).filter(s => !(s.date === date && s.ticker === a.ticker));
  data.screenings.unshift({
    date, ticker: a.ticker, name: a.name, sector: a.sector, country: a.country, currency: a.currency,
    price: a.price || null, fair: a.fair || null, koopgrens: a.koopgrens ?? null, counts: a.counts || null, scores: c.scores || null,
    aiRisk: a.aiq ? a.aiq.risk : null, oneLiner: a.oneLiner || '', verdict: a.verdict || null, list: c.list, pick: a.pick || null, pickReason: a.pickReason || null,
  });
}
async function cmdOpslaan(dir) {
  if (!dir || !fs.existsSync(dir)) throw new Error('Map niet gevonden: ' + dir);
  const data = (await readRow(ROW)) || empty();
  const own = await readRow(OWN);
  backup(data);
  const runFile = path.join(dir, 'run.json');
  const run = fs.existsSync(runFile) ? JSON.parse(fs.readFileSync(runFile, 'utf8')) : {};
  const date = run.date || today();
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'run.json');
  const done = [];
  for (const f of files) {
    const a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (!a.ticker || !a.name) { console.error('Overgeslagen (geen ticker/naam): ' + f); continue; }
    mergeAnalysis(data, a, date, own);
    done.push(a.ticker);
  }
  // Lijstwijzigingen, logboekregels en bijgewerkte velden voor bestaande bedrijven (bijv. Hot aandelen)
  for (const u of run.updates || []) {
    const c = data.companies[u.ticker];
    if (!c) { console.error('Onbekend bedrijf in updates: ' + u.ticker); continue; }
    const eff = effective(c, own);
    const { ticker, log, list, listReason, ...fields } = u;
    Object.assign(c, fields);
    if (log) { c.log = c.log || []; c.log.unshift({ date, text: log }); }
    if (list && LIST_KEYS.includes(list) && list !== c.list) {
      if (eff.userList) console.error(`${ticker}: lijst door jou vastgezet op ${listName(eff.list)}, niet verplaatst.`);
      else moveTo(c, list, listReason || 'zie logboek');
    }
    if (c.price && c.price.value > 0) { const d = distPct(c.price.value, effective(c, own).koopgrens); c.status = statusOf(d); c.distPct = d == null ? null : Math.round(d * 10) / 10; }
    applyScores(c, effective(c, own).koopgrens);
    autoList(c, effective(c, own), null);
  }
  for (const c of Object.values(data.companies)) if (c.log && c.log.length > 200) c.log = c.log.slice(0, 200);
  data.screenings = data.screenings.slice(0, 2000);
  // Bedrijven uit de wereldlijst die niet te screenen zijn (niet beursgenoteerd, geen koers): niet opnieuw kiezen.
  for (const x of run.nietTeScreenen || []) {
    if (!x || !x.ticker) continue;
    data.nietTeScreenen = (data.nietTeScreenen || []).filter(y => y.ticker !== x.ticker);
    data.nietTeScreenen.push({ ticker: x.ticker, naam: x.naam || x.name || x.ticker, reden: x.reden || x.reason || '', date });
  }
  if (run.summary) {
    const prev = (data.runs || []).find(r => r.date === date);
    const analysed = [...new Set([...done, ...((prev && prev.analysed) || [])])];
    data.runs = (data.runs || []).filter(r => r.date !== date);
    data.runs.unshift({ date, at: new Date().toISOString(), summary: run.summary, changes: run.changes || [], analysed });
    data.runs = data.runs.slice(0, 400);
  }
  if (run.tnx) data.tnx = run.tnx;
  data.updatedAt = new Date().toISOString();
  await writeRow(ROW, data);
  console.log(JSON.stringify({ opgeslagen: done, updates: (run.updates || []).map(u => u.ticker), run: !!run.summary }, null, 1));
}

async function cmdSeed(file, force) {
  const cur = await readRow(ROW);
  if (cur && Object.keys(cur.companies || {}).length && !force) { console.error('Rij bestaat al; gebruik --force om te overschrijven.'); process.exit(1); }
  backup(cur);
  const seed = JSON.parse(fs.readFileSync(file, 'utf8'));
  const data = { ...empty(), ...seed, updatedAt: new Date().toISOString() };
  await writeRow(ROW, data);
  console.log('Seed opgeslagen: ' + Object.keys(data.companies).length + ' bedrijven');
}

const [cmd, arg, flag] = process.argv.slice(2);
const ARGS = process.argv.slice(3), POS = ARGS.filter(a => !a.startsWith('--'));
const run = cmd === 'lees' ? cmdLees() : cmd === 'kandidaten' ? cmdKandidaten(arg, flag) : cmd === 'ongescreend' ? cmdOngescreend(POS[0], POS[1], ARGS.includes('--claim')) : cmd === 'claim' ? cmdClaim(ARGS) : cmd === 'verzoeken' ? cmdVerzoeken(arg) : cmd === 'achterstand' ? cmdAchterstand(arg, flag) : cmd === 'koersen' ? cmdKoersen() : cmd === 'opslaan' ? cmdOpslaan(arg) : cmd === 'seed' ? cmdSeed(arg, flag === '--force') : null;
if (!run) { console.error('Gebruik: node scripts/aandelen.mjs lees | koersen | kandidaten [aantal] [--nieuw] | ongescreend [groot] [willekeurig] [--claim] | claim [--vrijgeven] <ticker…> | verzoeken [--claim] | opslaan <map> | seed <bestand> [--force]'); process.exit(1); }
run.catch(e => { console.error(String(e && e.message || e)); process.exit(1); });
