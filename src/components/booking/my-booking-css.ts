/** Стили личной страницы заявки и поиска заявки — в духе дизайна «Сцена». */
export const MY_BOOKING_CSS = `
.mb{--ink:#f5f5f5;--mute:#9a9a9a;--line:rgba(255,255,255,.18);--ok:#3ccf7a;--wait:#f0b44c;--bad:#e5484d;
 --f-head:var(--font-unbounded),var(--font-manrope),sans-serif;--f-body:var(--font-manrope),system-ui,sans-serif;
 min-height:100svh;background:radial-gradient(90% 50% at 50% 0,#141414,#000 70%) #000;color:var(--ink);font:16px/1.55 var(--f-body);color-scheme:dark}
.mb[data-locale="tg"]{--f-head:var(--font-display-face),var(--font-golos),sans-serif;--f-body:var(--font-golos),system-ui,sans-serif}
.mb *{box-sizing:border-box;min-width:0}
.mb h1,.mb h2,.mb h3{font-family:var(--f-head);margin:0;line-height:1.1;text-wrap:balance;letter-spacing:0}
.mb p{margin:0}
.mb a{color:inherit}
.mb-top{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px max(4vw,14px)}
.mb-logo{display:inline-flex;align-items:center;gap:12px;min-height:44px;white-space:nowrap;font-family:var(--font-unbounded),var(--f-head);font-weight:800;font-size:17px;letter-spacing:.04em;text-decoration:none}
.mb-logo span:first-child{opacity:.4}
.mb[data-locale="tg"] .mb-logo span:last-child{font-family:var(--f-head)}
.mb-main{max-width:560px;margin:0 auto;padding:18px max(4vw,16px) 64px;display:grid;gap:18px}
.mb-wide{max-width:1180px}
.mb-cols{display:grid;gap:28px;align-items:start}
.mb-col-l{display:grid;gap:18px}
.mb-col-r{border-radius:22px;border:1px solid var(--line);background:rgba(255,255,255,.025);padding:22px}
.mb-col-r h2{font-size:20px;margin-bottom:6px}
.mb-col-r h3{font-size:16px;margin:22px 0 4px}
.mb-col-r .mb-facts div{padding:8px 0}.mb-col-r .mb-facts dd{max-width:60%;overflow-wrap:anywhere}
.mb-col-r .mb-help{margin-top:16px}
.mb-date{margin-top:6px;color:var(--silver,#cfcfcf);font-size:18px}
@media(min-width:900px){.mb-cols{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:36px}.mb-col-r{position:sticky;top:16px;max-height:calc(100svh - 32px);overflow:auto}}
.mb-num{color:var(--mute);font-size:14px}
.mb-main h1{font-size:clamp(26px,6vw,34px);margin-top:4px}
.mb-facts{display:grid;gap:0;font-size:15px}
.mb-facts div{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}
.mb-facts dt{color:var(--mute)}.mb-facts dd{margin:0;text-align:right}
.mb-status{display:flex;gap:12px;align-items:flex-start;padding:16px;border-radius:18px;border:1px solid var(--line);background:rgba(255,255,255,.03)}
.mb-status i{flex:none;width:10px;height:10px;border-radius:50%;margin-top:8px;background:var(--wait);box-shadow:0 0 0 4px rgba(240,180,76,.15)}
.mb-status.ok i{background:var(--ok);box-shadow:0 0 0 4px rgba(60,207,122,.18)}
.mb-status.bad i{background:var(--bad);box-shadow:0 0 0 4px rgba(229,72,77,.18)}
.mb-status b{display:block;font-size:17px}
.mb-status small{display:block;color:var(--mute);font-size:14px;margin-top:2px}
.mb-card{border-radius:22px;padding:22px;background:#fff;color:#000;display:grid;gap:14px}
.mb-card h2{font-size:20px}
.mb-card p{color:#333;font-size:15px}
.mb-steps{display:flex;gap:6px}
.mb-steps i{flex:1;height:3px;border-radius:2px;background:#ddd}
.mb-steps i.on{background:#000}
.mb-stepn{font-size:13px;color:#777;font-weight:600}
.mb-amount{font-family:var(--font-unbounded),var(--f-head);font-weight:800;font-size:clamp(28px,8vw,38px);line-height:1.1;white-space:nowrap}
.mb-copy{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:14px;background:#f1f1f1}
.mb-copy small{display:block;color:#666;font-size:12px;font-weight:600}
.mb-copy b{font-size:18px;white-space:nowrap}
.mb-ol{margin:0;padding-left:22px;list-style:decimal;display:grid;gap:6px;color:#333;font-size:15px}
.mb-rule{font-size:14px;color:#000!important;font-weight:600;padding:10px 12px;border-radius:12px;background:#fff4e0}
.mb-note{font-size:14px;color:#555!important}
.mb-btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 22px;border-radius:999px;border:0;background:#fff;color:#000;font:700 16px var(--f-body);cursor:pointer;text-decoration:none;white-space:nowrap}
.mb-btn.dark{background:#000;color:#fff}
.mb-btn.ghost{background:transparent;color:inherit;border:1px solid currentColor;opacity:.8}
.mb-btn.sm{min-height:38px;padding:0 14px;font-size:14px}
.mb-btn:disabled{opacity:.4;cursor:default}
.mb-btn:focus-visible{outline:2px solid currentColor;outline-offset:3px}
.mb-row{display:flex;flex-wrap:wrap;gap:10px}
.mb-row .mb-btn{flex:1 1 auto}
.mb-col{display:grid;gap:10px}
.mb-col .mb-btn{white-space:normal;text-align:center;line-height:1.25;padding:10px 18px}
.mb-paid{border-radius:22px;padding:20px;border:1px solid rgba(60,207,122,.5);background:rgba(60,207,122,.08);display:grid;gap:2px}
.mb-paid small{color:var(--mute)}
.mb-paid b{font-family:var(--font-unbounded),var(--f-head);font-weight:800;font-size:26px;line-height:1.2;color:var(--ok);white-space:nowrap}
.mb-save{border-radius:18px;border:1px solid var(--line);padding:16px;display:grid;gap:10px}
.mb-save p{color:var(--mute);font-size:14px}
.mb-save .mb-btn.ghost{color:var(--ink)}
.mb-err{color:#ff8a8a;font-size:14px}
.mb-form{display:grid;gap:12px}
.mb-form label{display:grid;gap:6px;font-size:14px;color:var(--mute)}
.mb-form input{min-height:48px;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:#000;color:var(--ink);font:16px var(--f-body)}
.mb-form input:focus-visible{outline:2px solid #fff;outline-offset:2px}
.mb-help{color:var(--mute);font-size:14px}
.mb-help a{color:var(--ink)}
@media (prefers-reduced-motion:no-preference){.mb-anim{animation:mbIn .45s cubic-bezier(.22,1,.36,1)}}
@keyframes mbIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
`;
