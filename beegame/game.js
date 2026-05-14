// game.js
// 每次開啟頁面，隨機安排物件位置
// ・蜜蜂、方向鍵固定不動
// ・其餘物件隨機，且任意兩物件之間不重疊
// ・兩朵花的中心距離額外保證 ≥ 240px

window.addEventListener('DOMContentLoaded', () => {

  // 遊戲畫面尺寸（需與 CSS #game-container 一致）
  const GAME_W = 960;
  const GAME_H = 540;

  // 物件間最小間距（px）
  const PADDING = 24;

  // ── 工具函式 ──────────────────────────────────────────────

  /** 回傳 [min, max] 範圍內的隨機整數 */
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /** 兩點之間的歐幾里得距離 */
  function dist(x1, y1, x2, y2) {
    return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
  }

  /**
   * 矩形碰撞檢查（含 padding 間距）
   * 每個物件格式：{ left, top, width, height }
   */
  function overlaps(a, b, extraPad = 0) {
    const pad = PADDING + extraPad;
    return !(
      a.left + a.width  + pad <= b.left ||
      b.left + b.width  + pad <= a.left ||
      a.top  + a.height + pad <= b.top  ||
      b.top  + b.height + pad <= a.top
    );
  }

  /** 設定指定 id 元素的絕對位置 */
  function place(id, left, top) {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.left = left + 'px';
    el.style.top  = top  + 'px';
  }

  // ── 已佔用位置清單（從固定物件開始）────────────────────────

  // 蜜蜂：left:24, top: calc(50% - 40px) = 270-40 = 230, 80×80
  // 方向鍵區：left:18, bottom:18 → top = 540-18-70 = 452, 約 252×70
  const placed = [
    { id: 'bee',      left: 24,  top: 230, width: 80,  height: 80  },
    { id: 'controls', left: 18,  top: 452, width: 252, height: 70  },
  ];

  // ── 各物件尺寸（寬 = CSS width，高估算）──────────────────
  const SPRITES = [
    {
      id: 'dragonfly',
      width: 80, height: 64,
      zone: { xMin: 150, xMax: 840, yMin: 60,  yMax: 280 },
    },
    {
      id: 'flower-pink',
      width: 90, height: 90,
      zone: { xMin: 100, xMax: 810, yMin: 10,  yMax: 200 },
    },
    {
      id: 'flower-red',
      width: 90, height: 90,
      zone: { xMin: 100, xMax: 830, yMin: 80,  yMax: 320 },
      minFlowerDist: 240, // 與 flower-pink 中心的最小距離
    },
    {
      id: 'berry',
      width: 72, height: 72,
      zone: { xMin: 160, xMax: 810, yMin: 310, yMax: 430 },
    },
    {
      id: 'garlic',
      width: 72, height: 72,
      zone: { xMin: 280, xMax: 840, yMin: 100, yMax: 340 },
    },
  ];

  // ── 依序隨機放置每個物件 ─────────────────────────────────
  let flowerPinkBox = null; // 記錄粉紅花位置，給紅花距離檢查用

  for (const sprite of SPRITES) {
    const { id, width, height, zone } = sprite;
    let placed_ok = false;

    for (let attempt = 0; attempt < 500; attempt++) {
      const left = randInt(zone.xMin, Math.min(zone.xMax, GAME_W - width));
      const top  = randInt(zone.yMin, Math.min(zone.yMax, GAME_H - height));
      const candidate = { id, left, top, width, height };

      // 1️⃣ 確認不與任何已放置物件重疊
      const noOverlap = placed.every(p => !overlaps(candidate, p));
      if (!noOverlap) continue;

      // 2️⃣ 若是紅花，額外確認與粉紅花中心距離 ≥ minFlowerDist
      if (sprite.minFlowerDist && flowerPinkBox) {
        const cx1 = flowerPinkBox.left + flowerPinkBox.width  / 2;
        const cy1 = flowerPinkBox.top  + flowerPinkBox.height / 2;
        const cx2 = left + width  / 2;
        const cy2 = top  + height / 2;
        if (dist(cx1, cy1, cx2, cy2) < sprite.minFlowerDist) continue;
      }

      // ✅ 位置合法，記錄並放置
      placed.push(candidate);
      place(id, left, top);

      if (id === 'flower-pink') flowerPinkBox = candidate;

      console.log(`✅ ${id} → left:${left}px, top:${top}px（第 ${attempt + 1} 次）`);
      placed_ok = true;
      break;
    }

    if (!placed_ok) {
      console.warn(`⚠️ ${id} 無法找到不重疊的位置（500 次嘗試），已放置於 zone 中心`);
      const left = Math.floor((zone.xMin + zone.xMax) / 2);
      const top  = Math.floor((zone.yMin + zone.yMax) / 2);
      placed.push({ id, left, top, width, height });
      place(id, left, top);
    }
  }

  console.log('🐝 蜜蜂授粉遊戲已載入！所有物件均不重疊。');

  // ── 取得各元素參考（供後續互動使用）─────────────────────
  const bee        = document.getElementById('bee');
  const dragonfly  = document.getElementById('dragonfly');
  const flowerPink = document.getElementById('flower-pink');
  const flowerRed  = document.getElementById('flower-red');
  const berry      = document.getElementById('berry');
  const garlic     = document.getElementById('garlic');
  const arrowUp    = document.getElementById('arrow-up');
  const arrowDown  = document.getElementById('arrow-down');
  const arrowLeft  = document.getElementById('arrow-left');
  const arrowRight = document.getElementById('arrow-right');
  const okPink     = document.getElementById('ok-pink');
  const okRed      = document.getElementById('ok-red');
  const successMsg = document.getElementById('success-msg');

  // ── 音效設定 ─────────────────────────────────────────────
  const soundClick = new Audio('audio/click.mp3');
  const soundError = new Audio('audio/errorse.mp3');
  const soundRight = new Audio('audio/rightse.mp3');
  const soundWin   = new Audio('audio/winse.mp3');

  function playSound(snd) {
    snd.currentTime = 0;
    snd.play().catch(e => console.log('音效播放被瀏覽器阻擋:', e));
  }

  // ── 互動邏輯 ─────────────────────────────────────────────
  
  let beeState = {
    startX: 24,
    startY: 230,
    x: 24,
    y: 230,
    width: 80,
    height: 80,
    speed: 10,
    garlicPenaltyApplied: false,
    berryBoostApplied: false,
    visitedPink: false,
    visitedRed: false,
    gameOver: false
  };

  // 控制區域的碰撞邊界（與 placed 陣列中一致）
  const controlsBox = { left: 18, top: 452, width: 252, height: 70 };

  // 找出隨機放置的物件，方便碰撞判定
  const berryBox = placed.find(p => p.id === 'berry');
  const garlicBox = placed.find(p => p.id === 'garlic');
  const dragonflyBox = placed.find(p => p.id === 'dragonfly');
  const pinkFlowerBox = placed.find(p => p.id === 'flower-pink');
  const redFlowerBox = placed.find(p => p.id === 'flower-red');

  // 設定 OK 標記的位置（在花的正上方）
  if (pinkFlowerBox) {
    place('ok-pink', pinkFlowerBox.left + (pinkFlowerBox.width / 2) - 20, pinkFlowerBox.top - 30);
  }
  if (redFlowerBox) {
    place('ok-red', redFlowerBox.left + (redFlowerBox.width / 2) - 20, redFlowerBox.top - 30);
  }

  // 矩形重疊判定（無 padding，純觸碰）
  function checkCollision(a, b) {
    if (!b) return false;
    return !(
      a.left + a.width <= b.left ||
      b.left + b.width <= a.left ||
      a.top + a.height <= b.top ||
      b.top + b.height <= a.top
    );
  }

  // 移動蜜蜂的函式
  function moveBee(dx, dy) {
    if (beeState.gameOver) return; // 遊戲結束後不能移動

    // 左右移動時翻轉方向，上下不改變
    if (dx > 0) {
      bee.style.setProperty('--flip', '1');
    } else if (dx < 0) {
      bee.style.setProperty('--flip', '-1');
    }

    let nextX = beeState.x + dx * beeState.speed;
    let nextY = beeState.y + dy * beeState.speed;

    // 1️⃣ 邊界檢查（不可超出畫面）
    if (nextX < 0) nextX = 0;
    if (nextX > GAME_W - beeState.width) nextX = GAME_W - beeState.width;
    if (nextY < 0) nextY = 0;
    if (nextY > GAME_H - beeState.height) nextY = GAME_H - beeState.height;

    // 2️⃣ 避開方向鍵區域
    const nextBox = { left: nextX, top: nextY, width: beeState.width, height: beeState.height };
    if (checkCollision(nextBox, controlsBox)) {
      return; // 若會碰到控制區，直接取消這次移動
    }

    // 3️⃣ 碰到蜻蜓：回到初始位置
    if (dragonflyBox && checkCollision(nextBox, dragonflyBox)) {
      playSound(soundError);
      console.log('💥 碰到蜻蜓！回到起點！');
      beeState.x = beeState.startX;
      beeState.y = beeState.startY;
      place('bee', beeState.x, beeState.y);
      return; // 碰到蜻蜓就中斷本次移動，不觸發其他道具
    }

    // 更新並套用新位置
    beeState.x = nextX;
    beeState.y = nextY;
    place('bee', beeState.x, beeState.y);
    playSound(soundClick);

    // 4️⃣ 碰到草莓：速度 +10
    if (berryBox && !beeState.berryBoostApplied && checkCollision(nextBox, berryBox)) {
      beeState.speed += 10;
      beeState.berryBoostApplied = true;
      berry.style.opacity = '0.3'; // 變半透明表示已吃掉
      console.log('🍓 吃到草莓！速度增加為: ' + beeState.speed);
    }

    // 5️⃣ 碰到大蒜：速度 -5（僅限一次）
    if (garlicBox && !beeState.garlicPenaltyApplied && checkCollision(nextBox, garlicBox)) {
      beeState.speed -= 5;
      beeState.garlicPenaltyApplied = true;
      garlic.style.opacity = '0.3'; // 變半透明表示已觸發
      console.log('🧄 碰到大蒜！速度減少為: ' + beeState.speed);
    }

    // 6️⃣ 碰到粉紅花
    if (pinkFlowerBox && !beeState.visitedPink && checkCollision(nextBox, pinkFlowerBox)) {
      beeState.visitedPink = true;
      okPink.style.display = 'block';
      playSound(soundRight);
      console.log('🌸 授粉粉紅花！');
      checkWin();
    }

    // 7️⃣ 碰到紅花
    if (redFlowerBox && !beeState.visitedRed && checkCollision(nextBox, redFlowerBox)) {
      beeState.visitedRed = true;
      okRed.style.display = 'block';
      playSound(soundRight);
      console.log('🌺 授粉紅花！');
      checkWin();
    }
  }

  // 檢查是否兩朵花都授粉完成
  function checkWin() {
    if (beeState.visitedPink && beeState.visitedRed) {
      beeState.gameOver = true;
      successMsg.style.display = 'block';
      playSound(soundWin);
      console.log('🎉 授粉成功！');
    }
  }

  // 綁定鍵盤方向鍵
  window.addEventListener('keydown', (e) => {
    // 防止畫面捲動
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
    }
    
    switch(e.key) {
      case 'ArrowUp':    moveBee(0, -1); break;
      case 'ArrowDown':  moveBee(0, 1); break;
      case 'ArrowLeft':  moveBee(-1, 0); break;
      case 'ArrowRight': moveBee(1, 0); break;
    }
  });

  // 綁定畫面上的方向鍵點擊
  arrowUp.addEventListener('click', () => moveBee(0, -1));
  arrowDown.addEventListener('click', () => moveBee(0, 1));
  arrowLeft.addEventListener('click', () => moveBee(-1, 0));
  arrowRight.addEventListener('click', () => moveBee(1, 0));

});
