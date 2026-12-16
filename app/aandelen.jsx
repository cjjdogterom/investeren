// Aandelen: dagelijkse aandelenanalyse (onderzoek, geen advies).
// Gegevens: Supabase portfolio-rij 'aandelen' (geschreven door de dagelijkse taak via scripts/aandelen.mjs)
// en 'aandelen-eigen' (jouw aanpassingen in de app; de taak schrijft daar nooit in en respecteert ze).
const { useState: akUseState, useEffect: akUseEffect, useMemo: akUseMemo, useCallback: akUseCallback } = React;

injectStyles('aandelen', `
.ak-page { display: grid; gap: 16px; min-width: 0; padding: 20px 24px 48px; max-width: 1180px; }
.ak-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.ak-head h1 { margin: 0; font-size: 22px; font-weight: 650; letter-spacing: -0.01em; }
.ak-lead { margin: 4px 0 0; color: var(--fg-muted); font-size: 13px; line-height: 1.5; }
.ak-tabs { display: flex; gap: 4px; flex-wrap: wrap; border-bottom: 1px solid var(--border); }
.ak-tab { border: 0; background: none; padding: 9px 12px; font: 500 13.5px/1 var(--font); color: var(--fg-muted); cursor: pointer; position: relative; display: inline-flex; gap: 6px; align-items: center; }
.ak-tab[aria-current="page"] { color: var(--fg); font-weight: 650; }
.ak-tab[aria-current="page"]::after { content: ''; position: absolute; left: 8px; right: 8px; bottom: -1px; height: 2px; background: var(--accent); border-radius: 1px; }
.ak-tab small { font-size: 11px; color: var(--fg-subtle); font-variant-numeric: tabular-nums; }
.ak-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-card); padding: 16px; min-width: 0; }
.ak-card h2 { margin: 0 0 10px; font-size: 15px; font-weight: 650; display: flex; gap: 8px; align-items: baseline; }
.ak-card h2 small { font-weight: 500; color: var(--fg-muted); font-size: 12px; }
.ak-dek { margin-bottom: 16px; }
.ak-dek__head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap; }
.ak-dek__head h2 { margin-bottom: 8px; }
.ak-dek__num { font-size: 13px; color: var(--fg-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ak-dek__num b { font-size: 20px; color: var(--fg); font-weight: 650; margin-right: 2px; }
.ak-dek__bar { position: relative; display: flex; height: 12px; border-radius: 6px; background: var(--surface-2); overflow: hidden; }
.ak-dek__bar > div { height: 100%; background: linear-gradient(90deg, var(--accent), color-mix(in oklab, var(--accent) 70%, var(--gain))); transition: width .6s var(--ease); }
.ak-dek__bar > .ak-dek__niet { background: color-mix(in oklab, var(--fg-muted) 35%, transparent); }
.ak-dek__tops { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px 18px; margin-top: 12px; }
.ak-dek__top { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 8px; font-size: 12px; color: var(--fg-muted); }
.ak-dek__top b { color: var(--fg); font-weight: 600; font-variant-numeric: tabular-nums; }
.ak-dek__mini { height: 6px; border-radius: 3px; background: var(--surface-2); overflow: hidden; }
.ak-dek__mini > div { height: 100%; background: var(--accent); }
@media (max-width: 767px) { .ak-dek__tops { grid-template-columns: 1fr; } .ak-dek__num b { font-size: 18px; } }
.ak-sum { font-size: 14px; line-height: 1.55; margin: 0; }
.ak-meta { font-size: 12px; color: var(--fg-muted); }
.ak-note { font-size: 12px; color: var(--fg-subtle); line-height: 1.5; }
.ak-grid2 { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 16px; }
.ak-tbl-wrap { overflow-x: auto; margin: 0 -16px; padding: 0 16px; }
.ak-tbl { width: 100%; border-collapse: collapse; font-size: 13px; font-variant-numeric: tabular-nums; }
.ak-tbl th, .ak-tbl td { padding: 8px 6px; border-bottom: 1px solid var(--border); text-align: left; vertical-align: top; }
.ak-tbl th { font-size: 11.5px; color: var(--fg-muted); font-weight: 600; white-space: nowrap; }
.ak-tbl th button { all: unset; cursor: pointer; }
.ak-tbl th button:hover { color: var(--fg); }
.ak-tbl td.n, .ak-tbl th.n { text-align: right; white-space: nowrap; }
.ak-tbl tbody tr.ak-click { cursor: pointer; }
.ak-tbl tbody tr.ak-click:hover { background: var(--surface-2); }
.ak-co { display: grid; gap: 1px; min-width: 110px; }
.ak-co b { font-weight: 600; }
.ak-co small { color: var(--fg-muted); font-size: 11.5px; }
.ak-pill { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
.ak-pill--onder { background: color-mix(in oklab, var(--gain) 14%, transparent); color: var(--gain); }
.ak-pill--redelijk { background: var(--warn-soft); color: var(--warn); }
.ak-pill--over { background: color-mix(in oklab, var(--loss) 13%, transparent); color: var(--loss); }
.ak-pill--na { background: var(--surface-2); color: var(--fg-muted); }
.ak-cnt { display: inline-flex; gap: 3px; font-weight: 600; white-space: nowrap; }
.ak-cnt .o { color: var(--gain); } .ak-cnt .r { color: var(--warn); } .ak-cnt .v { color: var(--loss); }
.ak-cnt i { color: var(--fg-subtle); font-style: normal; font-weight: 400; }
.ak-sc { display: inline-flex; gap: 6px; white-space: nowrap; color: var(--fg-muted); font-size: 12px; }
.ak-sc b { color: var(--fg); }
.ak-bar { position: relative; height: 34px; margin: 10px 0 12px; }
.ak-bar__track { position: absolute; left: 0; right: 0; top: 14px; height: 6px; border-radius: 3px; background: var(--surface-2); }
.ak-bar__band { position: absolute; top: 12px; height: 10px; border-radius: 5px; background: color-mix(in oklab, var(--accent) 22%, transparent); }
.ak-bar__mid { position: absolute; top: 9px; width: 2px; height: 16px; background: var(--accent); border-radius: 1px; }
.ak-bar__kg { position: absolute; top: 5px; width: 2px; height: 24px; background: var(--gain); }
.ak-bar__px { position: absolute; top: 10px; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; background: var(--ink); border: 2px solid var(--surface); box-shadow: 0 0 0 1px var(--ink); }
.ak-bar__lbl { position: absolute; top: -6px; font-size: 10.5px; color: var(--fg-muted); white-space: nowrap; transform: translateX(-50%); }
.ak-bar__lbl--kg { color: var(--gain); top: 28px; }
.ak-legend { display: flex; gap: 12px; flex-wrap: wrap; font-size: 11.5px; color: var(--fg-muted); margin-top: 12px; }
.ak-legend span { display: inline-flex; gap: 5px; align-items: center; }
.ak-legend i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; }
.ak-hot { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 12px; }
.ak-hotc { border: 1px solid var(--border); border-radius: var(--r-card); padding: 14px; display: grid; gap: 8px; background: var(--surface); cursor: pointer; text-align: left; font: inherit; color: inherit; }
.ak-hotc:hover { border-color: var(--border-strong); }
.ak-hotc__top { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; }
.ak-hotc__name { font-weight: 650; font-size: 15px; }
.ak-hotc__px { font-weight: 650; font-variant-numeric: tabular-nums; text-align: right; }
.ak-hotc__px small { display: block; font-weight: 500; font-size: 11px; color: var(--fg-muted); }
.ak-kv { display: flex; gap: 14px; flex-wrap: wrap; font-size: 12.5px; color: var(--fg-muted); }
.ak-kv b { color: var(--fg); font-weight: 600; font-variant-numeric: tabular-nums; }
.ak-log { display: grid; gap: 6px; font-size: 12.5px; margin: 0; padding: 0; list-style: none; }
.ak-log li { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 8px; }
.ak-log time { color: var(--fg-subtle); font-variant-numeric: tabular-nums; }
.ak-top { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; counter-reset: t; }
.ak-top li { display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 8px; align-items: center; padding: 6px 0; border-top: 1px solid var(--border); cursor: pointer; }
.ak-top li:first-child { border-top: 0; }
.ak-top li .ak-sc { grid-column: 2; }
.ak-top li::before { counter-increment: t; content: counter(t); color: var(--fg-subtle); font-weight: 600; }
.ak-alert { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border-radius: 10px; background: color-mix(in oklab, var(--gain) 10%, transparent); color: var(--fg); font-size: 13px; }
.ak-alert--warn { background: var(--warn-soft); }
.ak-d-verdict { font-size: 17px; font-weight: 600; line-height: 1.4; margin: 0; }
.ak-d-top { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.ak-prose { font-size: 13.5px; line-height: 1.6; margin: 0; }
.ak-prose + .ak-prose { margin-top: 8px; }
.ak-ul { margin: 0; padding-left: 18px; font-size: 13.5px; line-height: 1.55; display: grid; gap: 4px; }
.ak-src a { color: var(--accent); text-decoration: none; word-break: break-word; }
.ak-src a:hover { text-decoration: underline; }
.ak-back { border: 0; background: none; color: var(--fg-muted); font: 500 13px/1 var(--font); cursor: pointer; display: inline-flex; gap: 4px; align-items: center; padding: 0; }
.ak-own { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; align-items: end; }
.ak-own .field { margin: 0; }
.ak-head > div:first-child { flex: 1 1 420px; min-width: 0; }
.ak-mrow:hover td { background: var(--surface-2, rgba(0,0,0,.025)); }
.ak-mrow.is-open td { border-bottom-color: transparent; }
.ak-caret { display: inline-block; width: 14px; color: var(--fg-subtle); font-size: 11px; }
.ak-mdet td { background: var(--surface-2, rgba(0,0,0,.025)); padding: 4px 14px 14px 26px; font-size: 13px; line-height: 1.55; }
.ak-mdet h3 { margin: 10px 0 2px; font-size: 12px; font-weight: 650; color: var(--fg-muted); text-transform: uppercase; letter-spacing: .03em; }
.ak-mdet p { margin: 0 0 4px; max-width: 900px; }
.ak-formula { font-family: var(--font-mono, ui-monospace, Menlo, monospace); font-size: 12.5px; }
.ak-calc { margin: 2px 0 6px; padding-left: 20px; max-width: 900px; font-variant-numeric: tabular-nums; }
.ak-calc li { margin: 2px 0; }
.ak-nu { display: grid; justify-items: end; gap: 4px; }
.ak-nu__what, .ak-nu__err { font-size: 11.5px; color: var(--fg-muted); }
.ak-nu__err { color: var(--danger, #c0392b); }
.ak-nu__st { display: grid; justify-items: end; gap: 2px; text-align: right; font-size: 13px; }
.ak-nu__st small { color: var(--fg-muted); font-size: 11.5px; }
.ak-link { all: unset; cursor: pointer; color: var(--accent); font-size: 12px; font-weight: 550; }
.ak-link:hover { text-decoration: underline; }
.ak-link[disabled] { opacity: .5; cursor: default; }
.ak-sel-f { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr); gap: 8px; }
@media (max-width: 700px) { .ak-sel-f { grid-template-columns: minmax(0, 1fr); } .ak-nu { justify-items: start; } .ak-nu__st { justify-items: start; text-align: left; } }
.ak-filters { display: flex; flex-wrap: wrap; gap: 10px 14px; align-items: center; margin: 12px 0 8px; }
.ak-filters .ak-input { flex: 1 1 220px; min-width: 180px; }
.ak-fl { display: inline-flex; gap: 6px; align-items: center; font-size: 12.5px; color: var(--fg-muted); font-weight: 550; }
.ak-fl select { font: inherit; color: var(--fg); background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 5px 8px; }
.ak-seg--wrap { flex-wrap: wrap; }
.ak-page--wide { max-width: 1560px; }
.ak-tbl--1r td, .ak-tbl--1r th { white-space: nowrap; vertical-align: middle; padding-top: 6px; padding-bottom: 6px; }
.ak-1r-co b { font-weight: 600; }
.ak-1r-co small { color: var(--fg-muted); font-size: 11.5px; margin-left: 4px; }
.ak-1r-co { display: inline-block; max-width: 260px; overflow: hidden; text-overflow: ellipsis; vertical-align: middle; }
.ak-ell { display: inline-block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: middle; }
.ak-tbl--1r .ak-stick0, .ak-tbl--1r .ak-stick1 { position: sticky; z-index: 1; background: var(--surface); }
.ak-tbl--1r .ak-stick0 { left: 0; width: 56px; min-width: 56px; max-width: 56px; padding-left: 4px; padding-right: 6px; box-shadow: -16px 0 0 var(--surface); }
.ak-tbl--1r .ak-stick1 { left: 56px; box-shadow: 1px 0 0 var(--border); }
.ak-tbl--1r tbody tr.ak-click:hover .ak-stick0, .ak-tbl--1r tbody tr.ak-click:hover .ak-stick1 { background: var(--surface-2); }
.ak-chips button small { color: var(--fg-subtle); font-size: 11px; margin-left: 2px; }
.ak-samen { display: inline-flex; align-items: center; justify-content: center; min-width: 34px; padding: 2px 7px; border-radius: 999px; color: #fff; font-size: 12.5px; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1.5; }
.ak-samen--na { background: var(--surface-2); color: var(--fg-subtle); }
.ak-co--s { display: flex; align-items: center; gap: 8px; }
.ak-crit td small { display: block; color: var(--fg-muted); font-size: 11.5px; }
.ak-crit .ak-crit__v { font-weight: 700; font-variant-numeric: tabular-nums; }
.ak-crit tr.ak-crit--na td { color: var(--fg-subtle); }
.ak-big3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 6px; }
.ak-big3__c { display: grid; gap: 2px; padding: 12px 14px; border-radius: 12px; background: var(--surface-2); }
.ak-big3__c small { font-size: 12px; color: var(--fg-muted); font-weight: 600; }
.ak-big3__c b { font-size: 28px; font-weight: 700; line-height: 1.1; font-variant-numeric: tabular-nums; }
.ak-big3__c span { font-size: 11.5px; color: var(--fg-muted); }
@media (max-width: 520px) { .ak-big3__c b { font-size: 22px; } .ak-big3__c { padding: 10px; } }
.ak-es { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 16px; align-items: start; }
.ak-es__tot { display: grid; place-items: center; align-content: center; height: 96px; border-radius: 14px; background: var(--surface-2); }
.ak-es__tot b { font-size: 30px; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1; }
.ak-es__tot small { font-size: 11.5px; color: var(--fg-muted); margin-top: 4px; }
.ak-es__tot--onder { background: color-mix(in oklab, var(--gain) 14%, transparent); color: var(--gain); }
.ak-es__tot--redelijk { background: var(--warn-soft); color: var(--warn); }
.ak-es__tot--over { background: color-mix(in oklab, var(--loss) 13%, transparent); color: var(--loss); }
.ak-es__rows { display: grid; gap: 10px; }
.ak-es__row { display: grid; grid-template-columns: 170px minmax(60px, 1fr) 34px; gap: 4px 10px; align-items: center; }
.ak-es__lbl { display: flex; gap: 6px; align-items: baseline; font-size: 13px; }
.ak-es__lbl b { font-weight: 600; } .ak-es__lbl small { color: var(--fg-subtle); font-size: 11px; }
.ak-es__bar { height: 8px; border-radius: 4px; background: var(--surface-2); overflow: hidden; }
.ak-es__bar i { display: block; height: 100%; border-radius: 4px; background: var(--fg-subtle); }
.ak-es__bar i.ak-es__fill--onder { background: var(--gain); } .ak-es__bar i.ak-es__fill--redelijk { background: var(--warn); } .ak-es__bar i.ak-es__fill--over { background: var(--loss); }
.ak-es__v { font-weight: 650; text-align: right; font-variant-numeric: tabular-nums; font-size: 13px; }
.ak-es__txt { grid-column: 1 / -1; margin: 0; font-size: 12.5px; color: var(--fg-muted); line-height: 1.5; }
.ak-fa { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 20px; margin-top: 10px; }
.ak-fa h3, .ak-h3 { margin: 0 0 4px; font-size: 13px; font-weight: 650; display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.ak-h3 { margin-top: 12px; color: var(--fg-muted); font-size: 12px; text-transform: uppercase; letter-spacing: .03em; }
.ak-grp td { font-size: 11.5px; font-weight: 650; color: var(--fg-muted); text-transform: uppercase; letter-spacing: .03em; padding-top: 12px; background: none; }
.ak-toets { display: grid; gap: 12px; }
.ak-toets > div { display: grid; gap: 3px; padding-bottom: 10px; border-bottom: 1px solid var(--border); }
.ak-toets > div:last-child { border-bottom: 0; padding-bottom: 0; }
.ak-toets__top { display: flex; justify-content: space-between; gap: 8px; align-items: center; font-size: 13.5px; }
.ak-toets__top b { font-weight: 600; } .ak-toets__top span { display: inline-flex; gap: 6px; align-items: center; font-variant-numeric: tabular-nums; }
.ak-news { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; font-size: 13.5px; }
.ak-news li { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 10px; }
.ak-news time { color: var(--fg-subtle); font-size: 12px; font-variant-numeric: tabular-nums; padding-top: 2px; }
.ak-news a { color: var(--fg); text-decoration: none; font-weight: 550; } .ak-news a:hover { color: var(--accent); text-decoration: underline; }
.ak-res-ctl { display: flex; gap: 14px; align-items: center; flex-wrap: wrap; margin: 14px 0 6px; }
.ak-seg { display: inline-flex; border: 1px solid var(--border); border-radius: 9px; overflow: hidden; }
.ak-seg button { all: unset; cursor: pointer; padding: 6px 11px; font-size: 12.5px; font-weight: 550; color: var(--fg-muted); }
.ak-seg button + button { border-left: 1px solid var(--border); }
.ak-seg button[aria-pressed="true"] { background: var(--surface-2); color: var(--fg); }
.ak-res-chart { position: relative; width: 100%; min-height: 120px; }
.ak-res-chart svg { display: block; overflow: visible; }
.ak-res-tip { position: absolute; top: 8px; min-width: 180px; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; font-size: 12px; box-shadow: 0 6px 20px rgba(0,0,0,.08); pointer-events: none; display: grid; gap: 3px; font-variant-numeric: tabular-nums; }
.ak-grad { display: flex; align-items: center; gap: 8px; font-size: 11.5px; color: var(--fg-muted); margin-top: 10px; flex-wrap: wrap; }
.ak-grad i { display: block; width: 160px; height: 8px; border-radius: 4px; background: linear-gradient(90deg, oklch(0.64 0.17 25), oklch(0.64 0.17 56), oklch(0.64 0.17 88), oklch(0.64 0.17 119), oklch(0.64 0.17 150)); }
.ak-grad small { margin-left: 6px; }
.ak-legbtn { all: unset; cursor: pointer; display: inline-flex; gap: 5px; align-items: center; padding: 2px 8px; border-radius: 999px; border: 1px solid transparent; }
.ak-legbtn:hover { border-color: var(--border); }
.ak-legbtn.is-on { border-color: var(--border-strong, var(--border)); background: var(--surface-2); color: var(--fg); font-weight: 600; }
.ak-subrow td { background: var(--surface-2, rgba(0,0,0,.025)); font-size: 12.5px; }
.ak-subrow td:first-child { padding-left: 30px; }
.ak-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; vertical-align: 1px; }
.ak-steps { margin: 10px 0 0; padding-left: 20px; display: grid; gap: 8px; font-size: 13.5px; line-height: 1.55; }
@media (max-width: 700px) { .ak-es { grid-template-columns: minmax(0, 1fr); } .ak-es__tot { height: 72px; } .ak-es__row { grid-template-columns: 130px minmax(40px, 1fr) 30px; } .ak-fa { grid-template-columns: minmax(0, 1fr); } .ak-news li { grid-template-columns: minmax(0, 1fr); gap: 2px; } }
.ak-empty { color: var(--fg-muted); font-size: 13.5px; padding: 6px 0; }
.ak-mine { font-size: 11px; color: var(--accent); font-weight: 600; }
@media (max-width: 900px) { .ak-grid2 { grid-template-columns: minmax(0, 1fr); } .ak-own { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 767.98px) {
  .ak-page { padding: 12px 16px 24px; gap: 12px; }
  .ak-head h1 { display: none; }
  .ak-tabs { flex-wrap: nowrap; overflow-x: auto; margin: 0 -16px; padding: 0 12px; scrollbar-width: none; }
  .ak-tab { white-space: nowrap; }
  .ak-hot { grid-template-columns: minmax(0, 1fr); }
  .ak-tbl .ak-hide { display: none; }
  .ak-chips { display: flex; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; max-width: 100%; }
  .ak-chips button { white-space: nowrap; }
  .ak-filters { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px 8px; }
  .ak-filters .ak-input { grid-column: 1 / -1; }
  .ak-filters .ak-fl { display: grid; gap: 2px; font-size: 11px; }
  .ak-filters .ak-fl select { width: 100%; padding: 5px 4px; font-size: 13px; }
  .ak-filters .ak-link { grid-column: 1 / -1; justify-self: start; }
  .ak-card h2 { flex-wrap: wrap; row-gap: 2px; }
  .ak-card h2 small { flex-basis: 100%; }
  .ak-1r-co { max-width: 150px; }
  .ak-tbl--1r { font-size: 12.5px; }
}
`);

const AK_TABS = [
  { key: 'overzicht', label: 'Overzicht' },
  { key: 'alle', label: 'Alle aandelen' },
  { key: 'screenings', label: 'Dagelijkse screenings' },
  { key: 'hot', label: 'Hot aandelen' },
  { key: 'wachtlijst', label: 'Wachtlijst' },
  { key: 'afgevallen', label: 'Afgevallen' },
  { key: 'resultaten', label: 'Resultaten' },
  { key: 'selectie', label: 'Mijn selectie' },
  { key: 'werkwijze', label: 'Werkwijze' },
];
const AK_LIST_OF_TAB = { hot: 'hot', wachtlijst: 'wacht', afgevallen: 'afgevallen' };
const AK_PICK = { 'eigen-keuze': 'jouw keuze', groot: 'groot bedrijf', 'hoge-score': 'verwacht hoge score', willekeurig: 'willekeurig', goedkoop: 'goedkoop', 'gevallen-kwaliteit': 'gevallen kwaliteit', 'vrije-keuze': 'vrije keuze' };
const AK_LIST_LABEL = { hot: 'Hot aandelen', wacht: 'Wachtlijst', afgevallen: 'Afgevallen', gescreend: 'Gescreend' };
const AK_NET_BOVEN = 10;

// Scores komen uit app/aandelen-score.js (window.AkScoring), dezelfde code als scripts/aandelen.mjs.
// Kwaliteitsscore, koopscore en samen = √(kwaliteit × koop), alle drie 1–5; elk een gewogen gemiddelde van criteria uit de hele analyse.
const AK_HOT = (window.AkScoring && window.AkScoring.HOT_GRENS) || 4;
const akR1 = x => Math.round(x * 10) / 10;
// c = bedrijf (scores, fundamentals, methods, fair, koopgrens, tests). Geeft scores met kwaliteitsscore/koopscore/totaal en de uitsplitsing (calc).
function akCalcScores(c, price, kg) {
  if (!c || !c.scores || !window.AkScoring) return c ? c.scores || null : null;
  const s = window.AkScoring.scoresVoor(c, price, kg);
  Object.defineProperty(s, 'calc', { value: window.AkScoring.calc(c, price, kg), enumerable: false });
  return s;
}
// Een screening (bewaard moment) gerekend met de analyse van het bedrijf en de koers van die dag.
function akScrScores(s, companies) {
  const c = (companies || {})[s.ticker] || {};
  const base = { ...c, scores: s.scores || c.scores, fair: s.fair || c.fair, koopgrens: s.koopgrens > 0 ? s.koopgrens : c.koopgrens };
  return akCalcScores(base, s.price && s.price.value, base.koopgrens);
}

function akNum(v, d = 2) {
  if (v == null || !Number.isFinite(+v)) return '—';
  return (+v).toLocaleString('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d });
}
function akMoney(v, cur, privacy) {
  if (v == null || !Number.isFinite(+v)) return '—';
  const sym = { EUR: '€', USD: '$', GBP: '£', DKK: 'DKK ', CHF: 'CHF ', SEK: 'SEK ' }[cur] || (cur ? cur + ' ' : '');
  const a = Math.abs(+v);
  const d = a >= 1000 ? 0 : 2;
  return (v < 0 ? '−' : '') + sym + akNum(a, d);
}
function akPct(v, sign = true) {
  if (v == null || !Number.isFinite(+v)) return '—';
  return (sign && v > 0 ? '+' : v < 0 ? '−' : '') + akNum(Math.abs(v), 1) + '%';
}
function akDate(iso, withYear = false) {
  if (!iso) return '—';
  const d = new Date(String(iso).length <= 10 ? iso + 'T12:00:00' : iso);
  if (isNaN(d)) return String(iso);
  return d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) });
}
function akDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
const akDist = (px, kg) => (px > 0 && kg > 0 ? (px / kg - 1) * 100 : null);
const akStatus = d => (d == null ? null : d <= 0 ? 'onder koopgrens' : d <= AK_NET_BOVEN ? 'net erboven' : 'ruim erboven');
const akStatusTone = s => (s === 'onder koopgrens' ? 'onder' : s === 'net erboven' ? 'redelijk' : s === 'ruim erboven' ? 'over' : 'na');
const akVerdictTone = v => (v === 'onder' || v === 'redelijk' || v === 'over' ? v : 'na');

function AkPill({ tone, children, title }) { return <span className={'ak-pill ak-pill--' + (tone || 'na')} title={title}>{children}</span>; }
function AkCounts({ c }) {
  if (!c) return <span className="ak-meta">—</span>;
  return <span className="ak-cnt" title="Methoden onder / redelijk / over"><span className="o">{c.onder ?? 0}</span><i>/</i><span className="r">{c.redelijk ?? 0}</span><i>/</i><span className="v">{c.over ?? 0}</span></span>;
}
function AkSamen({ v, s }) {
  const x = s ? s.totaal : v && v.samen;
  if (x == null) return <span className="ak-samen ak-samen--na" title="Nog geen score">—</span>;
  return <span className="ak-samen" style={{ background: akScoreColor(x) }} title={`Score samen ${akNum(x, 1)} (hot vanaf ${akNum(AK_HOT, 1)})`}>{akNum(x, 1)}</span>;
}
function AkScores({ s }) {
  if (!s) return <span className="ak-meta">nog niet gescoord</span>;
  const f = v => (v == null ? '–' : akNum(v, 1));
  return (
    <span className="ak-sc" title="Kwaliteitsscore (hoe goed is het bedrijf) · koopscore (hoe aantrekkelijk is de koers nu) · samen">
      <span>Kwaliteit <b>{f(s.kwaliteitsscore)}</b></span><span>Koop <b style={{ color: s.koopscore != null ? akScoreColor(s.koopscore) : undefined }}>{f(s.koopscore)}</b></span><span>Samen <b>{f(s.totaal)}</b></span>
    </span>
  );
}

// Balk: bandbreedte van de gewogen waarde, de middenwaarde, de koopgrens (groen) en de koers (bol).
function AkRangeBar({ c, price, koopgrens }) {
  const f = c.fair || {};
  const vals = [price, f.low, f.high, f.mid, koopgrens].filter(v => v > 0);
  if (vals.length < 2) return null;
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = (hi - lo) * 0.12 || hi * 0.05;
  lo -= pad; hi += pad;
  const x = v => `${((v - lo) / (hi - lo)) * 100}%`;
  return (
    <div className="ak-bar" role="img" aria-label={`Koers ${akMoney(price, c.currency)}, waarde ${akMoney(f.low, c.currency)} tot ${akMoney(f.high, c.currency)}, koopgrens ${akMoney(koopgrens, c.currency)}`}>
      <div className="ak-bar__track" />
      {f.low > 0 && f.high > 0 && <div className="ak-bar__band" style={{ left: x(f.low), width: `calc(${x(f.high)} - ${x(f.low)})` }} title={`Waarde ${akMoney(f.low, c.currency)} – ${akMoney(f.high, c.currency)}`} />}
      {f.mid > 0 && <div className="ak-bar__mid" style={{ left: x(f.mid) }} title={`Gewogen waarde ${akMoney(f.mid, c.currency)}`} />}
      {koopgrens > 0 && <><div className="ak-bar__kg" style={{ left: x(koopgrens) }} /><span className="ak-bar__lbl ak-bar__lbl--kg" style={{ left: x(koopgrens) }}>koopgrens</span></>}
      {price > 0 && <><div className="ak-bar__px" style={{ left: x(price) }} /><span className="ak-bar__lbl" style={{ left: x(price) }}>koers</span></>}
    </div>
  );
}

// ---- gegevens ------------------------------------------------------------
function akClient(app) { return typeof getSupabaseClient === 'function' ? getSupabaseClient(app.supabaseConfig) : null; }

function useAkData(app) {
  const [st, setSt] = akUseState({ loading: true, error: null, data: null, own: null });
  const load = akUseCallback(async () => {
    const client = akClient(app);
    if (!client) { setSt(s => ({ ...s, loading: false, error: 'Geen synchronisatie ingesteld' })); return; }
    try {
      const [a, b] = await Promise.all([
        client.from('portfolio').select('data').eq('id', 'aandelen').maybeSingle(),
        client.from('portfolio').select('data').eq('id', 'aandelen-eigen').maybeSingle(),
      ]);
      if (a.error) throw a.error;
      setSt({ loading: false, error: null, data: (a.data && a.data.data) || null, own: (b.data && b.data.data) || { overrides: {} } });
    } catch (e) { setSt(s => ({ ...s, loading: false, error: String(e.message || e) })); }
  }, [app.supabaseConfig]); // eslint-disable-line
  akUseEffect(() => {
    load();
    const onVis = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVis);
    const t = setInterval(load, 5 * 60 * 1000);
    return () => { document.removeEventListener('visibilitychange', onVis); clearInterval(t); };
  }, [load]);
  const saveOwn = akUseCallback(async (ticker, patch) => {
    const client = akClient(app);
    if (!client) throw new Error('Geen synchronisatie');
    const cur = await client.from('portfolio').select('data').eq('id', 'aandelen-eigen').maybeSingle();
    const own = (cur.data && cur.data.data) || { overrides: {} };
    const ov = { ...(own.overrides || {}) };
    const next = { ...(ov[ticker] || {}), ...patch, at: new Date().toISOString() };
    Object.keys(next).forEach(k => { if (next[k] === '' || next[k] == null) delete next[k]; });
    if (Object.keys(next).filter(k => k !== 'at').length) ov[ticker] = next; else delete ov[ticker];
    const data = { ...own, overrides: ov };
    const { error } = await client.from('portfolio').upsert({ id: 'aandelen-eigen', data }, { onConflict: 'id' });
    if (error) throw error;
    setSt(s => ({ ...s, own: data }));
  }, [app.supabaseConfig]); // eslint-disable-line
  // Bovenliggende velden van 'aandelen-eigen' (wensen, nuScreenen): altijd vers lezen en dan schrijven.
  const saveOwnRoot = akUseCallback(async fn => {
    const client = akClient(app);
    if (!client) throw new Error('Geen synchronisatie');
    const cur = await client.from('portfolio').select('data').eq('id', 'aandelen-eigen').maybeSingle();
    if (cur.error) throw cur.error;
    const data = fn({ overrides: {}, ...((cur.data && cur.data.data) || {}) });
    const { error } = await client.from('portfolio').upsert({ id: 'aandelen-eigen', data }, { onConflict: 'id' });
    if (error) throw error;
    setSt(s => ({ ...s, own: data }));
  }, [app.supabaseConfig]); // eslint-disable-line
  return { ...st, reload: load, saveOwn, saveOwnRoot };
}

// Live koersen (Yahoo via de koersen-worker), elke minuut ververst zolang het scherm open is.
const akPxCache = new Map();
async function akQuote(sym) {
  const c = akPxCache.get(sym);
  if (c && Date.now() - c.at < 55000) return c.q;
  const u = `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=5m`;
  const r = await fetch(`${STOCK_API_URL}/via?u=${encodeURIComponent(u)}`);
  const j = await r.json();
  const m = j && j.chart && j.chart.result && j.chart.result[0] && j.chart.result[0].meta;
  if (!m || !(+m.regularMarketPrice > 0)) throw new Error('geen koers');
  let px = +m.regularMarketPrice, cur = m.currency;
  const raw = px, rawCur = cur, minor = cur === 'GBp' || cur === 'GBX' || cur === 'ZAc' || cur === 'ILA';
  if (cur === 'GBp' || cur === 'GBX') { px /= 100; cur = 'GBP'; } else if (cur === 'ZAc') { px /= 100; cur = 'ZAR'; } else if (cur === 'ILA') { px /= 100; cur = 'ILS'; }
  const q = { raw, rawCur, minor, value: px, currency: cur, asOf: m.regularMarketTime ? new Date(m.regularMarketTime * 1000).toISOString() : null, state: m.marketState || null };
  akPxCache.set(sym, { at: Date.now(), q });
  return q;
}
function useAkLive(tickers) {
  const key = tickers.join(',');
  const [live, setLive] = akUseState({});
  akUseEffect(() => {
    if (!tickers.length) return undefined;
    let alive = true;
    const run = async () => {
      const out = {};
      await Promise.all(tickers.map(async t => { try { out[t] = await akQuote(t); } catch (e) { /* koers blijft die van de taak */ } }));
      if (alive) setLive(prev => ({ ...prev, ...out }));
    };
    run();
    const t = setInterval(() => { if (document.visibilityState === 'visible') run(); }, 60000);
    return () => { alive = false; clearInterval(t); };
  }, [key]); // eslint-disable-line
  return live;
}

// Effectief beeld van een bedrijf: jouw aanpassing gaat voor, daarna de live koers.
function akView(c, own, live) {
  const o = (own && own.overrides && own.overrides[c.ticker]) || {};
  const list = o.list || c.list;
  const koopgrens = o.koopgrens > 0 ? +o.koopgrens : c.koopgrens;
  const lq = live && live[c.ticker];
  let price = lq ? lq.value : c.price && c.price.value;
  let currency = c.currency;
  if (lq && lq.minor) {   // pence/ZAc/agorot: kies de eenheid waarin de analyse staat (koopgrens of gewogen waarde)
    const ref = koopgrens > 0 ? koopgrens : (c.fair && c.fair.mid) || c.dcfBase;
    if (ref > 0 && Math.abs(Math.log(lq.raw / ref)) < Math.abs(Math.log(lq.value / ref))) { price = lq.raw; currency = lq.rawCur; } else currency = lq.currency;
  }
  const priceLive = !!lq && (lq.state === 'REGULAR' || (lq.asOf && Date.now() - Date.parse(lq.asOf) < 30 * 60 * 1000));
  const priceAt = lq ? lq.asOf : c.price && c.price.asOf;
  const dist = akDist(price, koopgrens);
  const scores = akCalcScores(c, price, koopgrens);
  return { ...c, currency, list, koopgrens, price, priceLive, priceAt, dist, scores, samen: scores ? scores.totaal : null, status: akStatus(dist), mine: o, hasMine: !!(o.list || o.koopgrens || o.note) };
}

function akPriceNote(v) {
  if (!v.price) return 'geen koers';
  if (v.priceLive) return 'live';
  return `niet live, koers van ${akDateTime(v.priceAt) || akDate(v.priceAt)}`;
}

// ---- schermen ------------------------------------------------------------
function AandelenScreen({ app }) {
  const r = app.route.params || {};
  const tab = r.tab || 'overzicht';
  const ak = useAkData(app);
  const data = ak.data;
  const companies = akUseMemo(() => Object.values((data && data.companies) || {}), [data]);
  const liveTickers = akUseMemo(() => {
    const own = ak.own;
    const set = new Set();
    companies.forEach(c => { const l = (own && own.overrides && own.overrides[c.ticker] && own.overrides[c.ticker].list) || c.list; if (l === 'hot' || l === 'wacht' || l === 'gescreend') set.add(c.ticker); });
    if (r.ticker) set.add(r.ticker);
    return [...set].sort();
  }, [companies, ak.own, r.ticker]);
  const live = useAkLive(liveTickers);
  const views = akUseMemo(() => companies.map(c => akView(c, ak.own, live)), [companies, ak.own, live]);
  const byList = l => views.filter(v => v.list === l);
  const go = p => app.navigate('/aandelen/' + p);
  const open = t => app.navigate('/aandelen/bedrijf/' + encodeURIComponent(t));

  if (ak.loading && !data) return <div className="ak-page"><div className="ak-empty">Laden…</div></div>;
  if (ak.error && !data) return <div className="ak-page"><div className="ak-empty">Kon de aandelenanalyse niet laden: {ak.error}</div></div>;
  if (!data) return <div className="ak-page"><div className="ak-empty">Nog geen analyses. De dagelijkse taak (18:30) vult dit scherm.</div></div>;

  if (r.ticker) {
    const v = views.find(x => x.ticker === r.ticker);
    return (
      <div className="ak-page">
        <button type="button" className="ak-back" onClick={() => (window.history.length > 1 ? window.history.back() : go('overzicht'))}><Icon name="chevron-left" size={15} />Terug</button>
        {v ? <AkDetail app={app} v={v} data={data} saveOwn={ak.saveOwn} /> : <AkMissing ticker={r.ticker} reload={ak.reload} />}
      </div>
    );
  }
  const openWensen = ((ak.own && ak.own.wensen) || []).filter(w => !akWishDone(w, companies)).length;
  const counts = { alle: views.length, selectie: openWensen || null, hot: byList('hot').length, wachtlijst: byList('wacht').length, afgevallen: byList('afgevallen').length, screenings: (data.screenings || []).length };
  return (
    <div className={"ak-page" + (tab === "alle" || tab === "screenings" || tab === "resultaten" ? " ak-page--wide" : "")}>
      <div className="ak-head">
        <div>
          <h1>Aandelen</h1>
          <p className="ak-lead">Elke dag om 18:30 25 nog nooit gescreende bedrijven, getoetst op duurzaamheid en AI-/quantumrisico en gewaardeerd met alle passende methoden. Laatst bijgewerkt {akDateTime(data.updatedAt)}.</p>
        </div>
        <AkNuKnop data={data} own={ak.own} companies={companies} saveOwnRoot={ak.saveOwnRoot} go={go} />
      </div>
      <nav className="ak-tabs" aria-label="Aandelen">
        {AK_TABS.map(t => (
          <button key={t.key} type="button" className="ak-tab" aria-current={tab === t.key ? 'page' : undefined} onClick={() => go(t.key)}>
            {t.label}{counts[t.key] != null && <small>{counts[t.key]}</small>}
          </button>
        ))}
      </nav>
      {tab === 'overzicht' && <AkOverzicht data={data} views={views} open={open} go={go} />}
      {tab === 'alle' && <><AkDekking data={data} compact /><AkAlle views={views} open={open} /></>}
      {tab === 'screenings' && <AkScreenings data={data} views={views} open={open} />}
      {tab === 'hot' && <AkHot views={byList('hot')} open={open} />}
      {tab === 'wachtlijst' && <AkWacht views={byList('wacht')} open={open} />}
      {tab === 'afgevallen' && <AkAfgevallen views={byList('afgevallen')} open={open} />}
      {tab === 'werkwijze' && <AkWerkwijze />}
      {tab === 'resultaten' && <AkResultaten data={data} open={open} />}
      {tab === 'selectie' && <AkSelectie own={ak.own} companies={companies} saveOwnRoot={ak.saveOwnRoot} open={open} />}
      <p className="ak-note">Dit is onderzoek, geen persoonlijk beleggingsadvies. Koersen via Yahoo Finance; "niet live" betekent de laatst bekende koers.</p>
    </div>
  );
}

// ---- eigen selectie en "Nu screenen" ----------------------------------------
// Een wens is afgehandeld zodra er een analyse is van ná het verzoek (zelfde ticker of requestedAs).
function akWishDone(w, companies) {
  const hits = companies.filter(c => c.ticker === w.ticker || c.requestedAs === w.ticker);
  const stamp = c => c.screenedAt || (c.lastScreened ? c.lastScreened + 'T23:59:59Z' : '');
  const best = hits.sort((a, b) => (stamp(b) > stamp(a) ? 1 : -1))[0];
  return best && stamp(best) >= (w.at || '') ? best : null;
}
function akNuState(data, own) {
  const at = own && own.nuScreenen && own.nuScreenen.at;
  if (!at) return null;
  const lastRun = ((data.runs || [])[0] || {}).at || '';
  if (lastRun >= at) return null;
  const claimed = !!(data.nuClaim && data.nuClaim.voor === at);
  return { at, claimed, claimAt: claimed ? data.nuClaim.at : null };
}
const akTime = iso => (iso ? new Date(iso).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) : '');

function AkNuKnop({ data, own, companies, saveOwnRoot, go }) {
  const [busy, setBusy] = akUseState(false);
  const [err, setErr] = akUseState(null);
  const st = akNuState(data, own);
  const open = ((own && own.wensen) || []).filter(w => !akWishDone(w, companies));
  const set = async val => {
    setBusy(true); setErr(null);
    try { await saveOwnRoot(o => ({ ...o, nuScreenen: val })); } catch (e) { setErr('Mislukt: ' + (e.message || e)); }
    setBusy(false);
  };
  const what = open.length ? `${Math.min(5, open.length)} uit je selectie` : '5 nieuwe aandelen';
  return (
    <div className="ak-nu">
      {st ? (
        <div className="ak-nu__st">
          <b>{st.claimed ? `Bezig sinds ${akTime(st.claimAt)}` : `Aangevraagd om ${akTime(st.at)}`}</b>
          <small>{st.claimed ? 'De analist is aan het werk; de resultaten verschijnen hier vanzelf.' : 'Wordt binnen een uur opgepakt.'}</small>
          {!st.claimed && <button type="button" className="ak-link" disabled={busy} onClick={() => set(null)}>Annuleren</button>}
        </div>
      ) : (
        <>
          <Button variant="primary" icon="search" disabled={busy} onClick={() => set({ at: new Date().toISOString() })} data-testid="ak-nu">Nu screenen</Button>
          <small className="ak-nu__what">{what}{!open.length && <> · <button type="button" className="ak-link" onClick={() => go('selectie')}>kies zelf</button></>}</small>
        </>
      )}
      {err && <small className="ak-nu__err">{err}</small>}
    </div>
  );
}

let akLijstCache = null;
function useAkLijst() {
  const [lijst, setLijst] = akUseState(akLijstCache);
  akUseEffect(() => {
    if (akLijstCache) return;
    fetch('app/aandelen-lijst.json?v=20261209b').then(r => r.json()).then(j => { akLijstCache = j.lijst || []; setLijst(akLijstCache); }).catch(() => setLijst([]));
  }, []);
  return lijst;
}
// Regio van een land in de keuzelijst (kolom land), voor de filters "Heel Europa" en "Heel Azië".
const AK_EUROPA = new Set(['Europa', 'VK', 'Duitsland', 'Zwitserland', 'Frankrijk', 'Zweden', 'Italië', 'Nederland', 'Spanje', 'Ierland', 'Denemarken', 'Polen', 'België', 'Noorwegen', 'Finland', 'Oostenrijk', 'Luxemburg', 'Portugal', 'Griekenland', 'Tsjechië', 'Hongarije', 'Roemenië', 'Jersey', 'Guernsey']);
const AK_AZIE = new Set(['China', 'Japan', 'India', 'Zuid-Korea', 'Taiwan', 'Hongkong', 'Singapore', 'Maleisië', 'Thailand', 'Indonesië', 'Vietnam', 'Filipijnen', 'Kazachstan']);
const akLandOk = (land, filter) => !filter || (filter === '_eu' ? AK_EUROPA.has(land) : filter === '_azie' ? AK_AZIE.has(land) : land === filter);
const akNorm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function AkSelectie({ own, companies, saveOwnRoot, open }) {
  const lijst = useAkLijst();
  const [q, setQ] = akUseState('');
  const [thema, setThema] = akUseState('');
  const [land, setLand] = akUseState('');
  const [remote, setRemote] = akUseState(null);
  const [msg, setMsg] = akUseState(null);
  const wensen = (own && own.wensen) || [];
  const wishOf = t => wensen.find(w => w.ticker === t);
  const compOf = t => companies.find(c => c.ticker === t || c.requestedAs === t);

  const save = async (fn, ok) => {
    setMsg('Opslaan…');
    try { await saveOwnRoot(o => ({ ...o, wensen: fn(o.wensen || []) })); setMsg(ok); } catch (e) { setMsg('Opslaan mislukt: ' + (e.message || e)); }
  };
  const add = (ticker, name) => save(ws => [...ws.filter(w => w.ticker !== ticker), { ticker, name, at: new Date().toISOString() }], `${name} staat in je selectie.`);
  const remove = ticker => save(ws => ws.filter(w => w.ticker !== ticker), 'Weggehaald.');

  const themas = akUseMemo(() => [...new Set((lijst || []).map(x => x[4]).filter(Boolean))].sort(), [lijst]);
  const landen = akUseMemo(() => [...new Set((lijst || []).map(x => x[2]).filter(Boolean))].sort(), [lijst]);
  const rows = akUseMemo(() => {
    const nq = akNorm(q.trim());
    return (lijst || []).filter(x => (!nq || akNorm(x[0]).includes(nq) || akNorm(x[1]).includes(nq))
      && (!thema || x[4] === thema) && akLandOk(x[2], land));
  }, [lijst, q, thema, land]);
  const zoekOveral = async () => {
    setRemote('laden');
    try { const r = await searchStocks(q.trim()); setRemote(r.filter(x => /equity|aandeel/i.test(x.type || 'Equity'))); }
    catch (e) { setRemote([]); setMsg('Zoeken mislukt: ' + (e.message || e)); }
  };

  const statusCell = (ticker, name) => {
    const w = wishOf(ticker);
    const c = compOf(ticker);
    const done = w ? akWishDone(w, companies) : null;
    if (w && !done) return <><AkPill tone="redelijk">In de wachtrij</AkPill> <button type="button" className="ak-link" onClick={() => remove(ticker)}>weghalen</button></>;
    if (c) return <><AkSamen s={c.scores} /> <button type="button" className="ak-link" onClick={() => open(c.ticker)}>{c.lastScreened ? `Gescreend ${akDate(c.lastScreened)} · ` : ''}{AK_LIST_LABEL[c.list] || c.list}</button> <button type="button" className="ak-link" onClick={() => add(ticker, name)}>opnieuw</button></>;
    return <Button size="sm" onClick={() => add(ticker, name)}>Toevoegen</Button>;
  };

  return (
    <>
      <section className="ak-card">
        <h2>Jouw selectie <small>deze bedrijven gaan altijd voor in de volgende screening (max. 5 per run, op de 25 plekken)</small></h2>
        {!wensen.length ? <p className="ak-meta">Nog niets gekozen. Zoek hieronder een bedrijf en klik op Toevoegen. Met "Nu screenen" bovenaan worden ze binnen een uur geanalyseerd; anders bij de dagelijkse run van 18:30.</p> : (
          <div className="ak-tbl-wrap"><table className="ak-tbl">
            <thead><tr><th>Bedrijf</th><th>Gekozen</th><th>Status</th><th /></tr></thead>
            <tbody>{[...wensen].sort((a, b) => (a.at > b.at ? -1 : 1)).map(w => {
              const done = akWishDone(w, companies);
              return (
                <tr key={w.ticker}>
                  <td><div className="ak-co"><b>{w.name}</b><small>{w.ticker}</small></div></td>
                  <td className="ak-meta">{akDateTime(w.at)}</td>
                  <td>{done ? <><AkSamen s={done.scores} /> <button type="button" className="ak-link" onClick={() => open(done.ticker)}>Gescreend {akDate(done.lastScreened)} · {AK_LIST_LABEL[done.list] || done.list}</button></> : <AkPill tone="redelijk">In de wachtrij</AkPill>}</td>
                  <td className="n"><button type="button" className="ak-link" onClick={() => remove(w.ticker)}>weghalen</button></td>
                </tr>
              );
            })}</tbody>
          </table></div>
        )}
        {msg && <div className="ak-meta" style={{ marginTop: 8 }}>{msg}</div>}
      </section>
      <section className="ak-card">
        <h2>Kies uit de lijst <small>{lijst ? `${lijst.length.toLocaleString('nl-NL')} aandelen wereldwijd (beurswaarde ≥ $5 mld) plus de vaste kandidatenlijst` : 'laden…'}</small></h2>
        <div className="ak-sel-f">
          <Input placeholder="Zoek op naam of ticker…" value={q} onChange={e => { setQ(e.target.value); setRemote(null); }} aria-label="Zoeken" />
          <Select value={land} onChange={e => setLand(e.target.value)} aria-label="Land">
            <option value="">Alle landen</option><option value="VS">VS</option><option value="_eu">Heel Europa</option><option value="_azie">Heel Azië</option>
            {landen.filter(l => l !== 'VS').map(l => <option key={l} value={l}>{l}</option>)}
          </Select>
          <Select value={thema} onChange={e => setThema(e.target.value)} aria-label="Thema">
            <option value="">Alle thema's</option>
            {themas.map(t => <option key={t} value={t}>{t.replace(/-/g, ' ')}</option>)}
          </Select>
        </div>
        <p className="ak-meta" style={{ margin: '8px 0' }}>
          {rows.length.toLocaleString('nl-NL')} gevonden{rows.length > 80 ? ', de grootste 80 worden getoond' : ''}. Thema = staat op de vaste kandidatenlijst (komt al door de harde eisen).
          {q.trim().length >= 2 && <> Niet gevonden? <button type="button" className="ak-link" onClick={zoekOveral}>Zoek "{q.trim()}" op alle beurzen</button></>}
        </p>
        {Array.isArray(remote) && (
          <div className="ak-tbl-wrap" style={{ marginBottom: 12 }}><table className="ak-tbl">
            <thead><tr><th>Alle beurzen</th><th>Beurs</th><th /></tr></thead>
            <tbody>{remote.length ? remote.map(x => (
              <tr key={x.symbol}><td><div className="ak-co"><b>{x.name}</b><small>{x.symbol}</small></div></td><td className="ak-meta">{x.exchange}</td><td className="n">{statusCell(x.symbol, x.name)}</td></tr>
            )) : <tr><td colSpan={3} className="ak-meta">Niets gevonden.</td></tr>}</tbody>
          </table></div>
        )}
        {remote === 'laden' && <p className="ak-meta">Zoeken…</p>}
        <div className="ak-tbl-wrap"><table className="ak-tbl">
          <thead><tr><th>Bedrijf</th><th>Land</th><th className="n">Beurswaarde</th><th className="ak-hide">Thema</th><th /></tr></thead>
          <tbody>{rows.slice(0, 80).map(x => (
            <tr key={x[0]}>
              <td><div className="ak-co"><b>{x[1]}</b><small>{x[0]}</small></div></td>
              <td>{x[2]}</td>
              <td className="n">{x[3] ? `$${akNum(x[3] >= 100 ? Math.round(x[3]) : x[3], x[3] >= 100 ? 0 : 1)} mld` : '—'}</td>
              <td className="ak-hide ak-meta">{x[4] ? x[4].replace(/-/g, ' ') : ''}</td>
              <td className="n">{statusCell(x[0], x[1])}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </section>
    </>
  );
}

// Onbekende ticker: misschien net door de taak toegevoegd; één keer opnieuw laden.
function AkMissing({ ticker, reload }) {
  const [tried, setTried] = akUseState(false);
  akUseEffect(() => { if (!tried) { setTried(true); reload(); } }, [ticker]); // eslint-disable-line
  return <div className="ak-empty">{tried ? `Bedrijf ${ticker} niet gevonden.` : 'Laden…'}</div>;
}

function AkOverzicht({ data, views, open, go }) {
  const run = (data.runs || [])[0];
  const top = views.filter(v => v.scores && v.scores.totaal != null).sort((a, b) => b.scores.totaal - a.scores.totaal).slice(0, 5);
  const hot = views.filter(v => v.list === 'hot').sort((a, b) => (b.samen ?? 0) - (a.samen ?? 0));
  const backUnder = views.filter(v => v.list !== 'hot' && v.list !== 'afgevallen' && !(v.mine && v.mine.list) && v.tests !== false && v.samen != null && v.samen >= AK_HOT);
  const dropOut = views.filter(v => v.list === 'hot' && !(v.mine && v.mine.list) && v.samen != null && v.samen < AK_HOT);
  return (
    <>
      <section className="ak-card">
        <h2>Vandaag <small>{run ? akDate(run.date, true) : ''}</small></h2>
        <p className="ak-sum">{run ? run.summary : 'Nog geen dagelijkse run.'}</p>
        {run && run.changes && run.changes.length > 0 && <ul className="ak-ul" style={{ marginTop: 8 }}>{run.changes.map((t, i) => <li key={i}>{t}</li>)}</ul>}
        {backUnder.length > 0 && (
          <div className="ak-alert" style={{ marginTop: 10 }}><Icon name="bell" size={16} />
            <span>{backUnder.map(v => `${v.name} (${akNum(v.samen, 1)})`).join(', ')} {backUnder.length === 1 ? 'heeft' : 'hebben'} met de live koers een score samen van {akNum(AK_HOT, 1)} of hoger. De taak zet {backUnder.length === 1 ? 'het' : 'ze'} bij de volgende koersronde in Hot aandelen.</span></div>
        )}
        {dropOut.length > 0 && (
          <div className="ak-alert" style={{ marginTop: 10 }}><Icon name="bell" size={16} />
            <span>{dropOut.map(v => `${v.name} (${akNum(v.samen, 1)})`).join(', ')} {dropOut.length === 1 ? 'zakt' : 'zakken'} met de live koers onder score samen {akNum(AK_HOT, 1)}. De taak zet {dropOut.length === 1 ? 'het' : 'ze'} bij de volgende koersronde op de wachtlijst.</span></div>
        )}
      </section>
      <AkDekking data={data} />
      <div className="ak-grid2">
        <section className="ak-card">
          <h2>Hot aandelen <small>score samen {akNum(AK_HOT, 1)} of hoger · met live koers</small></h2>
          {hot.length ? (
            <div className="ak-tbl-wrap"><table className="ak-tbl">
              <thead><tr><th>Bedrijf</th><th className="n">Samen</th><th className="n">Koers</th><th className="n">Koopgrens</th><th className="n">Afstand</th></tr></thead>
              <tbody>{hot.map(v => (
                <tr key={v.ticker} className="ak-click" onClick={() => open(v.ticker)}>
                  <td><div className="ak-co"><b>{v.name}</b><small>{v.ticker}</small></div></td>
                  <td className="n"><AkSamen v={v} /></td>
                  <td className="n">{akMoney(v.price, v.currency)}<div className="ak-meta">{v.priceLive ? 'live' : 'niet live'}</div></td>
                  <td className="n">{akMoney(v.koopgrens, v.currency)}{v.mine.koopgrens ? <div className="ak-mine">eigen</div> : null}</td>
                  <td className="n"><AkPill tone={akStatusTone(v.status)}>{akPct(v.dist)}</AkPill></td>
                </tr>))}</tbody>
            </table></div>
          ) : <div className="ak-empty">Geen hot aandelen.</div>}
          <button type="button" className="ak-back" style={{ marginTop: 10 }} onClick={() => go('hot')}>Alle hot aandelen <Icon name="chevron-right" size={14} /></button>
        </section>
        <section className="ak-card">
          <h2>Top 5 aller tijden <small>op score samen (kwaliteit × koop, met live koers)</small></h2>
          {top.length ? (
            <ol className="ak-top">{top.map(v => (
              <li key={v.ticker} onClick={() => open(v.ticker)}>
                <div className="ak-co--s"><AkSamen v={v} /><div className="ak-co"><b>{v.name}</b><small>{v.ticker} · {AK_LIST_LABEL[v.list] || v.list}</small></div></div>
                <AkScores s={v.scores} />
              </li>))}</ol>
          ) : <div className="ak-empty">Nog geen bedrijven met scores; die komen met de dagelijkse analyses.</div>}
        </section>
      </div>
    </>
  );
}

// Gedeelde filters op score (snelfilters, zoeken, lijst, minimum per score). Items hebben samen, scores, list, name, ticker, sector.
const AK_ALLE_PRESETS = [
  { k: 'alles', l: 'Alles', f: () => true },
  { k: 'hot', l: 'Samen ≥ 4', f: v => v.samen != null && v.samen >= AK_HOT },
  { k: 'bijna', l: 'Bijna hot (3,5–4)', f: v => v.samen != null && v.samen >= 3.5 && v.samen < AK_HOT },
  { k: 'teduur', l: 'Goed bedrijf, te duur', f: v => !!v.scores && v.scores.kwaliteitsscore >= 4 && v.scores.koopscore < 3 },
  { k: 'goedkoop', l: 'Goedkoop (koop ≥ 4)', f: v => !!v.scores && v.scores.koopscore >= 4 },
  { k: 'zwak', l: 'Zwakke kwaliteit (< 3)', f: v => !!v.scores && v.scores.kwaliteitsscore < 3 },
  { k: 'geen', l: 'Nog geen score', f: v => v.samen == null },
];
const AK_MINS = [null, 2, 2.5, 3, 3.5, 4, 4.5];
const akScoreVal = (v, k) => k === 'samen' ? v.samen : k === 'kwal' ? v.scores && v.scores.kwaliteitsscore : k === 'koop' ? v.scores && v.scores.koopscore : null;
function useAkScoreFilter(items, listLabel = 'Lijst') {
  const [q, setQ] = akUseState('');
  const [list, setList] = akUseState('');
  const [preset, setPreset] = akUseState('alles');
  const [min, setMin] = akUseState({ samen: null, kwal: null, koop: null });
  const filtered = akUseMemo(() => {
    const nq = akNorm(q.trim());
    const P = AK_ALLE_PRESETS.find(p => p.k === preset) || AK_ALLE_PRESETS[0];
    return items.filter(v => (!nq || akNorm(v.name || '').includes(nq) || akNorm(v.ticker || '').includes(nq) || akNorm(v.sector || '').includes(nq))
      && (!list || v.list === list) && P.f(v)
      && ['samen', 'kwal', 'koop'].every(k => min[k] == null || (akScoreVal(v, k) != null && akScoreVal(v, k) >= min[k])));
  }, [items, q, list, preset, min]);
  const actief = q || list || preset !== 'alles' || min.samen != null || min.kwal != null || min.koop != null;
  const minSel = (k, l) => (
    <label className="ak-fl">{l}
      <select value={min[k] == null ? '' : min[k]} onChange={e => setMin(m => ({ ...m, [k]: e.target.value === '' ? null : +e.target.value }))}>
        {AK_MINS.map(x => <option key={String(x)} value={x == null ? '' : x}>{x == null ? 'alle' : `≥ ${akNum(x, 1)}`}</option>)}
      </select>
    </label>
  );
  const ui = (
    <>
      <div className="ak-seg ak-seg--wrap ak-chips" role="group" aria-label="Snelfilter">
        {AK_ALLE_PRESETS.map(p => <button key={p.k} type="button" aria-pressed={preset === p.k} onClick={() => setPreset(p.k)}>{p.l} <small>{items.filter(p.f).length}</small></button>)}
      </div>
      <div className="ak-filters">
        <div className="ak-input"><Input placeholder="Zoek op naam, ticker of sector…" value={q} onChange={e => setQ(e.target.value)} aria-label="Zoeken" /></div>
        <label className="ak-fl">{listLabel}
          <select value={list} onChange={e => setList(e.target.value)}>
            <option value="">alle</option>{Object.entries(AK_LIST_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        {minSel('samen', 'Samen')}{minSel('kwal', 'Kwaliteit')}{minSel('koop', 'Koop')}
        {actief && <button type="button" className="ak-link" onClick={() => { setQ(''); setList(''); setPreset('alles'); setMin({ samen: null, kwal: null, koop: null }); }}>wis filters</button>}
      </div>
    </>
  );
  return [filtered, ui];
}
function useAkSort(rows, val, init) {
  const [sort, setSort] = akUseState(init);
  const sorted = akUseMemo(() => rows.slice().sort((a, b) => {
    const x = val(a, sort.k), y = val(b, sort.k);
    if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
    return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'nl')) * sort.dir;
  }), [rows, sort]); // eslint-disable-line
  const th = (k, l, opt = {}) => (
    <th key={k} className={[opt.n ? 'n' : '', opt.cls || ''].join(' ').trim() || undefined} aria-sort={sort.k === k ? (sort.dir > 0 ? 'ascending' : 'descending') : undefined}>
      <button type="button" onClick={() => setSort(s => ({ k, dir: s.k === k ? -s.dir : (opt.n || k === 'date' ? -1 : 1) }))}>{l}{sort.k === k ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}</button>
    </th>
  );
  return [sorted, th];
}
const akSc = x => (x == null ? <span className="ak-meta">—</span> : <b style={{ fontWeight: 650, color: akScoreColor(x) }}>{akNum(x, 1)}</b>);

// Dagelijkse screenings: elke analyse op één regel, te filteren op samen, kwaliteit en koop (op de dag van de analyse).
function AkScreenings({ data, open }) {
  const comps = data.companies || {};
  const items = akUseMemo(() => (data.screenings || []).map((s, i) => {
    const sc = akScrScores(s, comps);
    return { ...s, _i: i, scores: sc, samen: sc ? sc.totaal : null };
  }), [data.screenings, data.companies]); // eslint-disable-line
  const [filtered, filterUi] = useAkScoreFilter(items, 'Lijst toen');
  const val = (s, k) => k === 'price' ? (s.price && s.price.value) : k === 'fair' ? (s.fair && s.fair.mid) : k === 'counts' ? (s.counts ? (s.counts.onder || 0) - (s.counts.over || 0) : null)
    : k === 'samen' || k === 'kwal' || k === 'koop' ? akScoreVal(s, k) : k === 'ai' ? s.aiRisk : k === 'mos' ? (s.fair && s.fair.mid > 0 && s.price && s.price.value > 0 ? (s.fair.mid / s.price.value - 1) * 100 : null) : s[k];
  const [rows, th] = useAkSort(filtered, val, { k: 'date', dir: -1 });
  return (
    <section className="ak-card">
      <h2>Dagelijkse screenings <small>{rows.length} van {items.length} analyses · scores op de dag van de analyse · klik voor de volledige analyse</small></h2>
      {filterUi}
      <div className="ak-tbl-wrap"><table className="ak-tbl ak-tbl--1r">
        <thead><tr>
          {th('samen', 'Samen', { n: true, cls: 'ak-stick0' })}{th('name', 'Bedrijf', { cls: 'ak-stick1' })}
          {th('kwal', 'Kwaliteit', { n: true })}{th('koop', 'Koop', { n: true })}{th('date', 'Datum')}
          {th('price', 'Koers', { n: true })}{th('fair', 'Gewogen waarde', { n: true })}{th('mos', 'Marge', { n: true })}{th('koopgrens', 'Koopgrens', { n: true })}
          {th('counts', 'O / R / V', { n: true })}{th('ai', 'AI-risico')}{th('list', 'Lijst')}{th('sector', 'Sector', { cls: 'ak-hide' })}{th('country', 'Land', { cls: 'ak-hide' })}{th('oneLiner', 'Oordeel', { cls: 'ak-hide' })}
        </tr></thead>
        <tbody>{rows.map(s => {
          const px = s.price && s.price.value, mos = val(s, 'mos');
          return (
            <tr key={s.ticker + s.date + s._i} className="ak-click" onClick={() => open(s.ticker)}>
              <td className="n ak-stick0"><AkSamen s={s.scores} /></td>
              <td className="ak-stick1" title={s.pickReason || ''}><span className="ak-1r-co"><b>{s.name}</b> <small>{s.ticker}{AK_PICK[s.pick] ? ' · ' + AK_PICK[s.pick] : ''}</small></span></td>
              <td className="n">{akSc(s.scores && s.scores.kwaliteitsscore)}</td>
              <td className="n">{akSc(s.scores && s.scores.koopscore)}</td>
              <td>{akDate(s.date)}</td>
              <td className="n" title={s.price && s.price.live === false ? 'niet live' : 'live'}>{akMoney(px, s.currency)}</td>
              <td className="n" title={s.fair ? `bandbreedte ${akMoney(s.fair.low, s.currency)} – ${akMoney(s.fair.high, s.currency)}` : ''}>{s.fair ? akMoney(s.fair.mid, s.currency) : '—'}</td>
              <td className="n">{mos != null ? <span style={{ color: mos >= 0 ? 'var(--gain)' : 'var(--loss)' }}>{akPct(mos)}</span> : '—'}</td>
              <td className="n">{akMoney(s.koopgrens, s.currency)}</td>
              <td className="n"><AkCounts c={s.counts} /></td>
              <td>{s.aiRisk || '—'}</td>
              <td>{AK_LIST_LABEL[s.list] || s.list || '—'}</td>
              <td className="ak-hide"><span className="ak-ell" style={{ maxWidth: 200 }} title={s.sector || ''}>{s.sector || '—'}</span></td>
              <td className="ak-hide">{s.country || '—'}</td>
              <td className="ak-hide"><span className="ak-ell" style={{ maxWidth: 360 }} title={s.oneLiner || ''}>{s.oneLiner}</span></td>
            </tr>
          );
        })}
          {!rows.length && <tr><td colSpan={15} className="ak-empty">Geen analyses met deze filters.</td></tr>}
        </tbody>
      </table></div>
    </section>
  );
}

// Alle gescreende bedrijven met hun scores (live koers), te filteren en sorteren op elke score.
// Voortgang: hoeveel bedrijven uit de wereldlijst (app/aandelen-lijst.json) al een keer gescreend zijn.
const AK_PER_RUN = 25;
function AkDekking({ data, compact }) {
  const lijst = useAkLijst();
  const d = React.useMemo(() => (lijst && lijst.length && window.AkScoring && AkScoring.lijstDekking ? AkScoring.lijstDekking(lijst, data.companies || {}) : null), [lijst, data.companies]);
  if (!d) return null;
  const niet = (data.nietTeScreenen || []).length;
  const te = Math.max(0, d.totaal - d.gescreend - niet);
  const pct = x => (x * 100).toLocaleString('nl-NL', { maximumFractionDigits: x < 0.1 ? 1 : 0 }) + '%';
  const top = [100, 500, 1000].map(n => ({ n, k: d.bedrijven.slice(0, n).filter(g => g.gescreend).length }));
  const vandaag = ((data.runs || [])[0] || {});
  const dagen = Math.ceil(te / AK_PER_RUN);
  const duur = dagen > 60 ? `ongeveer ${Math.round(dagen / 30)} maanden` : `ongeveer ${dagen} dagen`;
  return (
    <section className={'ak-card ak-dek' + (compact ? ' ak-dek--c' : '')} data-testid="ak-dekking">
      <div className="ak-dek__head">
        <h2>Wereldlijst gescreend <small>beursgenoteerde bedrijven vanaf $5 mld beurswaarde, wereldwijd</small></h2>
        <div className="ak-dek__num"><b>{d.gescreend.toLocaleString('nl-NL')}</b> van {d.totaal.toLocaleString('nl-NL')} <span>({pct(d.gescreend / d.totaal)})</span></div>
      </div>
      <div className="ak-dek__bar" role="progressbar" aria-valuemin={0} aria-valuemax={d.totaal} aria-valuenow={d.gescreend}
        aria-label={`${d.gescreend} van ${d.totaal} bedrijven gescreend`}>
        <div style={{ width: `max(${(d.gescreend / d.totaal) * 100}%, 3px)` }} />
        {niet > 0 && <div className="ak-dek__niet" style={{ width: `${(niet / d.totaal) * 100}%` }} title={`${niet} niet te screenen`} />}
      </div>
      {!compact && (
        <div className="ak-dek__tops">{top.map(t => (
          <div key={t.n} className="ak-dek__top">
            <span>Grootste {t.n}</span>
            <div className="ak-dek__mini"><div style={{ width: `${(t.k / t.n) * 100}%` }} /></div>
            <b>{t.k}/{t.n}</b>
          </div>))}
        </div>
      )}
      <p className="ak-meta" style={{ margin: '8px 0 0' }}>
        Nog {te.toLocaleString('nl-NL')} te gaan; met {AK_PER_RUN} nieuwe bedrijven per dagelijkse run is dat {duur}.
        {niet > 0 ? ` ${niet} niet te screenen (niet beursgenoteerd of geen koers).` : ''}
        {d.buiten.length > 0 ? ` Plus ${d.buiten.length} gescreend buiten de lijst.` : ''}
        {vandaag.analysed && vandaag.analysed.length ? ` Laatste run (${akDate(vandaag.date)}): ${vandaag.analysed.length} geanalyseerd.` : ''}
      </p>
      {!compact && <p className="ak-meta" style={{ margin: '4px 0 0' }}>Per dagelijkse run: de 5 grootste bedrijven die nog nooit gescreend zijn, 10 willekeurig getrokken en 10 waarvan een hoge score wordt verwacht. Een bedrijf komt maar één keer aan de beurt; daarna volgt alleen nog de koers.</p>}
    </section>
  );
}

function AkAlle({ views, open }) {
  const [filtered, filterUi] = useAkScoreFilter(views);
  const val = (v, k) => k === 'samen' || k === 'kwal' || k === 'koop' ? akScoreVal(v, k)
    : k === 'dist' ? v.dist : k === 'name' ? v.name : k === 'list' ? (AK_LIST_LABEL[v.list] || v.list) : k === 'date' ? v.lastScreened || v.analysisDate : k === 'sector' ? v.sector : null;
  const [rows, th] = useAkSort(filtered, val, { k: 'samen', dir: -1 });
  const scored = views.filter(v => v.scores && v.scores.kwaliteitsscore != null && v.scores.koopscore != null);
  return (
    <>
      <section className="ak-card">
        <h2>Alle gescreende aandelen <small>{rows.length} van {views.length} · scores met de live koers · klik voor de analyse</small></h2>
        {filterUi}
        <div className="ak-tbl-wrap"><table className="ak-tbl ak-tbl--1r">
          <thead><tr>{th('samen', 'Samen', { n: true, cls: 'ak-stick0' })}{th('name', 'Bedrijf', { cls: 'ak-stick1' })}{th('kwal', 'Kwaliteit', { n: true })}{th('koop', 'Koop', { n: true })}{th('list', 'Lijst')}<th className="n">Koers</th>{th('dist', 'T.o.v. koopgrens', { n: true })}{th('date', 'Analyse')}{th('sector', 'Sector', { cls: 'ak-hide' })}</tr></thead>
          <tbody>{rows.map(v => (
            <tr key={v.ticker} className="ak-click" onClick={() => open(v.ticker)}>
              <td className="n ak-stick0"><AkSamen v={v} /></td>
              <td className="ak-stick1"><span className="ak-1r-co"><b>{v.name}</b> <small>{v.ticker}</small></span></td>
              <td className="n">{akSc(v.scores && v.scores.kwaliteitsscore)}</td>
              <td className="n">{akSc(v.scores && v.scores.koopscore)}</td>
              <td>{AK_LIST_LABEL[v.list] || v.list}</td>
              <td className="n" title={v.priceLive ? 'live' : 'niet live'}>{akMoney(v.price, v.currency)}</td>
              <td className="n">{v.dist != null ? <AkPill tone={akStatusTone(v.status)}>{akPct(v.dist)}</AkPill> : '—'}</td>
              <td className="ak-meta">{akDate(v.lastScreened || v.analysisDate)}{v.fundamentals ? '' : ' · oud'}</td>
              <td className="ak-hide"><span className="ak-ell" style={{ maxWidth: 240 }} title={v.sector || ''}>{v.sector || '—'}</span></td>
            </tr>))}
            {!rows.length && <tr><td colSpan={9} className="ak-empty">Geen bedrijven met deze filters.</td></tr>}
          </tbody>
        </table></div>
      </section>
      {scored.length > 0 && <AkKwalKoop rows={scored} hl={rows} open={open} />}
    </>
  );
}

function AkKwalKoop({ rows, hl, open }) {
  const ref = React.useRef(null);
  const [w, setW] = akUseState(640);
  akUseEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const ro = new ResizeObserver(e => setW(Math.max(280, e[0].contentRect.width))); ro.observe(el); return () => ro.disconnect();
  }, []);
  const [tip, setTip] = akUseState(null);
  const H = 320, pl = 34, pr = 12, pt = 10, pb = 30;
  const x = b => pl + ((b - 1) / 4) * (w - pl - pr), y = k => pt + (1 - (k - 1) / 4) * (H - pt - pb);
  const inSel = new Set(hl.map(v => v.ticker));
  const curve = [];
  for (let b = AK_HOT * AK_HOT / 5; b <= 5.0001; b += 0.05) curve.push(`${x(b).toFixed(1)},${y(Math.min(5, (AK_HOT * AK_HOT) / b)).toFixed(1)}`);
  return (
    <section className="ak-card">
      <h2>Kwaliteit tegenover koop <small>elke stip is een bedrijf · rechts van de lijn = score samen ≥ {akNum(AK_HOT, 1)} (hot)</small></h2>
      <div ref={ref} style={{ position: 'relative' }}>
        <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label="Kwaliteitsscore tegenover koopscore per bedrijf">
          {[1, 2, 3, 4, 5].map(t => <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={pt} y2={H - pb} stroke="var(--border)" strokeWidth="1" />
            <line x1={pl} x2={w - pr} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeWidth="1" />
            <text x={x(t)} y={H - pb + 16} fontSize="11" textAnchor="middle" fill="var(--fg-muted)">{t}</text>
            <text x={pl - 8} y={y(t) + 4} fontSize="11" textAnchor="end" fill="var(--fg-muted)">{t}</text>
          </g>)}
          <polyline points={curve.join(' ')} fill="none" stroke="var(--gain)" strokeWidth="1.5" strokeDasharray="5 4" />
          <text x={w - pr - 4} y={y(AK_HOT * AK_HOT / 5) - 6} fontSize="11" textAnchor="end" fill="var(--gain)">hot</text>
          <text x={(pl + w - pr) / 2} y={H - 2} fontSize="11" textAnchor="middle" fill="var(--fg-muted)">koopscore →</text>
          <text x={10} y={(pt + H - pb) / 2} fontSize="11" textAnchor="middle" fill="var(--fg-muted)" transform={`rotate(-90 10 ${(pt + H - pb) / 2})`}>kwaliteitsscore →</text>
          {rows.map(v => {
            const on = inSel.has(v.ticker);
            return <circle key={v.ticker} cx={x(v.scores.koopscore)} cy={y(v.scores.kwaliteitsscore)} r={on ? 6 : 4} fill={akScoreColor(v.samen)} opacity={on ? 0.95 : 0.25} stroke="var(--surface)" strokeWidth="1.5" style={{ cursor: 'pointer' }}
              onMouseEnter={() => setTip(v)} onMouseLeave={() => setTip(null)} onClick={() => open(v.ticker)}><title>{v.name}</title></circle>;
          })}
        </svg>
        {tip && <div className="ak-res-tip" style={{ left: Math.min(x(tip.scores.koopscore) + 10, w - 200), top: y(tip.scores.kwaliteitsscore) - 10 }}>
          <b>{tip.name}</b><div>kwaliteit {akNum(tip.scores.kwaliteitsscore, 1)} · koop {akNum(tip.scores.koopscore, 1)} · samen {akNum(tip.samen, 1)}</div></div>}
      </div>
      <p className="ak-note">Linksboven: goede bedrijven die te duur zijn (wachten op een betere koers). Rechtsonder: goedkoop maar matige kwaliteit (mogelijke waardeval). Rechtsboven, voorbij de lijn: hot. Stippen die door de filters vallen zijn vaag.</p>
    </section>
  );
}

function AkHot({ views, open }) {
  const list = views.slice().sort((a, b) => (b.samen ?? 0) - (a.samen ?? 0));
  if (!list.length) return <div className="ak-card ak-empty">Geen hot aandelen. Een bedrijf komt hier bij een score samen van {akNum(AK_HOT, 1)} of hoger (goed bedrijf én aantrekkelijke koers), als het door beide harde eisen komt.</div>;
  return (
    <>
      <div className="ak-hot">{list.map(v => (
        <button key={v.ticker} type="button" className="ak-hotc" onClick={() => open(v.ticker)}>
          <div className="ak-hotc__top">
            <div className="ak-co--s"><AkSamen v={v} /><div><div className="ak-hotc__name">{v.name}</div><div className="ak-meta">{v.ticker} · {v.sector || ''}</div></div></div>
            <div className="ak-hotc__px">{akMoney(v.price, v.currency)}<small>{akPriceNote(v)}</small></div>
          </div>
          <div className="ak-d-top"><AkPill tone={akStatusTone(v.status)}>{v.status || 'geen koers'}</AkPill><span className="ak-meta">{akPct(v.dist)} t.o.v. koopgrens</span>{v.hasMine && <span className="ak-mine">door jou aangepast</span>}</div>
          <AkRangeBar c={v} price={v.price} koopgrens={v.koopgrens} />
          <div className="ak-kv">
            <span>Koopgrens <b>{akMoney(v.koopgrens, v.currency)}</b></span>
            {v.fair && <span>Waarde <b>{akMoney(v.fair.mid, v.currency)}</b></span>}
            <span>AI/quantum <b>{(v.aiq && v.aiq.risk) || '—'}</b></span>
          </div>
          {v.scores && <div className="ak-kv"><AkScores s={v.scores} /></div>}
          {v.plan && v.plan.bijkopenTot ? <div className="ak-kv"><span>Bijkopen tot <b>{akMoney(v.plan.bijkopenTot, v.currency)}</b></span></div> : null}
          {(v.log || []).length > 0 && <ul className="ak-log">{v.log.slice(0, 2).map((l, i) => <li key={i}><time>{akDate(l.date)}</time><span>{l.text}</span></li>)}</ul>}
        </button>))}
      </div>
      <AkLegend />
    </>
  );
}
function AkLegend() {
  return (
    <div className="ak-legend">
      <span><i style={{ background: 'var(--ink)' }} />koers</span>
      <span><i style={{ background: 'color-mix(in oklab, var(--accent) 35%, transparent)' }} />bandbreedte gewogen waarde</span>
      <span><i style={{ background: 'var(--gain)', borderRadius: 1, width: 3 }} />koopgrens</span>
    </div>
  );
}

function AkWacht({ views, open }) {
  const list = views.slice().sort((a, b) => (b.samen ?? 0) - (a.samen ?? 0));
  return (
    <section className="ak-card">
      <h2>Wachtlijst <small>goede bedrijven met score samen onder {akNum(AK_HOT, 1)} · hoogste score bovenaan</small></h2>
      {list.length ? (
        <div className="ak-tbl-wrap"><table className="ak-tbl">
          <thead><tr><th>Bedrijf</th><th className="n">Samen</th><th className="n">Koers</th><th className="n">Koopgrens</th><th className="n">Afstand</th><th className="ak-hide">Waarom op de lijst</th></tr></thead>
          <tbody>{list.map(v => (
            <tr key={v.ticker} className="ak-click" onClick={() => open(v.ticker)}>
              <td><div className="ak-co"><b>{v.name}</b><small>{v.ticker}{v.hasMine ? ' · eigen' : ''}</small></div></td>
              <td className="n"><AkSamen v={v} /><div className="ak-meta">K {v.scores && v.scores.kwaliteitsscore != null ? akNum(v.scores.kwaliteitsscore, 1) : '–'} · B {v.scores && v.scores.koopscore != null ? akNum(v.scores.koopscore, 1) : '–'}</div></td>
              <td className="n">{akMoney(v.price, v.currency)}<div className="ak-meta">{v.priceLive ? 'live' : 'niet live'}</div></td>
              <td className="n">{akMoney(v.koopgrens, v.currency)}</td>
              <td className="n"><AkPill tone={akStatusTone(v.status)}>{akPct(v.dist)}</AkPill></td>
              <td className="ak-hide" style={{ minWidth: 240 }}>{v.oneLiner || v.listReason}</td>
            </tr>))}</tbody>
        </table></div>
      ) : <div className="ak-empty">De wachtlijst is leeg.</div>}
    </section>
  );
}

function AkAfgevallen({ views, open }) {
  const list = views.slice().sort((a, b) => String(b.listSince || '').localeCompare(String(a.listSince || '')));
  return (
    <section className="ak-card">
      <h2>Afgevallen <small>op duurzaamheid of AI-/quantumrisico</small></h2>
      {list.length ? (
        <div className="ak-tbl-wrap"><table className="ak-tbl">
          <thead><tr><th>Bedrijf</th><th className="n">Samen</th><th>Reden</th><th className="ak-hide">Sinds</th></tr></thead>
          <tbody>{list.map(v => (
            <tr key={v.ticker} className="ak-click" onClick={() => open(v.ticker)}>
              <td><div className="ak-co"><b>{v.name}</b><small>{v.ticker}</small></div></td>
              <td className="n"><AkSamen v={v} /></td>
              <td>{v.listReason || v.oneLiner}</td>
              <td className="ak-hide">{akDate(v.listSince)}</td>
            </tr>))}</tbody>
        </table></div>
      ) : <div className="ak-empty">Nog niets afgevallen.</div>}
    </section>
  );
}

// Uitleg per waarderingsmethode: wat de berekening doet en de formule.
const AK_METHOD_INFO = {
  dcf: { wat: 'Discounted cashflow: schat hoeveel geld het bedrijf de komende jaren overhoudt voor aandeelhouders (vrije kasstroom min aandelenbeloningen, "owner earnings") en rekent die toekomstige bedragen terug naar wat ze vandaag waard zijn. Geld over 10 jaar is minder waard dan geld nu; hoe hoger de disconteringsvoet (rente plus risicopremie), hoe lager de waarde. Na 10 jaar wordt een eindwaarde berekend met 2,5% eeuwige groei. Bear en bull zijn dezelfde som met somberdere en rooskleurigere aannames.',
    formule: 'Waarde = Σ OE(t) / (1 + r)^t  +  [OE(10) × (1 + g) / (r − g)] / (1 + r)^10, plus nettokas (of min nettoschuld), gedeeld door het aantal aandelen. OE = vrije kasstroom − SBC, r = disconteringsvoet, g = 2,5%.' },
  reverse_dcf: { wat: 'Draait de DCF om: in plaats van een waarde uit te rekenen, zoekt hij welke groei per jaar nodig is om de huidige koers te rechtvaardigen. Daarna is de vraag of die ingeprijsde groei realistisch is ten opzichte van wat het bedrijf in het verleden haalde en wat het zelf verwacht. Deze methode geeft geen koersdoel, maar is een controle.',
    formule: 'Zoek groei G zodat DCF-waarde(G) = huidige koers (zelfde disconteringsvoet en eindgroei als de DCF).' },
  epv: { wat: 'Earnings Power Value (Bruce Greenwald): wat is het bedrijf waard als het nooit meer groeit? Neemt de genormaliseerde winstkracht van nu (gemiddelde marge over een cyclus, na belasting) en deelt die door de kapitaalkosten. Ligt de koers ver boven de EPV, dan betaal je vooral voor toekomstige groei.',
    formule: 'EPV = genormaliseerde EBIT × (1 − belastingtarief) / kapitaalkosten, plus nettokas, gedeeld door het aantal aandelen.' },
  hist_multiples: { wat: 'Vergelijkt de huidige waardering (koers/winst, EV/EBITDA, koers/vrije kasstroom) met wat beleggers het bedrijf zelf de afgelopen 5 en 10 jaar gemiddeld (mediaan) betaalden. Keert de multiple terug naar dat gemiddelde, dan is dit de koers die daarbij hoort.',
    formule: 'Waarde = verwachte winst (of EBITDA, VKS) per aandeel × eigen 5- of 10-jaarsmediaan van die multiple.' },
  peers: { wat: 'Vergelijkt de multiples met 3–5 vergelijkbare concurrenten. Krijgt het bedrijf dezelfde waardering als zijn sectorgenoten, dan hoort daar deze koers bij. Verschillen in groei en kwaliteit worden in de aanname benoemd.',
    formule: 'Waarde = winst (of EBITDA) per aandeel × mediaan-multiple van de concurrenten.' },
  fcf_yield: { wat: 'Hoeveel vrije kasstroom krijg je per euro die je betaalt, vergeleken met een risicovrij alternatief? Als eis wordt de 10-jaars staatsrente plus 3% risicopremie gebruikt. De koers waarbij het VKS-rendement precies die eis haalt, is de waarde.',
    formule: 'VKS-rendement = vrije kasstroom per aandeel / koers. Waarde = VKS per aandeel / (10-jaarsrente + 3%).' },
  graham: { wat: 'Twee klassieke vuistregels van Benjamin Graham. De Graham-formule geeft een waarde op basis van winst en verwachte groei, gecorrigeerd voor de huidige rente. Het Graham-getal is een strengere bovengrens op basis van winst en eigen vermogen. Werkt slecht voor snelgroeiende of kapitaalarme bedrijven, dus telt licht mee.',
    formule: 'Graham-formule: V = WPA × (8,5 + 2g) × 4,4 / AAA-rente. Graham-getal: √(22,5 × WPA × boekwaarde per aandeel).' },
  peg: { wat: 'De methode van Peter Lynch: een redelijke K/W is ongeveer gelijk aan het groeipercentage van de winst. PEG = K/W gedeeld door groei; rond 1 is redelijk, onder 1 goedkoop, boven 2 duur. De waarde is de koers waarbij de PEG 1 zou zijn (soms aangepast voor dividend).',
    formule: 'PEG = (koers / winst per aandeel) / verwachte winstgroei in %. Waarde ≈ winst per aandeel × groei% (PEG = 1).' },
  ddm: { wat: 'Dividend discount model: de waarde van een aandeel is de contante waarde van alle toekomstige dividenden. Alleen zinvol bij bedrijven met een stabiel en voorspelbaar dividend.',
    formule: 'Gordon-groeimodel: V = dividend volgend jaar / (r − g), met r = vereist rendement en g = dividendgroei.' },
  residual_income: { wat: 'Voor banken, verzekeraars en brokers, waar vrije kasstroom weinig zegt. Een bank is meer waard dan haar boekwaarde als ze structureel meer rendement op eigen vermogen (ROE) haalt dan haar kapitaalkosten. Een redelijke koers/boekwaarde volgt uit dat verschil.',
    formule: 'Redelijke K/B = (ROE − g) / (r − g). Waarde = boekwaarde per aandeel × redelijke K/B (of: boekwaarde + contante waarde van de overwinst).' },
  sotp: { wat: 'Sum-of-the-parts: waardeert elk bedrijfsonderdeel apart, met een multiple die past bij dat soort bedrijf, en telt de delen op. Daarna gaan de schulden eraf en komen belangen in andere bedrijven erbij. Nuttig bij conglomeraten met heel verschillende onderdelen.',
    formule: 'Waarde = Σ (EBITDA of winst segment × passende multiple) − nettoschuld + deelnemingen, gedeeld door het aantal aandelen.' },
  extern: { wat: 'Geen eigen berekening: het gemiddelde koersdoel van analisten (vaak 12 maanden vooruit) en de fair value van Morningstar, als die te vinden is. Dient als vergelijking met de eigen methoden.',
    formule: 'Gemiddelde van de gepubliceerde koersdoelen; Morningstar fair value apart vermeld.' },
  fcff_wacc: { wat: 'De klassieke DCF uit het CFA- en Damodaran-handboek: neemt de vrije kasstroom van de hele onderneming (voor rente, voor schuldeisers én aandeelhouders) en rekent die terug met de WACC, de gewogen kosten van eigen vermogen en schuld. Van de ondernemingswaarde gaat de nettoschuld af; wat overblijft is van de aandeelhouders. Controleert de DCF op owner earnings met een andere route.',
    formule: 'FCFF = EBIT × (1 − belasting) + afschrijvingen − capex − Δwerkkapitaal. WACC = E/V × (rf + β × marktpremie) + D/V × rente × (1 − belasting). Waarde = [Σ FCFF(t)/(1+WACC)^t + eindwaarde] − nettoschuld, gedeeld door het aantal aandelen.' },
  fcfe: { wat: 'Free cash flow to equity: de kasstroom die na investeringen, rente en netto aflossingen echt voor aandeelhouders overblijft, verdisconteerd met de kosten van eigen vermogen. Past bij volwassen bedrijven met een stabiele schuld en bij financiële bedrijven.',
    formule: 'FCFE = nettowinst + afschrijvingen − capex − Δwerkkapitaal + netto nieuwe schuld. Waarde = Σ FCFE(t)/(1 + ke)^t + eindwaarde, met ke = rf + β × marktpremie.' },
  eva: { wat: 'Economic Value Added: een bedrijf schept alleen waarde als het rendement op geïnvesteerd kapitaal (ROIC) hoger is dan de kapitaalkosten (WACC). De waarde is het geïnvesteerde kapitaal plus de contante waarde van alle toekomstige overwinst. Laat zien hoeveel van de waarde uit de moat komt.',
    formule: 'EVA(t) = (ROIC − WACC) × geïnvesteerd kapitaal. Ondernemingswaarde = geïnvesteerd kapitaal + Σ EVA(t)/(1 + WACC)^t; daarna min nettoschuld, gedeeld door het aantal aandelen.' },
  scenario: { wat: 'Kansgewogen scenario\'s: in plaats van één verhaal worden drie (of meer) toekomsten doorgerekend, elk met een eigen kans. De verwachte waarde is het gewogen gemiddelde. Handig bij grote onzekerheid, zoals een turnaround of een bedrijf dat nog moet bewijzen dat zijn groei winstgevend wordt.',
    formule: 'Waarde = Σ kans(scenario) × waarde(scenario), bijv. 25% × bear + 50% × basis + 25% × bull.' },
  ev_sales: { wat: 'Voor jonge groeibedrijven zonder stabiele winst: vergelijkt de ondernemingswaarde per euro omzet met concurrenten, gecorrigeerd voor groei en marge via de Rule of 40 (omzetgroei% + VKS-marge% hoort ≥ 40 te zijn). Wie beter scoort op de Rule of 40 verdient een hogere EV/omzet.',
    formule: 'Waarde = (omzet × passende EV/omzet − nettoschuld) / aantal aandelen. Rule of 40 = omzetgroei % + VKS-marge %.' },
  overname: { wat: 'Wat zou een overnemer betalen? Kijkt naar de multiples (meestal EV/EBITDA of EV/omzet) die bij recente overnames in dezelfde sector zijn betaald. Die liggen vaak hoger dan beursmultiples door de controlepremie. Geeft een plafond of een bodem voor de waarde.',
    formule: 'Waarde = (EBITDA × mediaan transactie-EV/EBITDA − nettoschuld) / aantal aandelen.' },
  nav: { wat: 'Activabenadering: wat zijn de bezittingen min de schulden waard? Bij holdings telt de beurswaarde van de belangen, bij vastgoed de taxatiewaarde, bij cyclische bedrijven de vervangingswaarde van fabrieken of de liquidatiewaarde als bodem. De koers ligt vaak met een korting of premie ten opzichte van de NAV.',
    formule: 'NAV = Σ marktwaarde van de activa − schulden (en eventueel latente belastingen), gedeeld door het aantal aandelen.' },
  rnpv: { wat: 'Risk-adjusted NPV voor bedrijven met een pijplijn, zoals biotech en farma: elk middel in ontwikkeling krijgt een contante waarde als het slaagt, vermenigvuldigd met de kans dat het de markt haalt (per fase van klinisch onderzoek). Dit is een vorm van optiewaardering (Damodaran: contingent claim).',
    formule: 'rNPV = Σ per product [kans op goedkeuring × contante waarde van de kasstromen − contante waarde van de ontwikkelkosten] + kas − schuld.' },
};

// Indeling (Damodaran / CFA) en wanneer elke methode wordt gebruikt; ook voor de tab Werkwijze.
const AK_METHOD_META = {
  dcf: { groep: 'Intrinsiek – kasstroom', naam: 'DCF op owner earnings (VKS − SBC)', wanneer: 'Bijna altijd: bedrijven met een positieve, voorspelbare vrije kasstroom.' },
  fcff_wacc: { groep: 'Intrinsiek – kasstroom', naam: 'DCF op FCFF met WACC', wanneer: 'Bedrijven met schuld of een wisselende kapitaalstructuur; tweede DCF-route.' },
  fcfe: { groep: 'Intrinsiek – kasstroom', naam: 'Free cash flow to equity', wanneer: 'Volwassen bedrijven met stabiele schuld, financiële bedrijven.' },
  ddm: { groep: 'Intrinsiek – kasstroom', naam: 'Dividend discount model', wanneer: 'Stabiele dividendbetalers, banken, nutsbedrijven.' },
  scenario: { groep: 'Intrinsiek – kasstroom', naam: "Kansgewogen scenario's", wanneer: 'Grote onzekerheid: jonge groei, turnaround, biotech.' },
  reverse_dcf: { groep: 'Intrinsiek – kasstroom', naam: 'Reverse DCF', wanneer: 'Altijd, als controle: welke groei zit er in de koers?' },
  epv: { groep: 'Intrinsiek – winst', naam: 'Earnings Power Value', wanneer: 'Winstgevende bedrijven, cyclische bedrijven (op midcyclus-marge).' },
  residual_income: { groep: 'Intrinsiek – winst', naam: 'Residual income / K/B vs ROE', wanneer: 'Banken, verzekeraars, brokers, beurzen.' },
  eva: { groep: 'Intrinsiek – winst', naam: 'Economic Value Added', wanneer: 'Kapitaalintensieve bedrijven; laat de waarde van de moat zien.' },
  hist_multiples: { groep: 'Relatief', naam: 'Historische multiples', wanneer: 'Bedrijven met een lange, stabiele geschiedenis.' },
  peers: { groep: 'Relatief', naam: 'Peer-multiples', wanneer: 'Bijna altijd, met 3–5 echt vergelijkbare concurrenten.' },
  ev_sales: { groep: 'Relatief', naam: 'EV/omzet en Rule of 40', wanneer: 'Jonge groeibedrijven zonder stabiele winst.' },
  overname: { groep: 'Relatief', naam: 'Overnamewaarde', wanneer: 'Sectoren met veel overnames; plafond of bodem.' },
  nav: { groep: 'Activa', naam: 'NAV / intrinsieke boekwaarde', wanneer: 'Holdings, vastgoed, grondstoffen, bodem bij cyclische bedrijven.' },
  sotp: { groep: 'Activa', naam: 'Sum-of-the-parts', wanneer: 'Conglomeraten met zeer verschillende onderdelen.' },
  rnpv: { groep: 'Opties (contingent claim)', naam: 'Risicogewogen NPV van de pijplijn', wanneer: 'Biotech en farma met middelen in ontwikkeling.' },
  fcf_yield: { groep: 'Vuistregels', naam: 'VKS-rendement vs rente + 3%', wanneer: 'Kasstroomrijke bedrijven; licht gewogen.' },
  graham: { groep: 'Vuistregels', naam: 'Graham-formule en Graham-getal', wanneer: 'Stabiele, kapitaalintensieve bedrijven; licht gewogen.' },
  peg: { groep: 'Vuistregels', naam: 'Lynch / PEG', wanneer: 'Groeibedrijven met voorspelbare winstgroei; licht gewogen.' },
  extern: { groep: 'Extern', naam: 'Analistenkoersdoel en Morningstar', wanneer: 'Altijd, ter vergelijking; weegt 0–10%.' },
};
const AK_TYPE_LABEL = { 'kwaliteit-groei': 'kwaliteit en groei', 'jonge-groei': 'jonge groei', cyclisch: 'cyclisch', 'volwassen-dividend': 'volwassen dividendbetaler', financieel: 'financieel', 'holding-vastgoed': 'holding / vastgoed', 'biotech-pijplijn': 'biotech / pijplijn', turnaround: 'turnaround' };
const AK_TYPE_WEGING = [
  ['kwaliteit-groei', 'DCF 25 · FCFF/WACC 15 · scenario 10 · EPV 10 · historische multiples 20 · peers 10 · PEG/VKS-rendement 5 · extern 5'],
  ['jonge-groei', 'DCF met margepad 35 · scenario 20 · EV/omzet + Rule of 40 25 · peers 10 · extern 10'],
  ['cyclisch', 'op midcyclus-winst: EPV 20 · historische multiples 25 · peers EV/EBITDA 15 · DCF 20 · NAV/vervangingswaarde 15 · extern 5'],
  ['volwassen-dividend', 'DDM 20 · FCFE 15 · DCF 25 · VKS-rendement 10 · historische multiples 20 · peers 5 · extern 5'],
  ['financieel', 'residual income 35 · K/B vs ROE 25 · DDM 20 · peers K/W 15 · extern 5'],
  ['holding-vastgoed', 'NAV / sum-of-the-parts 50 · DDM of FCFE 20 · historische korting op NAV 20 · extern 10'],
  ['biotech-pijplijn', 'rNPV 50 · scenario 25 · peers 15 · extern 10'],
  ['turnaround', 'scenario 40 · NAV als bodem 20 · EPV 20 · peers 15 · extern 5'],
];
const AK_TOETS_INFO = {
  piotroski: { naam: 'Piotroski F-score', wat: 'Negen ja/nee-punten over winstgevendheid, schuld en efficiëntie (ROA positief en gestegen, kasstroom positief en hoger dan de winst, minder schuld, betere liquiditeit, geen nieuwe aandelen, hogere brutomarge en omloopsnelheid). 8–9 is sterk, 0–3 zwak.' },
  altmanZ: { naam: 'Altman Z-score', wat: 'Kans op financiële nood binnen 2 jaar uit vijf verhoudingen (werkkapitaal, ingehouden winst, EBIT, beurswaarde t.o.v. schuld, omzet, alles t.o.v. de activa). Boven 2,99 veilig, 1,81–2,99 grijs, onder 1,81 nood. Niet voor banken en verzekeraars.' },
  beneishM: { naam: 'Beneish M-score', wat: 'Signaleert mogelijke winstmanipulatie met acht verhoudingen (o.a. snelgroeiende debiteuren, dalende marges, geactiveerde kosten, accruals). Onder −1,78 geen signaal; erboven verder uitzoeken.' },
  accruals: { naam: 'Accruals (Sloan)', wat: 'Welk deel van de winst niet als kasgeld binnenkomt: (nettowinst − operationele kasstroom) / gemiddelde activa. Laag of negatief is goed; boven 10% is de winst van lage kwaliteit.' },
};

function AkMethodRow({ m, v, cur }) {
  const [open, setOpen] = akUseState(false);
  const vs = m.value > 0 && v.price > 0 ? (m.value / v.price - 1) * 100 : (m.vsPrice ?? null);
  const info = AK_METHOD_INFO[m.key] || null;
  const calc = Array.isArray(m.calc) ? m.calc : (typeof m.calc === 'string' ? m.calc.split('\n') : []);
  return (
    <>
      <tr className={'ak-click ak-mrow' + (open ? ' is-open' : '')} onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <td style={{ minWidth: 160 }}><b style={{ fontWeight: 600 }}><span className="ak-caret" aria-hidden="true">{open ? '▾' : '▸'}</span>{m.name}</b>{m.bear != null && m.bull != null ? <div className="ak-meta">bear {akMoney(m.bear, cur)} · bull {akMoney(m.bull, cur)}</div> : null}{m.impliedGrowth != null ? <div className="ak-meta">ingeprijsde groei {akPct(m.impliedGrowth, false)} per jaar</div> : null}</td>
        <td className="n">{m.value != null ? akMoney(m.value, cur) : '—'}</td>
        <td className="n">{akPct(vs)}</td>
        <td className="n">{m.weight != null ? m.weight + '%' : '—'}</td>
        <td>{m.verdict ? <AkPill tone={akVerdictTone(m.verdict)}>{m.verdict}</AkPill> : '—'}</td>
        <td className="ak-hide" style={{ minWidth: 240 }}>{m.assumption || ''}</td>
      </tr>
      {open && (
        <tr className="ak-mdet"><td colSpan={6}>
          {info && <><h3>Wat deze methode doet</h3><p>{info.wat}</p>{AK_METHOD_META[m.key] && <p className="ak-meta">{AK_METHOD_META[m.key].groep} · {AK_METHOD_META[m.key].wanneer}</p>}<h3>Formule</h3><p className="ak-formula">{info.formule}</p></>}
          <h3>Berekening voor {v.name}</h3>
          {calc.length > 0 && <ol className="ak-calc">{calc.map((l, i) => <li key={i}>{l}</li>)}</ol>}
          {m.assumption && <p>{calc.length ? <b>Aannames: </b> : null}{m.assumption}</p>}
          {m.value != null && <p><b>Uitkomst:</b> {akMoney(m.value, cur)} per aandeel{m.bear != null && m.bull != null ? ` (bear ${akMoney(m.bear, cur)}, bull ${akMoney(m.bull, cur)})` : ''}{vs != null ? `, ${akPct(vs)} t.o.v. de koers van ${akMoney(v.price, cur)}` : ''} → <b>{m.verdict || '—'}</b>.</p>}
          {!calc.length && <p className="ak-note">De stap-voor-stapberekening met alle tussenuitkomsten wordt bewaard vanaf de volgende analyse van dit bedrijf; hierboven staan de gebruikte aannames.</p>}
        </td></tr>
      )}
    </>
  );
}

// ---- eindscore en fundamentele analyse (bedrijfspagina) ----------------------
const akOordeelTone = o => (o === 'goed' || o === 'sterk' || o === 'breed' || o === 'positief' || o === 'sterker' ? 'onder' : o === 'neutraal' || o === 'redelijk' || o === 'smal' || o === 'stabiel' ? 'redelijk' : o === 'zwak' || o === 'geen' || o === 'negatief' || o === 'zwakker' ? 'over' : 'na');
const akScoreTone = x => (x == null ? 'na' : x >= 3.75 ? 'onder' : x >= 2.75 ? 'redelijk' : 'over');

function AkCritTable({ rows, groepen }) {
  return (
    <div className="ak-tbl-wrap"><table className="ak-tbl ak-crit">
      <thead><tr><th>Criterium</th><th className="n">Gewicht</th><th className="n">Score</th><th>Waarop gebaseerd</th></tr></thead>
      <tbody>{rows.map(r => (
        <tr key={r.key} className={r.v == null ? 'ak-crit--na' : ''}>
          <td><b style={{ fontWeight: 600 }}>{r.label}</b>{groepen && r.groep ? <small>{r.groep}</small> : null}</td>
          <td className="n">{r.w}%{r.v != null && Math.abs(r.wEff - r.w) >= 0.5 ? <small>telt {akNum(r.wEff, 0)}%</small> : null}</td>
          <td className="n"><span className="ak-crit__v" style={{ color: r.v != null ? akScoreColor(r.v) : undefined }}>{r.v != null ? akNum(r.v, 1) : '–'}</span></td>
          <td style={{ minWidth: 220 }}>{r.v != null ? r.d : 'ontbreekt in deze analyse (telt niet mee)'}<small>{r.wat}</small></td>
        </tr>))}</tbody>
    </table></div>
  );
}
function AkEindscore({ v }) {
  const s = v.scores;
  if (!s) return null;
  const calc = s.calc;
  const uitleg = v.scoreUitleg || {};
  const f1 = x => (x == null ? '–' : akNum(x, 1));
  const Big = ({ label, x, sub }) => (
    <div className="ak-big3__c"><small>{label}</small><b style={{ color: x != null ? akScoreColor(x) : undefined }}>{f1(x)}</b><span>{sub}</span></div>
  );
  const ontbreekt = calc ? calc.kwaliteit.rows.filter(r => r.v == null).length + calc.koop.rows.filter(r => r.v == null).length : 0;
  const oordelen = ['bedrijfsvoering', 'financieel', 'toekomst', 'duurzaamheid', 'aiq'].filter(k => uitleg[k]);
  const lbl = { bedrijfsvoering: 'Bedrijfsvoering', financieel: 'Financiële kwaliteit', toekomst: 'Toekomst', duurzaamheid: 'Duurzaamheid', aiq: 'AI-/quantumbestendig' };
  return (
    <section className="ak-card">
      <h2>Scores <small>alles op een schaal van 1 tot 5 · hot vanaf samen {akNum(AK_HOT, 1)}</small></h2>
      <div className="ak-big3">
        <Big label="Kwaliteitsscore" x={s.kwaliteitsscore} sub="hoe goed is het bedrijf" />
        <Big label="Koopscore" x={s.koopscore} sub="hoe aantrekkelijk is de koers nu" />
        <Big label="Samen" x={s.totaal} sub={`√(kwaliteit × koop)${s.totaal != null ? (s.totaal >= AK_HOT ? ' · hot' : ` · ${akNum(AK_HOT - s.totaal, 1)} onder hot`) : ''}`} />
      </div>
      {calc && <>
        <h3 className="ak-h3">Kwaliteitsscore {f1(s.kwaliteitsscore)} = gewogen gemiddelde van</h3>
        <AkCritTable rows={calc.kwaliteit.rows} groepen />
        <h3 className="ak-h3">Koopscore {f1(s.koopscore)} = gewogen gemiddelde van <small style={{ fontWeight: 400 }}>(met de {v.priceLive ? 'live ' : ''}koers {akMoney(v.price, v.currency)})</small></h3>
        <AkCritTable rows={calc.koop.rows} />
        <p className="ak-note" style={{ marginTop: 8 }}>Samen = √({f1(s.kwaliteitsscore)} × {f1(s.koopscore)}) = {f1(s.totaal)}: het meetkundig gemiddelde, zodat beide goed moeten zijn. Hot aandelen: samen {akNum(AK_HOT, 1)} of hoger en door beide harde eisen. {ontbreekt ? `${ontbreekt} criteria ontbreken in deze analyse; de overige tellen naar verhouding zwaarder ("telt …%"). Een heranalyse vult ze aan.` : ''}</p>
      </>}
      {oordelen.length > 0 && <>
        <h3 className="ak-h3">Toelichting van de analist bij de oordelen</h3>
        <ul className="ak-ul">{oordelen.map(k => <li key={k}><b>{lbl[k]} {s[k] != null ? akNum(s[k], Number.isInteger(+s[k]) ? 0 : 1) : ''}:</b> {uitleg[k]}</li>)}</ul>
      </>}
    </section>
  );
}

function AkFundamentals({ v, f }) {
  const b = f.bedrijfsvoering || {};
  const moat = b.moat || {};
  const mg = b.management || {};
  const cijfers = Array.isArray(f.cijfers) ? f.cijfers : [];
  const groepen = [...new Set(cijfers.map(c => c.groep || 'Overig'))];
  const toetsen = f.toetsen || {};
  const nieuws = Array.isArray(f.nieuws) ? f.nieuws.slice().sort((a, b2) => String(b2.date || '').localeCompare(String(a.date || ''))) : [];
  const seg = Array.isArray(b.segmenten) ? b.segmenten : [];
  const fmtNum = x => (x == null ? '—' : typeof x === 'number' ? akNum(x, Number.isInteger(x) ? 0 : 1) : x);
  return (
    <>
      <section className="ak-card">
        <h2>Fundamentele analyse <small>bedrijfsvoering, cijfers, toetsen en nieuws</small></h2>
        {f.conclusie && <p className="ak-prose"><b>Kernthese:</b> {f.conclusie}</p>}
        <div className="ak-fa">
          {b.model && <div><h3>Verdienmodel</h3><p className="ak-prose">{b.model}</p></div>}
          {(moat.sterkte || moat.uitleg) && <div><h3>Moat {moat.sterkte && <AkPill tone={akOordeelTone(moat.sterkte)}>{moat.sterkte}</AkPill>} {moat.trend && <AkPill tone={akOordeelTone(moat.trend)}>{moat.trend}</AkPill>}</h3>
            {(moat.bronnen || []).length > 0 && <p className="ak-meta">Bronnen: {moat.bronnen.join(', ')}</p>}
            {moat.uitleg && <p className="ak-prose">{moat.uitleg}</p>}</div>}
          {b.concurrentie && <div><h3>Concurrentie</h3><p className="ak-prose">{b.concurrentie}</p></div>}
          {(mg.oordeel || mg.uitleg) && <div><h3>Management {mg.oordeel && <AkPill tone={akOordeelTone(mg.oordeel)}>{mg.oordeel}</AkPill>}</h3>
            {mg.insiderPct != null && <p className="ak-meta">Insiderbezit {akNum(mg.insiderPct, 1)}%</p>}
            {mg.uitleg && <p className="ak-prose">{mg.uitleg}</p>}</div>}
          {b.kapitaalallocatie && <div><h3>Kapitaalallocatie</h3><p className="ak-prose">{b.kapitaalallocatie}</p></div>}
          {b.klantenEnCyclus && <div><h3>Klanten en cyclus</h3><p className="ak-prose">{b.klantenEnCyclus}</p></div>}
        </div>
        {seg.length > 0 && (
          <div className="ak-tbl-wrap" style={{ marginTop: 12 }}><table className="ak-tbl">
            <thead><tr><th>Segment</th><th className="n">Omzetaandeel</th><th className="n">Groei</th><th className="n">Marge</th></tr></thead>
            <tbody>{seg.map((x, i) => <tr key={i}><td>{x.naam}</td><td className="n">{x.omzetPct != null ? akNum(x.omzetPct, 0) + '%' : '—'}</td><td className="n">{x.groei != null ? akPct(x.groei) : '—'}</td><td className="n">{x.marge != null ? akNum(x.marge, 1) + '%' : '—'}</td></tr>)}</tbody>
          </table></div>
        )}
      </section>

      {(cijfers.length > 0 || Object.keys(toetsen).length > 0) && (
        <div className="ak-grid2">
          {cijfers.length > 0 && (
            <section className="ak-card">
              <h2>Kerncijfers <small>tegenover sector, concurrenten of eigen historie</small></h2>
              <div className="ak-tbl-wrap"><table className="ak-tbl">
                <thead><tr><th>Kengetal</th><th className="n">Waarde</th><th className="ak-hide">Vergelijking</th><th>Oordeel</th></tr></thead>
                {groepen.map(g => (
                  <tbody key={g}>
                    <tr className="ak-grp"><td colSpan={4}>{g}</td></tr>
                    {cijfers.filter(c => (c.groep || 'Overig') === g).map((c, i) => (
                      <tr key={i}><td>{c.naam}</td><td className="n">{fmtNum(c.waarde)}</td><td className="ak-hide ak-meta">{c.vergelijk || ''}</td><td>{c.oordeel ? <AkPill tone={akOordeelTone(c.oordeel)}>{c.oordeel}</AkPill> : ''}</td></tr>
                    ))}
                  </tbody>
                ))}
              </table></div>
            </section>
          )}
          {Object.keys(toetsen).length > 0 && (
            <section className="ak-card">
              <h2>Kwaliteitstoetsen <small>rode vlaggen in de jaarcijfers</small></h2>
              <div className="ak-toets">
                {['piotroski', 'altmanZ', 'beneishM', 'accruals'].filter(k => toetsen[k]).map(k => {
                  const t = toetsen[k]; const info = AK_TOETS_INFO[k];
                  return (
                    <div key={k}>
                      <div className="ak-toets__top"><b>{info.naam}</b><span><b>{t.waarde != null ? fmtNum(t.waarde) + (k === 'accruals' ? '%' : '') : 'n.v.t.'}</b> {t.oordeel && <AkPill tone={akOordeelTone(t.oordeel)}>{t.oordeel}</AkPill>}</span></div>
                      {t.uitleg && <p className="ak-prose">{t.uitleg}</p>}
                      <p className="ak-note">{info.wat}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {(nieuws.length > 0 || (f.katalysatoren || []).length > 0) && (
        <section className="ak-card">
          <h2>Nieuws en katalysatoren <small>laatste 12 maanden</small></h2>
          {nieuws.length > 0 && <ul className="ak-news">{nieuws.map((n, i) => (
            <li key={i}>
              <time>{akDate(n.date, true)}</time>
              <div>
                <div>{n.url ? <a href={n.url} target="_blank" rel="noopener noreferrer">{n.titel}</a> : n.titel} {n.impact && <AkPill tone={akOordeelTone(n.impact)}>{n.impact}</AkPill>}</div>
                {n.betekenis && <div className="ak-meta">{n.betekenis}</div>}
              </div>
            </li>))}</ul>}
          {(f.katalysatoren || []).length > 0 && <><h3 className="ak-h3">Katalysatoren</h3><ul className="ak-ul">{f.katalysatoren.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
        </section>
      )}
    </>
  );
}

// ---- tab Resultaten: fictief €100 per analyse --------------------------------
// Elke bedrijf krijgt bij zijn eerste analyse fictief €100, gekocht tegen de koers van die analyse.
// De app volgt de koers (Yahoo, dagkoersen) en vergelijkt met dezelfde €100 in de MSCI World (IWDA).
const AK_BENCH = { sym: 'IWDA.AS', naam: 'MSCI World' };
const akHistMem = new Map();
async function akHistory(sym, fromDate) {
  const stamp = new Date().toISOString().slice(0, 13);
  const mem = akHistMem.get(sym);
  if (mem && mem.stamp === stamp && mem.from <= fromDate) return mem.pts;
  const lsKey = 'ak-hist:' + sym;
  try { const c = JSON.parse(localStorage.getItem(lsKey) || 'null'); if (c && c.stamp === stamp && c.from <= fromDate) { akHistMem.set(sym, c); return c.pts; } } catch (e) { /* geen cache */ }
  const p1 = Math.floor(Date.parse(fromDate + 'T00:00:00Z') / 1000) - 6 * 86400;
  const u = `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?period1=${p1}&period2=${Math.floor(Date.now() / 1000) + 86400}&interval=1d`;
  const r = await fetch(`${STOCK_API_URL}/via?u=${encodeURIComponent(u)}`);
  const j = await r.json();
  const res = j && j.chart && j.chart.result && j.chart.result[0];
  if (!res) throw new Error('geen koershistorie');
  const div = res.meta && res.meta.currency === 'GBp' ? 100 : 1;
  const ts = res.timestamp || [];
  const cl = (res.indicators && res.indicators.quote && res.indicators.quote[0] && res.indicators.quote[0].close) || [];
  const off = (res.meta && res.meta.gmtoffset) || 0;
  const pts = [];
  ts.forEach((t, i) => { if (cl[i] > 0) { const d = new Date((t + off) * 1000).toISOString().slice(0, 10); if (pts.length && pts[pts.length - 1][0] === d) pts[pts.length - 1][1] = cl[i] / div; else pts.push([d, cl[i] / div]); } });
  const m = res.meta || {};
  if (m.regularMarketPrice > 0 && m.regularMarketTime) {
    const d = new Date((m.regularMarketTime + off) * 1000).toISOString().slice(0, 10);
    const px = m.regularMarketPrice / div;
    if (pts.length && pts[pts.length - 1][0] === d) pts[pts.length - 1][1] = px; else if (!pts.length || pts[pts.length - 1][0] < d) pts.push([d, px]);
  }
  const entry = { stamp, from: fromDate, pts };
  akHistMem.set(sym, entry);
  try { localStorage.setItem(lsKey, JSON.stringify(entry)); } catch (e) { /* opslag vol: alleen in geheugen */ }
  return pts;
}

// Eerste analyse per bedrijf = de fictieve aankoop.
function akPositions(data) {
  const first = new Map();
  (data.screenings || []).forEach(s => { const p = first.get(s.ticker); if (s.price && s.price.value > 0 && (!p || s.date < p.date)) first.set(s.ticker, s); });
  return [...first.values()].map(s => {
    const c = (data.companies || {})[s.ticker] || {};
    const px = s.price.value;
    const cs = akScrScores(s, data.companies);
    return { ticker: s.ticker, name: s.name || c.name || s.ticker, date: String(s.date).slice(0, 10), px, currency: s.currency || c.currency,
      sc: { samen: cs ? cs.totaal : null, kwaliteit: cs ? cs.kwaliteitsscore : null, koop: cs ? cs.koopscore : null }, scoreLater: !s.scores && !!c.scores, verdict: s.verdict || null, listNow: c.list || s.list, pick: s.pick || c.pick || null };
  });
}
// Doorlopende kleur voor een score van 1 (rood) via 3 (oranje) naar 5 (groen).
function akScoreColor(x) {
  if (x == null) return 'var(--fg-subtle)';
  const v = Math.min(5, Math.max(1, x));
  // tint van rood (25°) via oranje, geel en lichtgroen naar groen (150°), gelijkmatig waargenomen (oklch)
  return `oklch(0.64 0.17 ${Math.round(25 + ((v - 1) / 4) * 125)})`;
}
const akBuckets = key => ({
  scoreKey: key, gradient: true,
  of: p => { const x = p.sc[key]; return x == null ? 'geen' : x >= 4 ? 's40' : x >= 3.5 ? 's35' : x >= 3 ? 's30' : x >= 2.5 ? 's25' : x >= 2 ? 's20' : 's00'; },
  groups: [['s40', 'Score 4–5', akScoreColor(4.4)], ['s35', 'Score 3,5–4', akScoreColor(3.75)], ['s30', 'Score 3–3,5', akScoreColor(3.25)], ['s25', 'Score 2,5–3', akScoreColor(2.75)], ['s20', 'Score 2–2,5', akScoreColor(2.25)], ['s00', 'Score onder 2', akScoreColor(1.5)], ['geen', 'Geen score', 'var(--fg-subtle)']],
});
const AK_GROUPINGS = {
  samen: { label: 'Score samen', ...akBuckets('samen') },
  kwaliteit: { label: 'Kwaliteitsscore', ...akBuckets('kwaliteit') },
  koop: { label: 'Koopscore', ...akBuckets('koop') },
  verdict: { label: 'Oordeel bij analyse', of: p => p.verdict || 'geen',
    groups: [['onder', 'Ondergewaardeerd', 'var(--gain)'], ['redelijk', 'Redelijk', 'var(--warn)'], ['over', 'Overgewaardeerd', 'var(--loss)'], ['geen', 'Geen oordeel (afgevallen)', 'var(--fg-subtle)']] },
  list: { label: 'Lijst nu', of: p => p.listNow || 'gescreend',
    groups: [['hot', 'Hot aandelen', 'var(--gain)'], ['wacht', 'Wachtlijst', 'var(--accent)'], ['gescreend', 'Gescreend', 'var(--warn)'], ['afgevallen', 'Afgevallen', 'var(--loss)']] },
};
const akEur = v => (v == null ? '—' : '€' + akNum(v, 2));

function AkResultaten({ data, open }) {
  const positions = akUseMemo(() => akPositions(data), [data]);
  const [hist, setHist] = akUseState({});
  const [prog, setProg] = akUseState({ done: 0, total: 0, errors: [] });
  const [grouping, setGrouping] = akUseState('samen');
  const [showLines, setShowLines] = akUseState(true);
  const [hl, setHl] = akUseState(null);
  const [sel, setSel] = akUseState(null);
  akUseEffect(() => setSel(null), [grouping]);
  const toggle = k => setSel(x => (x === k ? null : k));
  const [sort, setSort] = akUseState({ k: 'ret', dir: -1 });
  akUseEffect(() => {
    if (!positions.length) return undefined;
    let alive = true;
    const from = positions.reduce((m, p) => (p.date < m ? p.date : m), positions[0].date);
    const jobs = [...positions.map(p => [p.ticker, p.date]), [AK_BENCH.sym, from]];
    setProg({ done: 0, total: jobs.length, errors: [] });
    let i = 0;
    const worker = async () => {
      while (alive && i < jobs.length) {
        const [sym, d] = jobs[i++];
        try { const pts = await akHistory(sym, d); if (alive) setHist(h => ({ ...h, [sym]: pts })); }
        catch (e) { if (alive) setProg(p => ({ ...p, errors: [...p.errors, sym] })); }
        if (alive) setProg(p => ({ ...p, done: p.done + 1 }));
      }
    };
    Promise.all([worker(), worker(), worker(), worker(), worker()]);
    return () => { alive = false; };
  }, [positions]);

  const G = AK_GROUPINGS[grouping];
  const calc = akUseMemo(() => {
    const bench = hist[AK_BENCH.sym] || [];
    const priceOn = (pts, d) => { let v = null; for (const [x, y] of pts) { if (x <= d) v = y; else break; } return v; };
    const firstOnOrAfter = (pts, d) => { for (const [x, y] of pts) if (x >= d) return y; return null; };
    const rows = positions.map(p => {
      const pts = hist[p.ticker];
      if (!pts || !pts.length) return { ...p, kwal: p.sc.kwaliteit, koop: p.sc.koop, samen: p.sc.samen, series: null };
      let start = p.px;
      const h0 = firstOnOrAfter(pts, p.date) || priceOn(pts, p.date);
      if (h0 && (start / h0 > 3 || start / h0 < 1 / 3)) start = h0;   // eenheid klopt niet (bijv. pence): neem de slotkoers
      const series = pts.filter(([d]) => d >= p.date).map(([d, y]) => [d, (100 * y) / start]);
      if (!series.length || series[0][0] !== p.date) series.unshift([p.date, 100]);
      const last = series[series.length - 1][1];
      const b0 = firstOnOrAfter(bench, p.date) || priceOn(bench, p.date);
      const bLast = bench.length ? bench[bench.length - 1][1] : null;
      const benchNow = b0 && bLast ? (100 * bLast) / b0 : null;
      return { ...p, kwal: p.sc.kwaliteit, koop: p.sc.koop, samen: p.sc.samen, start, series, now: last, ret: last - 100, benchNow, vsBench: benchNow != null ? last - benchNow : null, group: G.of(p) };
    });
    const ok = rows.filter(r => r.series);
    const dates = [...new Set(ok.flatMap(r => r.series.map(x => x[0])))].sort();
    // gemiddelde van €100 per groep op elke datum (alleen posities die op die datum al gekocht waren)
    const avgFor = (list, valueAt) => dates.map(d => { const v = list.map(r => valueAt(r, d)).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; });
    const valAt = (r, d) => (d < r.date ? null : priceOn(r.series, d));
    const benchAt = (r, d) => { if (d < r.date) return null; const b0 = firstOnOrAfter(bench, r.date) || priceOn(bench, r.date); const b = priceOn(bench, d); return b0 && b ? (100 * b) / b0 : null; };
    const groups = G.groups.map(([k, label, color]) => {
      const list = ok.filter(r => r.group === k);
      if (!list.length) return null;
      const invested = list.length * 100, value = list.reduce((a, r) => a + r.now, 0);
      const bValue = list.reduce((a, r) => a + (r.benchNow ?? 100), 0);
      return { k, label, color, n: list.length, invested, value, ret: (value / invested - 1) * 100, winners: list.filter(r => r.now > 100).length, vsBench: ((value - bValue) / invested) * 100, line: avgFor(list, valAt) };
    }).filter(Boolean);
    const total = ok.length ? { n: ok.length, invested: ok.length * 100, value: ok.reduce((a, r) => a + r.now, 0), bValue: ok.reduce((a, r) => a + (r.benchNow ?? 100), 0), winners: ok.filter(r => r.now > 100).length } : null;
    const benchLine = bench.length ? avgFor(ok, benchAt) : null;
    return { rows, ok, dates, groups, total, benchLine };
  }, [positions, hist, grouping]); // eslint-disable-line

  const sorted = akUseMemo(() => calc.rows.slice().sort((a, b) => {
    const x = a[sort.k], y = b[sort.k];
    if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
    return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
  }), [calc.rows, sort]);
  const colorOf = k => (G.groups.find(g => g[0] === k) || [])[2] || 'var(--fg-subtle)';
  const scoreKey = G.scoreKey || 'samen';
  const colorRow = r => (G.gradient ? akScoreColor(r.sc[scoreKey]) : colorOf(G.of(r)));
  const th = (k, l, n) => <th className={n ? 'n' : ''}><button type="button" onClick={() => setSort(s => ({ k, dir: s.k === k ? -s.dir : -1 }))}>{l}{sort.k === k ? (sort.dir < 0 ? ' ↓' : ' ↑') : ''}</button></th>;

  if (!positions.length) return <section className="ak-card"><div className="ak-empty">Nog geen analyses om te volgen.</div></section>;
  const t = calc.total;
  return (
    <>
      <section className="ak-card">
        <h2>Hoe doen de analyses het? <small>fictief €100 per geanalyseerd bedrijf</small></h2>
        <p className="ak-prose">Bij elke eerste analyse is fictief €100 in het aandeel gestoken, tegen de koers van dat moment. Daarna volgt de app de koers. De kleur is de {G.label.toLowerCase()} op de dag van de analyse (rood = 1, groen = 5). Is de score een goede voorspelling, dan horen de groene lijnen boven de rode te eindigen, en boven dezelfde €100 in de {AK_BENCH.naam} (stippellijn).</p>
        {t && (
          <div className="ak-kv" style={{ marginTop: 10 }}>
            <span>Ingelegd <b>{akEur(t.invested)}</b> ({t.n} bedrijven)</span>
            <span>Nu <b>{akEur(t.value)}</b> <AkPill tone={t.value >= t.invested ? 'onder' : 'over'}>{akPct((t.value / t.invested - 1) * 100)}</AkPill></span>
            <span>{AK_BENCH.naam} zelfde momenten <b>{akEur(t.bValue)}</b> ({akPct((t.bValue / t.invested - 1) * 100)})</span>
            <span>In de plus <b>{t.winners} van {t.n}</b></span>
          </div>
        )}
        <div className="ak-res-ctl">
          <div className="ak-seg" role="group" aria-label="Kleur op">
            {Object.entries(AK_GROUPINGS).map(([k, g]) => <button key={k} type="button" aria-pressed={grouping === k} onClick={() => setGrouping(k)}>{g.label}</button>)}
          </div>
          <label className="ak-meta" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={showLines} onChange={e => setShowLines(e.target.checked)} />Lijn per aandeel</label>
          {prog.done < prog.total && <span className="ak-meta">Koersen ophalen {prog.done}/{prog.total}…</span>}
        </div>
        <AkResChart calc={calc} colorRow={colorRow} showLines={showLines} hl={hl} sel={sel} onGroup={toggle} />
        {G.gradient && <div className="ak-grad"><span>1</span><i /><span>5</span><small>kleur per aandeel = exacte {G.label.toLowerCase()} op de dag van de analyse</small></div>}
        <div className="ak-legend">
          {calc.groups.map(g => <button type="button" key={g.k} className={'ak-legbtn' + (sel === g.k ? ' is-on' : '')} onClick={() => toggle(g.k)}><i style={{ background: g.color }} />{g.label} ({g.n})</button>)}
          <span><i style={{ background: 'transparent', border: '1.5px dashed var(--fg-muted)' }} />{AK_BENCH.naam}</span>
        </div>
      </section>

      <AkScatter rows={calc.ok} open={open} hl={hl} setHl={setHl} scoreKey={scoreKey} label={(AK_GROUPINGS[scoreKey] || {}).label || 'Score samen'} />

      {calc.groups.length > 0 && (
        <section className="ak-card">
          <h2>Per groep <small>{G.label.toLowerCase()} · €100 per bedrijf · klik op een groep voor de aandelen erin</small></h2>
          <div className="ak-tbl-wrap"><table className="ak-tbl">
            <thead><tr><th>Groep</th><th className="n">Bedrijven</th><th className="n">Ingelegd</th><th className="n">Nu</th><th className="n">Rendement</th><th className="n">In de plus</th><th className="n">vs {AK_BENCH.naam}</th></tr></thead>
            {calc.groups.map(g => (
              <tbody key={g.k}>
                <tr className={'ak-click ak-mrow' + (sel === g.k ? ' is-open' : '')} onClick={() => toggle(g.k)} aria-expanded={sel === g.k}>
                  <td><span className="ak-caret" aria-hidden="true">{sel === g.k ? '▾' : '▸'}</span><span className="ak-dot" style={{ background: g.color }} /><b style={{ fontWeight: 600 }}>{g.label}</b></td>
                  <td className="n">{g.n}</td><td className="n">{akEur(g.invested)}</td><td className="n">{akEur(g.value)}</td>
                  <td className="n"><AkPill tone={g.ret >= 0 ? 'onder' : 'over'}>{akPct(g.ret)}</AkPill></td>
                  <td className="n">{g.winners}/{g.n}</td>
                  <td className="n">{akPct(g.vsBench)}-punt</td>
                </tr>
                {sel === g.k && calc.ok.filter(r => r.group === g.k).sort((a, b) => b.ret - a.ret).map(r => (
                  <tr key={r.ticker} className="ak-click ak-subrow" onClick={() => open(r.ticker)} onMouseEnter={() => setHl(r.ticker)} onMouseLeave={() => setHl(null)}>
                    <td><div className="ak-co"><b><span className="ak-dot" style={{ background: colorRow(r) }} />{r.name}</b><small>{r.ticker} · gekocht {akDate(r.date, true)} à {akMoney(r.start, r.currency)} · kwaliteit {r.sc.kwaliteit != null ? akNum(r.sc.kwaliteit, 1) : '–'}, koop {r.sc.koop != null ? akNum(r.sc.koop, 1) : '–'}, samen {r.sc.samen != null ? akNum(r.sc.samen, 1) : '–'}</small></div></td>
                    <td className="n ak-meta">{AK_LIST_LABEL[r.listNow] || r.listNow}</td>
                    <td className="n">{akEur(100)}</td>
                    <td className="n">{akEur(r.now)}</td>
                    <td className="n"><AkPill tone={r.ret >= 0 ? 'onder' : 'over'}>{akPct(r.ret)}</AkPill></td>
                    <td className="n ak-meta">nu {akMoney(r.series && r.start ? (r.start * r.now) / 100 : null, r.currency)}</td>
                    <td className="n">{r.vsBench != null ? akPct(r.vsBench) + '-punt' : ''}</td>
                  </tr>
                ))}
              </tbody>))}
          </table></div>
          <p className="ak-note" style={{ marginTop: 8 }}>Pas na enkele maanden zegt dit iets: over een paar dagen of weken bepaalt vooral de markt de koers. "vs {AK_BENCH.naam}" = verschil met dezelfde bedragen op dezelfde dagen in de wereldindex.</p>
        </section>
      )}

      <section className="ak-card">
        <h2>Alle fictieve aankopen <small>klik voor de analyse; wijs aan om de lijn op te lichten</small></h2>
        <div className="ak-tbl-wrap"><table className="ak-tbl">
          <thead><tr>{th('name', 'Bedrijf')}{th('date', 'Gekocht')}{th('kwal', 'Kwaliteit', true)}{th('koop', 'Koop', true)}{th('samen', 'Samen', true)}<th className="ak-hide">Oordeel</th><th className="ak-hide">Lijst nu</th>{th('start', 'Aankoopkoers', true)}{th('now', '€100 is nu', true)}{th('ret', 'Rendement', true)}{th('vsBench', 'vs MSCI World', true)}</tr></thead>
          <tbody>{sorted.map(r => (
            <tr key={r.ticker} className="ak-click" onClick={() => open(r.ticker)} onMouseEnter={() => setHl(r.ticker)} onMouseLeave={() => setHl(null)}>
              <td><div className="ak-co"><b><span className="ak-dot" style={{ background: colorRow(r) }} />{r.name}</b><small>{r.ticker}</small></div></td>
              <td>{akDate(r.date, true)}</td>
              <td className="n">{r.sc.kwaliteit != null ? akNum(r.sc.kwaliteit, 1) : '—'}{r.scoreLater ? <div className="ak-meta" title="Bij de analyse was nog geen score bewaard; dit is de latere score">later</div> : null}</td>
              <td className="n">{r.sc.koop != null ? akNum(r.sc.koop, 1) : '—'}</td>
              <td className="n"><b style={{ fontWeight: 650 }}>{r.sc.samen != null ? akNum(r.sc.samen, 1) : '—'}</b></td>
              <td className="ak-hide">{r.verdict ? <AkPill tone={akVerdictTone(r.verdict)}>{r.verdict}</AkPill> : '—'}</td>
              <td className="ak-hide">{AK_LIST_LABEL[r.listNow] || r.listNow}</td>
              <td className="n">{akMoney(r.start || r.px, r.currency)}</td>
              <td className="n">{r.series ? akEur(r.now) : (prog.errors.includes(r.ticker) ? 'geen koers' : '…')}</td>
              <td className="n">{r.series ? <AkPill tone={r.ret >= 0 ? 'onder' : 'over'}>{akPct(r.ret)}</AkPill> : ''}</td>
              <td className="n">{r.vsBench != null ? akPct(r.vsBench) : ''}</td>
            </tr>))}</tbody>
        </table></div>
        <p className="ak-note" style={{ marginTop: 8 }}>Fictief, er is niets gekocht. Eén aankoop per bedrijf (de eerste analyse); een latere heranalyse koopt niet opnieuw. Rendement is het koersrendement in de handelsvaluta, zonder dividend en zonder wisselkoerseffect. Bedrijven die uit het oude dashboard zijn overgenomen zonder analysedatum tellen niet mee.</p>
      </section>
    </>
  );
}

// Elke stip = één fictieve aankoop: eindscore bij de analyse (x) tegenover rendement sindsdien (y).
function AkScatter({ rows, open, hl, setHl, scoreKey, label }) {
  const ref = React.useRef(null);
  const [w, setW] = akUseState(800);
  akUseEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(e => setW(Math.max(280, Math.round(e[0].contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const pts = rows.filter(r => r.sc[scoreKey] != null && r.ret != null).map(r => ({ ...r, score: r.sc[scoreKey] }));
  const H = 260, padL = 46, padR = 14, padT = 12, padB = 30;
  const x = v => padL + ((v - 1) / 4) * (w - padL - padR);
  const rets = pts.map(r => r.ret);
  const nt = chNiceTicks(Math.min(-5, ...rets), Math.max(5, ...rets), 5);
  const y = v => padT + (1 - (v - nt.lo) / (nt.hi - nt.lo)) * (H - padT - padB);
  // lineaire trend en correlatie
  let trend = null, corr = null;
  if (pts.length >= 3) {
    const n = pts.length, mx = pts.reduce((a, r) => a + r.score, 0) / n, my = pts.reduce((a, r) => a + r.ret, 0) / n;
    const sxy = pts.reduce((a, r) => a + (r.score - mx) * (r.ret - my), 0), sxx = pts.reduce((a, r) => a + (r.score - mx) ** 2, 0), syy = pts.reduce((a, r) => a + (r.ret - my) ** 2, 0);
    if (sxx > 0) { const b = sxy / sxx; trend = { b, a: my - b * mx }; }
    if (sxx > 0 && syy > 0) corr = sxy / Math.sqrt(sxx * syy);
  }
  const corrTxt = corr == null ? null : Math.abs(corr) < 0.1 ? 'geen verband' : corr > 0 ? (corr > 0.4 ? 'duidelijk positief verband' : 'zwak positief verband') : (corr < -0.4 ? 'duidelijk negatief verband' : 'zwak negatief verband');
  return (
    <section className="ak-card">
      <h2>{label} tegenover rendement <small>elke stip is een aandeel · rechtsboven = hoge score én winst</small></h2>
      <div ref={ref} className="ak-res-chart">
        {pts.length ? (
          <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label="Eindscore tegenover rendement per aandeel">
            <defs><linearGradient id="akScoreGrad" x1="0" x2="1" y1="0" y2="0">{[1, 2, 3, 4, 5].map(v => <stop key={v} offset={(v - 1) / 4} stopColor={akScoreColor(v)} />)}</linearGradient></defs>
            {nt.ticks.map(tk => <g key={tk}><line x1={padL} x2={w - padR} y1={y(tk)} y2={y(tk)} stroke="var(--border)" strokeWidth={tk === 0 ? 1.5 : 1} strokeDasharray={tk === 0 ? '' : '2 3'} /><text x={padL - 6} y={y(tk) + 4} textAnchor="end" fontSize="11" fill="var(--fg-muted)">{tk > 0 ? '+' : ''}{akNum(tk, 0)}%</text></g>)}
            <rect x={padL} y={H - padB + 6} width={w - padL - padR} height={4} rx={2} fill="url(#akScoreGrad)" />
            {[1, 2, 3, 4, 5].map(v => <text key={v} x={x(v)} y={H - 4} textAnchor="middle" fontSize="11" fill="var(--fg-muted)">{v}</text>)}
            {trend && <line x1={x(1)} x2={x(5)} y1={y(trend.a + trend.b)} y2={y(trend.a + 5 * trend.b)} stroke="var(--fg-muted)" strokeWidth={1.5} strokeDasharray="6 4" />}
            {pts.map(r => (
              <circle key={r.ticker} cx={x(r.score)} cy={y(r.ret)} r={hl === r.ticker ? 7 : 5} fill={akScoreColor(r.score)} stroke="var(--surface)" strokeWidth={1.5} opacity={hl && hl !== r.ticker ? 0.3 : 0.95} style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHl(r.ticker)} onMouseLeave={() => setHl(null)} onClick={() => open(r.ticker)}>
                <title>{r.name}: score {akNum(r.score, 1)}, {akPct(r.ret)}</title>
              </circle>
            ))}
            {hl && pts.filter(r => r.ticker === hl).map(r => <text key="l" x={Math.min(x(r.score) + 9, w - 120)} y={y(r.ret) - 9} fontSize="12" fontWeight="600" fill="var(--fg)">{r.name} {akPct(r.ret)}</text>)}
          </svg>
        ) : <div className="ak-empty">Nog geen aandelen met een score en koersverloop.</div>}
      </div>
      <p className="ak-note" style={{ marginTop: 6 }}>Horizontaal de {label.toLowerCase()} op de dag van de analyse (1–5), verticaal het rendement sinds de fictieve aankoop. De stippellijn is de trend{corr != null ? `: correlatie ${akNum(corr, 2)} (${corrTxt}${trend ? `; elk scorepunt hoger ≈ ${akPct(trend.b)} rendement` : ''})` : ''}. Werken de analyses, dan loopt de trend omhoog naar rechts. Na een paar dagen is dit nog toeval; kijk vooral na een paar maanden.</p>
    </section>
  );
}

function AkResChart({ calc, colorRow, showLines, hl, sel, onGroup }) {
  const ref = React.useRef(null);
  const [w, setW] = akUseState(800);
  const [hover, setHover] = akUseState(null);
  akUseEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(e => setW(Math.max(280, Math.round(e[0].contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const dates = calc.dates;
  if (dates.length < 1) return <div ref={ref} className="ak-res-chart ak-empty">Koersen laden…</div>;
  const H = 280, padL = 46, padR = 12, padT = 12, padB = 26;
  const t0 = Date.parse(dates[0]), t1 = Math.max(Date.parse(dates[dates.length - 1]), t0 + 86400000);
  const x = d => padL + ((Date.parse(d) - t0) / (t1 - t0)) * (w - padL - padR);
  const allY = [100];
  calc.ok.forEach(r => r.series.forEach(p => allY.push(p[1])));
  (calc.benchLine || []).forEach(v => v != null && allY.push(v));
  let lo = Math.min(...allY), hi = Math.max(...allY);
  const padY = Math.max(2, (hi - lo) * 0.08); lo -= padY; hi += padY;
  const nt = chNiceTicks(lo, hi, 5);
  const ticks = nt.ticks; lo = nt.lo; hi = nt.hi;
  const y = v => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB);
  const path = pts => pts.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ',' + y(p[1]).toFixed(1)).join(' ');
  const linePts = arr => arr.map((v, i) => [dates[i], v]).filter(p => p[1] != null);
  const nLbl = Math.min(6, dates.length);
  const xLbls = [...new Set(Array.from({ length: nLbl }, (_, i) => dates[Math.round((i * (dates.length - 1)) / Math.max(1, nLbl - 1))]))];
  const onMove = e => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * w;
    let best = 0; dates.forEach((d, i) => { if (Math.abs(x(d) - px) < Math.abs(x(dates[best]) - px)) best = i; });
    setHover(best);
  };
  const hd = hover != null ? dates[hover] : null;
  return (
    <div ref={ref} className="ak-res-chart">
      <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} onMouseMove={onMove} onMouseLeave={() => setHover(null)} role="img" aria-label="Waarde van fictief €100 per analyse in de tijd">
        {ticks.map(tk => <g key={tk}><line x1={padL} x2={w - padR} y1={y(tk)} y2={y(tk)} stroke="var(--border)" strokeWidth={tk === 100 ? 1.5 : 1} strokeDasharray={tk === 100 ? '' : '2 3'} /><text x={padL - 6} y={y(tk) + 4} textAnchor="end" fontSize="11" fill="var(--fg-muted)">€{akNum(tk, 0)}</text></g>)}
        {xLbls.map(d => <text key={d} x={x(d)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--fg-muted)">{akDate(d)}</text>)}
        {showLines && calc.ok.map(r => (
          <path key={r.ticker} d={path(r.series)} fill="none" stroke={colorRow(r)} strokeWidth={hl === r.ticker ? 2.5 : sel === r.group ? 1.6 : 1.1} opacity={hl ? (hl === r.ticker ? 1 : 0.12) : sel ? (sel === r.group ? 0.85 : 0.07) : 0.45}><title>{r.name}: {akEur(r.now)}</title></path>
        ))}
        {showLines && calc.ok.map(r => { const l = r.series[r.series.length - 1]; return <circle key={r.ticker + 'e'} cx={x(l[0])} cy={y(l[1])} r={hl === r.ticker ? 4 : 2.2} fill={colorRow(r)} opacity={hl ? (hl === r.ticker ? 1 : 0.15) : sel ? (sel === r.group ? 1 : 0.1) : 0.8} />; })}
        {calc.benchLine && <path d={path(linePts(calc.benchLine))} fill="none" stroke="var(--fg-muted)" strokeWidth={2} strokeDasharray="5 4" opacity={hl ? 0.3 : 1} />}
        {calc.groups.map(g => <path key={g.k} d={path(linePts(g.line))} fill="none" stroke={g.color} strokeWidth={sel === g.k ? 4 : 3.2} strokeLinejoin="round" opacity={hl ? 0.3 : sel && sel !== g.k ? 0.2 : 1} style={{ cursor: 'pointer' }} onClick={() => onGroup && onGroup(g.k)}><title>{g.label}: klik voor de aandelen</title></path>)}
        {hd && <line x1={x(hd)} x2={x(hd)} y1={padT} y2={H - padB} stroke="var(--fg-subtle)" strokeWidth={1} />}
      </svg>
      {hd && (
        <div className="ak-res-tip" style={{ left: Math.min(Math.max(x(hd) + 10, 0), w - 200) }}>
          <b>{akDate(hd, true)}</b>
          {calc.groups.map(g => g.line[hover] != null && <div key={g.k}><span className="ak-dot" style={{ background: g.color }} />{g.label}: {akEur(g.line[hover])}</div>)}
          {calc.benchLine && calc.benchLine[hover] != null && <div><span className="ak-dot" style={{ background: 'var(--fg-muted)' }} />{AK_BENCH.naam}: {akEur(calc.benchLine[hover])}</div>}
        </div>
      )}
    </div>
  );
}

// ---- tab Werkwijze ------------------------------------------------------------
function AkWerkwijze() {
  const [open, setOpen] = akUseState(null);
  const groepen = [...new Set(Object.values(AK_METHOD_META).map(m => m.groep))];
  return (
    <>
      <section className="ak-card">
        <h2>Hoe een bedrijf wordt geanalyseerd</h2>
        <p className="ak-prose">Elke analyse volgt dezelfde fundamentele aanpak, gebaseerd op de CFA-lesstof, Aswath Damodaran (NYU Stern) en de moat-indeling van Morningstar. Eerst het bedrijf begrijpen, dan de cijfers controleren, dan het nieuws, en pas daarna waarderen. Alles met bronnen; eigen schattingen staan als "schatting" gemarkeerd.</p>
        <ol className="ak-steps">
          <li><b>Harde eisen.</b> Duurzaamheid (geen tabak, wapens, gokken, fossiel, alcohol) en bestand tegen AI en quantumcomputing voor 10+ jaar. Valt een bedrijf hierop af, dan komt het in Afgevallen.</li>
          <li><b>Bedrijfsvoering.</b> Verdienmodel en segmenten; moat (netwerkeffect, overstapkosten, immateriële activa, kostenvoordeel, efficiënte schaal) met bewijs en trend; concurrentie volgens Porter's vijf krachten; management (track record, beloning, insiderbezit en -transacties, eerlijkheid); kapitaalallocatie over 5–10 jaar; klantconcentratie en cyclus.</li>
          <li><b>Cijfers.</b> 5–10 jaar: groei (omzet, winst per aandeel), marges, ROIC tegenover de kapitaalkosten, ROE (DuPont), kasstroomkwaliteit (VKS/winst, capex, werkkapitaal, aandelenbeloningen), balans (schuld/EBITDA, rentedekking, vervaldata), verwatering en dividend, en waarderingskengetallen tegenover de eigen historie en concurrenten. Banken en verzekeraars met hun eigen kengetallen (CET1, kosten/inkomsten, combined ratio).</li>
          <li><b>Kwaliteitstoetsen.</b> Piotroski F-score, Altman Z-score, Beneish M-score en Sloan-accruals, uitgerekend met de jaarcijfers. Een rode vlag verlaagt de financiële score.</li>
          <li><b>Nieuws.</b> De belangrijkste berichten van de laatste 12 maanden (cijfers, guidance, overnames, rechtszaken, managementwissels, insiders, koersdoelen) met hun betekenis, waarom de koers bewoog (tijdelijk of structureel) en de katalysatoren voor de komende jaren.</li>
          <li><b>Waardering.</b> Bepaal het bedrijfstype, kies daarbij minstens zes passende methoden plus reverse DCF en externe koersdoelen, reken alles echt door (met de stappen zichtbaar per methode) en weeg ze tot één gewogen waarde met bandbreedte. Koopgrens = DCF-basiswaarde min 20–30% veiligheidsmarge.</li>
          <li><b>Scores.</b> Een kwaliteitsscore (hoe goed is het bedrijf), een koopscore (hoe aantrekkelijk is de koers nu) en die twee samen, alle drie van 1 tot 5 (zie hieronder).</li>
        </ol>
      </section>

      <section className="ak-card">
        <h2>Scores <small>alles van 1 tot 5 · berekend uit de hele analyse</small></h2>
        <p className="ak-prose">Elke score is een gewogen gemiddelde van criteria uit de analyse. Ontbreekt een criterium (bijvoorbeeld bij een oude analyse zonder kerncijfers), dan telt het niet mee en wegen de andere naar verhouding zwaarder. Op de pagina van elk bedrijf zie je per criterium de score en waarop die gebaseerd is.</p>
        <h3 className="ak-h3">Kwaliteitsscore: hoe goed is het bedrijf</h3>
        <div className="ak-tbl-wrap"><table className="ak-tbl ak-crit">
          <thead><tr><th>Criterium</th><th className="n">Gewicht</th><th>Hoe berekend</th></tr></thead>
          <tbody>{((window.AkScoring && window.AkScoring.KWALITEIT) || []).map(p => <tr key={p.key}><td><b style={{ fontWeight: 600 }}>{p.label}</b><small>{p.groep}</small></td><td className="n">{p.w}%</td><td>{p.wat}</td></tr>)}</tbody>
        </table></div>
        <h3 className="ak-h3">Koopscore: hoe aantrekkelijk is de koers nu</h3>
        <div className="ak-tbl-wrap"><table className="ak-tbl ak-crit">
          <thead><tr><th>Criterium</th><th className="n">Gewicht</th><th>Hoe berekend</th></tr></thead>
          <tbody>{((window.AkScoring && window.AkScoring.KOOP) || []).map(p => <tr key={p.key}><td><b style={{ fontWeight: 600 }}>{p.label}</b></td><td className="n">{p.w}%</td><td>{p.wat}</td></tr>)}</tbody>
        </table></div>
        <p className="ak-note" style={{ marginTop: 6 }}>De koopscore beweegt mee met de koers; de app rekent hem met de live koers.</p>
        <h3 className="ak-h3">Samen en Hot aandelen</h3>
        <p className="ak-prose">Samen = √(kwaliteitsscore × koopscore): het meetkundig gemiddelde, zodat beide goed moeten zijn (5 en 1 → 2,2 · 4 en 4 → 4). <b>Hot aandelen</b>: score samen {akNum(AK_HOT, 1)} of hoger én door beide harde eisen (duurzaamheid, AI/quantum). Zakt de score eronder, dan gaat het bedrijf bij de volgende koersronde naar de wachtlijst. In Resultaten zie je of de score samen een goede voorspelling was.</p>
        <p className="ak-note" style={{ marginTop: 8 }}>Hot aandelen: score samen {akNum(AK_HOT, 1)} of hoger en door beide harde eisen. Wachtlijst: goede bedrijven waarvan de score samen (nog) lager is, meestal omdat de koers te hoog is.</p>
      </section>

      <section className="ak-card">
        <h2>Alle waarderingsmethoden <small>klik op een methode voor uitleg en formule</small></h2>
        {groepen.map(g => (
          <div key={g} style={{ marginTop: 6 }}>
            <h3 className="ak-h3">{g}</h3>
            <div className="ak-tbl-wrap"><table className="ak-tbl"><tbody>
              {Object.entries(AK_METHOD_META).filter(([, m]) => m.groep === g).map(([k, m]) => (
                <React.Fragment key={k}>
                  <tr className={'ak-click ak-mrow' + (open === k ? ' is-open' : '')} onClick={() => setOpen(open === k ? null : k)} aria-expanded={open === k}>
                    <td style={{ width: '38%' }}><b style={{ fontWeight: 600 }}><span className="ak-caret" aria-hidden="true">{open === k ? '▾' : '▸'}</span>{m.naam}</b></td>
                    <td className="ak-meta">{m.wanneer}</td>
                  </tr>
                  {open === k && AK_METHOD_INFO[k] && <tr className="ak-mdet"><td colSpan={2}><h3>Wat deze methode doet</h3><p>{AK_METHOD_INFO[k].wat}</p><h3>Formule</h3><p className="ak-formula">{AK_METHOD_INFO[k].formule}</p></td></tr>}
                </React.Fragment>
              ))}
            </tbody></table></div>
          </div>
        ))}
      </section>

      <section className="ak-card">
        <h2>Methodekeuze en weging per bedrijfstype <small>richtlijn, in procenten</small></h2>
        <div className="ak-tbl-wrap"><table className="ak-tbl">
          <thead><tr><th>Bedrijfstype</th><th>Methoden en gewicht</th></tr></thead>
          <tbody>{AK_TYPE_WEGING.map(([t, w]) => <tr key={t}><td style={{ whiteSpace: 'nowrap' }}><b style={{ fontWeight: 600 }}>{AK_TYPE_LABEL[t]}</b></td><td>{w}</td></tr>)}</tbody>
        </table></div>
        <p className="ak-note" style={{ marginTop: 8 }}>Disconteringsvoet: lokale 10-jaarsrente plus 4,5–6% risicopremie (gecontroleerd met CAPM), eindgroei 2,5%. Cyclische bedrijven worden op midcyclus-winst gewaardeerd, nooit op de piek.</p>
      </section>
    </>
  );
}

// Koershistorie 5 of 10 jaar (Yahoo, weekkoersen) met koopgrens en gewogen waarde als lijnen, in de handelsvaluta van de analyse.
const akPriceHistMem = new Map();
async function akPriceHistory(sym) {
  const hit = akPriceHistMem.get(sym);
  if (hit && Date.now() - hit.at < 3600000) return hit.pts;
  const u = `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=10y&interval=1wk`;
  const r = await fetch(`${STOCK_API_URL}/via?u=${encodeURIComponent(u)}`);
  const j = await r.json();
  const res = j && j.chart && j.chart.result && j.chart.result[0];
  if (!res) throw new Error('geen koershistorie');
  const ts = res.timestamp || [];
  const cl = (res.indicators && res.indicators.quote && res.indicators.quote[0] && res.indicators.quote[0].close) || [];
  const pts = [];
  ts.forEach((t, i) => { if (cl[i] > 0) pts.push([t * 1000, cl[i]]); });
  if (!pts.length) throw new Error('geen koershistorie');
  akPriceHistMem.set(sym, { at: Date.now(), pts });
  return pts;
}
function AkPriceChart({ v }) {
  const ref = React.useRef(null);
  const [w, setW] = akUseState(800);
  const [years, setYears] = akUseState(5);
  const [pts, setPts] = akUseState(null);
  const [err, setErr] = akUseState(false);
  const [hover, setHover] = akUseState(null);
  akUseEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(e => setW(Math.max(280, Math.round(e[0].contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [pts]);
  akUseEffect(() => {
    let alive = true;
    setPts(null); setErr(false);
    akPriceHistory(v.ticker).then(p => { if (alive) setPts(p); }).catch(() => { if (alive) setErr(true); });
    return () => { alive = false; };
  }, [v.ticker]);
  const cur = v.currency;
  const from = Date.now() - years * 365.25 * 86400000;
  let scale = 1;   // pence/ZAc/agorot: reken om naar de eenheid van de analyse
  if (pts && /\.(L|JO|TA)$/.test(v.ticker)) {
    const ref = v.koopgrens > 0 ? v.koopgrens : v.fair && v.fair.mid, lastPx = pts[pts.length - 1][1];
    if (ref > 0 && Math.abs(Math.log(lastPx / 100 / ref)) < Math.abs(Math.log(lastPx / ref))) scale = 0.01;
  }
  const data = (pts || []).filter(p => p[0] >= from).map(p => [p[0], p[1] * scale]);
  const mid = v.fair && v.fair.mid, kg = v.koopgrens;
  const H = 240, padL = 52, padR = 12, padT = 10, padB = 24;
  let body = null;
  if (err) body = <div className="ak-empty">Koershistorie kon niet worden geladen.</div>;
  else if (!pts) body = <div className="ak-empty">Koershistorie laden…</div>;
  else if (data.length < 2) body = <div className="ak-empty">Te weinig koershistorie.</div>;
  else {
    const vals = data.map(p => p[1]).concat([mid, kg].filter(x => x > 0));
    const lo = Math.min(...vals) * 0.95, hi = Math.max(...vals) * 1.05;
    const t0 = data[0][0], t1 = data[data.length - 1][0];
    const x = t => padL + ((t - t0) / (t1 - t0)) * (w - padL - padR);
    const y = val => padT + (1 - (val - lo) / (hi - lo)) * (H - padT - padB);
    const path = data.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join('');
    const ticks = [0, 1, 2, 3].map(i => lo + ((hi - lo) * i) / 3);
    const yrs = []; for (let yy = new Date(t0).getFullYear() + 1; yy <= new Date(t1).getFullYear(); yy++) { const t = Date.UTC(yy, 0, 1); if (t >= t0 && t <= t1) yrs.push([yy, t]); }
    const last = data[data.length - 1][1], first = data[0][1];
    const hv = hover != null ? data[hover] : null;
    body = (
      <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={`Koers ${years} jaar`}
        onMouseLeave={() => setHover(null)}
        onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(); const t = t0 + ((e.clientX - r.left - padL) / (w - padL - padR)) * (t1 - t0); let b = 0, bd = Infinity; data.forEach((p, i) => { const d = Math.abs(p[0] - t); if (d < bd) { bd = d; b = i; } }); setHover(b); }}>
        {ticks.map((tk, i) => <g key={i}><line x1={padL} x2={w - padR} y1={y(tk)} y2={y(tk)} stroke="var(--border)" strokeDasharray="2 3" /><text x={padL - 6} y={y(tk) + 4} textAnchor="end" fontSize="11" fill="var(--fg-muted)">{akNum(tk, tk >= 100 ? 0 : 2)}</text></g>)}
        {yrs.map(([yy, t]) => <text key={yy} x={x(t)} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--fg-muted)">{yy}</text>)}
        {mid > 0 && <g><line x1={padL} x2={w - padR} y1={y(mid)} y2={y(mid)} stroke="var(--fg-muted)" strokeWidth={1.5} strokeDasharray="6 4" /><text x={w - padR} y={y(mid) - 4} textAnchor="end" fontSize="11" fill="var(--fg-muted)">gewogen waarde {akNum(mid, 0)}</text></g>}
        {kg > 0 && <g><line x1={padL} x2={w - padR} y1={y(kg)} y2={y(kg)} stroke="#2e8b57" strokeWidth={1.5} strokeDasharray="6 4" /><text x={w - padR} y={y(kg) - 4} textAnchor="end" fontSize="11" fill="#2e8b57">koopgrens {akNum(kg, 0)}</text></g>}
        <path d={path} fill="none" stroke="var(--accent, #3b6fd4)" strokeWidth={1.8} />
        {hv && <g><circle cx={x(hv[0])} cy={y(hv[1])} r={4} fill="var(--accent, #3b6fd4)" /><text x={Math.min(Math.max(x(hv[0]), padL + 60), w - padR - 60)} y={padT + 12} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--fg)">{new Date(hv[0]).toISOString().slice(0, 10)}: {akNum(hv[1], hv[1] >= 100 ? 0 : 2)} {cur}</text></g>}
      </svg>
    );
    body = <>{body}<p className="ak-note" style={{ marginTop: 6 }}>Koers over {years} jaar: {akPct((last / first - 1) * 100)} (weekkoersen, {cur === 'GBp' ? 'pence' : cur}, zonder dividend). De stippellijnen zijn de gewogen waarde en de koopgrens van deze analyse van vandaag, geen historische waarden.</p></>;
  }
  return (
    <section className="ak-card">
      <h2>Koersverloop <small>{[5, 10].map(n => <button key={n} type="button" onClick={() => setYears(n)} style={{ marginLeft: 6, padding: '1px 8px', borderRadius: 10, border: '1px solid var(--border)', background: years === n ? 'var(--fg)' : 'transparent', color: years === n ? 'var(--surface)' : 'var(--fg)', cursor: 'pointer' }}>{n} jaar</button>)}</small></h2>
      <div ref={ref} className="ak-res-chart">{body}</div>
    </section>
  );
}

function AkDetail({ app, v, data, saveOwn }) {
  const cur = v.currency;
  const methods = v.methods || [];
  const applied = methods.filter(m => m.applied !== false);
  const skipped = methods.filter(m => m.applied === false);
  const hist = (v.history || []).slice().sort((a, b) => a.year - b.year);
  const big = x => (x == null ? '—' : Math.abs(x) >= 1e9 ? akNum(x / 1e9, 2) + ' mrd' : Math.abs(x) >= 1e6 ? akNum(x / 1e6, 0) + ' mln' : akNum(x, 0));
  const shotsTaken = (data.screenings || []).filter(s => s.ticker === v.ticker);
  return (
    <>
      <section className="ak-card">
        <div className="ak-d-top" style={{ justifyContent: 'space-between' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 650 }}>{v.name}</h1>
            <div className="ak-meta">{v.ticker} · {v.sector || '—'} · {v.country || '—'}{v.companyType ? ` · ${AK_TYPE_LABEL[v.companyType] || v.companyType}` : ''} · {AK_LIST_LABEL[v.list] || v.list}{v.analysisDate ? ` · analyse ${akDate(v.analysisDate, true)}` : ''}</div>
          </div>
          <div className="ak-hotc__px" style={{ fontSize: 20 }}>{akMoney(v.price, cur)}<small>{akPriceNote(v)}</small></div>
        </div>
        <p className="ak-d-verdict" style={{ marginTop: 12 }}>{v.oneLiner || '—'}</p>
        {v.pickReason && <p className="ak-meta" style={{ marginTop: 6 }}>Waarom gekozen{AK_PICK[v.pick] ? ` (${AK_PICK[v.pick]})` : ''}: {v.pickReason}</p>}
        <div className="ak-d-top" style={{ marginTop: 10 }}>
          {v.verdict && <AkPill tone={akVerdictTone(v.verdict)}>{v.verdict === 'onder' ? 'ondergewaardeerd' : v.verdict === 'over' ? 'overgewaardeerd' : 'redelijk gewaardeerd'}</AkPill>}
          {v.status && <AkPill tone={akStatusTone(v.status)}>{v.status} ({akPct(v.dist)})</AkPill>}
          {v.aiq && v.aiq.risk && <AkPill tone={/hoog/.test(v.aiq.risk) ? 'over' : /middel/.test(v.aiq.risk) ? 'redelijk' : 'onder'}>AI-/quantumrisico {v.aiq.risk}</AkPill>}
          <AkCounts c={v.counts} />
          <AkScores s={v.scores} />
        </div>
        <AkRangeBar c={v} price={v.price} koopgrens={v.koopgrens} />
        <div className="ak-kv" style={{ marginTop: 12 }}>
          {v.fair && <span>Gewogen waarde <b>{akMoney(v.fair.mid, cur)}</b> ({akMoney(v.fair.low, cur)}–{akMoney(v.fair.high, cur)})</span>}
          {v.dcfBase && <span>DCF-basis <b>{akMoney(v.dcfBase, cur)}</b></span>}
          <span>Koopgrens <b>{akMoney(v.koopgrens, cur)}</b>{v.koopgrensPct ? ` (DCF-basis −${v.koopgrensPct}%)` : ''}{v.mine.koopgrens ? ' · eigen' : ''}</span>
        </div>
        {v.fair && v.fair.weighting && <p className="ak-note" style={{ marginTop: 6 }}>Weging: {v.fair.weighting}</p>}
        {v.mine.note && <p className="ak-prose" style={{ marginTop: 8 }}><b>Jouw notitie:</b> {v.mine.note}</p>}
        {v.imported && !v.fundamentals && <p className="ak-note" style={{ marginTop: 6 }}>Overgenomen uit je dashboard; de volledige analyse staat onder Bronnen. De dagelijkse taak werkt dit bedrijf bij met nieuwe analyses.</p>}
      </section>

      <AkEindscore v={v} />
      {v.fundamentals && <AkFundamentals v={v} f={v.fundamentals} />}

      {applied.length > 0 && (
        <section className="ak-card">
          <h2>Waardering per methode <small>klik op een methode voor de berekening en uitleg</small></h2>
          <div className="ak-tbl-wrap"><table className="ak-tbl">
            <thead><tr><th>Methode</th><th className="n">Waarde per aandeel</th><th className="n">t.o.v. koers</th><th className="n">Weging</th><th>Oordeel</th><th className="ak-hide">Belangrijkste aanname</th></tr></thead>
            <tbody>{applied.map(m => <AkMethodRow key={m.key || m.name} m={m} v={v} cur={cur} />)}</tbody>
          </table></div>
          {skipped.length > 0 && <><h2 style={{ marginTop: 14 }}><small>Niet toegepast</small></h2><ul className="ak-ul">{skipped.map(m => <li key={m.key || m.name}><b style={{ fontWeight: 600 }}>{m.name}:</b> {m.why || m.assumption}</li>)}</ul></>}
          <p className="ak-note" style={{ marginTop: 8 }}>Onder = waarde meer dan 15% boven de koers, redelijk = binnen ±15%, over = meer dan 15% eronder.</p>
        </section>
      )}

      {(v.whatItDoes || v.whyCheap) && (
        <section className="ak-card">
          <h2>Wat het bedrijf doet en waarom het (niet) goedkoop is</h2>
          {v.whatItDoes && <p className="ak-prose">{v.whatItDoes}</p>}
          {v.whyCheap && <p className="ak-prose">{v.whyCheap}</p>}
          {v.news && <p className="ak-prose"><b>Nieuws:</b> {v.news}</p>}
        </section>
      )}

      <AkPriceChart v={v} />

      {hist.length > 0 && (
        <section className="ak-card">
          <h2>Historie <small>{v.historyCurrency || cur}</small></h2>
          <div className="ak-tbl-wrap"><table className="ak-tbl">
            <thead><tr><th>Jaar</th><th className="n">Omzet</th><th className="n">Op. marge</th><th className="n">Vrije kasstroom</th><th className="n">SBC</th><th className="n">Aandelen</th><th className="n">ROIC</th><th className="n">Nettoschuld/EBITDA</th></tr></thead>
            <tbody>{hist.map(h => (
              <tr key={h.year}><td>{h.year}</td><td className="n">{big(h.revenue)}</td><td className="n">{h.opMargin != null ? akNum(h.opMargin, 1) + '%' : '—'}</td><td className="n">{big(h.fcf)}</td><td className="n">{big(h.sbc)}</td><td className="n">{big(h.shares)}</td><td className="n">{h.roic != null ? akNum(h.roic, 1) + '%' : '—'}</td><td className="n">{h.netDebtEbitda != null ? akNum(h.netDebtEbitda, 1) + '×' : '—'}</td></tr>))}</tbody>
          </table></div>
        </section>
      )}

      <div className="ak-grid2">
        {(v.aiq && v.aiq.text) && <section className="ak-card"><h2>AI-/quantumtoets <small>{v.aiq.risk}</small></h2><p className="ak-prose">{v.aiq.text}</p></section>}
        {(v.quality || v.sustainabilityText || (v.sustainability && v.sustainability.note)) && (
          <section className="ak-card"><h2>Kwaliteit en duurzaamheid</h2>
            {v.quality && <p className="ak-prose">{v.quality}</p>}
            {v.sustainabilityText && <p className="ak-prose">{v.sustainabilityText}</p>}
            {v.sustainability && v.sustainability.note && <p className="ak-prose"><b>Kanttekening:</b> {v.sustainability.note}</p>}
          </section>
        )}
        {(v.risks || []).length > 0 && <section className="ak-card"><h2>Risico's</h2><ul className="ak-ul">{v.risks.map((x, i) => <li key={i}>{x}</li>)}</ul></section>}
        {(v.whenToBuy || v.plan) && (
          <section className="ak-card"><h2>Wanneer kopen</h2>
            {v.whenToBuy && <p className="ak-prose">{v.whenToBuy}</p>}
            {v.plan && <ul className="ak-ul" style={{ marginTop: 8 }}>
              {v.plan.bijkopenTot ? <li><b style={{ fontWeight: 600 }}>Bijkopen tot:</b> {akMoney(v.plan.bijkopenTot, cur)}</li> : null}
              {v.plan.theseBreekt ? <li><b style={{ fontWeight: 600 }}>These breekt als:</b> {v.plan.theseBreekt}</li> : null}
              {v.plan.vanLijst ? <li><b style={{ fontWeight: 600 }}>Van de lijst als:</b> {v.plan.vanLijst}</li> : null}
            </ul>}
          </section>
        )}
      </div>

      {(v.log || []).length > 0 && (
        <section className="ak-card"><h2>Logboek</h2>
          <ul className="ak-log">{v.log.map((l, i) => <li key={i}><time>{akDate(l.date)}</time><span>{l.text}</span></li>)}</ul>
        </section>
      )}

      <AkOwnEdit v={v} saveOwn={saveOwn} />

      {(v.sources || []).length > 0 && (
        <section className="ak-card ak-src"><h2>Bronnen</h2>
          <ul className="ak-ul">{v.sources.map((s, i) => <li key={i}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title || s.url}</a></li>)}</ul>
        </section>
      )}
      {shotsTaken.length > 1 && <p className="ak-note">{shotsTaken.length} analyses van dit bedrijf: {shotsTaken.map(s => akDate(s.date)).join(', ')}.</p>}
      <p className="ak-note">Dit is onderzoek, geen persoonlijk beleggingsadvies.</p>
    </>
  );
}

// Jouw aanpassingen: lijst vastzetten, eigen koopgrens, notitie. De dagelijkse taak verandert deze nooit.
function AkOwnEdit({ v, saveOwn }) {
  const [list, setList] = akUseState(v.mine.list || '');
  const [kg, setKg] = akUseState(v.mine.koopgrens ? String(v.mine.koopgrens).replace('.', ',') : '');
  const [note, setNote] = akUseState(v.mine.note || '');
  const [state, setState] = akUseState(null);
  akUseEffect(() => { setList(v.mine.list || ''); setKg(v.mine.koopgrens ? String(v.mine.koopgrens).replace('.', ',') : ''); setNote(v.mine.note || ''); }, [v.ticker]); // eslint-disable-line
  const save = async () => {
    const n = kg.trim() ? parseFloat(kg.replace(/\./g, '').replace(',', '.')) : null;
    if (kg.trim() && !(n > 0)) { setState('Koopgrens is geen geldig getal'); return; }
    setState('Opslaan…');
    try { await saveOwn(v.ticker, { list: list || null, koopgrens: n, note: note.trim() || null }); setState('Opgeslagen'); }
    catch (e) { setState('Opslaan mislukt: ' + (e.message || e)); }
  };
  return (
    <section className="ak-card">
      <h2>Eigen aanpassing <small>de dagelijkse taak verandert dit nooit</small></h2>
      <div className="ak-own">
        <Field label="Lijst vastzetten" htmlFor={'ak-l-' + v.ticker}>
          <Select id={'ak-l-' + v.ticker} value={list} onChange={e => setList(e.target.value)}>
            <option value="">Automatisch (de taak bepaalt)</option>
            <option value="hot">Hot aandelen</option>
            <option value="wacht">Wachtlijst</option>
            <option value="afgevallen">Afgevallen</option>
            <option value="gescreend">Alleen gescreend</option>
          </Select>
        </Field>
        <Field label={`Eigen koopgrens (${v.currency || ''})`} htmlFor={'ak-k-' + v.ticker}>
          <Input id={'ak-k-' + v.ticker} inputMode="decimal" value={kg} placeholder={v.koopgrens && !v.mine.koopgrens ? akNum(v.koopgrens, 2) : ''} onChange={e => setKg(e.target.value)} />
        </Field>
        <Button variant="primary" onClick={save}>Opslaan</Button>
      </div>
      <Field label="Notitie" htmlFor={'ak-n-' + v.ticker} className="" style={{ marginTop: 10 }}>
        <Textarea id={'ak-n-' + v.ticker} rows={2} value={note} onChange={e => setNote(e.target.value)} />
      </Field>
      {state && <div className="ak-meta" style={{ marginTop: 6 }}>{state}</div>}
    </section>
  );
}

Object.assign(window, { AandelenScreen });
