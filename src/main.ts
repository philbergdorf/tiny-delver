import './style.css';
import { assets } from './game/assets';
import { sound } from './game/audio';
import {
  PERKS,
  PERM_UPGRADES,
  UPGRADE_ORDER,
  getBiomeForStage
} from './game/config';
import { MochiEngine } from './game/engine';
import { MochiRenderer } from './game/renderer';

const app = document.getElementById('app')!;
app.innerHTML = `
  <div class="phone-shell">
    <canvas class="game-canvas" id="gameCanvas"></canvas>

    <div class="play-hud hidden" id="playHud">
      <div class="hud-top-row">
        <div class="hud-group">
          <div class="badge-pill" id="hudStage">STAGE 1</div>
          <div class="badge-pill badge-swings" id="hudSwings">26</div>
          <div class="badge-pill badge-coins" id="hudCoins">$0</div>
        </div>
        <div class="hud-group">
          <button class="hud-btn" id="btnMutePlay">SFX</button>
          <button class="hud-btn" id="btnCamp">CAMP</button>
        </div>
      </div>

      <div class="hud-progress-row">
        <div class="progress-card">
          <span class="progress-label" id="hudBiome">Clover Meadow</span>
          <div class="progress-track"><div class="progress-fill" id="hudGoalBar"></div></div>
          <span class="progress-label" id="hudGoalText">Vault</span>
        </div>
      </div>

      <div class="perk-strip" id="perkStrip"></div>
    </div>

    <div class="tap-hint hidden" id="tapHint">Tap glowing blocks to dig &amp; match 3+ gems!</div>

    <!-- Cozy Camp Screen -->
    <div class="overlay-screen" id="campScreen">
      <div class="camp-hero">
        <img class="camp-banner-img" src="./sprites/camp_banner.png" alt="Mochi Mine Camp" />
        <div class="camp-title-bar">
          <div class="game-logo">MOCHI MINE</div>
          <button class="hud-btn" id="btnMuteCamp">SFX</button>
        </div>
      </div>

      <div class="camp-stats-row">
        <div class="stat-card">
          <span class="stat-k">COINS</span>
          <span class="stat-v" id="campCoins">$0</span>
        </div>
        <div class="stat-card">
          <span class="stat-k">BEST STAGE</span>
          <span class="stat-v" id="campBest">Stage 1</span>
        </div>
      </div>

      <div class="checkpoint-box">
        <div class="box-heading">Start From Checkpoint</div>
        <div class="checkpoint-pills" id="checkpointPills"></div>
      </div>

      <button class="play-cta" id="btnStartRun">DIG IN!</button>

      <div class="box-heading">Camp Upgrades</div>
      <div class="upgrades-list" id="campUpgrades"></div>
    </div>

    <!-- Stage Clear + 1-of-3 Perk Pick Modal -->
    <div class="modal-backdrop hidden" id="perkModal">
      <div class="modal-card">
        <div class="modal-heading" id="perkHeading">STAGE 1 CLEAR!</div>
        <div class="modal-sub" id="perkSub">Vault Bonus +$77! Choose a Perk:</div>
        <div class="perk-cards" id="perkCards"></div>
      </div>
    </div>

    <!-- Run Summary Modal -->
    <div class="modal-backdrop hidden" id="runOverModal">
      <div class="modal-card">
        <div class="modal-heading">OUT OF SWINGS!</div>
        <div class="modal-sub" id="runOverSub">Mochi hopped back to camp with shiny loot!</div>
        <div class="camp-stats-row">
          <div class="stat-card">
            <span class="stat-k">STAGE</span>
            <span class="stat-v" id="overStage">1</span>
          </div>
          <div class="stat-card">
            <span class="stat-k">EARNED</span>
            <span class="stat-v" id="overCoins">+$0</span>
          </div>
        </div>
        <button class="play-cta" id="btnBackToCamp">BACK TO CAMP</button>
      </div>
    </div>
  </div>
`;

const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
const playHud = document.getElementById('playHud')!;
const hudStage = document.getElementById('hudStage')!;
const hudSwings = document.getElementById('hudSwings')!;
const hudCoins = document.getElementById('hudCoins')!;
const hudBiome = document.getElementById('hudBiome')!;
const hudGoalBar = document.getElementById('hudGoalBar')!;
const hudGoalText = document.getElementById('hudGoalText')!;
const perkStrip = document.getElementById('perkStrip')!;
const tapHint = document.getElementById('tapHint')!;

const btnMutePlay = document.getElementById('btnMutePlay') as HTMLButtonElement;
const btnMuteCamp = document.getElementById('btnMuteCamp') as HTMLButtonElement;
const btnCamp = document.getElementById('btnCamp') as HTMLButtonElement;

const campScreen = document.getElementById('campScreen')!;
const campCoins = document.getElementById('campCoins')!;
const campBest = document.getElementById('campBest')!;
const checkpointPills = document.getElementById('checkpointPills')!;
const btnStartRun = document.getElementById('btnStartRun') as HTMLButtonElement;
const campUpgrades = document.getElementById('campUpgrades')!;

const perkModal = document.getElementById('perkModal')!;
const perkHeading = document.getElementById('perkHeading')!;
const perkSub = document.getElementById('perkSub')!;
const perkCards = document.getElementById('perkCards')!;

const runOverModal = document.getElementById('runOverModal')!;
const overStage = document.getElementById('overStage')!;
const overCoins = document.getElementById('overCoins')!;
const btnBackToCamp = document.getElementById('btnBackToCamp') as HTMLButtonElement;

let hasTappedOnce = false;

const engine = new MochiEngine(() => syncUI());
const renderer = new MochiRenderer(canvas);

function updateMuteButtons(): void {
  const label = sound.isMuted() ? 'MUTE' : 'SFX';
  btnMutePlay.textContent = label;
  btnMuteCamp.textContent = label;
}
updateMuteButtons();

btnMutePlay.addEventListener('click', () => {
  sound.toggleMuted();
  updateMuteButtons();
});

btnMuteCamp.addEventListener('click', () => {
  sound.toggleMuted();
  updateMuteButtons();
});

btnCamp.addEventListener('click', () => {
  engine.returnToCamp();
});

btnStartRun.addEventListener('click', () => {
  engine.startRun(engine.startStageChoice);
});

btnBackToCamp.addEventListener('click', () => {
  engine.returnToCamp();
});

canvas.addEventListener('pointerdown', (e: PointerEvent) => {
  if (engine.screen !== 'playing') return;
  const cell = renderer.screenToCell(e.clientX, e.clientY);
  if (!cell) return;
  const [col, row] = cell;
  if (engine.tapCell(col, row)) {
    hasTappedOnce = true;
    tapHint.classList.add('hidden');
  }
});

window.addEventListener('keydown', (e: KeyboardEvent) => {
  if (engine.screen === 'camp' && e.code === 'Enter') {
    engine.startRun(engine.startStageChoice);
    return;
  }
  if (engine.screen !== 'playing') return;
  let handled = false;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') handled = engine.moveOrDigDir(-1, 0);
  if (e.code === 'ArrowRight' || e.code === 'KeyD') handled = engine.moveOrDigDir(1, 0);
  if (e.code === 'ArrowDown' || e.code === 'KeyS') handled = engine.moveOrDigDir(0, 1);
  if (e.code === 'ArrowUp' || e.code === 'KeyW') handled = engine.moveOrDigDir(0, -1);
  if (handled) {
    e.preventDefault();
    hasTappedOnce = true;
    tapHint.classList.add('hidden');
  }
});

function renderCamp(): void {
  campCoins.textContent = `$${engine.totalCoins}`;
  campBest.textContent = `Stage ${engine.bestStage}`;

  checkpointPills.innerHTML = '';
  for (const cp of engine.unlockedCheckpoints) {
    const biome = getBiomeForStage(cp);
    const btn = document.createElement('button');
    btn.className = `cp-btn ${engine.startStageChoice === cp ? 'active' : ''}`;
    btn.textContent = cp === 1 ? 'Stage 1 (Meadow)' : `Stage ${cp} (${biome.name.split(' ')[0]})`;
    btn.addEventListener('click', () => {
      engine.startStageChoice = cp;
      renderCamp();
    });
    checkpointPills.appendChild(btn);
  }

  campUpgrades.innerHTML = '';
  for (const key of UPGRADE_ORDER) {
    const cfg = PERM_UPGRADES[key];
    const lv = engine.upgrades[key];
    const maxed = lv >= 8;
    const cost = maxed ? 0 : cfg.costs[lv];
    const canBuy = !maxed && engine.totalCoins >= cost;

    const card = document.createElement('div');
    card.className = 'upgrade-card';
    card.innerHTML = `
      <div class="up-info">
        <div class="up-title">${cfg.name} · Lv.${lv} (${cfg.labels[lv - 1]})</div>
        <div class="up-desc">${cfg.desc}</div>
      </div>
      <button class="up-btn" ${canBuy ? '' : 'disabled'}>${maxed ? 'MAX' : `$${cost}`}</button>
    `;
    const btn = card.querySelector('.up-btn') as HTMLButtonElement;
    btn.addEventListener('click', () => {
      engine.buyUpgrade(key);
    });
    campUpgrades.appendChild(card);
  }
}

function renderPerkModal(): void {
  perkHeading.textContent = `STAGE ${engine.stage} CLEAR!`;
  perkSub.textContent = `Vault Bonus +$${engine.lastStageBonus}! Pick 1 Perk:`;
  perkCards.innerHTML = '';

  for (const id of engine.perkChoices) {
    const p = PERKS[id];
    const owned = engine.activePerks[id] || 0;
    const btn = document.createElement('button');
    btn.className = 'perk-card-btn';
    btn.innerHTML = `
      <div>
        <div class="perk-card-title">${p.name}${owned > 0 ? ` (x${owned + 1})` : ''}</div>
        <div class="perk-card-desc">${p.desc}</div>
      </div>
      <span class="perk-badge" style="background:${p.color}">${p.badge}</span>
    `;
    btn.addEventListener('click', () => {
      engine.pickPerk(id);
    });
    perkCards.appendChild(btn);
  }
}

function syncUI(): void {
  campScreen.classList.toggle('hidden', engine.screen !== 'camp');
  playHud.classList.toggle('hidden', engine.screen === 'camp');
  perkModal.classList.toggle('hidden', engine.screen !== 'perk_pick');
  runOverModal.classList.toggle('hidden', engine.screen !== 'run_over');

  if (engine.screen === 'camp') {
    renderCamp();
    tapHint.classList.add('hidden');
    return;
  }

  if (engine.screen === 'perk_pick') {
    renderPerkModal();
  }

  if (engine.screen === 'run_over') {
    overStage.textContent = `${engine.stage}`;
    overCoins.textContent = `+$${engine.runCoins}`;
  }

  tapHint.classList.toggle('hidden', hasTappedOnce || engine.screen !== 'playing');

  const biome = getBiomeForStage(engine.stage);
  hudStage.textContent = `STAGE ${engine.stage}`;
  hudSwings.textContent = `⛏ ${engine.swings}`;
  hudSwings.classList.toggle('low', engine.swings <= 5);
  hudCoins.textContent = `$${engine.runCoins}`;

  hudBiome.textContent = biome.name;
  if (engine.boss && engine.boss.hp > 0) {
    const pct = Math.max(0, Math.min(100, (engine.boss.hp / engine.boss.maxHp) * 100));
    hudGoalBar.style.width = `${pct}%`;
    hudGoalText.textContent = `Boss ${engine.boss.hp}/${engine.boss.maxHp}`;
  } else {
    const depthPct = Math.max(0, Math.min(100, (engine.mochiRow / Math.max(1, engine.rows - 2)) * 100));
    hudGoalBar.style.width = `${depthPct}%`;
    hudGoalText.textContent = `Vault`;
  }

  const perks = engine.getActivePerkList();
  perkStrip.innerHTML = perks
    .map(
      (p) =>
        `<span class="perk-chip" style="background:${p.color}">${p.badge}${p.count > 1 ? ` x${p.count}` : ''}</span>`
    )
    .join('');
}

let lastTime: number | null = null;
function frame(now: number): void {
  const rawDt = lastTime === null ? 0 : (now - lastTime) / 1000;
  lastTime = now;
  const dt = Math.max(0, Math.min(rawDt, 0.05));

  engine.update(dt);
  renderer.render(engine, dt);
  requestAnimationFrame(frame);
}

void assets.loadAll().then(() => {
  syncUI();
});
syncUI();
requestAnimationFrame(frame);
