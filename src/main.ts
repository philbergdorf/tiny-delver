import './style.css';
import { sound } from './game/audio';
import {
  BIOMES,
  CONSUMABLES,
  CONSUMABLE_ORDER,
  ELEVATOR_CHECKPOINTS,
  RELICS,
  RELIC_ORDER,
  UPGRADES,
  UPGRADE_ORDER,
  getBiomeForRow
} from './game/config';
import { GameEngine } from './game/engine';
import { InputController } from './game/input';
import { GameRenderer } from './game/renderer';
import { getSpriteAtlas } from './game/sprites';

type ModalTab = 'upgrades' | 'supplies' | 'relics';

const app = document.getElementById('app')!;
app.innerHTML = `
  <div class="phone-shell">
    <canvas class="game-canvas" id="gameCanvas"></canvas>

    <div class="top-hud">
      <div class="hud-row">
        <div class="stat-cluster">
          <div class="pill pill-coins" id="hudCoins">$0</div>
          <div class="pill pill-depth" id="hudDepth">0m</div>
          <div class="pill pill-biome" id="hudBiome">Surface</div>
        </div>
        <div class="stat-cluster">
          <button class="icon-btn" id="btnMute" title="Toggle Sound">SFX</button>
          <button class="icon-btn" id="btnMenu" title="Workshop & Options">MENU</button>
        </div>
      </div>

      <div class="bars-row">
        <div class="meter" id="meterFuel">
          <div class="meter-head"><span>FUEL</span><span id="valFuel">110</span></div>
          <div class="meter-track"><div class="meter-fill fill-fuel" id="barFuel"></div></div>
        </div>
        <div class="meter" id="meterBag">
          <div class="meter-head"><span>BAG</span><span id="valBag">0/7</span></div>
          <div class="meter-track"><div class="meter-fill fill-bag" id="barBag"></div></div>
        </div>
        <div class="meter" id="meterHull">
          <div class="meter-head"><span>HULL</span><span id="valHull">100</span></div>
          <div class="meter-track"><div class="meter-fill fill-hull" id="barHull"></div></div>
        </div>
      </div>

      <div class="quest-row">
        <div class="quest-pill" id="questPill">
          <span class="quest-title" id="questTitle">Dig 6 blocks</span>
          <span class="quest-prog" id="questProg">0/6 (+$35)</span>
        </div>
        <div class="fever-pill" id="feverPill">
          <div class="fever-head"><span id="feverLabel">FEVER</span><span id="comboTag"></span></div>
          <div class="fever-track"><div class="fever-fill" id="barFever"></div></div>
        </div>
      </div>
    </div>

    <div class="toast-banner hidden" id="toastBanner">
      <div class="toast-title" id="toastTitle"></div>
      <div class="toast-sub" id="toastSub"></div>
    </div>

    <div class="hint-pill" id="hintPill">Drag anywhere to dig &amp; fly!</div>

    <div class="bottom-dock">
      <div class="surface-actions" id="surfaceActions">
        <button class="action-btn" id="btnShop">UPGRADES</button>
        <button class="action-btn mint" id="btnSell">SELL $0</button>
        <button class="action-btn secondary" id="btnRefuel">FUEL</button>
        <button class="action-btn purple hidden" id="btnLift">LIFT</button>
      </div>
      <div class="quick-items">
        <button class="item-chip" id="btnUseBomb"><span>BOMB</span><span class="item-count" id="cntBomb">1</span></button>
        <button class="item-chip" id="btnUseWarp"><span>WARP</span><span class="item-count" id="cntWarp">0</span></button>
        <button class="item-chip" id="btnUseRepair"><span>PATCH</span><span class="item-count" id="cntRepair">1</span></button>
      </div>
    </div>

    <div class="modal-backdrop hidden" id="shopModal">
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-title">BARNABY'S WORKSHOP</div>
            <div class="modal-coins" id="modalCoins">Coins: $0</div>
          </div>
          <button class="close-btn" id="btnCloseShop">DONE</button>
        </div>
        <div class="tab-bar">
          <button class="tab-btn active" data-tab="upgrades">UPGRADES</button>
          <button class="tab-btn" data-tab="supplies">SUPPLIES</button>
          <button class="tab-btn" data-tab="relics">RELICS</button>
        </div>
        <div class="modal-body" id="shopBody"></div>
      </div>
    </div>

    <div class="modal-backdrop hidden" id="liftModal">
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-title">MINE ELEVATOR</div>
            <div class="modal-coins">Fast-travel to unlocked depths</div>
          </div>
          <button class="close-btn" id="btnCloseLift">CLOSE</button>
        </div>
        <div class="modal-body" id="liftBody"></div>
      </div>
    </div>
  </div>
`;

const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
const hudCoins = document.getElementById('hudCoins')!;
const hudDepth = document.getElementById('hudDepth')!;
const hudBiome = document.getElementById('hudBiome')!;
const btnMute = document.getElementById('btnMute') as HTMLButtonElement;
const btnMenu = document.getElementById('btnMenu') as HTMLButtonElement;

const meterFuel = document.getElementById('meterFuel')!;
const valFuel = document.getElementById('valFuel')!;
const barFuel = document.getElementById('barFuel')!;
const valBag = document.getElementById('valBag')!;
const barBag = document.getElementById('barBag')!;
const meterHull = document.getElementById('meterHull')!;
const valHull = document.getElementById('valHull')!;
const barHull = document.getElementById('barHull')!;

const questTitle = document.getElementById('questTitle')!;
const questProg = document.getElementById('questProg')!;
const feverPill = document.getElementById('feverPill')!;
const feverLabel = document.getElementById('feverLabel')!;
const comboTag = document.getElementById('comboTag')!;
const barFever = document.getElementById('barFever')!;

const toastBanner = document.getElementById('toastBanner')!;
const toastTitle = document.getElementById('toastTitle')!;
const toastSub = document.getElementById('toastSub')!;
const hintPill = document.getElementById('hintPill')!;

const surfaceActions = document.getElementById('surfaceActions')!;
const btnShop = document.getElementById('btnShop') as HTMLButtonElement;
const btnSell = document.getElementById('btnSell') as HTMLButtonElement;
const btnRefuel = document.getElementById('btnRefuel') as HTMLButtonElement;
const btnLift = document.getElementById('btnLift') as HTMLButtonElement;

const btnUseBomb = document.getElementById('btnUseBomb') as HTMLButtonElement;
const btnUseWarp = document.getElementById('btnUseWarp') as HTMLButtonElement;
const btnUseRepair = document.getElementById('btnUseRepair') as HTMLButtonElement;
const cntBomb = document.getElementById('cntBomb')!;
const cntWarp = document.getElementById('cntWarp')!;
const cntRepair = document.getElementById('cntRepair')!;

const shopModal = document.getElementById('shopModal')!;
const modalCoins = document.getElementById('modalCoins')!;
const shopBody = document.getElementById('shopBody')!;
const btnCloseShop = document.getElementById('btnCloseShop') as HTMLButtonElement;
const tabButtons = Array.from(document.querySelectorAll('.tab-btn')) as HTMLButtonElement[];

const liftModal = document.getElementById('liftModal')!;
const liftBody = document.getElementById('liftBody')!;
const btnCloseLift = document.getElementById('btnCloseLift') as HTMLButtonElement;

let activeTab: ModalTab = 'upgrades';
let confirmResetArmed = false;

const engine = new GameEngine(() => {
  syncHUD();
  if (!shopModal.classList.contains('hidden')) {
    renderShopBody();
  }
});
const renderer = new GameRenderer(canvas);
const input = new InputController(canvas, () => sound.unlock());

input.onMove(() => {
  if (!hintPill.classList.contains('hidden')) {
    hintPill.classList.add('hidden');
  }
});

input.onShortcut((act) => {
  if (act === 'bomb') engine.useBomb();
  if (act === 'warp') engine.useWarp();
  if (act === 'repair') engine.useRepair();
  syncHUD();
});

function updateMuteLabel(): void {
  btnMute.textContent = sound.isMuted() ? 'MUTE' : 'SFX';
}
updateMuteLabel();

btnMute.addEventListener('click', () => {
  sound.unlock();
  sound.toggleMuted();
  updateMuteLabel();
});

btnMenu.addEventListener('click', () => {
  sound.unlock();
  openShop('upgrades');
});

btnShop.addEventListener('click', () => {
  sound.unlock();
  openShop('upgrades');
});

btnSell.addEventListener('click', () => {
  sound.unlock();
  engine.sellCargo();
  syncHUD();
});

btnRefuel.addEventListener('click', () => {
  sound.unlock();
  engine.refuel();
  syncHUD();
});

btnLift.addEventListener('click', () => {
  sound.unlock();
  openLiftModal();
});

btnUseBomb.addEventListener('click', () => {
  sound.unlock();
  engine.useBomb();
  syncHUD();
});

btnUseWarp.addEventListener('click', () => {
  sound.unlock();
  engine.useWarp();
  syncHUD();
});

btnUseRepair.addEventListener('click', () => {
  sound.unlock();
  engine.useRepair();
  syncHUD();
});

btnCloseShop.addEventListener('click', () => {
  confirmResetArmed = false;
  shopModal.classList.add('hidden');
});

btnCloseLift.addEventListener('click', () => {
  liftModal.classList.add('hidden');
});

shopModal.addEventListener('click', (e) => {
  if (e.target === shopModal) {
    confirmResetArmed = false;
    shopModal.classList.add('hidden');
  }
});

liftModal.addEventListener('click', (e) => {
  if (e.target === liftModal) {
    liftModal.classList.add('hidden');
  }
});

for (const tb of tabButtons) {
  tb.addEventListener('click', () => {
    activeTab = (tb.dataset.tab as ModalTab) || 'upgrades';
    confirmResetArmed = false;
    for (const b of tabButtons) b.classList.toggle('active', b === tb);
    renderShopBody();
  });
}

function openShop(tab: ModalTab): void {
  activeTab = tab;
  confirmResetArmed = false;
  for (const b of tabButtons) b.classList.toggle('active', b.dataset.tab === tab);
  renderShopBody();
  shopModal.classList.remove('hidden');
}

function renderShopBody(): void {
  const p = engine.player;
  modalCoins.textContent = `Coins: $${p.coins}`;
  shopBody.innerHTML = '';

  if (activeTab === 'upgrades') {
    for (const key of UPGRADE_ORDER) {
      const cfg = UPGRADES[key];
      const lv = p.upgrades[key];
      const maxed = lv >= 6;
      const nextCost = maxed ? 0 : cfg.costs[lv];
      const canBuy = !maxed && p.coins >= nextCost;

      const card = document.createElement('div');
      card.className = 'card';

      const pipsHtml = Array.from({ length: 6 }, (_, i) =>
        `<span class="pip ${i < lv ? 'filled' : ''}"></span>`
      ).join('');

      card.innerHTML = `
        <div class="card-info">
          <div class="card-title">${cfg.name} (Lv.${lv})</div>
          <div class="card-sub">${cfg.subtitle} · ${cfg.labels[lv - 1]}</div>
          <div class="pips">${pipsHtml}</div>
        </div>
        <button class="buy-btn" ${canBuy ? '' : 'disabled'}>
          ${maxed ? 'MAXED' : `$${nextCost}`}
        </button>
      `;

      const btn = card.querySelector('.buy-btn') as HTMLButtonElement;
      btn.addEventListener('click', () => {
        engine.buyUpgrade(key);
        renderShopBody();
      });
      shopBody.appendChild(card);
    }

    const resetCard = document.createElement('div');
    resetCard.className = 'card';
    resetCard.innerHTML = `
      <div class="card-info">
        <div class="card-title">New Mine Seed</div>
        <div class="card-sub">Max Depth: ${p.maxDepthReached}m · Earned: $${p.totalEarned}</div>
      </div>
      <button class="danger-btn" id="btnResetWorld">
        ${confirmResetArmed ? 'CONFIRM?' : 'RESET'}
      </button>
    `;
    const rBtn = resetCard.querySelector('#btnResetWorld') as HTMLButtonElement;
    rBtn.addEventListener('click', () => {
      if (!confirmResetArmed) {
        confirmResetArmed = true;
        rBtn.textContent = 'CONFIRM?';
        return;
      }
      confirmResetArmed = false;
      engine.resetWorld();
      shopModal.classList.add('hidden');
    });
    shopBody.appendChild(resetCard);
  } else if (activeTab === 'supplies') {
    for (const key of CONSUMABLE_ORDER) {
      const cfg = CONSUMABLES[key];
      const owned = p.items[key];
      const canBuy = p.coins >= cfg.cost;

      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-info">
          <div class="card-title">${cfg.name} (x${owned})</div>
          <div class="card-sub">${cfg.desc}</div>
        </div>
        <button class="buy-btn" ${canBuy ? '' : 'disabled'}>$${cfg.cost}</button>
      `;
      const btn = card.querySelector('.buy-btn') as HTMLButtonElement;
      btn.addEventListener('click', () => {
        engine.buyConsumable(key);
        renderShopBody();
      });
      shopBody.appendChild(card);
    }
  } else {
    const atlas = getSpriteAtlas();
    const grid = document.createElement('div');
    grid.className = 'relic-grid';

    for (const id of RELIC_ORDER) {
      const cfg = RELICS[id];
      const found = p.relicsFound.includes(id);

      const card = document.createElement('div');
      card.className = `relic-card ${found ? 'found' : ''}`;

      const iconUrl = atlas.relics[id].toDataURL();
      card.innerHTML = `
        <img class="relic-icon ${found ? '' : 'locked'}" src="${iconUrl}" alt="${cfg.name}" />
        <div class="relic-name">${found ? cfg.name : '???'}</div>
        <div class="relic-desc">${found ? `${cfg.desc} (+$${cfg.bonus})` : `Buried around ${cfg.minRow}-${cfg.maxRow}m`}</div>
      `;
      grid.appendChild(card);
    }
    shopBody.appendChild(grid);
  }
}

function openLiftModal(): void {
  const p = engine.player;
  liftBody.innerHTML = '';

  const checkpoints = [0, ...ELEVATOR_CHECKPOINTS];
  for (const depth of checkpoints) {
    const unlocked = depth === 0 || p.unlockedCheckpoints.includes(depth);
    const biome = depth === 0 ? BIOMES.topsoil : getBiomeForRow(depth);

    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div class="card-info">
        <div class="card-title">${depth === 0 ? 'Surface Camp (0m)' : `${depth}m — ${biome.name}`}</div>
        <div class="card-sub">${unlocked ? 'Ready for instant lift' : `Dig down to ${depth}m to unlock`}</div>
      </div>
      <button class="buy-btn" ${unlocked ? '' : 'disabled'}>${unlocked ? 'RIDE' : 'LOCKED'}</button>
    `;
    const btn = card.querySelector('.buy-btn') as HTMLButtonElement;
    btn.addEventListener('click', () => {
      if (depth === 0) {
        engine.player.state = 'free';
        engine.player.x = 15;
        engine.player.y = -1;
        engine.player.vx = 0;
        engine.player.vy = 0;
        engine.saveToStorage();
        syncHUD();
      } else {
        engine.useElevator(depth);
      }
      liftModal.classList.add('hidden');
    });
    liftBody.appendChild(card);
  }

  liftModal.classList.remove('hidden');
}

function syncHUD(): void {
  const p = engine.player;
  const depth = engine.getCurrentDepth();
  const biome = getBiomeForRow(depth);
  const maxCargo = engine.getMaxCargo();
  const cargoVal = engine.getCargoValue();

  hudCoins.textContent = `$${p.coins}`;
  hudDepth.textContent = `${depth}m`;
  hudBiome.textContent = depth === 0 ? 'Surface' : biome.name;
  hudBiome.style.background = depth === 0 ? '#a7f08b' : biome.badgeColor;

  const fuelPct = Math.max(0, Math.min(100, (p.fuel / p.maxFuel) * 100));
  valFuel.textContent = `${Math.ceil(p.fuel)}`;
  barFuel.style.width = `${fuelPct}%`;
  meterFuel.classList.toggle('pulse-warn', fuelPct < 22 && !engine.isOnSurface());

  const bagPct = Math.max(0, Math.min(100, (p.cargo.length / maxCargo) * 100));
  valBag.textContent = `${p.cargo.length}/${maxCargo}`;
  barBag.style.width = `${bagPct}%`;
  barBag.classList.toggle('full', p.cargo.length >= maxCargo);

  const hullPct = Math.max(0, Math.min(100, (p.hull / p.maxHull) * 100));
  valHull.textContent = `${Math.ceil(p.hull)}`;
  barHull.style.width = `${hullPct}%`;
  barHull.classList.toggle('low', hullPct < 30);
  meterHull.classList.toggle('pulse-warn', hullPct < 30);

  // Active Quest & Fever Bar
  const q = engine.getActiveQuest();
  if (q) {
    questTitle.textContent = q.title;
    questProg.textContent = `${Math.min(q.target, p.questProgress)}/${q.target} (+$${q.rewardCoins})`;
  } else {
    questTitle.textContent = 'All Quests Complete! Hunt Relics!';
    questProg.textContent = `${p.relicsFound.length}/8`;
  }

  const feverActive = p.feverTimer > 0;
  feverPill.classList.toggle('active', feverActive);
  feverLabel.textContent = feverActive ? `FEVER ${p.feverTimer.toFixed(1)}s` : 'FEVER';
  comboTag.textContent = p.combo >= 2 ? `x${p.combo}` : '';
  barFever.style.width = `${feverActive ? (p.feverTimer / 8) * 100 : p.feverCharge}%`;

  // Surface dock buttons
  const onSurface = engine.isOnSurface();
  surfaceActions.classList.toggle('hidden', !onSurface);
  btnSell.textContent = cargoVal > 0 ? `SELL $${cargoVal}` : 'SELL $0';
  btnSell.disabled = p.cargo.length === 0;
  btnRefuel.disabled = p.fuel >= p.maxFuel - 0.5;
  btnLift.classList.toggle('hidden', p.unlockedCheckpoints.length === 0);

  // Quick consumables
  cntBomb.textContent = `${p.items.bomb}`;
  cntWarp.textContent = `${p.items.warp}`;
  cntRepair.textContent = `${p.items.repair}`;
  btnUseBomb.disabled = p.items.bomb <= 0;
  btnUseWarp.disabled = p.items.warp <= 0 || onSurface;
  btnUseRepair.disabled = p.items.repair <= 0 || p.hull >= p.maxHull;

  // Toast banner
  if (engine.toast) {
    toastBanner.classList.remove('hidden');
    toastBanner.style.borderColor = engine.toast.color;
    toastTitle.style.color = engine.toast.color;
    toastTitle.textContent = engine.toast.title;
    toastSub.textContent = engine.toast.subtitle;
  } else {
    toastBanner.classList.add('hidden');
  }
}

// Main 60fps loop
let lastTime: number | null = null;
let hudSyncAcc = 0;

function frame(now: number): void {
  const rawDt = lastTime === null ? 0 : (now - lastTime) / 1000;
  lastTime = now;
  const dt = Math.max(0, Math.min(rawDt, 0.05));

  const isModalOpen =
    !shopModal.classList.contains('hidden') || !liftModal.classList.contains('hidden');

  if (!isModalOpen) {
    engine.update(dt, input.getSnapshot());
  }

  renderer.render(engine, input.getThumbpadVisual(), dt);

  hudSyncAcc += dt;
  if (hudSyncAcc >= 0.08) {
    hudSyncAcc = 0;
    syncHUD();
  }

  requestAnimationFrame(frame);
}

syncHUD();
requestAnimationFrame(frame);
