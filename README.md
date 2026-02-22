# 🎮 Neon Runner — Cyberpunk 2D Platformer

![HTML5](https://img.shields.io/badge/HTML5-Canvas-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-Neon%20UI-1572B6?style=flat&logo=css3)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla%20ES6-F7DF1E?style=flat&logo=javascript)
![License](https://img.shields.io/badge/License-MIT-green?style=flat)

> A fully functional neon cyberpunk 2D side-scrolling platformer built with **pure HTML5 Canvas, CSS & JavaScript** — zero libraries, zero frameworks.

---

## 🕹️ Play It

Just open `index.html` in your browser, or serve it locally:

```bash
npx serve .
# then open http://localhost:3000
```

---

## ✨ Features

| Feature | Details |
|---|---|
| 🌆 **4 Levels** | Handcrafted neon platforms, increasing difficulty |
| 🔫 **Shooting** | Fire neon bullets with `F` or `X` — kill enemies for +150 pts |
| 🏃 **Physics** | Run, jump, double-jump, coyote time, gravity & friction |
| 👾 **Enemies** | Patrolling AI — shoot or stomp them to defeat |
| 💎 **Gems** | Collect floating gems for bonus points |
| ✨ **Particles** | Muzzle flash, bullet impact, jump dust, death explosion |
| 🌇 **Parallax BG** | Multi-layer scrolling neon cityscape |
| 📷 **Camera** | Smooth follow cam with edge clamping |
| 🏆 **High Score** | Persisted via `localStorage` |
| 📱 **Touch Controls** | On-screen D-pad + fire button for mobile |

---

## ⌨️ Controls

| Key | Action |
|---|---|
| `A` / `←` `D` / `→` | Move left / right |
| `W` / `↑` / `Space` | Jump |
| `W` / `↑` (×2) | Double jump |
| `F` / `X` | 🔫 Shoot |
| `P` / `Esc` | Pause |
| `R` | Restart (on game over) |

---

## 📁 Project Structure

```
├── index.html   # Game UI — canvas, menus, HUD, touch controls
├── style.css    # Neon cyberpunk styling, animations, scanlines
├── app.js       # Full game engine (~1100 lines)
│                #  ├─ Physics & collision
│                #  ├─ Player (run/jump/double-jump/shoot/coyote time)
│                #  ├─ Enemy AI (patrol/stomp/bullet kill)
│                #  ├─ Bullets (neon glow, trail, impact particles)
│                #  ├─ Particle system
│                #  ├─ Parallax camera
│                #  ├─ 4 handcrafted levels
│                #  └─ Game state machine (menu/run/pause/win)
└── README.md
```

---

## 🎨 Tech Stack

- **Rendering** — HTML5 Canvas 2D API
- **Styling** — Vanilla CSS (neon glow, glassmorphism, scanlines, animations)
- **Logic** — Vanilla JavaScript (ES6+, IIFE pattern, `requestAnimationFrame`)
- **Storage** — `localStorage` for high score
- **Fonts** — Google Fonts: Orbitron, Share Tech Mono

---

## 🚀 How It Works

The game runs a single `requestAnimationFrame` loop that:

1. **Updates** — player physics, enemy AI, bullets, particles, camera
2. **Draws** — background (parallax), platforms, goal portal, gems, enemies, bullets, particles, player

Collision is resolved using AABB (axis-aligned bounding box) overlap with smallest-axis correction.

---

## 📸 Screenshots

> *Open the game and start playing — it looks amazing in the browser!*

---

## 📝 License

MIT — free to use, modify, and share.

---

<div align="center">Made with ❤️ and neon lights · Pure HTML/CSS/JS · No dependencies</div>