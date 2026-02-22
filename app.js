/* =============================================================
   NEON RUNNER — app.js
   Full 2D Platformer Game Engine
   Features:
   - Physics: gravity, friction, collision
   - Player: run, jump, double-jump, wall-slide, coyote time
   - 4 Levels with hand-crafted + procedural platforms
   - Enemies: patrol, stomp to kill
   - Gems/coins collectibles
   - Particles: jump dust, coin sparkle, death explosion
   - Parallax scrolling background (5 layers)
   - Camera: smooth follow with edge clamping
   - HUD, menus, pause, game-over, level-complete, win
   - High score via localStorage
   - Keyboard + touch controls
   ============================================================= */

'use strict';

(function () {

    // ── CANVAS SETUP ────────────────────────────────────────────
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    let W = canvas.width = window.innerWidth;
    let H = canvas.height = window.innerHeight;

    // ── CONSTANTS ───────────────────────────────────────────────
    const GRAV = 0.55;
    const JUMP_F = -13.5;
    const DJUMP_F = -11;
    const SPEED = 5.5;
    const FRICTION = 0.82;
    const COYOTE_T = 8;   // frames after leaving ledge you can still jump
    const BULLET_SPD = 14;  // bullet travel speed (px/frame)
    const SHOOT_CD = 14;  // shoot cooldown frames
    const COLORS = {
        cyan: '#00f5ff', pink: '#ff006e',
        purple: '#7c00ff', green: '#39ff14',
        gold: '#ffd600', white: '#ffffff',
        dark: '#060010', bg1: '#0a0020',
    };

    // ── STATE ────────────────────────────────────────────────────
    let gameState = 'menu';  // 'menu'|'running'|'paused'|'gameover'|'levelcomplete'|'win'
    let lives = 3;
    let score = 0;
    let totalGems = 0;
    let levelIdx = 0;
    let hiScore = parseInt(localStorage.getItem('neonRunnerHi') || '0');
    let particles = [];
    let bullets = [];   // ← shooting
    let camera = { x: 0, y: 0 };
    let levelStartTime = 0;
    let animId = null;

    // ── INPUT ────────────────────────────────────────────────────
    const keys = {};
    window.addEventListener('keydown', e => {
        keys[e.code] = true;
        if (e.code === 'Space') e.preventDefault();
        handleKeyAction(e.code, true);
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });

    function handleKeyAction(code, down) {
        if (!down) return;
        if (code === 'KeyP' || code === 'Escape') { togglePause(); return; }
        if (code === 'KeyR' && gameState === 'gameover') { startGame(); return; }
        if (code === 'F5') { if (gameState === 'menu') startGame(); return; }
    }

    // Touch
    let touch = { left: false, right: false, jump: false, shoot: false };
    function bindTouch(id, prop) {
        const btn = document.getElementById(id);
        if (!btn) return;
        btn.addEventListener('touchstart', e => { e.preventDefault(); touch[prop] = true; }, { passive: false });
        btn.addEventListener('touchend', e => { e.preventDefault(); touch[prop] = false; }, { passive: false });
        btn.addEventListener('mousedown', () => touch[prop] = true);
        btn.addEventListener('mouseup', () => touch[prop] = false);
    }
    bindTouch('touch-left', 'left');
    bindTouch('touch-right', 'right');
    bindTouch('touch-jump', 'jump');
    bindTouch('touch-shoot', 'shoot');

    // ── LEVEL DEFINITIONS ────────────────────────────────────────
    // Each level is a function returning {platforms, gems, enemies, width, bg}
    const LEVELS = [level1, level2, level3, level4];

    function makePlat(x, y, w, h = 20, color) {
        return { x, y, w, h, color: color || COLORS.cyan };
    }
    function makeGem(x, y) { return { x, y, w: 16, h: 16, collected: false, bobT: Math.random() * Math.PI * 2 }; }
    function makeEnemy(x, y, range, speed) {
        return {
            x, y, w: 32, h: 32, vx: speed || 1.5, range, startX: x, alive: true, dir: 1,
            animT: 0, onGround: false, vy: 0
        };
    }

    function level1() {
        const W2 = 3200;
        const plats = [
            // Ground chunks
            makePlat(0, H - 60, 600, 60),
            makePlat(700, H - 60, 400, 60),
            makePlat(1200, H - 60, 600, 60),
            makePlat(1900, H - 60, 400, 60),
            makePlat(2400, H - 60, 800, 60),
            // Platforms high
            makePlat(200, H - 200, 180, 18),
            makePlat(430, H - 290, 140, 18),
            makePlat(660, H - 350, 200, 18, COLORS.pink),
            makePlat(920, H - 240, 160, 18),
            makePlat(1100, H - 350, 120, 18, COLORS.pink),
            makePlat(1350, H - 200, 200, 18),
            makePlat(1600, H - 310, 150, 18, COLORS.green),
            makePlat(1800, H - 420, 180, 18, COLORS.cyan),
            makePlat(2060, H - 280, 130, 18),
            makePlat(2250, H - 370, 180, 18, COLORS.pink),
            makePlat(2500, H - 220, 220, 18),
            makePlat(2790, H - 340, 150, 18, COLORS.green),
            makePlat(3000, H - 250, 200, 18),
        ];
        const gems = [
            makeGem(220, H - 240), makeGem(460, H - 330), makeGem(680, H - 400),
            makeGem(940, H - 290), makeGem(1120, H - 400), makeGem(1380, H - 250),
            makeGem(1620, H - 360), makeGem(1840, H - 470), makeGem(2080, H - 330),
            makeGem(2270, H - 420), makeGem(2530, H - 270), makeGem(2810, H - 390),
            makeGem(3030, H - 300), makeGem(750, H - 110), makeGem(1950, H - 110),
        ];
        const enemies = [
            makeEnemy(350, H - 92, 200, 1.4),
            makeEnemy(900, H - 92, 250, 1.8),
            makeEnemy(1450, H - 92, 180, 1.6),
            makeEnemy(1650, H - 342, 120, 1.3),
            makeEnemy(2100, H - 92, 280, 2.0),
            makeEnemy(2600, H - 92, 300, 1.7),
        ];
        return { plats, gems, enemies, width: W2, bg: 'cyan', spawnX: 60, spawnY: H - 160, goalX: 3100 };
    }

    function level2() {
        const W2 = 3600;
        const plats = [
            makePlat(0, H - 60, 500, 60),
            makePlat(600, H - 160, 220, 18, COLORS.pink),
            makePlat(880, H - 280, 160, 18),
            makePlat(1080, H - 420, 200, 18, COLORS.green),
            makePlat(1330, H - 320, 180, 18, COLORS.cyan),
            makePlat(1570, H - 200, 300, 60),
            makePlat(1920, H - 300, 200, 18, COLORS.pink),
            makePlat(2180, H - 440, 160, 18),
            makePlat(2390, H - 340, 220, 18, COLORS.cyan),
            makePlat(2660, H - 240, 180, 18, COLORS.green),
            makePlat(2880, H - 360, 200, 18),
            makePlat(3100, H - 260, 250, 18, COLORS.pink),
            makePlat(3400, H - 60, 200, 60),
            // floating islands
            makePlat(1200, H - 180, 80, 18, COLORS.gold),
            makePlat(2500, H - 180, 80, 18, COLORS.gold),
            makePlat(3000, H - 180, 80, 18, COLORS.gold),
        ];
        const gems = [
            makeGem(620, H - 210), makeGem(900, H - 330), makeGem(1100, H - 470),
            makeGem(1350, H - 370), makeGem(1600, H - 250), makeGem(1940, H - 350),
            makeGem(2200, H - 490), makeGem(2410, H - 390), makeGem(2680, H - 290),
            makeGem(2900, H - 410), makeGem(3120, H - 310), makeGem(1215, H - 230),
            makeGem(2515, H - 230), makeGem(3015, H - 230),
        ];
        const enemies = [
            makeEnemy(200, H - 92, 300, 2),
            makeEnemy(1600, H - 252, 260, 2.2),
            makeEnemy(2200, H - 472, 130, 1.5),
            makeEnemy(2700, H - 92, 200, 1.8),
            makeEnemy(3100, H - 92, 260, 2.5),
        ];
        return { plats, gems, enemies, width: W2, bg: 'pink', spawnX: 60, spawnY: H - 160, goalX: 3550 };
    }

    function level3() {
        const W2 = 4000;
        const plats = [
            makePlat(0, H - 60, 400, 60),
            ...Array.from({ length: 14 }, (_, i) => makePlat(
                500 + i * 250, H - 120 - (Math.sin(i * 0.9) * 150 + 150),
                130 + (i % 3) * 40, 18,
                [COLORS.cyan, COLORS.pink, COLORS.green, COLORS.purple][i % 4]
            )),
            makePlat(3900, H - 60, 100, 60),
        ];
        const gems = Array.from({ length: 18 }, (_, i) => makeGem(
            520 + i * 195,
            plats[i + 1] ? plats[i + 1].y - 30 : H - 200
        ));
        const enemies = [
            makeEnemy(600, H - 92, 200, 2),
            makeEnemy(1400, H - 92, 200, 2.5),
            makeEnemy(2200, H - 92, 200, 2.2),
            makeEnemy(3000, H - 92, 200, 3),
            makeEnemy(3500, H - 92, 300, 2.8),
        ];
        return { plats, gems, enemies, width: W2, bg: 'purple', spawnX: 60, spawnY: H - 160, goalX: 3930 };
    }

    function level4() {
        const W2 = 4400;
        const rows = [H - 80, H - 220, H - 360, H - 500];
        const plats = [
            makePlat(0, H - 60, 350, 60),
            ...Array.from({ length: 20 }, (_, i) => {
                const row = rows[i % 4];
                return makePlat(380 + i * 200, row, 140 + (i % 2) * 60, 18,
                    [COLORS.cyan, COLORS.pink, COLORS.gold, COLORS.green][i % 4]);
            }),
            makePlat(4300, H - 60, 100, 60),
        ];
        const gems = Array.from({ length: 20 }, (_, i) => makeGem(
            400 + i * 198, (plats[i + 1] ? plats[i + 1].y : H - 80) - 32
        ));
        const enemies = [
            makeEnemy(200, H - 92, 300, 2.5),
            makeEnemy(900, H - 92, 280, 2.8),
            makeEnemy(1600, H - 92, 300, 3),
            makeEnemy(2300, H - 92, 260, 3.2),
            makeEnemy(3000, H - 92, 280, 2.8),
            makeEnemy(3700, H - 92, 320, 3.5),
        ];
        return { plats, gems, enemies, width: W2, bg: 'gold', spawnX: 60, spawnY: H - 160, goalX: 4340 };
    }

    // ── PLAYER ───────────────────────────────────────────────────
    let player;
    function createPlayer(spawnX, spawnY) {
        return {
            x: spawnX, y: spawnY,
            w: 28, h: 36,
            vx: 0, vy: 0,
            onGround: false,
            coyoteT: 0,
            jumps: 0,         // 0=fresh, 1=used 1st, 2=used both
            jumpPressed: false,
            dead: false,
            deathT: 0,
            animFrame: 0,
            animT: 0,
            facing: 1,           // 1=right, -1=left
            invincible: 0,       // frames of invincibility after hit
            shootCooldown: 0,    // frames until next shot allowed
            trail: [],
        };
    }

    // ── CURRENT LEVEL ────────────────────────────────────────────
    let level;

    function loadLevel(idx) {
        level = LEVELS[idx]();
        player = createPlayer(level.spawnX, level.spawnY);
        particles = [];
        camera = { x: 0, y: 0 };
        levelStartTime = performance.now();
        updateHUD();
        updateCameraInstant();
    }

    // ── PARTICLES ────────────────────────────────────────────────
    function spawnParticles(x, y, color, count, speed, life) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const s = (Math.random() * 0.6 + 0.4) * speed;
            particles.push({
                x, y, vx: Math.cos(angle) * s, vy: Math.sin(angle) * s,
                r: Math.random() * 5 + 2, color,
                life: life || (30 + Math.random() * 20),
                maxLife: life || 50,
                gravity: 0.15,
            });
        }
    }

    function spawnDust(x, y) {
        spawnParticles(x + 14, y + 34, 'rgba(0,245,255,0.7)', 6, 2.5, 20);
    }

    function spawnGemEffect(x, y) {
        spawnParticles(x + 8, y + 8, COLORS.gold, 12, 4, 40);
        spawnParticles(x + 8, y + 8, '#fff', 6, 3, 30);
    }

    function spawnDeathEffect(x, y) {
        spawnParticles(x + 14, y + 18, COLORS.pink, 25, 7, 60);
        spawnParticles(x + 14, y + 18, '#fff', 10, 5, 40);
        spawnParticles(x + 14, y + 18, COLORS.purple, 15, 6, 55);
    }

    function spawnEnemyDie(x, y) {
        spawnParticles(x + 16, y + 16, COLORS.pink, 16, 5, 40);
        spawnParticles(x + 16, y + 16, COLORS.purple, 8, 3, 30);
    }

    function spawnMuzzleFlash(x, y) {
        spawnParticles(x, y, COLORS.cyan, 8, 5, 12);
        spawnParticles(x, y, '#ffffff', 4, 3, 8);
    }

    function spawnBulletImpact(x, y) {
        spawnParticles(x, y, COLORS.cyan, 6, 4, 18);
        spawnParticles(x, y, COLORS.green, 4, 3, 14);
    }

    // ── SHOOTING ─────────────────────────────────────────────────
    function shootBullet() {
        if (player.dead || player.shootCooldown > 0) return;
        const dir = player.facing;
        // Muzzle origin at gun barrel tip
        const bx = dir > 0
            ? player.x + player.w + 4
            : player.x - 10;
        const by = player.y + 14;
        bullets.push({
            x: bx, y: by,
            vx: BULLET_SPD * dir,
            w: 14, h: 5,
            life: 80,       // max frames before despawn
            trail: [],
        });
        player.shootCooldown = SHOOT_CD;
        spawnMuzzleFlash(bx, by);
    }

    function updateBullets() {
        for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];

            // Save trail position
            b.trail.push({ x: b.x, y: b.y });
            if (b.trail.length > 6) b.trail.shift();

            b.x += b.vx;
            b.life--;

            // Off screen / expired
            if (b.life <= 0 || b.x < camera.x - 40 || b.x > camera.x + W + 40) {
                bullets.splice(i, 1); continue;
            }

            // Hit platform
            let hitPlat = false;
            for (const pl of level.plats) {
                if (b.x + b.w > pl.x && b.x < pl.x + pl.w &&
                    b.y + b.h > pl.y && b.y < pl.y + pl.h) {
                    hitPlat = true; break;
                }
            }
            if (hitPlat) {
                spawnBulletImpact(b.x, b.y);
                bullets.splice(i, 1); continue;
            }

            // Hit enemy
            let hitEnemy = false;
            for (const en of level.enemies) {
                if (!en.alive) continue;
                if (b.x + b.w > en.x && b.x < en.x + en.w &&
                    b.y + b.h > en.y && b.y < en.y + en.h) {
                    en.alive = false;
                    score += 150;
                    spawnEnemyDie(en.x, en.y);
                    spawnBulletImpact(b.x, b.y);
                    updateHUD();
                    hitEnemy = true; break;
                }
            }
            if (hitEnemy) { bullets.splice(i, 1); continue; }
        }
    }

    function drawBullets() {
        bullets.forEach(b => {
            const sx = b.x - camera.x;
            const sy = b.y - camera.y;

            ctx.save();

            // Glowing trail
            b.trail.forEach((t, i) => {
                const alpha = (i / b.trail.length) * 0.55;
                ctx.globalAlpha = alpha;
                ctx.fillStyle = COLORS.cyan;
                ctx.shadowColor = COLORS.cyan;
                ctx.shadowBlur = 10;
                const tw = (b.w * (i / b.trail.length)) * 0.8;
                const th = b.h * 0.6;
                ctx.fillRect(t.x - camera.x - tw / 2, t.y - camera.y - th / 2, tw, th);
            });

            // Main bullet capsule
            ctx.globalAlpha = 1;
            ctx.shadowColor = COLORS.cyan;
            ctx.shadowBlur = 18;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.roundRect(sx, sy - b.h / 2, b.w, b.h, b.h / 2);
            ctx.fill();

            // Neon core
            ctx.fillStyle = COLORS.cyan;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.roundRect(sx + 2, sy - b.h / 2 + 1, b.w - 4, b.h - 2, (b.h - 2) / 2);
            ctx.fill();

            ctx.restore();
        });
    }

    function updateParticles() {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.vx *= 0.92; p.vy *= 0.92;
            p.vy += p.gravity;
            p.x += p.vx; p.y += p.vy;
            p.life--;
            if (p.life <= 0) particles.splice(i, 1);
        }
    }

    function drawParticles() {
        particles.forEach(p => {
            const alpha = p.life / p.maxLife;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(p.x - camera.x, p.y - camera.y, p.r * alpha, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 8;
            ctx.fill();
            ctx.restore();
        });
    }

    // ── PHYSICS & COLLISION ──────────────────────────────────────
    function resolvePlatCollisions(ent, plats) {
        ent.onGround = false;
        plats.forEach(pl => {
            const ox = ent.x + ent.w - pl.x;
            const ox2 = pl.x + pl.w - ent.x;
            const oy = ent.y + ent.h - pl.y;
            const oy2 = pl.y + pl.h - ent.y;
            if (ox > 0 && ox2 > 0 && oy > 0 && oy2 > 0) {
                // overlap detected — resolve on smallest axis
                const minX = Math.min(ox, ox2);
                const minY = Math.min(oy, oy2);
                if (minY < minX) {
                    if (oy < oy2) {
                        // top of platform
                        ent.y = pl.y - ent.h;
                        if (ent.vy > 0) { ent.vy = 0; ent.onGround = true; }
                    } else {
                        ent.y = pl.y + pl.h;
                        if (ent.vy < 0) ent.vy = 0;
                    }
                } else {
                    if (ox < ox2) { ent.x = pl.x - ent.w; if (ent.vx > 0) ent.vx = 0; }
                    else { ent.x = pl.x + pl.w; if (ent.vx < 0) ent.vx = 0; }
                }
            }
        });
    }

    // ── PLAYER UPDATE ────────────────────────────────────────────
    function updatePlayer() {
        if (player.dead) {
            player.deathT++;
            if (player.deathT > 90) respawn();
            return;
        }

        const wasOnGround = player.onGround;
        player.invincible = Math.max(0, player.invincible - 1);
        player.shootCooldown = Math.max(0, player.shootCooldown - 1);

        // Shoot input
        if (keys['KeyF'] || keys['KeyX'] || touch.shoot) {
            shootBullet();
        }

        // Horizontal movement
        let moveX = 0;
        if (keys['ArrowLeft'] || keys['KeyA'] || touch.left) moveX = -1;
        if (keys['ArrowRight'] || keys['KeyD'] || touch.right) moveX = 1;

        player.vx += moveX * 1.2;
        player.vx *= FRICTION;
        if (Math.abs(player.vx) > SPEED) player.vx = Math.sign(player.vx) * SPEED;
        if (moveX !== 0) player.facing = moveX;

        // Gravity
        player.vy += GRAV;
        if (player.vy > 18) player.vy = 18; // terminal velocity

        // Move & collide
        player.x += player.vx;
        player.y += player.vy;
        resolvePlatCollisions(player, level.plats);

        // Coyote time
        if (wasOnGround && !player.onGround) { player.coyoteT = COYOTE_T; }
        else if (player.onGround) { player.coyoteT = COYOTE_T; player.jumps = 0; }
        else { player.coyoteT = Math.max(0, player.coyoteT - 1); }

        // Jumping
        const jumpKey = keys['ArrowUp'] || keys['KeyW'] || keys['Space'] || touch.jump;

        if (jumpKey && !player.jumpPressed) {
            player.jumpPressed = true;
            if (player.coyoteT > 0 && player.jumps < 1) {
                player.vy = JUMP_F;
                player.jumps = 1;
                player.coyoteT = 0;
                spawnDust(player.x, player.y);
            } else if (player.jumps < 2) {
                player.vy = DJUMP_F;
                player.jumps = 2;
                spawnParticles(player.x + 14, player.y + 18, COLORS.purple, 10, 3, 25);
            }
        }
        if (!jumpKey) player.jumpPressed = false;

        // Level bounds
        if (player.x < 0) { player.x = 0; player.vx = 0; }
        if (player.x + player.w > level.width) { player.x = level.width - player.w; player.vx = 0; }

        // Fall death
        if (player.y > H + 100) { killPlayer(); return; }

        // Trail
        player.trail.push({ x: player.x + player.w / 2, y: player.y + player.h / 2 });
        if (player.trail.length > 10) player.trail.shift();

        // Animation
        player.animT++;
        if (player.animT % 8 === 0) player.animFrame = (player.animFrame + 1) % 4;

        // Gem collection
        level.gems.forEach(g => {
            if (g.collected) return;
            if (rectsOverlap(player, g)) {
                g.collected = true;
                totalGems++;
                score += 100;
                spawnGemEffect(g.x + camera.x !== 0 ? g.x : g.x, g.y);
                updateHUD();
            }
        });

        // Enemy collision
        if (player.invincible === 0) {
            level.enemies.forEach(en => {
                if (!en.alive) return;
                if (rectsOverlap(player, en)) {
                    // Stomp check — player above enemy and falling
                    if (player.vy > 0 && player.y + player.h < en.y + en.h * 0.5 + 10) {
                        stompEnemy(en);
                    } else {
                        hitPlayer();
                    }
                }
            });
        }

        // Goal check
        const goalRect = { x: level.goalX, y: 0, w: 40, h: H };
        if (rectsOverlap(player, goalRect)) {
            levelComplete();
        }
    }

    function rectsOverlap(a, b) {
        return a.x < b.x + b.w && a.x + a.w > b.x &&
            a.y < b.y + b.h && a.y + a.h > b.y;
    }

    function killPlayer() {
        if (player.dead) return;
        player.dead = true;
        player.deathT = 0;
        spawnDeathEffect(player.x, player.y);
        lives--;
        updateHUD();
        if (lives <= 0) {
            setTimeout(() => { showScreen('gameover'); gameState = 'gameover'; }, 1200);
        }
    }

    function hitPlayer() {
        killPlayer();
    }

    function stompEnemy(en) {
        en.alive = false;
        score += 200;
        player.vy = -9;
        spawnEnemyDie(en.x, en.y);
        updateHUD();
    }

    function respawn() {
        if (lives <= 0) return;
        bullets = [];
        player = createPlayer(level.spawnX, level.spawnY);
        player.invincible = 60;
    }

    // ── ENEMY UPDATE ─────────────────────────────────────────────
    function updateEnemies() {
        level.enemies.forEach(en => {
            if (!en.alive) return;
            en.x += en.vx * en.dir;
            en.vy += GRAV;
            en.y += en.vy;
            resolvePlatCollisions(en, level.plats);
            if (en.onGround) en.vy = 0;

            // Reverse at range limits
            if (en.x < en.startX - en.range || en.x > en.startX + en.range) {
                en.dir *= -1;
            }

            // Also reverse at level bounds
            if (en.x < 0 || en.x + en.w > level.width) en.dir *= -1;

            en.animT++;
        });
    }

    // ── CAMERA ───────────────────────────────────────────────────
    function updateCamera() {
        const tx = player.x - W / 3;
        const ty = player.y - H / 2;
        camera.x += (tx - camera.x) * 0.1;
        camera.y += (ty - camera.y) * 0.08;
        camera.x = Math.max(0, Math.min(camera.x, level.width - W));
        camera.y = Math.max(0, Math.min(camera.y, H * 0.5));
    }

    function updateCameraInstant() {
        camera.x = Math.max(0, Math.min(player.x - W / 3, level.width - W));
        camera.y = 0;
    }

    // ── DRAW BACKGROUND ─────────────────────────────────────────
    function drawBackground() {
        const bg = level.bg;
        const col1 = bg === 'cyan' ? '#060018' : bg === 'pink' ? '#180010' :
            bg === 'purple' ? '#0a0020' : '#100800';
        const col2 = bg === 'cyan' ? '#0a002a' : bg === 'pink' ? '#200018' :
            bg === 'purple' ? '#12002e' : '#1a0e00';

        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, col1);
        grad.addColorStop(1, col2);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Parallax stars
        ctx.save();
        const nColor = bg === 'cyan' ? '#00f5ff' : bg === 'pink' ? '#ff006e' :
            bg === 'purple' ? '#aa44ff' : '#ffd600';

        // Layer 1 — far stars (slow scroll)
        ctx.globalAlpha = 0.35;
        for (let i = 0; i < 80; i++) {
            const sx = ((i * 137 + 800) % level.width) - camera.x * 0.1;
            const sy = (i * 89) % H;
            const r = (i % 3 === 0) ? 2 : 1;
            ctx.beginPath();
            ctx.arc(((sx % W) + W) % W, sy, r, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
        }

        // Layer 2 — grid Lines
        ctx.globalAlpha = 0.06;
        ctx.strokeStyle = nColor;
        ctx.lineWidth = 1;
        const gridH = 80;
        const offX = (-camera.x * 0.3) % 120;
        for (let x = offX; x < W; x += 120) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
        }
        for (let y = 0; y < H; y += gridH) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        }

        // Distant city silhouette
        ctx.globalAlpha = 0.08;
        ctx.fillStyle = nColor;
        for (let i = 0; i < 30; i++) {
            const bx = ((i * 233) % level.width - camera.x * 0.15 + level.width) % W;
            const bh = 40 + (i * 47) % 180;
            const bw = 18 + (i % 4) * 12;
            ctx.fillRect(bx, H - bh - 60, bw, bh);
        }

        ctx.restore();
    }

    // ── DRAW PLATFORMS ──────────────────────────────────────────
    function drawPlatforms() {
        level.plats.forEach(pl => {
            const sx = pl.x - camera.x;
            const sy = pl.y - camera.y;
            if (sx + pl.w < 0 || sx > W) return; // cull off-screen

            // Main fill
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(sx, sy, pl.w, pl.h, 4);
            const grad = ctx.createLinearGradient(sx, sy, sx, sy + pl.h);
            grad.addColorStop(0, pl.color + 'cc');
            grad.addColorStop(1, pl.color + '44');
            ctx.fillStyle = grad;
            ctx.fill();

            // Glow border
            ctx.strokeStyle = pl.color;
            ctx.lineWidth = 1.5;
            ctx.shadowColor = pl.color;
            ctx.shadowBlur = 12;
            ctx.stroke();

            // Top shine
            ctx.beginPath();
            ctx.roundRect(sx + 2, sy + 2, pl.w - 4, 4, 2);
            ctx.fillStyle = 'rgba(255,255,255,0.25)';
            ctx.shadowBlur = 0;
            ctx.fill();

            ctx.restore();
        });
    }

    // ── DRAW GEMS ───────────────────────────────────────────────
    let gemT = 0;
    function drawGems() {
        gemT += 0.06;
        level.gems.forEach(g => {
            if (g.collected) return;
            const sx = g.x - camera.x;
            const sy = g.y - camera.y + Math.sin(gemT + g.bobT) * 5;
            if (sx + g.w < -20 || sx > W + 20) return;

            ctx.save();
            ctx.shadowColor = COLORS.gold;
            ctx.shadowBlur = 18;
            ctx.fillStyle = COLORS.gold;
            // Diamond shape
            ctx.beginPath();
            ctx.moveTo(sx + g.w / 2, sy);
            ctx.lineTo(sx + g.w, sy + g.h / 2);
            ctx.lineTo(sx + g.w / 2, sy + g.h);
            ctx.lineTo(sx, sy + g.h / 2);
            ctx.closePath();
            ctx.fill();
            // inner shine
            ctx.fillStyle = 'rgba(255,255,200,0.5)';
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.moveTo(sx + g.w / 2, sy + 3);
            ctx.lineTo(sx + g.w - 4, sy + g.h / 2);
            ctx.lineTo(sx + g.w / 2, sy + g.h / 2);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        });
    }

    // ── DRAW ENEMIES ────────────────────────────────────────────
    function drawEnemies() {
        level.enemies.forEach(en => {
            if (!en.alive) return;
            const sx = en.x - camera.x;
            const sy = en.y - camera.y;
            if (sx + en.w < -30 || sx > W + 30) return;

            ctx.save();
            // Body
            ctx.shadowColor = COLORS.pink;
            ctx.shadowBlur = 14;
            ctx.fillStyle = COLORS.pink;
            ctx.beginPath();
            ctx.roundRect(sx, sy + 8, en.w, en.h - 8, 6);
            ctx.fill();

            // Head
            ctx.fillStyle = '#ff44aa';
            ctx.beginPath();
            ctx.arc(sx + en.w / 2, sy + 10, 14, 0, Math.PI * 2);
            ctx.fill();

            // Eyes
            const eyeOff = en.dir > 0 ? 5 : -5;
            ctx.fillStyle = '#fff';
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.arc(sx + en.w / 2 + eyeOff, sy + 8, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(sx + en.w / 2 + eyeOff + en.dir, sy + 8, 2, 0, Math.PI * 2);
            ctx.fill();

            // Legs animation
            const legT = Math.sin(en.animT * 0.2) * 6;
            ctx.fillStyle = '#cc0055';
            ctx.fillRect(sx + 4, sy + en.h - 12 + legT, 8, 12);
            ctx.fillRect(sx + en.w - 12, sy + en.h - 12 - legT, 8, 12);

            ctx.restore();
        });
    }

    // ── DRAW PLAYER ─────────────────────────────────────────────
    function drawPlayer() {
        if (player.dead) return;

        const sx = player.x - camera.x;
        const sy = player.y - camera.y;

        // Invincibility flash
        if (player.invincible > 0 && Math.floor(player.invincible / 4) % 2 === 0) return;

        ctx.save();

        // Trail
        player.trail.forEach((t, i) => {
            const alpha = (i / player.trail.length) * 0.4;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = COLORS.cyan;
            ctx.beginPath();
            ctx.arc(t.x - camera.x, t.y - camera.y, 5 * (i / player.trail.length), 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1;

        // Body glow
        ctx.shadowColor = COLORS.cyan;
        ctx.shadowBlur = 20;

        // Body
        ctx.fillStyle = '#0088cc';
        ctx.beginPath();
        ctx.roundRect(sx, sy + 14, player.w, player.h - 14, 5);
        ctx.fill();

        // Armor highlight
        ctx.fillStyle = '#00ccff';
        ctx.beginPath();
        ctx.roundRect(sx + 3, sy + 14, player.w - 6, 8, 3);
        ctx.fill();

        // Head
        ctx.fillStyle = '#00aaee';
        ctx.beginPath();
        ctx.roundRect(sx + 3, sy, player.w - 6, 18, 6);
        ctx.fill();

        // Visor
        ctx.fillStyle = COLORS.cyan;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        if (player.facing > 0) {
            ctx.roundRect(sx + 8, sy + 5, 14, 7, 3);
        } else {
            ctx.roundRect(sx + player.w - 22, sy + 5, 14, 7, 3);
        }
        ctx.fill();

        // Legs
        ctx.shadowBlur = 0;
        const legAnim = player.onGround ? Math.sin(player.animT * 0.4) * 5 : 0;
        ctx.fillStyle = '#005588';
        ctx.fillRect(sx + 3, sy + player.h - 12 + legAnim, 10, 12);
        ctx.fillRect(sx + player.w - 13, sy + player.h - 12 - legAnim, 10, 12);

        // Double-jump aura
        if (player.jumps >= 2 && !player.onGround) {
            ctx.globalAlpha = 0.4;
            ctx.strokeStyle = COLORS.purple;
            ctx.lineWidth = 2;
            ctx.shadowColor = COLORS.purple;
            ctx.shadowBlur = 16;
            ctx.beginPath();
            ctx.arc(sx + player.w / 2, sy + player.h / 2, 24, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.restore();
    }

    // ── DRAW GOAL ────────────────────────────────────────────────
    let goalT = 0;
    function drawGoal() {
        goalT += 0.05;
        const gx = level.goalX - camera.x;
        const gy = -camera.y;
        const gw = 40;

        ctx.save();
        // Portal beam
        const portalGrad = ctx.createLinearGradient(gx, 0, gx + gw, H);
        portalGrad.addColorStop(0, 'rgba(0,245,255,0)');
        portalGrad.addColorStop(0.5, `rgba(0,245,255,${0.05 + Math.sin(goalT) * 0.03})`);
        portalGrad.addColorStop(1, 'rgba(0,245,255,0)');
        ctx.fillStyle = portalGrad;
        ctx.fillRect(gx, 0, gw, H);

        // Portal rings
        for (let i = 0; i < 5; i++) {
            const t = (goalT + i * 0.4) % (Math.PI * 2);
            const r = 30 + Math.sin(t) * 6;
            ctx.strokeStyle = COLORS.cyan;
            ctx.lineWidth = 2;
            ctx.globalAlpha = 0.4 + Math.sin(t) * 0.3;
            ctx.shadowColor = COLORS.cyan;
            ctx.shadowBlur = 20;
            ctx.beginPath();
            ctx.ellipse(gx + gw / 2, H / 2 + (i - 2) * 40, r * 0.4, r, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Label
        ctx.globalAlpha = 0.8 + Math.sin(goalT * 2) * 0.2;
        ctx.fillStyle = COLORS.cyan;
        ctx.shadowColor = COLORS.cyan;
        ctx.shadowBlur = 20;
        ctx.font = 'bold 13px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('EXIT', gx + gw / 2, H / 2 - 60);
        ctx.restore();
    }

    // ── HUD UPDATE ───────────────────────────────────────────────
    function updateHUD() {
        document.getElementById('hud-score').textContent = score;
        document.getElementById('hud-gems').textContent = totalGems;
        document.getElementById('hud-level').textContent = `LEVEL ${levelIdx + 1}`;
        document.getElementById('hud-hi').textContent = hiScore;
        // lives icons
        const icons = document.querySelectorAll('.life-icon');
        icons.forEach((ic, i) => ic.classList.toggle('lost', i >= lives));
    }

    // ── SCREENS ─────────────────────────────────────────────────
    function showScreen(name) {
        ['menu', 'pause', 'gameover', 'levelcomplete', 'win'].forEach(s => {
            const el = document.getElementById(`screen-${s}`);
            if (el) el.classList.add('hidden');
        });
        document.getElementById('hud').style.display = 'none';

        const target = document.getElementById(`screen-${name}`);
        if (target) target.classList.remove('hidden');
    }

    function hideAllScreens() {
        ['menu', 'pause', 'gameover', 'levelcomplete', 'win'].forEach(s => {
            const el = document.getElementById(`screen-${s}`);
            if (el) el.classList.add('hidden');
        });
        document.getElementById('hud').style.display = 'flex';
    }

    // ── GAME CONTROL ─────────────────────────────────────────────
    function startGame() {
        lives = 3;
        score = 0;
        totalGems = 0;
        levelIdx = 0;
        loadLevel(levelIdx);
        hideAllScreens();
        gameState = 'running';
    }

    function levelComplete() {
        if (gameState !== 'running') return;
        gameState = 'levelcomplete';

        // Score bonus
        const timeBonus = Math.max(0, Math.floor(30000 - (performance.now() - levelStartTime)));
        score += timeBonus;
        updateHiScore();

        const elapsed = Math.floor((performance.now() - levelStartTime) / 1000);
        const collected = level.gems.filter(g => g.collected).length;
        const total = level.gems.length;

        // Stars
        let stars = '★★★';
        if (collected < total) stars = '★★☆';
        if (collected < total * 0.5) stars = '★☆☆';

        document.getElementById('lc-stars').textContent = stars;
        document.getElementById('lc-score').textContent = score;
        document.getElementById('lc-gems').textContent = `${collected}/${total}`;
        document.getElementById('lc-time').textContent = `${elapsed}s`;

        setTimeout(() => showScreen('levelcomplete'), 600);
    }

    function nextLevel() {
        levelIdx++;
        if (levelIdx >= LEVELS.length) {
            winGame();
        } else {
            loadLevel(levelIdx);
            hideAllScreens();
            gameState = 'running';
        }
    }

    function winGame() {
        gameState = 'win';
        updateHiScore();
        document.getElementById('win-score').textContent = score;
        document.getElementById('win-hi-msg').textContent =
            score >= hiScore ? '🏆 NEW HIGH SCORE!' : `Best: ${hiScore}`;
        showScreen('win');
    }

    function togglePause() {
        if (gameState === 'running') {
            gameState = 'paused';
            showScreen('pause');
        } else if (gameState === 'paused') {
            gameState = 'running';
            hideAllScreens();
        }
    }

    function updateHiScore() {
        if (score > hiScore) {
            hiScore = score;
            localStorage.setItem('neonRunnerHi', hiScore);
        }
        updateHUD();
    }

    // ── MAIN LOOP ────────────────────────────────────────────────
    let lastTs = 0;
    function loop(ts) {
        animId = requestAnimationFrame(loop);
        const dt = Math.min(ts - lastTs, 50);
        lastTs = ts;

        ctx.clearRect(0, 0, W, H);

        if (gameState === 'running') {
            updateCamera();
            updatePlayer();
            updateEnemies();
            updateBullets();
            updateParticles();

            drawBackground();
            drawPlatforms();
            drawGoal();
            drawGems();
            drawEnemies();
            drawBullets();
            drawParticles();
            drawPlayer();

        } else if (gameState === 'paused' || gameState === 'levelcomplete'
            || gameState === 'gameover' || gameState === 'win') {
            // Render frozen game frame in background
            drawBackground();
            drawPlatforms();
            drawGoal();
            drawGems();
            drawEnemies();
            drawParticles();
            drawPlayer();

        } else if (gameState === 'menu') {
            drawBackground();
        }
    }

    // ── MENU WIRING ──────────────────────────────────────────────
    document.getElementById('btn-play').addEventListener('click', startGame);
    document.getElementById('btn-controls').addEventListener('click', () => {
        document.getElementById('menu-controls').classList.toggle('hidden');
    });
    document.getElementById('btn-resume').addEventListener('click', () => {
        gameState = 'running'; hideAllScreens();
    });
    document.getElementById('btn-restart-pause').addEventListener('click', () => { hideAllScreens(); startGame(); });
    document.getElementById('btn-menu-pause').addEventListener('click', () => {
        gameState = 'menu'; showScreen('menu');
        document.getElementById('menu-hi').textContent = hiScore;
    });
    document.getElementById('btn-restart').addEventListener('click', startGame);
    document.getElementById('btn-menu-go').addEventListener('click', () => {
        gameState = 'menu'; showScreen('menu');
        document.getElementById('menu-hi').textContent = hiScore;
    });
    document.getElementById('btn-nexlevel').addEventListener('click', nextLevel);
    document.getElementById('btn-menu-win').addEventListener('click', () => {
        gameState = 'menu'; showScreen('menu');
        document.getElementById('menu-hi').textContent = hiScore;
    });
    document.getElementById('btn-play-again').addEventListener('click', startGame);
    document.getElementById('hud-pause-btn').addEventListener('click', togglePause);

    // Go-over screen data
    document.getElementById('btn-restart').addEventListener('click', () => {
        document.getElementById('go-score').textContent = score;
        document.getElementById('go-hi-msg').textContent =
            score >= hiScore ? '🏆 NEW HIGH SCORE!' : `Best: ${hiScore}`;
        startGame();
    });

    // ── RESIZE ───────────────────────────────────────────────────
    window.addEventListener('resize', () => {
        W = canvas.width = window.innerWidth;
        H = canvas.height = window.innerHeight;
        if (gameState === 'running') updateCameraInstant();
    });

    // ── INIT ─────────────────────────────────────────────────────
    document.getElementById('menu-hi').textContent = hiScore;
    showScreen('menu');
    gameState = 'menu';

    // Load an empty level for menu background
    levelIdx = 0;
    level = level1();
    player = createPlayer(200, H - 200);
    updateCameraInstant();

    // Start loop
    requestAnimationFrame(loop);

})();
