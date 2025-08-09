// =========================
// Level Up: Jeremy - app.js
// =========================

// ---- Constants / Storage ----
const LS_KEY = "luj_state_v1";
const SAVE_VERSION = 8;

// ---- Default State ----
const DEFAULT_STATE = {
  saveVersion: SAVE_VERSION,

  // Core config
  playerName: "Jeremy King",
  xpPerLevel: 100,
  resetHour: 4,
  streakMinDone: 1,

  // Totals & realms
  totals: { xp: 0, level: 1 },
  realms: {
    professional: { xp: 0, level: 1, quests: [] },
    personal:     { xp: 0, level: 1, quests: [] },
    private:      { xp: 0, level: 1, quests: [] },
  },

  // Health
  hp: 80,
  stamina: 70,

  // History / streak
  history: [],
  lastReset: null,
  streak: 0,
  lastStreakDay: null,

  // GitHub integration
  github: {
    user: "",
    token: "",
    xpPerCommit: 10,
    dailyCap: 200,
    lastSync: null,
    seenShas: []
  },

  // Calendar (ICS)
  calendar: {
    urls: [],
    defaultRealm: 'personal',
    autoImportAtReset: true,
    durationMap: '30:10,90:25,1440:50',
    lastImport: null,
    seen: []
  },

  // Game stats
  game: {
    worldX: 0,
    pending: 0,
    queued: { attack: 0, dodge: 0, heal: 0 },
    enemies: [],
    nextSpawnAt: 150,
    nextBossAt: 800,
    pxPerXp: 4
  },

  // Walk/Idle animation state (distance-driven)
  gameAnim: {
    lastX: 0,
    distAcc: 0,
    frame: 0,
    idle: true
  },

  // Buffs & Inventory
  buffs: [],
  inventory: [
    { id: 'cold-brew', name: 'Cold Brew of Focus', desc: '+10% XP for 2h', type: 'xp', mult: 1.10, durationMin: 120, count: 1 }
  ],

  // Gold / Shop
  gold: 0,
  shopStock: [],

  // Achievements
  achievements: { unlocked: [], stats: { bosses:0, enemies:0, streakBest:0 } },

  // Debug HUD
  debugHud: false,

    onboarded: false,
  lifeQuizAnswers: null,
  lifeScore: 0,
  lifetimeAchievements: [],

  // Energy modes & scheduler
  energyMode: 'custom',
  modeAuto: true,
  modeSchedule: [
    { day:'mon', time:'09:00', mode:'work' },
    { day:'tue', time:'09:00', mode:'work' },
    { day:'wed', time:'09:00', mode:'work' },
    { day:'thu', time:'09:00', mode:'work' },
    { day:'fri', time:'09:00', mode:'work' },
    { day:'mon', time:'18:00', mode:'chill' },
    { day:'tue', time:'18:00', mode:'chill' },
    { day:'wed', time:'18:00', mode:'chill' },
    { day:'thu', time:'18:00', mode:'chill' },
    { day:'fri', time:'18:00', mode:'chill' },
    { day:'sat', time:'09:00', mode:'recovery' },
    { day:'sun', time:'09:00', mode:'recovery' }
  ],
  lastAppliedMode: 'custom',
};

// ===== Wizard Question Bank =====
// type: 'select' | 'number' | 'yesno'
// key: saved into state.lifeQuizAnswers[key]
// opts: for select; min/max/step for number; required: true enforces answer
const LIFE_QUESTIONS = [
  { key:'hsGrad',       label:'Did you graduate high school?',      type:'yesno', required:true },
  { key:'hsJobs',       label:'How many jobs did you have in high school?', type:'number', min:0, max:20, step:1, required:true },
  { key:'yearsWorking', label:'Years working since age 18',         type:'number', min:0, max:60, step:0.5, required:true },
  { key:'totalJobs',    label:'Total jobs you\'ve held',            type:'number', min:0, max:60, step:1, required:true },
  { key:'education',    label:'Highest education attained',         type:'select', opts:[
      {v:'hs', t:'High school'}, {v:'some', t:'Some college'}, {v:'aa', t:'Associate'}, {v:'ba', t:'Bachelor’s'}, {v:'grad', t:'Graduate+'}
    ], required:true },
  { key:'collegeAttended', label:'Did you attend college?',         type:'yesno', required:true },
  { key:'collegeCredits', label:'College credits completed',        type:'number', min:0, max:300, step:1, required:true },
  { key:'certs',         label:'Certificates / licenses held',      type:'number', min:0, max:50, step:1, required:true },
  { key:'income',        label:'Annual income (USD)',               type:'number', min:0, max:1000000, step:1000, required:true },
  { key:'partnered',     label:'Married / partnered?',              type:'yesno', required:true },
  { key:'kids',          label:'How many kids?',                    type:'number', min:0, max:20, step:1, required:true },
  { key:'ownVehicle',    label:'Do you own a vehicle?',             type:'yesno', required:true },
  { key:'vehiclesEver',  label:'Total vehicles ever owned',         type:'number', min:0, max:50, step:1, required:true },
  { key:'ownHome',       label:'Do you own a home?',                type:'yesno', required:true },
  { key:'homes',         label:'How many homes have you owned?',    type:'number', min:0, max:20, step:1, required:true },
  { key:'acres',         label:'Total acres of land you own',       type:'number', min:0, max:10000, step:0.01, required:true },
  { key:'savings3mo',    label:'3+ months emergency savings?',      type:'yesno', required:true },
  { key:'debtFree',      label:'Debt-free (non-mortgage)?',         type:'yesno', required:true },
  { key:'retirement',    label:'Retirement account (401k/IRA)?',    type:'yesno', required:true },
  { key:'investing',     label:'Invested (stocks/ETF/crypto)?',     type:'yesno', required:true },
  { key:'fitness',       label:'Exercise ≥3x/week?',                type:'yesno', required:true },
  { key:'military',      label:'Military service?',                 type:'yesno', required:true },
  { key:'business',      label:'Started a business?',               type:'yesno', required:true },
  { key:'abroad',        label:'Traveled outside the U.S.?',        type:'yesno', required:true },
  { key:'states',        label:'U.S. states visited (0–50)',        type:'number', min:0, max:50, step:1, required:true },
  { key:'notes',         label:'Any big milestone to record? (optional)', type:'text', required:false }
];

// ---- State load/save & migration ----
function mergeDefaults(target, def){
  const out = { ...def, ...target };
  out.totals = { ...def.totals, ...(target.totals||{}) };
  out.realms = {
    professional: { ...def.realms.professional, ...(target.realms?.professional||{}) },
    personal:     { ...def.realms.personal,     ...(target.realms?.personal||{}) },
    private:      { ...def.realms.private,      ...(target.realms?.private||{}) }
  };
  out.history = target.history || [];
  return out;
}

function migrateState(s){
  let v = s.saveVersion || 0;

  if (v < 1){
    s.game = s.game || {
      worldX: 0, pending: 0,
      queued: { attack:0, dodge:0, heal:0 },
      enemies: [],
      nextSpawnAt: 150,
      nextBossAt: 800,
      pxPerXp: 4
    };
    v = 1;
  }
  if (v < 2){
    s.buffs = s.buffs || [];
    s.inventory = s.inventory || [{ id:'cold-brew', name:'Cold Brew of Focus', desc:'+10% XP for 2h', type:'xp', mult:1.10, durationMin:120, count:1 }];
    s.energyMode = s.energyMode || 'custom';
    v = 2;
  }
  if (v < 3){
    s.achievements = s.achievements || { unlocked: [], stats: { bosses:0, enemies:0, streakBest:0 } };
    v = 3;
  }
  if (v < 4){
    s.gold = s.gold ?? 0;
    s.shopStock = s.shopStock || [];
    v = 4;
  }
  if (v < 5){
    s.modeAuto = (typeof s.modeAuto === 'boolean') ? s.modeAuto : true;
    s.modeSchedule = s.modeSchedule || [
      { day:'mon', time:'09:00', mode:'work' },
      { day:'tue', time:'09:00', mode:'work' },
      { day:'wed', time:'09:00', mode:'work' },
      { day:'thu', time:'09:00', mode:'work' },
      { day:'fri', time:'09:00', mode:'work' },
      { day:'mon', time:'18:00', mode:'chill' },
      { day:'tue', time:'18:00', mode:'chill' },
      { day:'wed', time:'18:00', mode:'chill' },
      { day:'thu', time:'18:00', mode:'chill' },
      { day:'fri', time:'18:00', mode:'chill' },
      { day:'sat', time:'09:00', mode:'recovery' },
      { day:'sun', time:'09:00', mode:'recovery' }
    ];
    s.lastAppliedMode = s.lastAppliedMode || 'custom';
    v = 5;
  }

  if (v < 8){
  s.onboarded = !!s.onboarded;
  s.lifeQuizAnswers = s.lifeQuizAnswers || null;
  s.lifeScore = s.lifeScore || 0;
  s.lifetimeAchievements = s.lifetimeAchievements || [];
  v = 8;
}

  s.saveVersion = v;
  return s;
}

function loadState(){
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) {
      const fresh = structuredClone(DEFAULT_STATE);
      fresh.saveVersion = SAVE_VERSION;
      return fresh;
    }
    const parsed = JSON.parse(raw);
    const migrated = migrateState(parsed);
    return mergeDefaults(migrated, DEFAULT_STATE);
  } catch {
    const fresh = structuredClone(DEFAULT_STATE);
    fresh.saveVersion = SAVE_VERSION;
    return fresh;
  }
}
function saveState(){ localStorage.setItem(LS_KEY, JSON.stringify(state)); }

let state = loadState();

// ---- Utilities ----
function todayLocal(){ return new Date(); }
function fmtDateTime(d){ return new Date(d).toLocaleString(); }
function fmtDate(d){ return new Date(d).toISOString().slice(0,10); }
function clamp(n,min,max){ return Math.max(min, Math.min(max, n)); }
function nextLevelXp(){ return state.xpPerLevel; }

// ---- Canvas helpers ----
function fillEllipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  if (typeof ctx.ellipse === 'function') {
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2, false);
  } else {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    ctx.arc(0, 0, 1, 0, Math.PI * 2, false);
    ctx.restore();
  }
  ctx.fill();
}

// ---------- Parallax helpers (pretty hills) ----------
const BG = {
  skyDayTop:   '#72a7ff',
  skyDayBot:   '#d6ecff',
  skyNightTop: '#0a1030',
  skyNightBot: '#0b1534',
  star:        'rgba(255,255,255,0.9)',
  sun:         '#ffd76a',
  moon:        '#cdd7ff',
  mtnFar:      '#0a1a35',
  mtnMid:      '#0e2246',
  hillNear:    '#123267',
  ground:      '#0f2b55',
  groundStripe:'#123267',
  vignette:    'rgba(0,0,0,0.55)'
};

function lerp(a,b,t){ return a + (b-a)*t; }
function mixColor(hex1, hex2, t){
  const c = (h)=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const [r1,g1,b1]=c(hex1), [r2,g2,b2]=c(hex2);
  const r=Math.round(lerp(r1,r2,t)), g=Math.round(lerp(g1,g2,t)), b=Math.round(lerp(b1,b2,t));
  return `rgb(${r},${g},${b})`;
}

// pseudo noise: cheap smooth 1D noise for hills (fast & deterministic)
function sRand(n){ // stable seeded rng 0..1
  const x = Math.sin(n*127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function noise1D(x){
  const i = Math.floor(x), f = x - i;
  const a = sRand(i), b = sRand(i+1);
  // smoothstep curve
  const u = f*f*(3-2*f);
  return a*(1-u) + b*u;
}

// convenience: rounded cloud blob
function cloud(ctx, x, y, w, h){
  ctx.save();
  ctx.beginPath();
  const r = h*0.5;
  ctx.moveTo(x-r, y);
  ctx.bezierCurveTo(x-w*0.4, y-h*0.8, x+w*0.4, y-h*0.8, x+r, y);
  ctx.bezierCurveTo(x+w*0.6, y+h*0.6, x-w*0.6, y+h*0.6, x-r, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// phase 0..1 across 24h (override-able)
function dayPhase(){
  const d=new Date(); const t=d.getHours()+d.getMinutes()/60;
  return (t/24);
}

// Baselines (rough; good enough for scoring bands)
const US_MEDIAN_INCOME = 59000;
const US_MEDIAN_STATES = 12;

function pushMilestone(id, name, desc){
  state.lifetimeAchievements = state.lifetimeAchievements || [];
  if (state.lifetimeAchievements.some(a=>a.id===id)) return;
  state.lifetimeAchievements.push({ id, name, desc, dateISO: new Date().toISOString() });
  saveState();
}

// Permanent buff (no expiry). Uses existing buff system.
function grantPermanentBuff({ name, type, mult }){
  state.buffs = state.buffs || [];
  // de-dupe by name+type
  if (state.buffs.some(b => !b.endsAtISO && b.name===name && b.type===type)) return;
  state.buffs.push({ id: crypto.randomUUID(), name, type, mult, endsAtISO: null });
  saveState();
}

// Score calc
function calcLifeScore(a){
  let s = 0;

  // Education / early work
  if (a.hsGrad === 'yes') s += 5;
  s += Math.min(10, (parseInt(a.hsJobs||'0',10)||0)); // 1pt/job up to +10
  if (a.collegeAttended === 'yes') s += 5;

  const credits = Math.max(0, parseInt(a.collegeCredits||'0',10)||0);
  if (credits >= 60) s += 5;      // AA-ish
  if (credits >= 120) s += 10;    // BA-ish
  if (a.education === 'aa') s += 8;
  if (a.education === 'ba') s += 12;
  if (a.education === 'grad') s += 18;
  s += Math.min(10, (parseInt(a.certs||'0',10)||0)); // 1pt/cert up to +10

  // Career
  const years = Math.max(0, parseFloat(a.yearsWorking||'0')||0);
  s += Math.min(20, Math.floor(years)); // +1/yr up to +20
  const jobs = Math.max(0, parseInt(a.totalJobs||'0',10)||0);
  s += Math.min(10, Math.floor(jobs/2)); // +1 per 2 jobs, up to +10
  const longest = Math.max(0, parseFloat(a.longestTenure||'0')||0);
  s += Math.min(10, Math.floor(longest/2)); // tenure stability bonus

  // Family
  if (a.partnered === 'yes') s += 5;
  const kids = Math.max(0, parseInt(a.kids||'0',10)||0);
  s += Math.min(10, kids*2); // +2 per kid, cap +10

  // Assets & property
  if (a.ownVehicle === 'yes') s += 5;
  const vehiclesEver = Math.max(0, parseInt(a.vehiclesEver||'0',10)||0);
  s += Math.min(10, Math.max(0, vehiclesEver-1)); // +1 per beyond first
  if (a.ownHome === 'yes') s += 12;
  const homes = Math.max(0, parseInt(a.homes||'0',10)||0);
  s += Math.min(10, Math.max(0, homes-1)); // +1 per extra home
  const acres = Math.max(0, parseFloat(a.acres||'0')||0);
  if (acres >= 1) s += 5;
  if (acres >= 2) s += 5;
  if (acres >= 5) s += 5; // tiered

  // Financial stability
  if (a.savings3mo === 'yes') s += 10;
  if (a.debtFree === 'yes') s += 12;
  if (a.retirement === 'yes') s += 8;
  if (a.investing === 'yes') s += 5;

  // Extras
  if (a.fitness === 'yes') s += 5;
  if (a.military === 'yes') s += 10;
  if (a.business === 'yes') s += 10;
  if (a.abroad === 'yes') s += 5;

  // Travel states vs median
  const states = Math.max(0, Math.min(50, parseInt(a.states||'0',10)||0));
  if (states > US_MEDIAN_STATES) s += Math.min(10, states - US_MEDIAN_STATES);

  // Income vs median
  const inc = Math.max(0, parseInt(a.income||'0',10)||0);
  if (inc >= US_MEDIAN_INCOME) s += (inc >= 2*US_MEDIAN_INCOME) ? 20 : 10;

  return s;
}

function lifePercentile(score){
  if (score >= 120) return 98;
  if (score >= 100) return 95;
  if (score >= 85)  return 90;
  if (score >= 70)  return 80;
  if (score >= 55)  return 65;
  if (score >= 40)  return 50;
  return 35;
}

// Permanent bonuses from score/answers (buffs use your existing multipliers)
function applyLifeBonuses(a, score){
  // Reset existing permanent “Life” buffs (optional)
  state.buffs = (state.buffs||[]).filter(b => !(b.name && b.name.startsWith('Life: ')));

  // Score tiers → baseline multipliers
  if (score >= 100) grantPermanentBuff({ name:'Life: Elite',   type:'dmg',  mult:1.15 });
  else if (score >= 85) grantPermanentBuff({ name:'Life: Gold', type:'dmg',  mult:1.10 });
  else if (score >= 70) grantPermanentBuff({ name:'Life: Silver', type:'xp', mult:1.08 });
  else if (score >= 55) grantPermanentBuff({ name:'Life: Bronze', type:'xp', mult:1.05 });

  // Specifics → targeted multipliers
  if (a.ownHome === 'yes')      grantPermanentBuff({ name:'Life: Homeowner', type:'speed', mult:1.05 });
  if ((parseInt(a.certs||'0',10)||0) >= 3) grantPermanentBuff({ name:'Life: Certified', type:'xp', mult:1.05 });
  if (a.military === 'yes')     grantPermanentBuff({ name:'Life: Veteran', type:'dmg', mult:1.08 });
  if (a.business === 'yes')     grantPermanentBuff({ name:'Life: Founder', type:'speed', mult:1.05 });
  if (a.debtFree === 'yes')     grantPermanentBuff({ name:'Life: Debt Free', type:'xp', mult:1.05 });
  if (a.savings3mo === 'yes')   grantPermanentBuff({ name:'Life: Emergency Fund', type:'speed', mult:1.03 });
  if ((parseInt(a.states||'0',10)||0) >= 25) grantPermanentBuff({ name:'Life: Traveler', type:'xp', mult:1.03 });
}

// UI helpers
let LQ_idx = 0; // current step
let LQ_answers = {}; // working answers while in wizard

function lqEl(id){ return document.getElementById(id); }
function lqSetProgress(){
  const total = LIFE_QUESTIONS.length;
  lqEl('life-quiz-progress').textContent = `${Math.min(LQ_idx+1,total)} / ${total}`;
  lqEl('life-quiz-bar').style.width = `${Math.floor((LQ_idx)/ (total-1) * 100)}%`;
}
function lqValueOrState(q){
  // prefill with saved value if exists
  const saved = (state.lifeQuizAnswers||{})[q.key];
  return LQ_answers[q.key] ?? saved ?? '';
}
function lqRenderStep(){
  const stage = lqEl('life-quiz-stage'); if (!stage) return;
  const q = LIFE_QUESTIONS[LQ_idx];
  let fieldHTML = '';
  const val = lqValueOrState(q);

  if (q.type === 'yesno'){
    fieldHTML = `
      <label>${q.label}
        <select id="lq-input" ${q.required?'required':''}>
          <option value="">Select…</option>
          <option value="yes"${val==='yes'?' selected':''}>Yes</option>
          <option value="no"${val==='no'?' selected':''}>No</option>
        </select>
      </label>`;
  } else if (q.type === 'select'){
    fieldHTML = `<label>${q.label}
      <select id="lq-input" ${q.required?'required':''}>
        <option value="">Select…</option>
        ${q.opts.map(o=>`<option value="${o.v}"${val===o.v?' selected':''}>${o.t}</option>`).join('')}
      </select>
    </label>`;
  } else if (q.type === 'number'){
    fieldHTML = `<label>${q.label}
      <input id="lq-input" type="number" value="${val||0}" min="${q.min??0}" max="${q.max??999999}" step="${q.step??1}" ${q.required?'required':''}/>
    </label>`;
  } else if (q.type === 'text'){
    fieldHTML = `<label>${q.label}
      <input id="lq-input" type="text" value="${val||''}" />
    </label>`;
  }

  stage.innerHTML = fieldHTML;
  // Nav button visibility
  lqEl('life-quiz-back').style.visibility = (LQ_idx===0) ? 'hidden' : 'visible';
  const isLast = (LQ_idx === LIFE_QUESTIONS.length-1);
  lqEl('life-quiz-next').style.display = isLast ? 'none' : 'inline-block';
  lqEl('life-quiz-submit').style.display = isLast ? 'inline-block' : 'none';
  lqSetProgress();
}

function lqReadCurrent(){
  const q = LIFE_QUESTIONS[LQ_idx];
  const input = lqEl('lq-input');
  if (!input) return true;
  let v = input.value ?? '';
  // required validation
  if (q.required && (v === '' || v === null)){
    toast('Please answer to continue'); return false;
  }
  if (q.type === 'number'){
    const n = Number(v);
    if (Number.isNaN(n)){ toast('Enter a valid number'); return false; }
    if (q.min!=null && n < q.min){ toast(`Minimum is ${q.min}`); return false; }
    if (q.max!=null && n > q.max){ toast(`Maximum is ${q.max}`); return false; }
    v = String(n);
  }
  LQ_answers[q.key] = v;
  return true;
}

// Open wizard at step 0 (or resume at last)
function openLifeQuizWizard(resume=false){
  LQ_answers = {...(state.lifeQuizAnswers||{})};
  LQ_idx = resume && state.lifeQuizAnswers ?  Math.min(LIFE_QUESTIONS.length-1, 0) : 0;
  document.getElementById('life-quiz-modal').showModal();
  lqRenderStep();
}

// Buttons
lqEl('life-quiz-back')?.addEventListener('click', ()=>{
  if (LQ_idx > 0){
    LQ_idx--; lqRenderStep();
  }
});
lqEl('life-quiz-next')?.addEventListener('click', ()=>{
  if (!lqReadCurrent()) return;
  if (LQ_idx < LIFE_QUESTIONS.length-1){
    LQ_idx++; lqRenderStep();
  }
});
lqEl('life-quiz-skip')?.addEventListener('click', ()=>{
  state.onboarded = true; saveState();
  document.getElementById('life-quiz-modal').close();
});

lqEl('life-quiz-submit')?.addEventListener('click', ()=>{
  if (!lqReadCurrent()) return;

  // Normalize numerics like before
  const a = {...LQ_answers};
  ['hsJobs','collegeCredits','certs','yearsWorking','totalJobs','longestTenure','income','kids','vehiclesEver','homes','acres','states']
    .forEach(k => a[k] = String(a[k]??'0'));

  // Calculate & persist
  const score = calcLifeScore(a);
  state.lifeQuizAnswers = a;
  state.lifeScore = score;
  state.onboarded = true;

  // Achievements + buffs (reuse your previous functions)
  const pct = lifePercentile(score);
  if (score >= 100) pushMilestone('score-elite','Elite Achiever',`Life Score ${score} (~${pct}th)`);
  else if (score >= 85) pushMilestone('score-gold','Above Average',`Life Score ${score} (~${pct}th)`);
  else if (score >= 70) pushMilestone('score-silver','Solid Progress',`Life Score ${score} (~${pct}th)`);
  else if (score >= 55) pushMilestone('score-bronze','On Track',`Life Score ${score} (~${pct}th)`);
  else pushMilestone('score-seed','Getting Started',`Life Score ${score} (~${pct}th)`);

  if (a.ownHome === 'yes') pushMilestone('life-house','Homeowner','Bought a home');
  if ((parseInt(a.homes||'0',10)||0) >= 2) pushMilestone('life-multi-home','Multiple Homes','Owned 2+ homes');
  if ((parseFloat(a.acres||'0')||0) >= 1) pushMilestone('life-acre','Land Owner','Own ≥1 acre');
  if ((parseFloat(a.acres||'0')||0) >= 2) pushMilestone('life-2acres','Land Holder','Own ≥2 acres');
  if (a.collegeAttended === 'yes') pushMilestone('life-college','College','Attended college');
  if ((parseInt(a.collegeCredits||'0',10)||0) >= 120) pushMilestone('life-120cr','Credit Milestone','120+ credits');
  if ((parseInt(a.certs||'0',10)||0) >= 3) pushMilestone('life-3certs','Certified','3+ certificates');
  if (a.military === 'yes') pushMilestone('life-mil','Military','Served in the military');
  if (a.business === 'yes') pushMilestone('life-founder','Founder','Started a business');
  if ((a.notes||'').trim()) pushMilestone('life-note-'+Date.now(),'Milestone', a.notes.trim());

  applyLifeBonuses(a, score);

  saveState();
  renderAchievements?.();
  renderBuffs?.();

  document.getElementById('life-quiz-modal').close();
  toast(`Life Score: ${score} (~${pct}th percentile)`);
});


// ---- Buffs / Inventory ----
function activeBuffs(){
  const now = Date.now();
  state.buffs = (state.buffs||[]).filter(b => !b.endsAtISO || (new Date(b.endsAtISO).getTime() > now));
  return state.buffs;
}
function buffMultiplier(kind){
  const buffs = activeBuffs().filter(b => b.type === kind);
  return buffs.reduce((m,b)=> m * (b.mult||1), 1);
}
function grantTimedBuff({name,type,mult,minutes}){
  const id = crypto.randomUUID();
  const ends = new Date(Date.now() + minutes*60000).toISOString();
  state.buffs.push({ id, name, type, mult, endsAtISO: ends });
  saveState();
}
function giveInventoryItem(meta, count){
  const idx = state.inventory.findIndex(i=>i.id===meta.id);
  if (idx>-1){
    state.inventory[idx].count = (state.inventory[idx].count||1) + (count||1);
  } else {
    state.inventory.push({ ...meta, count: (count||1) });
  }
  saveState();
}

// ---- XP / multipliers ----
function currentXpMultiplier(){
  const h = state.hp, s = state.stamina;
  if (h < 20 || s < 20) return 0.7;
  if (h > 80 && s > 80) return 1.15;
  return 1.0;
}
function addXp(realm, amount){
  amount = Number(amount)||0;
  amount = Math.max(1, Math.round(amount * currentXpMultiplier() * buffMultiplier('xp')));

  state.realms[realm].xp += amount;
  state.totals.xp += amount;

  while (state.realms[realm].xp >= nextLevelXp(state.realms[realm].level)) {
    state.realms[realm].xp -= nextLevelXp(state.realms[realm].level);
    state.realms[realm].level += 1;
    triggerLevelUpFX(`${realm} realm`);
  }
  while (state.totals.xp >= nextLevelXp(state.totals.level)) {
    state.totals.xp -= nextLevelXp(state.totals.level);
    state.totals.level += 1;
    triggerLevelUpFX(`Overall`);
  }
  saveState();
}

// ---- Daily Reset / Streak / Energy decay ----
function needsDailyReset(){
  const now = todayLocal();
  const last = state.lastReset ? new Date(state.lastReset) : null;
  const boundary = new Date(now);
  boundary.setHours(state.resetHour,0,0,0);
  if (last && last >= boundary) return false;
  return now >= boundary;
}

function applyDailyEnergyRules(){
  let decHp = 5, decSt = 5;

  const today = fmtDate(todayLocal());
  const completedToday = state.history.filter(h => fmtDate(h.completedAt)===today);
  const didHealthish = completedToday.some(h => /gym|walk|run|yoga|sleep|rest|meditat|stretch|hydrate/i.test(h.title||''));
  const didPersonal  = completedToday.some(h => h.realm === 'personal');

  if (didHealthish) decHp = 0;
  if (didPersonal)  decSt = 0;

  state.hp      = clamp(state.hp - decHp, 0, 100);
  state.stamina = clamp(state.stamina - decSt, 0, 100);
}

async function performDailyReset(){
  // Streak logic
  const today = fmtDate(todayLocal());
  const completedToday = state.history.filter(h => fmtDate(h.completedAt)===today).length;
  if (completedToday >= state.streakMinDone) {
    const yesterday = new Date(todayLocal()); yesterday.setDate(yesterday.getDate()-1);
    const y = fmtDate(yesterday);
    if (state.lastStreakDay === today) {
      // no-op
    } else if (state.lastStreakDay === y || state.lastStreakDay === null) {
      state.streak += 1;
      state.lastStreakDay = today;
    } else {
      state.streak = 1;
      state.lastStreakDay = today;
    }
  } else {
    state.streak = 0;
    state.lastStreakDay = null;
  }

  // Track best streak
  if (!state.achievements?.stats) state.achievements.stats = { bosses:0, enemies:0, streakBest:0 };
  state.achievements.stats.streakBest = Math.max(state.achievements.stats.streakBest||0, state.streak||0);

  // Energy decay
  applyDailyEnergyRules();

  // Streak gold bonus if counted today
  if (state.lastStreakDay){
    const bonus = Math.min(10 + (state.streak||1)*2, 100);
    state.gold += bonus;
    toast(`Streak bonus: +${bonus} Gold`);
  }

  state.lastReset = new Date().toISOString();
  saveState();

  // Auto-import calendar
  if (state.calendar.autoImportAtReset) {
    try { await importCalendarToday(); } catch(e){ console.warn('Auto ICS import failed', e); }
  }
  saveState();
  checkAchievements();
}

// ---- DOM ----
const els = {
  // Tabs / Views
  tabs: document.querySelectorAll('.tab[data-realm]'),
  historyTab: document.getElementById('history-tab'),
  settingsTab: document.getElementById('settings-tab'),
  realmView: document.getElementById('realm-view'),
  historyView: document.getElementById('history-view'),
  settingsView: document.getElementById('settings-view'),

  // Realm header
  realmTitle: document.getElementById('realm-title'),
  realmLevel: document.getElementById('realm-level'),
  realmXp: document.getElementById('realm-xp'),
  realmNext: document.getElementById('realm-next'),
  realmBar: document.getElementById('realm-bar'),

  // Lists & buttons
  questList: document.getElementById('quest-list'),
  addQuestBtn: document.getElementById('add-quest-btn'),
  quickAddSmall: document.getElementById('quick-add-small'),
  quickAddMed: document.getElementById('quick-add-med'),
  quickAddLarge: document.getElementById('quick-add-large'),

  // Player header
  totalLevel: document.getElementById('total-level'),
  totalXp: document.getElementById('total-xp'),
  gold: document.getElementById('gold'),
  hpBar: document.getElementById('hp-bar'),
  staminaBar: document.getElementById('stamina-bar'),
  hpInput: document.getElementById('hp-input'),
  staminaInput: document.getElementById('stamina-input'),
  levelupSound: document.getElementById('levelup-sound'),

  // Daily info
  streak: document.getElementById('streak'),
  lastReset: document.getElementById('last-reset'),

  // Modal
  modal: document.getElementById('quest-modal'),
  questTitle: document.getElementById('quest-title'),
  questSize: document.getElementById('quest-size'),
  customXpWrap: document.getElementById('custom-xp-wrap'),
  questXp: document.getElementById('quest-xp'),
  saveQuest: document.getElementById('save-quest'),

  // History/Settings
  historyList: document.getElementById('history-list'),
  playerName: document.getElementById('player-name'),
  xpPerLevel: document.getElementById('xp-per-level'),
  resetHour: document.getElementById('reset-hour'),
  streakMin: document.getElementById('streak-min'),
  exportData: document.getElementById('export-data'),
  importData: document.getElementById('import-data'),
  wipeData: document.getElementById('wipe-data'),

  // GitHub
  syncGithub: document.getElementById('sync-github'),
  ghUser: document.getElementById('gh-user'),
  ghToken: document.getElementById('gh-token'),
  ghXpPerCommit: document.getElementById('gh-xp-per-commit'),
  ghDailyCap: document.getElementById('gh-daily-cap'),

  // ICS / Calendar
  syncCalendar: document.getElementById('sync-calendar'),
  icsUrls: document.getElementById('ics-urls'),
  icsDefaultRealm: document.getElementById('ics-default-realm'),
  icsAutoImport: document.getElementById('ics-auto-import'),
  icsDurationMap: document.getElementById('ics-duration-map'),

  // Game View
  gvWorldX: document.getElementById('gv-worldx'),
  gvPending: document.getElementById('gv-pending'),
  gvToggle: document.getElementById('gv-toggle'),
  gvHudToggle: document.getElementById('gv-hud-toggle'),
  gvMotionTest: document.getElementById('gv-motion-test'),
  gameCanvas: document.getElementById('game-canvas'),

  // Buffs / Inventory / Shop
  buffChips: document.getElementById('buff-chips'),
  inventoryList: document.getElementById('inventory-list'),
  shopList: document.getElementById('shop-list'),

  // Mode schedule
  energyMode: document.getElementById('energy-mode'),
  applyMode: document.getElementById('apply-mode'),
  modeAuto: document.getElementById('mode-auto'),
  msDay: document.getElementById('ms-day'),
  msTime: document.getElementById('ms-time'),
  msMode: document.getElementById('ms-mode'),
  msAdd: document.getElementById('ms-add'),
  msList: document.getElementById('ms-list'),
};

let activeRealm = 'professional';

// ---- Renderers ----
function renderHeader(){
  document.querySelector('.player-name').textContent = state.playerName;
  els.totalLevel.textContent = `Lv ${state.totals.level}`;
  els.totalXp.textContent = state.totals.xp;
  if (els.gold) els.gold.textContent = state.gold;

  els.hpBar.style.width = state.hp + '%';
  if (els.hpInput) els.hpInput.value = state.hp;
  els.staminaBar.style.width = state.stamina + '%';
  if (els.staminaInput) els.staminaInput.value = state.stamina;

  if (els.gvWorldX) els.gvWorldX.textContent = Math.floor(state.game.worldX);
  if (els.gvPending) els.gvPending.textContent = Math.floor(state.game.pending);
}

function renderRealm(){
  const r = state.realms[activeRealm];
  const titleMap = {
    professional: "Professional Realm",
    personal: "Personal Realm",
    private: "Private Realm"
  };
  els.realmTitle.textContent = titleMap[activeRealm];
  els.realmLevel.textContent = `Lv ${r.level}`;
  els.realmXp.textContent = r.xp;
  els.realmNext.textContent = nextLevelXp(r.level);
  els.realmBar.style.width = `${Math.min(100, (r.xp / nextLevelXp(r.level))*100)}%`;

  els.questList.innerHTML = '';
  r.quests.forEach(q => {
    const li = document.createElement('li');
    li.className = 'card';
    li.innerHTML = `
      <div>
        <div><strong>${q.title}</strong></div>
        <div class="meta">+${q.xp} XP • ${q.createdAt ? new Date(q.createdAt).toLocaleDateString() : ''}</div>
      </div>
      <div class="row">
        <button data-action="done" data-id="${q.id}">Complete</button>
        <button class="ghost" data-action="del" data-id="${q.id}">Delete</button>
      </div>
    `;
    els.questList.appendChild(li);
  });

  els.streak.textContent = state.streak;
  els.lastReset.textContent = state.lastReset ? new Date(state.lastReset).toLocaleString() : '—';
}

function renderHistory(){
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate()-14);
  const items = state.history
    .filter(h => new Date(h.completedAt) >= cutoff)
    .sort((a,b)=> new Date(b.completedAt)-new Date(a.completedAt));

  els.historyList.innerHTML = '';
  for (const h of items){
    const li = document.createElement('li');
    li.className = 'card';
    li.innerHTML = `
      <div>
        <div><strong>${h.title}</strong></div>
        <div class="meta">${h.realm} • +${h.xp} XP • ${fmtDateTime(h.completedAt)}</div>
      </div>
    `;
    els.historyList.appendChild(li);
  }
}

function renderSettings(){
  if (els.playerName) els.playerName.value = state.playerName;
  if (els.xpPerLevel) els.xpPerLevel.value = state.xpPerLevel;
  if (els.resetHour) els.resetHour.value = state.resetHour;
  if (els.streakMin) els.streakMin.value = state.streakMinDone;

  // GitHub
  if (els.ghUser) els.ghUser.value = state.github.user || "";
  if (els.ghToken) els.ghToken.value = state.github.token || "";
  if (els.ghXpPerCommit) els.ghXpPerCommit.value = state.github.xpPerCommit;
  if (els.ghDailyCap) els.ghDailyCap.value = state.github.dailyCap;

  // ICS
  if (els.icsUrls) els.icsUrls.value = (state.calendar.urls || []).join('\n');
  if (els.icsDefaultRealm) els.icsDefaultRealm.value = state.calendar.defaultRealm || 'personal';
  if (els.icsAutoImport) els.icsAutoImport.value = state.calendar.autoImportAtReset ? '1' : '0';
  if (els.icsDurationMap) els.icsDurationMap.value = state.calendar.durationMap || '30:10,90:25,1440:50';

  // Mode schedule
  if (els.modeAuto) els.modeAuto.value = state.modeAuto ? '1' : '0';
  renderModeSchedule();
}

function renderBuffs(){
  activeBuffs();
  if (!els.buffChips) return;
  els.buffChips.innerHTML = '';
  const now = Date.now();
  for (const b of state.buffs){
    const left = Math.max(0, Math.floor((new Date(b.endsAtISO).getTime() - now)/60000));
    const chip = document.createElement('div');
    chip.className = 'chip';
    chip.innerHTML = `<span>${b.name}</span><span class="timer">${left}m</span>`;
    els.buffChips.appendChild(chip);
  }
}

function renderInventory(){
  if (!els.inventoryList) return;
  els.inventoryList.innerHTML = '';
  for (const it of state.inventory||[]){
    const li = document.createElement('li');
    li.className = 'card';
    li.innerHTML = `
      <div>
        <div><strong>${it.name}</strong> x${it.count||1}</div>
        <div class="meta">${it.desc||''}</div>
      </div>
      <div class="inv-actions">
        <button class="inv-use" data-id="${it.id}">Use</button>
        <button class="ghost inv-drop" data-id="${it.id}">Drop</button>
      </div>
    `;
    els.inventoryList.appendChild(li);
  }
}

function renderShop(){
  hydrateShop();
  if (!els.shopList) return;
  els.shopList.innerHTML = '';
  for (const it of state.shopStock){
    const price = shopPrice(it);
    const li = document.createElement('li');
    li.className = 'card';
    li.innerHTML = `
      <div>
        <div><strong>${it.name}</strong></div>
        <div class="meta">${it.desc}</div>
      </div>
      <div class="inv-actions">
        <span class="price">${price}g</span>
        <button class="buy" data-id="${it.id}">Buy</button>
      </div>
    `;
    els.shopList.appendChild(li);
  }
}

// ---- HUD ----
let hudDiv = null;
function ensureHudDiv(){
  if (!hudDiv){
    hudDiv = document.createElement('div');
    hudDiv.className = 'debug-hud';
    hudDiv.style.display = 'none';
    document.getElementById('game-view')?.appendChild(hudDiv);
  }
}
function renderHud(){
  if (!hudDiv) return;
  if (!state.debugHud){
    hudDiv.style.display = 'none';
    return;
  }
  hudDiv.style.display = 'block';

  const multXP = (currentXpMultiplier()*buffMultiplier('xp')).toFixed(2);
  const speed = gvPlayerSpeed().toFixed(2);
  const eCount = state.game.enemies.length;
  const nextE = state.game.nextSpawnAt;
  const nextB = state.game.nextBossAt;

  hudDiv.innerHTML = `
    <div class="row"><span>World X</span><strong>${Math.floor(state.game.worldX)}</strong></div>
    <div class="row"><span>Pending</span><strong>${Math.floor(state.game.pending)}</strong></div>
    <div class="row"><span>Enemies</span><strong>${eCount}</strong></div>
    <div class="row"><span>Next Enemy</span><strong>${nextE}</strong></div>
    <div class="row"><span>Next Boss</span><strong>${nextB}</strong></div>
    <div class="row"><span>HP/STA</span><strong>${state.hp}/${state.stamina}</strong></div>
    <div class="row"><span>XP Mult</span><strong>${multXP}</strong></div>
    <div class="row"><span>Speed</span><strong>${speed}</strong></div>
    <div class="row"><span>Buffs</span><strong>${(state.buffs||[]).length}</strong></div>
  `;
}

// ---- Actions ----
function setRealm(realm){
  activeRealm = realm;
  document.querySelectorAll('.tab[data-realm]').forEach(b=>{
    b.classList.toggle('active', b.dataset.realm===realm);
  });
  showSection('realm');
  renderRealm();
}

function showSection(which){
  els.realmView.classList.toggle('hidden', which!=='realm');
  els.historyView.classList.toggle('hidden', which!=='history');
  els.settingsView.classList.toggle('hidden', which!=='settings');
  if (which==='history') renderHistory();
  if (which==='settings') renderSettings();
}

function addQuest(title, xp){
  const q = {
    id: crypto.randomUUID(),
    title: title.trim(),
    xp: Number(xp)||10,
    createdAt: new Date().toISOString()
  };
  state.realms[activeRealm].quests.push(q);
  saveState();
  renderRealm();
}

function completeQuest(id){
  const realm = state.realms[activeRealm];
  const idx = realm.quests.findIndex(q=>q.id===id);
  if (idx===-1) return;
  const q = realm.quests[idx];
  realm.quests.splice(idx,1);

  // XP grant
  addXp(activeRealm, q.xp);
  state.history.push({ id: crypto.randomUUID(), realm: activeRealm, title: q.title, xp: q.xp, completedAt: new Date().toISOString() });

  // Game movement & queued actions
  state.game.pending += q.xp * state.game.pxPerXp;
  if (activeRealm === 'professional') state.game.queued.attack += 1;
  else if (activeRealm === 'personal') state.game.queued.dodge += 1;
  else if (activeRealm === 'private') state.game.queued.heal  += 1;

  // Recovery rules
  const t = (q.title||'').toLowerCase();
  const isHealthish = /\b(gym|walk|run|yoga|sleep|rest|meditat|stretch|hydrate)\b/.test(t);
  if (activeRealm === 'private' || isHealthish) state.hp = clamp(state.hp + 20, 0, 100);
  if (activeRealm === 'personal') state.stamina = clamp(state.stamina + 15, 0, 100);
  if (activeRealm === 'professional') state.stamina = clamp(state.stamina + 5, 0, 100);

  saveState();
  renderHeader();
  renderRealm();
  checkAchievements();
}

function deleteQuest(id){
  const realm = state.realms[activeRealm];
  const idx = realm.quests.findIndex(q=>q.id===id);
  if (idx===-1) return;
  realm.quests.splice(idx,1);
  saveState();
  renderRealm();
}

// ---- Export / Import / Wipe ----
els.exportData?.addEventListener('click', ()=>{
  const blob = new Blob([JSON.stringify(state,null,2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `level-up-jeremy-save-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});
els.importData?.addEventListener('change', async ()=>{
  const file = els.importData.files?.[0];
  if (!file) return;
  const text = await file.text();
  try {
    const data = JSON.parse(text);
    state = mergeDefaults(migrateState(data), DEFAULT_STATE);
    saveState();
    renderHeader(); setRealm(activeRealm);
    alert('Imported!');
  } catch {
    alert('Invalid file.');
  }
});
els.wipeData?.addEventListener('click', ()=>{
  if (!confirm('Wipe ALL data?')) return;
  state = structuredClone(DEFAULT_STATE);
  saveState();
  renderHeader(); setRealm('professional');
});

// ---- Settings listeners ----
els.playerName?.addEventListener('change', ()=>{
  state.playerName = els.playerName.value.trim() || 'Jeremy King';
  saveState(); renderHeader();
});
els.xpPerLevel?.addEventListener('change', ()=>{
  state.xpPerLevel = clamp(Number(els.xpPerLevel.value)||100, 50, 100000);
  saveState(); renderRealm();
});
els.resetHour?.addEventListener('change', ()=>{
  state.resetHour = clamp(Number(els.resetHour.value)||4, 0, 23);
  saveState();
});
els.streakMin?.addEventListener('change', ()=>{
  state.streakMinDone = clamp(Number(els.streakMin.value)||1, 1, 50);
  saveState();
});

// HP/STA sliders
els.hpInput?.addEventListener('input', ()=>{
  state.hp = Number(els.hpInput.value);
  saveState(); renderHeader();
});
els.staminaInput?.addEventListener('input', ()=>{
  state.stamina = Number(els.staminaInput.value);
  saveState(); renderHeader();
});

// ---- Quest UI ----
els.tabs.forEach(btn=> btn.addEventListener('click', ()=> setRealm(btn.dataset.realm)));
els.historyTab?.addEventListener('click', ()=> { document.querySelectorAll('.tab').forEach(b=>b.classList.remove('active')); showSection('history'); });
els.settingsTab?.addEventListener('click', ()=> { document.querySelectorAll('.tab').forEach(b=>b.classList.remove('active')); showSection('settings'); });

els.addQuestBtn?.addEventListener('click', ()=>{
  els.questTitle.value=''; els.questSize.value='25'; els.customXpWrap.classList.add('hidden'); els.questXp.value='10'; els.modal.showModal();
});
els.questSize?.addEventListener('change', ()=> els.customXpWrap.classList.toggle('hidden', els.questSize.value!=='custom'));
els.saveQuest?.addEventListener('click', (e)=>{
  e.preventDefault();
  const title = els.questTitle.value;
  if (!title.trim()) return;
  const xp = els.questSize.value==='custom' ? els.questXp.value : els.questSize.value;
  addQuest(title, xp);
  els.modal.close();
});
els.questList?.addEventListener('click', (e)=>{
  const btn = e.target.closest('button');
  if (!btn) return;
  const id = btn.dataset.id;
  if (btn.dataset.action==='done') completeQuest(id);
  if (btn.dataset.action==='del') deleteQuest(id);
});
[els.quickAddSmall, els.quickAddMed, els.quickAddLarge].forEach(b=>{
  b?.addEventListener('click', ()=> addQuest(`Quick Quest (+${b.dataset.xp} XP)`, b.dataset.xp));
});

// ---- GitHub Sync ----
els.ghUser?.addEventListener('change', ()=>{ state.github.user = els.ghUser.value.trim(); saveState(); });
els.ghToken?.addEventListener('change', ()=>{ state.github.token = els.ghToken.value.trim(); saveState(); });
els.ghXpPerCommit?.addEventListener('change', ()=>{ state.github.xpPerCommit = clamp(Number(els.ghXpPerCommit.value)||10, 1, 1000); saveState(); });
els.ghDailyCap?.addEventListener('change', ()=>{ state.github.dailyCap = clamp(Number(els.ghDailyCap.value)||0, 0, 100000); saveState(); });

async function syncGithub() {
  if (!state.github.user) { alert('Set GitHub Username in Settings first.'); return; }
  const base = location.origin;
  const url = new URL(base + '/api/github-proxy.php');
  url.searchParams.set('user', state.github.user);
  if (state.github.token) url.searchParams.set('token', state.github.token);

  let resp;
  try { resp = await fetch(url.toString(), { headers: { 'Accept': 'application/json' } }); }
  catch { alert('Network error hitting proxy.'); return; }
  if (!resp.ok) { const txt = await resp.text(); alert('GitHub proxy error: ' + resp.status + '\n' + txt.slice(0,200)); return; }

  const events = await resp.json();
  if (!Array.isArray(events)) { alert('Unexpected GitHub response.'); return; }

  const nowDay = fmtDate(todayLocal());
  const isToday = (iso) => fmtDate(iso) === nowDay;

  let newCommitCount = 0;
  let earnedXp = 0;
  const cap = state.github.dailyCap;

  for (const ev of events) {
    if (ev.type !== 'PushEvent') continue;
    if (!ev.created_at || !isToday(ev.created_at)) continue;
    const repo = ev.repo?.name || 'repo';
    const commits = Array.isArray(ev.payload?.commits) ? ev.payload.commits : [];
    for (const c of commits) {
      const sha = c.sha || c.id || '';
      if (!sha) continue;
      if (state.github.seenShas.includes(sha)) continue;
      const xpForThis = state.github.xpPerCommit;
      if (cap === 0 || (earnedXp + xpForThis) <= cap) {
        addXp('professional', xpForThis);
        state.history.push({ id: crypto.randomUUID(), realm: 'professional', title: `Commit: ${repo} @ ${sha.substring(0,7)}`, xp: xpForThis, completedAt: new Date().toISOString() });
        earnedXp += xpForThis;
        newCommitCount += 1;
      }
      state.github.seenShas.push(sha);
      if (state.github.seenShas.length > 5000) state.github.seenShas.splice(0, 1000);
      if (cap !== 0 && earnedXp >= cap) break;
    }
    if (cap !== 0 && earnedXp >= cap) break;
  }

  state.github.lastSync = new Date().toISOString();
  saveState();
  renderHeader();
  if (activeRealm === 'professional') renderRealm();

  alert(`GitHub Sync complete.\nNew commits: ${newCommitCount}\nXP earned: ${earnedXp}${cap?` / Cap ${cap}`:''}`);
}
els.syncGithub?.addEventListener('click', syncGithub);

// ---- ICS / Calendar Import ----
els.icsUrls?.addEventListener('change', ()=>{ state.calendar.urls = els.icsUrls.value.split('\n').map(s=>s.trim()).filter(Boolean); saveState(); });
els.icsDefaultRealm?.addEventListener('change', ()=>{ state.calendar.defaultRealm = els.icsDefaultRealm.value; saveState(); });
els.icsAutoImport?.addEventListener('change', ()=>{ state.calendar.autoImportAtReset = els.icsAutoImport.value === '1'; saveState(); });
els.icsDurationMap?.addEventListener('change', ()=>{ state.calendar.durationMap = els.icsDurationMap.value.trim() || '30:10,90:25,1440:50'; saveState(); });

function parseICSTime(v){
  if (!v) return null;
  v = String(v).trim();
  const parts = v.split(':');
  const val = parts.length>1 ? parts.slice(-1)[0] : v;
  const m = val.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return null;
  const [_, Y, Mo, D, h, mi, s, z] = m;
  if (!h) return new Date(Number(Y), Number(Mo)-1, Number(D), 0, 0, 0);
  if (z === 'Z') return new Date(Date.UTC(Number(Y), Number(Mo)-1, Number(D), Number(h), Number(mi), Number(s)));
  return new Date(Number(Y), Number(Mo)-1, Number(D), Number(h), Number(mi), Number(s));
}
function parseICS(text){
  const lines = text.replace(/\r/g,'').split('\n');
  const events = [];
  let cur = null;
  const unfolded = [];
  for (let i=0;i<lines.length;i++){
    const L = lines[i];
    if (L.startsWith(' ') && unfolded.length){ unfolded[unfolded.length-1] += L.slice(1); }
    else { unfolded.push(L); }
  }
  for (const line of unfolded) {
    if (line.startsWith('BEGIN:VEVENT')) { cur = {}; continue; }
    if (line.startsWith('END:VEVENT'))   { if (cur) events.push(cur); cur=null; continue; }
    if (!cur) continue;

    const idx = line.indexOf(':'); if (idx === -1) continue;
    const keyRaw = line.slice(0, idx);
    const val = line.slice(idx+1);
    const key = keyRaw.split(';')[0].toUpperCase();
    switch (key){
      case 'UID': cur.uid = val.trim(); break;
      case 'SUMMARY': cur.summary = val.trim(); break;
      case 'DTSTART': case 'DTSTART;TZID': cur.dtstart = parseICSTime(line); break;
      case 'DTEND': case 'DTEND;TZID': cur.dtend = parseICSTime(line); break;
    }
  }
  return events.filter(e=>e.dtstart);
}
function parseDurationMap(s){
  const out = [];
  s.split(',').map(x=>x.trim()).filter(Boolean).forEach(pair=>{
    const [minStr, xpStr] = pair.split(':');
    const min = Number(minStr)||0;
    const xp = Number(xpStr)||10;
    out.push({min, xp});
  });
  out.sort((a,b)=>a.min-b.min);
  return out.length ? out : [{min:30,xp:10},{min:90,xp:25},{min:1440,xp:50}];
}
function xpForEvent(ev, durMap, title){
  if (/\[S\]/i.test(title)) return 10;
  if (/\[M\]/i.test(title)) return 25;
  if (/\[L\]/i.test(title)) return 50;
  const start = ev.dtstart;
  const end = ev.dtend || new Date(start.getTime() + 30*60000);
  const minutes = Math.max(1, Math.round((end - start)/60000));
  for (const rule of durMap){ if (minutes <= rule.min) return rule.xp; }
  return 10;
}
function realmForEvent(title, fallback){
  if (/\[Pro\]/i.test(title)) return 'professional';
  if (/\[Personal\]/i.test(title)) return 'personal';
  if (/\[Private\]/i.test(title)) return 'private';
  return fallback;
}
function isTodayLocal(date){
  const t = new Date();
  return date.getFullYear()===t.getFullYear() && date.getMonth()===t.getMonth() && date.getDate()===t.getDate();
}
async function fetchICS(url){
  const proxy = new URL(location.origin + '/api/ics-proxy.php');
  proxy.searchParams.set('url', url);
  const res = await fetch(proxy.toString(), { cache: 'no-store' });
  if (!res.ok) throw new Error('ICS fetch failed: '+res.status);
  return res.text();
}
async function importCalendarToday(){
  const urls = state.calendar.urls || [];
  if (!urls.length) { alert('Add at least one ICS URL in Settings.'); return {added:0}; }
  const durMap = parseDurationMap(state.calendar.durationMap || '');
  let added = 0;
  for (const u of urls){
    let text;
    try { text = await fetchICS(u); }
    catch (e){ console.warn('ICS error', e); continue; }
    const events = parseICS(text);
    for (const ev of events){
      if (!ev.dtstart) continue;
      if (!isTodayLocal(ev.dtstart)) continue;
      const uid = (ev.uid || (ev.summary || '')).trim();
      const key = uid + '|' + ev.dtstart.toISOString();
      if (state.calendar.seen.includes(key)) continue;

      const title = (ev.summary || 'Calendar Event').trim();
      const realm = realmForEvent(title, state.calendar.defaultRealm || 'personal');
      const xp = xpForEvent(ev, durMap, title);

      state.realms[realm].quests.push({
        id: crypto.randomUUID(),
        title: title.replace(/\[(Pro|Personal|Private|S|M|L)\]/gi,'').trim(),
        xp,
        createdAt: new Date().toISOString()
      });

      state.calendar.seen.push(key);
      if (state.calendar.seen.length > 5000) state.calendar.seen.splice(0, 1000);
      added++;
    }
  }
  state.calendar.lastImport = new Date().toISOString();
  saveState();
  if (activeRealm) renderRealm();
  return {added};
}
els.syncCalendar?.addEventListener('click', async ()=>{
  const {added} = await importCalendarToday();
  alert(`Calendar sync complete.\nNew quests added: ${added}`);
});

// ---- Shop / Gold ----
const SHOP_CATALOG = [
  { id:'cold-brew', name:'Cold Brew of Focus', desc:'+10% XP for 2h', type:'xp', mult:1.10, durationMin:120, base:40 },
  { id:'adrenaline-shot', name:'Adrenaline Shot', desc:'+15% Speed for 1h', type:'speed', mult:1.15, durationMin:60, base:45 },
  { id:'power-glove', name:'Power Glove', desc:'+15% Damage for 1h', type:'dmg', mult:1.15, durationMin:60, base:45 },
  { id:'recovery-tea', name:'Recovery Tea', desc:'+25 HP instantly', type:'instant-hp', heal:25, base:25 },
  { id:'sparkling-water', name:'Sparkling Water', desc:'+20 Stamina instantly', type:'instant-sta', stam:20, base:25 }
];
function shopPrice(item){
  const L = state.totals.level || 1;
  const scale = 1 + Math.min(L*0.03, 1.0);
  return Math.ceil(item.base * scale);
}
function hydrateShop(){
  if (!Array.isArray(state.shopStock) || state.shopStock.length===0){
    state.shopStock = SHOP_CATALOG.map(i => ({...i}));
  }
}
els.shopList?.addEventListener('click', (e)=>{
  const btn = e.target.closest('.buy');
  if (!btn) return;
  const id = btn.dataset.id;
  const meta = SHOP_CATALOG.find(x=>x.id===id);
  if (!meta) return;
  const cost = shopPrice(meta);
  if ((state.gold||0) < cost){ toast('Not enough gold.'); return; }
  state.gold -= cost;
  if (meta.type === 'instant-hp'){
    state.hp = clamp(state.hp + (meta.heal||20), 0, 100);
    toast(`HP +${meta.heal||20}`);
  } else if (meta.type === 'instant-sta'){
    state.stamina = clamp(state.stamina + (meta.stam||20), 0, 100);
    toast(`Stamina +${meta.stam||20}`);
  } else {
    giveInventoryItem(meta, 1);
    toast(`${meta.name} purchased`);
  }
  saveState();
  renderHeader();
  renderInventory();
  renderShop();
});
els.inventoryList?.addEventListener('click', (e)=>{
  const btn = e.target.closest('button');
  if (!btn) return;
  const id = btn.dataset.id;
  const idx = state.inventory.findIndex(i=>i.id===id);
  if (idx===-1) return;
  const it = state.inventory[idx];
  if (btn.classList.contains('inv-use')){
    if (it.type === 'xp'){
      grantTimedBuff({ name: it.name, type: 'xp', mult: it.mult||1.10, minutes: it.durationMin||120 });
      toast(`${it.name} activated!`);
    } else if (it.type === 'speed'){
      grantTimedBuff({ name: it.name, type: 'speed', mult: it.mult||1.10, minutes: it.durationMin||60 });
      toast(`${it.name} activated!`);
    } else if (it.type === 'dmg'){
      grantTimedBuff({ name: it.name, type: 'dmg', mult: it.mult||1.10, minutes: it.durationMin||60 });
      toast(`${it.name} activated!`);
    } else if (it.type === 'instant-hp'){
      state.hp = clamp(state.hp + (it.heal||20), 0, 100);
      toast(`HP +${it.heal||20}`);
    } else if (it.type === 'instant-sta'){
      state.stamina = clamp(state.stamina + (it.stam||20), 0, 100);
      toast(`Stamina +${it.stam||20}`);
    }
    if (!/instant-/.test(it.type)) {
      it.count = (it.count||1) - 1;
      if (it.count <= 0) state.inventory.splice(idx,1);
    }
    saveState(); renderHeader(); renderBuffs(); renderInventory();
  }
  if (btn.classList.contains('inv-drop')){
    if (confirm(`Drop ${it.name}?`)) {
      state.inventory.splice(idx,1);
      saveState(); renderInventory();
    }
  }
});
function renderAllEconomy(){ renderBuffs(); renderInventory(); renderShop(); }

// ---- Achievements ----
const CHEEVOS = [
  { id:'first-blood',  name:'First Blood',    cond:(ctx)=> ctx.enemiesKilled>=1 },
  { id:'boss-breaker', name:'Boss Breaker',   cond:(ctx)=> ctx.bossesKilled>=1 },
  { id:'pro-day',      name:'Pro Day',        cond:(ctx)=> ctx.completedTodayPro>=3 },
  { id:'balanced',     name:'Balanced Day',   cond:(ctx)=> ctx.completedTodayPro>=1 && ctx.completedTodayPersonal>=1 && ctx.completedTodayPrivate>=1 },
  { id:'streak-5',     name:'Hot Streak',     cond:(ctx)=> (state.streak||0) >= 5 },
  { id:'walker-2k',    name:'2K Walker',      cond:(ctx)=> state.game.worldX >= 2000 },
];
function achCtx(){
  const today = fmtDate(todayLocal());
  const hist = state.history || [];
  return {
    enemiesKilled: state.achievements?.stats?.enemies || 0,
    bossesKilled:  state.achievements?.stats?.bosses || 0,
    completedTodayPro:      hist.filter(h => h.realm==='professional' && fmtDate(h.completedAt)===today).length,
    completedTodayPersonal: hist.filter(h => h.realm==='personal'     && fmtDate(h.completedAt)===today).length,
    completedTodayPrivate:  hist.filter(h => h.realm==='private'      && fmtDate(h.completedAt)===today).length,
  };
}
function checkAchievements(){
  state.achievements = state.achievements || { unlocked: [], stats: { bosses:0, enemies:0, streakBest:0 } };
  const unlocked = new Set(state.achievements.unlocked || []);
  const ctx = achCtx();
  let newly = [];
  for (const c of CHEEVOS){
    if (unlocked.has(c.id)) continue;
    if (c.cond(ctx)){ unlocked.add(c.id); newly.push(c.name); }
  }
  state.achievements.unlocked = Array.from(unlocked);
  if (newly.length){ saveState(); newly.forEach(n => toast(`Achievement: ${n}`)); }
}

// ---- Toast ----
function toast(msg){
  const t = document.createElement('div');
  t.textContent = msg;
  t.style.position='fixed'; t.style.top='16px'; t.style.left='50%'; t.style.transform='translateX(-50%)';
  t.style.padding='8px 14px'; t.style.background='var(--accent)'; t.style.color='#00111a';
  t.style.borderRadius='8px'; t.style.zIndex=10000; t.style.fontWeight='700';
  document.body.appendChild(t); setTimeout(()=>t.remove(), 1500);
}

// ---- Level Up FX ----
function triggerLevelUpFX(context){
  try { els.levelupSound.currentTime = 0; els.levelupSound.play(); } catch(e){}
  const colors = ['#38bdf8','#22c55e','#facc15','#f43f5e','#a855f7'];
  for (let i=0;i<50;i++){
    const conf = document.createElement('div');
    conf.style.position='fixed'; conf.style.width='6px'; conf.style.height='6px';
    conf.style.background=colors[Math.floor(Math.random()*colors.length)];
    conf.style.top=(Math.random()*100)+'%'; conf.style.left=(Math.random()*100)+'%';
    conf.style.opacity=1; conf.style.zIndex=9999;
    document.body.appendChild(conf);
    const dx = (Math.random()-0.5)*200, dy = (Math.random()-0.5)*200, dur = 1000+Math.random()*500;
    conf.animate([{ transform:`translate(0,0)`, opacity:1 },{ transform:`translate(${dx}px,${dy}px)`, opacity:0 }], { duration: dur, easing: 'ease-out' }).onfinish=()=>conf.remove();
  }
  const toastDiv = document.createElement('div');
  toastDiv.textContent = `LEVEL UP! (${context})`;
  toastDiv.style.position='fixed'; toastDiv.style.top='20px'; toastDiv.style.left='50%';
  toastDiv.style.transform='translateX(-50%)'; toastDiv.style.padding='10px 16px';
  toastDiv.style.background='var(--accent)'; toastDiv.style.color='#00111a'; toastDiv.style.fontWeight='bold';
  toastDiv.style.borderRadius='8px'; toastDiv.style.zIndex=10000;
  document.body.appendChild(toastDiv); setTimeout(()=>toastDiv.remove(), 2000);
}

// ---- Mode Presets + Scheduler ----
function applyEnergyMode(mode){
  state.energyMode = mode;
  switch(mode){
    case 'work':
      state.hp = clamp(state.hp, 50, 100);
      state.stamina = clamp(state.stamina, 70, 100);
      grantTimedBuff({ name:'Focus Mode', type:'speed', mult:1.08, minutes:120 });
      break;
    case 'chill':
      state.hp = clamp(state.hp + 10, 0, 100);
      state.stamina = clamp(state.stamina + 10, 0, 100);
      break;
    case 'recovery':
      state.hp = clamp(state.hp + 25, 0, 100);
      state.stamina = clamp(state.stamina + 15, 0, 100);
      grantTimedBuff({ name:'Recovery', type:'xp', mult:0.9, minutes:120 });
      break;
    default:
      // custom
  }
  state.lastAppliedMode = mode;
  saveState(); renderHeader(); renderBuffs();
}
els.applyMode?.addEventListener('click', ()=>{
  const m = els.energyMode.value || 'custom';
  applyEnergyMode(m);
  state.lastAppliedMode = m;
  saveState();
});

// Mode schedule UI
function dayIdx(d){ return ['sun','mon','tue','wed','thu','fri','sat'].indexOf(d); }
function nowDayKey(){ return ['sun','mon','tue','wed','thu','fri','sat'][new Date().getDay()]; }
function nowTimeStr(){ const d=new Date(); const hh=String(d.getHours()).padStart(2,'0'); const mm=String(d.getMinutes()).padStart(2,'0'); return `${hh}:${mm}`; }
function cmpTime(a,b){ return a.localeCompare(b); }

function renderModeSchedule(){
  if (!els.msList) return;
  els.msList.innerHTML = '';
  const order = ['mon','tue','wed','thu','fri','sat','sun'];
  const rules = (state.modeSchedule||[]).slice().sort((r1,r2)=>{
    const di = order.indexOf(r1.day) - order.indexOf(r2.day);
    if (di !== 0) return di;
    return cmpTime(r1.time, r2.time);
  });
  for (const r of rules){
    const li = document.createElement('li');
    li.className = 'card';
    li.innerHTML = `
      <div>
        <div><strong>${r.mode.toUpperCase()}</strong></div>
        <div class="meta">${r.day.toUpperCase()} @ ${r.time}</div>
      </div>
      <div class="row">
        <span class="badge">${r.mode}</span>
        <button class="ghost" data-del="${r.day}|${r.time}|${r.mode}">Delete</button>
      </div>
    `;
    els.msList.appendChild(li);
  }
}
els.modeAuto?.addEventListener('change', ()=>{ state.modeAuto = els.modeAuto.value === '1'; saveState(); });
els.msAdd?.addEventListener('click', ()=>{
  const day = (els.msDay.value||'mon').toLowerCase();
  const time = els.msTime.value || '09:00';
  const mode = (els.msMode.value||'chill').toLowerCase();
  state.modeSchedule = state.modeSchedule || [];
  const idx = state.modeSchedule.findIndex(r => r.day===day && r.time===time);
  if (idx >= 0) state.modeSchedule[idx] = { day, time, mode };
  else state.modeSchedule.push({ day, time, mode });
  saveState(); renderModeSchedule();
});
els.msList?.addEventListener('click', (e)=>{
  const btn = e.target.closest('button[data-del]');
  if (!btn) return;
  const [day,time,mode] = btn.dataset.del.split('|');
  state.modeSchedule = (state.modeSchedule||[]).filter(r => !(r.day===day && r.time===time && r.mode===mode));
  saveState(); renderModeSchedule();
});
function findScheduledMode(nowDay, nowTime){
  const rules = state.modeSchedule || [];
  const order = ['sun','mon','tue','wed','thu','fri','sat'];
  const todayRules = rules.filter(r => r.day === nowDay).sort((a,b)=>cmpTime(a.time,b.time));
  let choice = todayRules.filter(r => cmpTime(r.time, nowTime) <= 0).pop();
  if (choice) return choice.mode;
  let idx = order.indexOf(nowDay);
  for (let step=1; step<7; step++){
    idx = (idx - 1 + 7) % 7;
    const dkey = order[idx];
    const dayRules = rules.filter(r => r.day === dkey).sort((a,b)=>cmpTime(a.time,b.time));
    if (dayRules.length) return dayRules[dayRules.length-1].mode;
  }
  return null;
}
let modeCheckTimer = null;
function startModeScheduler(){
  if (modeCheckTimer) clearInterval(modeCheckTimer);
  const tick = ()=>{
    if (!state.modeAuto) return;
    const d = nowDayKey();
    const t = nowTimeStr();
    const scheduled = findScheduledMode(d, t);
    if (scheduled && scheduled !== state.lastAppliedMode){
      applyEnergyMode(scheduled);
      state.lastAppliedMode = scheduled;
      saveState();
      toast(`Mode: ${scheduled.toUpperCase()}`);
    }
  };
  tick();
  modeCheckTimer = setInterval(tick, 60*1000);
}

// ---- Game (Canvas) ----
let gv = { ctx: null, running: true, last: 0, h: 280, w: 900 };

function gvResize(){
  const c = els.gameCanvas;
  if (!c) return;
  const dpr = Math.min(window.devicePixelRatio||1, 2);
  const cssW = c.clientWidth || 900;
  const cssH = 280;
  c.width = Math.floor(cssW * dpr);
  c.height = Math.floor(cssH * dpr);
  gv.w = c.width; gv.h = c.height;
  gv.ctx = c.getContext('2d');
  gv.ctx.scale(dpr, dpr);
}
window.addEventListener('resize', gvResize);
els.gvToggle?.addEventListener('click', ()=>{
  gv.running = !gv.running;
  els.gvToggle.textContent = gv.running ? 'Pause' : 'Resume';
});
els.gvHudToggle?.addEventListener('click', ()=>{
  state.debugHud = !state.debugHud; saveState(); renderHud();
});
document.addEventListener('keydown', (e)=>{
  if (e.key.toLowerCase() === 'h'){ state.debugHud = !state.debugHud; saveState(); renderHud(); }
});
els.gvMotionTest?.addEventListener('click', ()=>{
  state.game.pending += 3000;
  saveState();
});

// Player speed with buffs
function gvPlayerSpeed(){
  const hpMul = 0.5 + (state.hp/100)*1.0;
  const stMul = 0.5 + (state.stamina/100)*1.0;
  return 1.5 * hpMul * stMul * buffMultiplier('speed');
}

// Parallax background (guaranteed scrolling)
function drawParallax(){
  const ctx = gv.ctx; if (!ctx) return;
  const W = els.gameCanvas.clientWidth || 900;
  const H = 280;
  const X = state.game.worldX;

  ctx.imageSmoothingEnabled = false;

  // ----- Day/Night sky gradient
  const ph = dayPhase(); // 0..1
  // Map phase to day(0.2–0.7) vs night
  const isDay = (ph > 0.20 && ph < 0.70);
  const t = isDay ? (ph-0.20)/0.50 : (ph<0.20 ? (ph/0.20) : (1-(ph-0.70)/0.30)); // 0..1 blend
  const top = mixColor(BG.skyNightTop, BG.skyDayTop,  t);
  const bot = mixColor(BG.skyNightBot, BG.skyDayBot,  t);

  const g = ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0, top);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0,0,W,H);

  // ----- Sun/Moon
  const orbX = (W * ((ph + 0.25) % 1)); // offset so noon near center
  const orbY = H*0.15 + Math.sin(ph*Math.PI*2)*H*0.10;
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = isDay ? BG.sun : BG.moon;
  ctx.beginPath();
  ctx.arc(orbX, orbY, isDay ? 16 : 10, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();

  // ----- Stars at night
  if (!isDay){
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = BG.star;
    const seed = Math.floor(X*0.02);
    for (let i=0;i<60;i++){
      const rx = ((i*79 + seed*53) % W);
      const ry = (i*47 % (H*0.55));
      ctx.fillRect(rx, ry, 1, 1);
    }
    ctx.restore();
  }

  // helper to scroll a layer by factor and tile
  function layerShift(factor, draw){
    ctx.save();
    const shift = -((X * factor) % W);
    ctx.translate(shift, 0);
    draw(0);
    ctx.translate(W, 0);
    draw(1);
    ctx.restore();
  }

  // ----- Far mountains (smooth noise ridge)
  layerShift(0.12, ()=>{
    ctx.save();
    ctx.fillStyle = BG.mtnFar;
    ctx.beginPath();
    ctx.moveTo(0, H*0.72);
    for (let x=0;x<=W;x+=8){
      const nx = (x+X*0.05)/140;
      const y = H*0.68 + noise1D(nx)*22;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath(); ctx.fill();
    ctx.restore();
  });

  // ----- Mid hills
  layerShift(0.25, ()=>{
    ctx.save();
    ctx.fillStyle = BG.mtnMid;
    ctx.beginPath();
    ctx.moveTo(0, H*0.80);
    for (let x=0;x<=W;x+=6){
      const nx = (x+X*0.1)/90;
      const y = H*0.78 + noise1D(nx)*18;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath(); ctx.fill();
    ctx.restore();
  });

  // ----- Near hill line (gives depth edge)
  layerShift(0.45, ()=>{
    ctx.save();
    ctx.fillStyle = BG.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, H*0.86);
    for (let x=0;x<=W;x+=4){
      const nx = (x+X*0.18)/60;
      const y = H*0.84 + noise1D(nx)*12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath(); ctx.fill();
    ctx.restore();
  });

  // ----- Ground slab
  ctx.fillStyle = BG.ground;
  ctx.fillRect(0, H-50, W, 50);

  // Ground stripes (fast)
  ctx.save();
  const tileW = 26;
  const groundShift = -((X * 0.9) % tileW);
  ctx.fillStyle = BG.groundStripe;
  for (let x=groundShift - tileW; x < W + tileW; x += tileW){
    ctx.fillRect(x, H-48, 7, 48);
  }
  ctx.restore();

  // ----- Soft clouds (day only)
  if (isDay){
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#ffffff';
    // deterministic positions from worldX
    const base = Math.floor(X/180);
    for (let i=0;i<4;i++){
      const cx = ((i*240 + (base%240)*3) - (X*0.18)%240);
      const cy = 40 + (i%2)*18;
      cloud(ctx, cx, cy, 120, 28);
    }
    ctx.restore();
  }

  // ----- Vignette (subtle focus)
  ctx.save();
  const vg = ctx.createRadialGradient(W/2, H*0.75, H*0.2, W/2, H*0.75, H*0.9);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, BG.vignette);
  ctx.fillStyle = vg;
  ctx.fillRect(0,0,W,H);
  ctx.restore();
}


// Pixel sprite helpers
function makePixelFrame(pixels, sw=32, sh=32){
  const c = document.createElement('canvas');
  c.width = sw; c.height = sh;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  for (const p of pixels){ ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.w, p.h); }
  return c;
}
function drawPixelFrame(ctx, frameCanvas, dx, dy, scale=3){
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(frameCanvas, Math.round(dx), Math.round(dy), frameCanvas.width*scale, frameCanvas.height*scale);
}

// Player frames (8-frame walk + idle)
const PC = { skin:'#e5e7eb', shirt:'#38bdf8', arm:'#22c55e', sword:'#facc15', shadow:'rgba(0,0,0,0.25)' };
function playerBasePixels(){ return [ {x:10,y:6,w:12,h:8,color:PC.skin}, {x:10,y:14,w:12,h:14,color:PC.shirt} ]; }
function legPose(frame){
  const p = frame % 8;
  const left  = [{x:9, y:28, w:6, h:4, color: p<4 ? '#334155' : '#64748b'}];
  const right = [{x:17,y:28, w:6, h:4, color: p<4 ? '#64748b' : '#334155'}];
  return [...left, ...right];
}
function armPose(frame){
  const p = frame % 8;
  const shift = [-2,-1,0,1,2,1,0,-1][p];
  const LA = {x:7+shift,  y:16+(shift>0?0:2), w:5, h:10, color:PC.arm};
  const RA = {x:21-shift, y:16+(shift<0?0:2), w:5, h:10, color:PC.arm};
  return [LA, RA];
}
function swordPixels(queuedAttack){ return queuedAttack>0 ? [{x:24,y:18,w:6,h:2,color:PC.sword}] : []; }
const PLAYER_FRAMES_8 = Array.from({length:8}).map((_,i)=> makePixelFrame([ ...playerBasePixels(), ...armPose(i), ...legPose(i) ], 32, 32));
function playerFrameWithSword(frame, queuedAttack){
  if (!queuedAttack) return PLAYER_FRAMES_8[frame%8];
  return makePixelFrame([ ...playerBasePixels(), ...armPose(frame), ...legPose(frame), ...swordPixels(queuedAttack) ], 32, 32);
}
// Idle frames
function playerIdlePixels(breathe=0){
  const shift = breathe ? 1 : 0;
  const px = [
    {x:10,y:6+shift,w:12,h:8,color:PC.skin},
    {x:10,y:14+shift,w:12,h:14,color:PC.shirt},
    {x:7, y:16+shift, w:5, h:10, color:PC.arm},
    {x:21,y:16+shift, w:5, h:10, color:PC.arm},
    {x:9, y:28+shift, w:6, h:4, color:'#334155'},
    {x:17,y:28+shift, w:6, h:4, color:'#64748b'},
  ];
  return makePixelFrame(px, 32, 32);
}
const PLAYER_IDLE_FRAMES = [playerIdlePixels(0), playerIdlePixels(1)];

// Enemy (slime) frames
function slimeFrame(bob=0){
  const baseY = 8 + bob;
  const body = [
    {x:6,y:baseY+6,w:20,h:10,color:'#f43f5e'},
    {x:8,y:baseY+4,w:16,h:4,color:'#fb7185'},
    {x:12,y:baseY+8,w:2,h:2,color:'#0f172a'},
    {x:18,y:baseY+8,w:2,h:2,color:'#0f172a'}
  ];
  return makePixelFrame(body, 32, 24);
}
const SLIME_FRAMES = [slimeFrame(0), slimeFrame(1)];

// Draw player (idle vs walk by distance)
function drawPlayer(){
  const ctx = gv.ctx;
  if (!ctx) return;
  const baseX = 120, groundY = 230;

  // Shadow
  ctx.save();
  ctx.fillStyle = PC.shadow;
  fillEllipse(ctx, baseX, groundY+18, 22, 7);
  ctx.restore();

  // Aura if any buff
  if (activeBuffs().length){
    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(baseX, groundY-30, 34, 0, Math.PI*2, false);
    ctx.stroke();
    ctx.restore();
  }

  // Choose frame
  let frameCanvas;
  if (state.gameAnim.idle){
    const idleIdx = Math.floor(performance.now()/450) % 2;
    frameCanvas = PLAYER_IDLE_FRAMES[idleIdx];
  } else {
    frameCanvas = playerFrameWithSword(state.gameAnim.frame, state.game.queued.attack);
  }
  drawPixelFrame(ctx, frameCanvas, baseX-48, groundY-72, 3);
}

// Draw enemies (with flash on hit; boss larger)
function drawEnemies(){
  const ctx = gv.ctx; if (!ctx) return;
  const groundY = 230;
  const frame = (Math.floor(performance.now()/180) % 2);
  const now = performance.now();

  for (const e of state.game.enemies){
    const screenX = e.x - state.game.worldX;
    if (screenX < -80 || screenX > els.gameCanvas.clientWidth + 80) continue;

    const isBoss = e.type === 'boss';
    const barW = isBoss ? 140 : 48;

    // HP bar
    ctx.save();
    ctx.fillStyle = '#111827';
    ctx.fillRect(screenX - barW/2, groundY - 60, barW, 8);
    ctx.fillStyle = '#22c55e';
    const w = Math.max(0, (e.hp/(isBoss?220:60)) * barW);
    ctx.fillRect(screenX - barW/2, groundY - 60, w, 8);
    ctx.restore();

    // Enemy sprite
    const scale = isBoss ? 4 : 3;
    drawPixelFrame(ctx, SLIME_FRAMES[frame], screenX-48, groundY-56 - (isBoss?18:0), scale);

    // Hit flash overlay
    const flashing = now < (e.flashUntil || 0);
    if (flashing){
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#ffffff';
      const fc = SLIME_FRAMES[frame];
      ctx.fillRect(screenX-48, groundY-56 - (isBoss?18:0), fc.width*scale, fc.height*scale);
      ctx.restore();
    }
  }
}

// Splash FX
function splashAt(x,y,color='#38bdf8'){
  const ctx = gv.ctx;
  if (!ctx) return;
  ctx.save();
  ctx.fillStyle = color;
  for (let i=0;i<8;i++){
    ctx.beginPath();
    ctx.arc(x + (Math.random()-0.5)*20, y + (Math.random()-0.5)*20, 2+Math.random()*2, 0, Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
}

// Enemy spawn & boss spawn
function gvEnsureEnemy(){
  if (state.game.worldX + state.game.pending >= state.game.nextSpawnAt){
    state.game.enemies.push({ x: state.game.nextSpawnAt + 60, hp: 60, vx: 0, flashUntil: 0 });
    state.game.nextSpawnAt += 150;
  }
}
function gvEnsureBoss(){
  if (state.game.worldX + state.game.pending >= state.game.nextBossAt){
    state.game.enemies.push({ x: state.game.nextBossAt + 80, hp: 220, vx: 0, flashUntil: 0, type: 'boss' });
    state.game.nextBossAt += 800;
    toast('Boss Approaches!');
  }
}

// Combat
function gvAttackIfReady(){
  const enemy = state.game.enemies[0];
  if (!enemy) return;

  const inRange = (enemy.x - state.game.worldX) < 180;
  if (!inRange) return;

  // Heal & Dodge consume even without attack
  if (state.game.queued.heal > 0){
    state.hp = clamp(state.hp + 15, 0, 100);
    state.game.queued.heal -= 1;
  }
  if (state.game.queued.dodge > 0){
    state.stamina = clamp(state.stamina + 10, 0, 100);
    state.game.queued.dodge -= 1;
  }

  if (state.game.queued.attack > 0){
    const bothHigh = state.hp > 80 && state.stamina > 80;
    const crit = bothHigh && Math.random() < 0.25;
    const base = 18 + state.realms.professional.level * 2;
    const dmg = Math.floor(base * (crit ? 1.8 : 1.0) * buffMultiplier('dmg'));

    enemy.hp -= dmg;
    enemy.vx = -2.5 - Math.min(3, dmg/30);
    enemy.flashUntil = performance.now() + 120;

    const fx = crit ? '#facc15' : '#38bdf8';
    splashAt(140 + Math.random()*40, gv.h-90 - Math.random()*20, fx);

    state.game.queued.attack -= 1;

    if (enemy.hp <= 0){
      const wasBoss = enemy.type === 'boss';
      state.game.enemies.shift();

      // Stats
      if (!state.achievements?.stats) state.achievements.stats = { bosses:0, enemies:0, streakBest:0 };
      if (wasBoss) state.achievements.stats.bosses += 1; else state.achievements.stats.enemies += 1;

      // Gold
      const baseGold = wasBoss ? 25 : 5;
      const levelBonus = Math.floor(state.totals.level / 3);
      const goldEarned = baseGold + levelBonus;
      state.gold += goldEarned;

      // XP & FX
      addXp('professional', wasBoss ? 30 : 5);
      triggerLevelUpFX(wasBoss ? `Boss Slain (+${goldEarned}g)` : `Enemy Slain (+${goldEarned}g)`);

      // Boss drop
      if (wasBoss){
        giveInventoryItem({ id:'cold-brew', name:'Cold Brew of Focus', desc:'+10% XP for 2h', type:'xp', mult:1.10, durationMin:120 }, 1);
        toast('Boss dropped: Cold Brew of Focus!');
        renderInventory();
      }
      saveState(); checkAchievements(); renderHeader();
    }
  }
}

// ---- Game Loop ----
let hudTimer = null;
let lastEnergyTick = performance.now();
const ENERGY_TICK_MS = 60000; // per minute

function gameStep(ts){
  if (!gv.running){ requestAnimationFrame(gameStep); return; }
  const dt = gv.last ? (ts - gv.last)/16.67 : 1;
  gv.last = ts;

  // Movement
  const speed = gvPlayerSpeed()*dt;
  const move = Math.min(state.game.pending, speed);
  state.game.worldX += move;
  state.game.pending -= move;

  // Distance-driven animation state
  const dx = state.game.worldX - state.gameAnim.lastX;
  state.gameAnim.lastX = state.game.worldX;
  const moving = dx > 0.05;
  state.gameAnim.idle = !moving;
  if (moving){
    const STEP_LEN = 16;
    state.gameAnim.distAcc += dx;
    while (state.gameAnim.distAcc >= STEP_LEN){
      state.gameAnim.frame = (state.gameAnim.frame + 1) % 8;
      state.gameAnim.distAcc -= STEP_LEN;
    }
  }

  // Spawns & combat
  gvEnsureEnemy();
  gvEnsureBoss();
  gvAttackIfReady();

  // Live energy decay
  if (ts - lastEnergyTick >= ENERGY_TICK_MS){
    lastEnergyTick = ts;
    const active = state.game.pending > 0 || state.game.enemies.length>0;
    const hpDrain = active ? 0.2 : 0.1;
    const stDrain = active ? 0.35 : 0.15;
    state.hp = clamp(state.hp - hpDrain, 0, 100);
    state.stamina = clamp(state.stamina - stDrain, 0, 100);
    saveState();
    renderHeader();
  }

  // Draw
  drawParallax();
  drawEnemies();
  drawPlayer();

  // HUD
  renderHud();
  requestAnimationFrame(gameStep);
}

// ---- Init ----
(function init(){
  if (needsDailyReset()) performDailyReset();

  // Wire misc UI
  ensureHudDiv();

  renderHeader();
  setRealm('professional');
if (!state.onboarded) openLifeQuizWizard(false);
  renderBuffs();
  renderInventory();
  renderShop();
  renderHud();

  // Canvas
  gvResize();
  requestAnimationFrame(gameStep);

  // Scheduler
  startModeScheduler();
})();
