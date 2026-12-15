# Mood & Day Pixel Theme (Brave Extension)

A clean Manifest V3 Brave New Tab & toolbar extension featuring **50 distinct pixelated animations** (7 days × 7 moods + 1 bonus #50 animation) with dynamic matching UI colors.

## Features
- **Main Area Only**: Fullscreen crisp pixel-art canvas (`image-rendering: pixelated`) with nothing else cluttering your New Tab page.
- **Closed-by-Default Sidebar**: Click the subtle right-edge tab (or press `S`) to open the sidebar containing:
  - **Brave Search Bar** (`Ask anything, find anything...`)
  - **Suggested Sites** (powered by Brave's `topSites` + custom pinned links)
  - **Mood & Day Theme Switcher** (7 moods × 7 days + #50 Bonus + All 50 Gallery + Shuffle)
- **Pixel Pets**: 12 small pets (cat, dog, dino, bunny, fox, panda, penguin, duck, frog, turtle, dragon, ghost), each with its own behavior. When two pets meet they greet each other, and their personalities decide whether they play, walk, rest, get shy or show off. Some pairs have special scenes, and pets that spend time together become friends, which is remembered. Pick one or more, change their size or turn them off in Sidebar → Settings → Pets.
- **Toolbar Popup**: Click the extension icon in Brave's toolbar to preview and switch mood/day themes from any tab.

## Install in Brave
1. Open `brave://extensions` in Brave.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked**.
4. Select `D:\brave-mood-pixel-theme`.
5. Open a New Tab (`Ctrl+T`) to see it live!

> **Note on Browser Top Toolbar Colors:** Chromium/Brave Manifest V3 extensions dynamically theme the New Tab page, sidebar, and extension popup, while Brave's native top tab bar/address bar chrome can only be recolored via Brave's Appearance settings or a separate static theme package (Chromium does not permit runtime toolbar theme updates from extensions).
