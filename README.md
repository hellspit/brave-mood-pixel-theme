# Mood & Day Pixel Theme (Brave Extension)

A clean Manifest V3 Brave New Tab & toolbar extension featuring **50 distinct pixelated animations** (7 days × 7 moods + 1 bonus #50 animation) with dynamic matching UI colors.

## Features
- **Main Area Only**: Fullscreen crisp pixel-art canvas (`image-rendering: pixelated`) with nothing else cluttering your New Tab page.
- **Closed-by-Default Sidebar**: Click the subtle right-edge tab (or press `S`) to open the sidebar containing:
  - **Brave Search Bar** (`Ask anything, find anything...`)
  - **Suggested Sites** (powered by Brave's `topSites` + custom pinned links)
  - **Mood & Day Theme Switcher** (7 moods × 7 days + #50 Bonus + All 50 Gallery + Shuffle)
- **Pixel Pets**: 24 small pets (cat, dog, dino, bunny, fox, panda, penguin, duck, frog, turtle, dragon, ghost, octopus, raccoon, sloth, spider, mole, robot, chameleon, slime, crow, woodpecker, pigeon, eagle), each with its own behavior. When two pets meet they greet each other, and their personalities decide whether they play, walk, rest, get shy or show off. Some pairs have special scenes, and pets that spend time together become friends, which is remembered. Pick one or more, change their size or turn them off in Sidebar → Settings → Pets.
- **Pet Games**: some things need company. The raccoon and the fox plan a heist and the dog investigates, everybody plays hide and seek (watch for a pair of eyes: that's the octopus), the slime is a trampoline, and the octopus hugs four pets at once. The spider, a little superhero, swings across the screen (thwip!), hangs upside down and spins a web in the corner, the sloth hangs from the clock or the player, the robot charges at the music player and the mole digs up under sleepers. The woodpecker knocks on the clock, the pigeon invites its friends for crumbs and the eagle gives small pets a lift. Part of *Play with the page* in Settings → Pets.
- **Wardrobe**: eight costumes (ninja, wizard, astronaut, pirate, hero, party, royal, chef) that fit every pet. Each comes with a trick; click a dressed pet to see it.
- **Pet Battle**: two random teams fight a friendly battle from both ends of the screen, one or two pets on each side, while the others watch from the back row. Every pet has a normal move and a special one (the dragon breathes fire from the sky, the duck calls a tidal wave, the slime lands as a giant), each with its own animation. The pets choose their moves themselves, so you can just watch. Water beats fire, fire beats nature, nature beats water. A battle starts by itself every 30 minutes while the page is open; start one with *Show me* or switch this off in Settings → Pets → Pet battle. `Esc` stops a battle.
- **Photo Album**: the page takes a picture when something funny happens, such as a group hug, a heist or two pets becoming friends. Keep, save or delete them in Settings → Pets → Photo album. Photos stay on your computer, and you can switch this off.
- **Dancing Pets**: while Spotify plays, every pet has its own dance move. The song's genre picks the style (Party, Groove, Smooth, Rock or Calm), now and then they all line up for a dance party, and they notice when a song changes or pauses. Turn it off with *Dance to music* in Settings → Pets.
- **Playful Pets**: pets play with the page itself. The cat climbs up and knocks a digit off the clock (somebody brings it back within seconds), the ghost peeks out from behind the sidebar, and the turtle naps under the music player. They never block a click. Turn it off with *Play with the page* in Settings → Pets.
- **When You're Not Looking**: leave the tab alone for a minute, or come back from another tab after a while, and the pets think you are gone. They build a tower, race, sing on top of the clock or moonwalk. Move the mouse and they freeze, then scramble back as if nothing happened. Turn it off with *When you're not looking* in Settings → Pets.
- **Toolbar Popup**: Click the extension icon in Brave's toolbar to preview and switch mood/day themes from any tab.

## Install in Brave
1. Open `brave://extensions` in Brave.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked**.
4. Select `D:\brave-mood-pixel-theme`.
5. Open a New Tab (`Ctrl+T`) to see it live!

## What is sent where
While a song plays on Spotify, its title and artist are sent to [LRCLIB](https://lrclib.net) to find lyrics (if lyrics are on; the album name and length too) and to Apple's public music search (`itunes.apple.com`) to find its genre (if pets and *Dance to music* are on). Answers are kept in the extension's own storage, so a song is normally looked up only once.

## Tests
No packages needed, just Node 22+ and Edge, Chrome or Brave (or set `BROWSER` to its path). They use a throwaway profile:
```
node tests/page.test.mjs
node tests/spotify.test.mjs
node tests/pets.test.mjs
node tests/dance.test.mjs
node tests/playground.test.mjs
node tests/secrets.test.mjs
node tests/games.test.mjs
node tests/wardrobe.test.mjs
node tests/battle.test.mjs
```

> **Note on Browser Top Toolbar Colors:** Chromium/Brave Manifest V3 extensions dynamically theme the New Tab page, sidebar, and extension popup, while Brave's native top tab bar/address bar chrome can only be recolored via Brave's Appearance settings or a separate static theme package (Chromium does not permit runtime toolbar theme updates from extensions).
