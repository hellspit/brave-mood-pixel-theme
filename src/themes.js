import { WORLD_ANIMATIONS } from './worlds.js';
import { EXTRA_ENVIRONMENTS } from './extraEnvironments.js';

export const DAYS = [
  { id: 0, short: 'Sun', name: 'Sunday' },
  { id: 1, short: 'Mon', name: 'Monday' },
  { id: 2, short: 'Tue', name: 'Tuesday' },
  { id: 3, short: 'Wed', name: 'Wednesday' },
  { id: 4, short: 'Thu', name: 'Thursday' },
  { id: 5, short: 'Fri', name: 'Friday' },
  { id: 6, short: 'Sat', name: 'Saturday' }
];

export const MOODS = [
  { id: 'calm', name: 'Calm', icon: '~', speed: 0.75, desc: 'Gentle & serene' },
  { id: 'focused', name: 'Focused', icon: '#', speed: 1.0, desc: 'Crisp & steady' },
  { id: 'energetic', name: 'Energetic', icon: '!', speed: 1.5, desc: 'Bold & electric' },
  { id: 'cozy', name: 'Cozy', icon: '*', speed: 0.85, desc: 'Warm & snug' },
  { id: 'dreamy', name: 'Dreamy', icon: '+', speed: 0.65, desc: 'Soft & ethereal' },
  { id: 'melancholic', name: 'Melancholic', icon: ':', speed: 0.8, desc: 'Moody & atmospheric' },
  { id: 'playful', name: 'Playful', icon: '^', speed: 1.3, desc: 'Bright & bouncy' }
];

// Helper to keep palette structure concise & consistent
function def(id, day, mood, name, scene, sprite, fx, celestial, water, palette) {
  return {
    id,
    day,
    mood,
    name,
    scene,
    sprite,
    fx,
    celestial,
    water,
    palette
  };
}

/**
 * 100 environment animations:
 * - IDs 1..49: 7 Days x 7 Moods
 * - ID 50: Bonus ("Pixel Zenith Sanctuary")
 * - IDs 51..100: extra outdoor environments (gallery)
 */
export const ANIMATIONS = [
  // ======================== SUNDAY (day: 0) ========================
  def(1, 0, 'calm', 'Flamingo Mirror Lake', 'ocean', 'flamingo', 'stars', 'sun', true, {
    sky: ['#3d2c5e', '#7b4b7a', '#c97b84', '#f4b69c'],
    ground: ['#4f3a65', '#6b4e71', '#2d1e3e'],
    accent: '#ff8da1',
    accent2: '#ffd180',
    particle: ['#ffe5ec', '#ffb3c6'],
    uiBg: 'rgba(26, 17, 36, 0.86)',
    uiText: '#fff0f3',
    uiMuted: '#d4b2c4',
    uiBorder: '#ff8da1'
  }),
  def(2, 0, 'focused', 'Sunday Observatory', 'mountains', 'comet', 'stars', 'crescent', false, {
    sky: ['#0b132b', '#1c2541', '#3a506b', '#5bc0be'],
    ground: ['#111a2e', '#1c2b45', '#090e1a'],
    accent: '#6fffe9',
    accent2: '#5bc0be',
    particle: ['#ffffff', '#a9def9'],
    uiBg: 'rgba(11, 19, 43, 0.88)',
    uiText: '#e6fffb',
    uiMuted: '#8fb8c9',
    uiBorder: '#6fffe9'
  }),
  def(3, 0, 'energetic', 'Solar Flare Ridge', 'desert', 'flock', 'embers', 'sun', false, {
    sky: ['#4a0e2e', '#9e1b32', '#e85d04', '#faa307'],
    ground: ['#5c1a1b', '#3b0d11', '#210608'],
    accent: '#ffb703',
    accent2: '#fb8500',
    particle: ['#ffea00', '#ff5400'],
    uiBg: 'rgba(33, 6, 8, 0.88)',
    uiText: '#fff8e7',
    uiMuted: '#e8b499',
    uiBorder: '#ffb703'
  }),
  def(4, 0, 'cozy', 'Hearthside Village', 'village', 'campfire', 'snow', 'crescent', false, {
    sky: ['#141829', '#252b48', '#445069', '#6d7b99'],
    ground: ['#232a3b', '#191f2e', '#10141f'],
    accent: '#ff9f43',
    accent2: '#ffd369',
    particle: ['#ffffff', '#dce6f7'],
    uiBg: 'rgba(18, 22, 36, 0.88)',
    uiText: '#fff5e4',
    uiMuted: '#b8c1d9',
    uiBorder: '#ff9f43'
  }),
  def(5, 0, 'dreamy', 'Sky Island Falls', 'island', 'lanterns', 'fireflies', 'doubleMoon', false, {
    sky: ['#1f1338', '#472870', '#7e489c', '#d482b8'],
    ground: ['#2c1c4d', '#3e2766', '#180d2e'],
    accent: '#f7aef8',
    accent2: '#b388eb',
    particle: ['#fff2b2', '#f7aef8'],
    uiBg: 'rgba(24, 13, 46, 0.86)',
    uiText: '#fdf4ff',
    uiMuted: '#cfb5e6',
    uiBorder: '#f7aef8'
  }),
  def(6, 0, 'melancholic', 'Solitary Beacon', 'lighthouse', 'lighthouseBeam', 'rain', 'none', true, {
    sky: ['#0f1722', '#1c2838', '#2c3d52', '#445a73'],
    ground: ['#121b26', '#0c131c', '#070b12'],
    accent: '#90e0ef',
    accent2: '#ffe66d',
    particle: ['#8aa6c1', '#c7d9eb'],
    uiBg: 'rgba(10, 16, 24, 0.88)',
    uiText: '#e2ecf5',
    uiMuted: '#8ba2b8',
    uiBorder: '#90e0ef'
  }),
  def(7, 0, 'playful', 'Meadow Windmill', 'meadow', 'windmill', 'confetti', 'sun', false, {
    sky: ['#2b9348', '#55a630', '#80b918', '#bfd200'],
    ground: ['#1b4332', '#2d6a4f', '#081c15'],
    accent: '#ffdd00',
    accent2: '#ff595e',
    particle: ['#ff595e', '#ffca3a', '#8ac926', '#1982c4'],
    uiBg: 'rgba(13, 33, 24, 0.88)',
    uiText: '#f4fff8',
    uiMuted: '#a3d9b1',
    uiBorder: '#ffdd00'
  }),

  // ======================== MONDAY (day: 1) ========================
  def(8, 1, 'calm', 'Misty Pine Dawn', 'forest', 'flock', 'fog', 'sun', false, {
    sky: ['#1b3a4b', '#274c5e', '#4d7c8a', '#9dbebb'],
    ground: ['#152c36', '#0e1f26', '#081318'],
    accent: '#a8e6cf',
    accent2: '#dcedc1',
    particle: ['#cbe5e0', '#84a9ac'],
    uiBg: 'rgba(12, 26, 33, 0.88)',
    uiText: '#ebf7f5',
    uiMuted: '#99b8b4',
    uiBorder: '#a8e6cf'
  }),
  def(9, 1, 'focused', 'Monolith Terminal', 'cybergrid', 'astronaut', 'matrix', 'eclipse', false, {
    sky: ['#040d0a', '#091f17', '#0f3325', '#174f39'],
    ground: ['#071a12', '#0d2b1f', '#030b08'],
    accent: '#00ff9d',
    accent2: '#00d4ff',
    particle: ['#00ff9d', '#38b000'],
    uiBg: 'rgba(4, 15, 11, 0.90)',
    uiText: '#e0fff2',
    uiMuted: '#7bc4a4',
    uiBorder: '#00ff9d'
  }),
  def(10, 1, 'energetic', 'Neon Skyline Rush', 'city', 'train', 'lightning', 'moon', false, {
    sky: ['#16092b', '#2b0f4e', '#4c1878', '#8c249e'],
    ground: ['#120824', '#1f0e3b', '#090314'],
    accent: '#ff2a85',
    accent2: '#05d9e8',
    particle: ['#05d9e8', '#ffffff'],
    uiBg: 'rgba(14, 5, 28, 0.88)',
    uiText: '#fff0f7',
    uiMuted: '#c299d6',
    uiBorder: '#ff2a85'
  }),
  def(11, 1, 'cozy', 'Autumn Shrine Tea', 'temple', 'lanterns', 'petals', 'sun', true, {
    sky: ['#2b1810', '#5e2c1c', '#9e472a', '#d97b43'],
    ground: ['#361b12', '#24110b', '#140905'],
    accent: '#ffb36b',
    accent2: '#ff7b54',
    particle: ['#ffd199', '#ff9a76'],
    uiBg: 'rgba(24, 11, 7, 0.88)',
    uiText: '#fff3e6',
    uiMuted: '#d4a68e',
    uiBorder: '#ffb36b'
  }),
  def(12, 1, 'dreamy', 'Abyssal Jellyfish', 'ocean', 'jellyfish', 'bubbles', 'moon', true, {
    sky: ['#070b24', '#101942', '#1d2d6b', '#304899'],
    ground: ['#090f2b', '#05081a', '#02040d'],
    accent: '#72efdd',
    accent2: '#b5179e',
    particle: ['#80ffdb', '#c77dff'],
    uiBg: 'rgba(7, 11, 32, 0.88)',
    uiText: '#edf6ff',
    uiMuted: '#92a8d1',
    uiBorder: '#72efdd'
  }),
  def(13, 1, 'melancholic', 'Subway Rain Viaduct', 'subway', 'train', 'rain', 'none', true, {
    sky: ['#12161f', '#1e2636', '#2d394d', '#43536b'],
    ground: ['#151a24', '#0d1117', '#07090d'],
    accent: '#64dfdf',
    accent2: '#f4a261',
    particle: ['#7f95b0', '#b8cbe0'],
    uiBg: 'rgba(13, 17, 23, 0.90)',
    uiText: '#e6edf5',
    uiMuted: '#8b9bb0',
    uiBorder: '#64dfdf'
  }),
  def(14, 1, 'playful', 'Arcade Castle Hopper', 'arcade', 'slime', 'stars', 'pixelStar', false, {
    sky: ['#1a1033', '#2e1a59', '#4c2a85', '#764ba2'],
    ground: ['#241445', '#170c2e', '#0d061c'],
    accent: '#ffe66d',
    accent2: '#4ecdc4',
    particle: ['#ffe66d', '#ff6b6b'],
    uiBg: 'rgba(20, 10, 42, 0.88)',
    uiText: '#fffbe6',
    uiMuted: '#bfaee0',
    uiBorder: '#ffe66d'
  }),

  // ======================== TUESDAY (day: 2) ========================
  def(15, 2, 'calm', 'Koi Pond Sanctuary', 'sakura', 'koi', 'petals', 'sun', true, {
    sky: ['#263248', '#415575', '#758aa8', '#c2d3e8'],
    ground: ['#233329', '#17241c', '#0d1711'],
    accent: '#ffb5c2',
    accent2: '#ff8a5b',
    particle: ['#ffd6e0', '#ffffff'],
    uiBg: 'rgba(18, 26, 38, 0.88)',
    uiText: '#fff5f7',
    uiMuted: '#b0c2d6',
    uiBorder: '#ffb5c2'
  }),
  def(16, 2, 'focused', 'Arctic Polar Watch', 'arctic', 'aurora', 'snow', 'crescent', true, {
    sky: ['#061422', '#0b253c', '#133d5e', '#1f5b82'],
    ground: ['#90b8d1', '#5c8aa8', '#081726'],
    accent: '#52ffb8',
    accent2: '#4cc9f0',
    particle: ['#e0fbfc', '#ffffff'],
    uiBg: 'rgba(6, 20, 34, 0.88)',
    uiText: '#eefaff',
    uiMuted: '#8cb8d1',
    uiBorder: '#52ffb8'
  }),
  def(17, 2, 'energetic', 'Synthwave Horizon', 'cybergrid', 'comet', 'shootingStars', 'sun', false, {
    sky: ['#10002b', '#240046', '#5a189a', '#ff007f'],
    ground: ['#1b0033', '#2d0054', '#0d001a'],
    accent: '#00f5d4',
    accent2: '#ff007f',
    particle: ['#fee440', '#00f5d4'],
    uiBg: 'rgba(16, 0, 43, 0.88)',
    uiText: '#ffffff',
    uiMuted: '#cfa3ff',
    uiBorder: '#00f5d4'
  }),
  def(18, 2, 'cozy', 'Pinewood Campfire', 'forest', 'campfire', 'embers', 'crescent', false, {
    sky: ['#101820', '#1c2a36', '#2c404f', '#425b6e'],
    ground: ['#19211b', '#101712', '#080c09'],
    accent: '#ff8c42',
    accent2: '#ffd166',
    particle: ['#ff9f1c', '#ff5400'],
    uiBg: 'rgba(14, 20, 18, 0.88)',
    uiText: '#fff6eb',
    uiMuted: '#a6b8ad',
    uiBorder: '#ff8c42'
  }),
  def(19, 2, 'dreamy', 'Nebula Drifter', 'space', 'astronaut', 'stars', 'planet', false, {
    sky: ['#050517', '#130f38', '#2a1c5c', '#542c85'],
    ground: ['#1b1140', '#110a29', '#070414'],
    accent: '#c77dff',
    accent2: '#72efdd',
    particle: ['#ffffff', '#e0aaff'],
    uiBg: 'rgba(11, 8, 28, 0.88)',
    uiText: '#f7ebff',
    uiMuted: '#b59fd6',
    uiBorder: '#c77dff'
  }),
  def(20, 2, 'melancholic', 'Foggy Harbor Sail', 'ocean', 'sailboat', 'fog', 'moon', true, {
    sky: ['#171e29', '#253142', '#384a61', '#536b87'],
    ground: ['#151e29', '#0e141c', '#070a0f'],
    accent: '#8ecae6',
    accent2: '#adb5bd',
    particle: ['#a9bcd0', '#d8e2ec'],
    uiBg: 'rgba(14, 20, 28, 0.88)',
    uiText: '#e9f1f7',
    uiMuted: '#92a5b8',
    uiBorder: '#8ecae6'
  }),
  def(21, 2, 'playful', 'Retro Invader Sky', 'city', 'invaders', 'confetti', 'pixelStar', false, {
    sky: ['#0d0628', '#1d1145', '#341e73', '#5232a8'],
    ground: ['#180e38', '#0e0724', '#060312'],
    accent: '#39ff14',
    accent2: '#ff2079',
    particle: ['#39ff14', '#ff2079', '#ffe600'],
    uiBg: 'rgba(13, 6, 40, 0.88)',
    uiText: '#f0fff0',
    uiMuted: '#b3a3e0',
    uiBorder: '#39ff14'
  }),

  // ======================== WEDNESDAY (day: 3) ========================
  def(22, 3, 'calm', 'Sailing Dawn Breeze', 'ocean', 'sailboat', 'stars', 'sun', true, {
    sky: ['#1a355b', '#2b547e', '#4c7ca8', '#89b4d9'],
    ground: ['#152a47', '#0e1d33', '#070f1c'],
    accent: '#ffd166',
    accent2: '#8ecae6',
    particle: ['#fff3b0', '#caf0f8'],
    uiBg: 'rgba(14, 29, 51, 0.88)',
    uiText: '#f0f8ff',
    uiMuted: '#9fc2e0',
    uiBorder: '#ffd166'
  }),
  def(23, 3, 'focused', 'Midweek Pagoda', 'temple', 'flock', 'fog', 'sun', true, {
    sky: ['#1b262c', '#2c3e47', '#425b66', '#698794'],
    ground: ['#1e2b30', '#131c20', '#0a0f12'],
    accent: '#bbe1fa',
    accent2: '#3282b8',
    particle: ['#d6ebf7', '#9bb7c7'],
    uiBg: 'rgba(19, 28, 32, 0.88)',
    uiText: '#edf6fa',
    uiMuted: '#93aebd',
    uiBorder: '#bbe1fa'
  }),
  def(24, 3, 'energetic', 'Stormfront Peaks', 'mountains', 'lightning', 'rain', 'none', false, {
    sky: ['#120f24', '#221c42', '#382f6b', '#564799'],
    ground: ['#1b1633', '#100d21', '#070512'],
    accent: '#ffd60a',
    accent2: '#4cc9f0',
    particle: ['#90e0ef', '#ffffff'],
    uiBg: 'rgba(16, 13, 33, 0.88)',
    uiText: '#f5f3ff',
    uiMuted: '#a69ec9',
    uiBorder: '#ffd60a'
  }),
  def(25, 3, 'cozy', 'Rooftop Kitty Moon', 'village', 'cat', 'fireflies', 'moon', false, {
    sky: ['#18152b', '#2b2447', '#45386b', '#6b5394'],
    ground: ['#241e3b', '#171226', '#0d0a17'],
    accent: '#f9c74f',
    accent2: '#f8961e',
    particle: ['#ffea00', '#f9c74f'],
    uiBg: 'rgba(20, 16, 36, 0.88)',
    uiText: '#fff9eb',
    uiMuted: '#bba8d9',
    uiBorder: '#f9c74f'
  }),
  def(26, 3, 'dreamy', 'Starlit Dunes', 'desert', 'ufo', 'shootingStars', 'doubleMoon', false, {
    sky: ['#0f0c29', '#24243e', '#3c366b', '#67599e'],
    ground: ['#362652', '#25193b', '#140c24'],
    accent: '#a0c4ff',
    accent2: '#bdb2ff',
    particle: ['#ffffff', '#caffbf'],
    uiBg: 'rgba(18, 14, 38, 0.88)',
    uiText: '#f4f1ff',
    uiMuted: '#b0a8d9',
    uiBorder: '#a0c4ff'
  }),
  def(27, 3, 'melancholic', 'Cherry Blossom Drizzle', 'sakura', 'cat', 'rain', 'none', true, {
    sky: ['#1b1b2f', '#2c2c4a', '#46416b', '#6b5b8a'],
    ground: ['#232038', '#161426', '#0c0b17'],
    accent: '#ffafcc',
    accent2: '#a2d2ff',
    particle: ['#bde0fe', '#ffc8dd'],
    uiBg: 'rgba(20, 18, 36, 0.88)',
    uiText: '#fdf2f8',
    uiMuted: '#b5a8c9',
    uiBorder: '#ffafcc'
  }),
  def(28, 3, 'playful', 'Floating Isles Express', 'island', 'train', 'bubbles', 'sun', false, {
    sky: ['#1982c4', '#4ea8de', '#80ffdb', '#caffbf'],
    ground: ['#2b9348', '#1b4332', '#081c15'],
    accent: '#ffca3a',
    accent2: '#ff595e',
    particle: ['#ffffff', '#ffca3a'],
    uiBg: 'rgba(13, 38, 48, 0.86)',
    uiText: '#f2fcff',
    uiMuted: '#a6d8eb',
    uiBorder: '#ffca3a'
  }),

  // ======================== THURSDAY (day: 4) ========================
  def(29, 4, 'calm', 'Meadow Dragonflies', 'meadow', 'dragonfly', 'fireflies', 'sun', false, {
    sky: ['#264653', '#2a9d8f', '#6bbf8a', '#b5e48c'],
    ground: ['#214d3a', '#163628', '#0c2118'],
    accent: '#e9c46a',
    accent2: '#9ef01a',
    particle: ['#d9ed92', '#ffe66d'],
    uiBg: 'rgba(15, 36, 28, 0.88)',
    uiText: '#f5fff4',
    uiMuted: '#a3cfbb',
    uiBorder: '#e9c46a'
  }),
  def(30, 4, 'focused', 'Cyber Subway Matrix', 'subway', 'invaders', 'matrix', 'none', false, {
    sky: ['#050c12', '#0b1c29', '#122f42', '#1d4966'],
    ground: ['#0a1924', '#061017', '#02070a'],
    accent: '#00f5d4',
    accent2: '#38bdf8',
    particle: ['#00f5d4', '#0ea5e9'],
    uiBg: 'rgba(6, 16, 23, 0.90)',
    uiText: '#e6fbff',
    uiMuted: '#7eb2c9',
    uiBorder: '#00f5d4'
  }),
  def(31, 4, 'energetic', 'Cosmic Comet Surge', 'space', 'comet', 'embers', 'planet', false, {
    sky: ['#1a0424', '#3b084d', '#6e0d6e', '#b5179e'],
    ground: ['#240633', '#14031f', '#09010f'],
    accent: '#ffbe0b',
    accent2: '#ff006e',
    particle: ['#ffbe0b', '#fb5607'],
    uiBg: 'rgba(20, 3, 31, 0.88)',
    uiText: '#fff5fb',
    uiMuted: '#d49ec9',
    uiBorder: '#ffbe0b'
  }),
  def(32, 4, 'cozy', 'Lantern Harbor Night', 'lighthouse', 'lanterns', 'stars', 'crescent', true, {
    sky: ['#14182e', '#22294d', '#343e73', '#4b5899'],
    ground: ['#191f3b', '#101429', '#080a17'],
    accent: '#ffb703',
    accent2: '#fb8500',
    particle: ['#ffd166', '#ffffff'],
    uiBg: 'rgba(16, 20, 41, 0.88)',
    uiText: '#fff8eb',
    uiMuted: '#a6b1d9',
    uiBorder: '#ffb703'
  }),
  def(33, 4, 'dreamy', 'Aurora Alpine Lake', 'mountains', 'aurora', 'stars', 'moon', true, {
    sky: ['#07131f', '#0d2538', '#153b54', '#225978'],
    ground: ['#0d1e2b', '#07121a', '#03080d'],
    accent: '#80ffdb',
    accent2: '#5390d9',
    particle: ['#b8f2e6', '#ffffff'],
    uiBg: 'rgba(7, 18, 26, 0.88)',
    uiText: '#edfffc',
    uiMuted: '#8eb8c7',
    uiBorder: '#80ffdb'
  }),
  def(34, 4, 'melancholic', 'Snowy Village Quiet', 'village', 'sailboat', 'snow', 'none', true, {
    sky: ['#1c2530', '#2b394a', '#3e5166', '#5a708a'],
    ground: ['#dce3eb', '#9aaab8', '#121821'],
    accent: '#a2d2ff',
    accent2: '#ffd166',
    particle: ['#ffffff', '#dbe9f5'],
    uiBg: 'rgba(18, 24, 33, 0.88)',
    uiText: '#f0f6fc',
    uiMuted: '#9db0c4',
    uiBorder: '#a2d2ff'
  }),
  def(35, 4, 'playful', 'Desert UFO Disco', 'desert', 'ufo', 'confetti', 'doubleMoon', false, {
    sky: ['#2b0938', '#521169', '#872399', '#d1495b'],
    ground: ['#5e2750', '#3d1635', '#21091d'],
    accent: '#00f5d4',
    accent2: '#fee440',
    particle: ['#fee440', '#00f5d4', '#f15bb5'],
    uiBg: 'rgba(33, 9, 29, 0.88)',
    uiText: '#fff5fc',
    uiMuted: '#cfa3c7',
    uiBorder: '#00f5d4'
  }),

  // ======================== FRIDAY (day: 5) ========================
  def(36, 5, 'calm', 'Sunset Pagoda Koi', 'temple', 'koi', 'petals', 'sun', true, {
    sky: ['#2c1638', '#5e2750', '#a83c59', '#f2846b'],
    ground: ['#291326', '#1a0b19', '#0d040c'],
    accent: '#ffb5a7',
    accent2: '#fcd5ce',
    particle: ['#fec5bb', '#ffe5d9'],
    uiBg: 'rgba(26, 11, 25, 0.88)',
    uiText: '#fff3f0',
    uiMuted: '#cfa3ad',
    uiBorder: '#ffb5a7'
  }),
  def(37, 5, 'focused', 'Night Tower Express', 'city', 'train', 'stars', 'crescent', false, {
    sky: ['#0a1128', '#14213d', '#1f365c', '#2d5285'],
    ground: ['#0f1a30', '#080e1c', '#03060d'],
    accent: '#fca311',
    accent2: '#4cc9f0',
    particle: ['#e5e5e5', '#fca311'],
    uiBg: 'rgba(10, 17, 40, 0.88)',
    uiText: '#f5f7ff',
    uiMuted: '#94a6cc',
    uiBorder: '#fca311'
  }),
  def(38, 5, 'energetic', 'Electric Arcade Beat', 'arcade', 'invaders', 'lightning', 'pixelStar', false, {
    sky: ['#0c0424', '#1c084a', '#350d80', '#5e17eb'],
    ground: ['#1b0842', '#100429', '#070114'],
    accent: '#ff007f',
    accent2: '#00f5d4',
    particle: ['#00f5d4', '#fee440'],
    uiBg: 'rgba(16, 4, 41, 0.88)',
    uiText: '#ffffff',
    uiMuted: '#bea6eb',
    uiBorder: '#ff007f'
  }),
  def(39, 5, 'cozy', 'Warm Windmill Dusk', 'meadow', 'campfire', 'fireflies', 'sun', false, {
    sky: ['#2b192e', '#612d3b', '#a84c45', '#e88d5a'],
    ground: ['#2d291e', '#1c1912', '#0f0d09'],
    accent: '#ffb703',
    accent2: '#fb8500',
    particle: ['#ffea00', '#ffb703'],
    uiBg: 'rgba(28, 25, 18, 0.88)',
    uiText: '#fff8eb',
    uiMuted: '#c9b8a1',
    uiBorder: '#ffb703'
  }),
  def(40, 5, 'dreamy', 'Skyward Paper Lanterns', 'island', 'jellyfish', 'stars', 'moon', false, {
    sky: ['#0b132b', '#1b284f', '#324880', '#5b76b8'],
    ground: ['#1a2445', '#10172e', '#070b1a'],
    accent: '#ffd6e0',
    accent2: '#9bf6ff',
    particle: ['#ffffff', '#caffbf'],
    uiBg: 'rgba(16, 23, 46, 0.88)',
    uiText: '#f5f9ff',
    uiMuted: '#a1b2db',
    uiBorder: '#ffd6e0'
  }),
  def(41, 5, 'melancholic', 'Glacier Mist Drift', 'arctic', 'flock', 'fog', 'none', true, {
    sky: ['#162129', '#243542', '#374f61', '#53738a'],
    ground: ['#a8c6db', '#6e93ad', '#101a21'],
    accent: '#98f5e1',
    accent2: '#89c2d9',
    particle: ['#cce3de', '#eaf4f4'],
    uiBg: 'rgba(16, 26, 33, 0.88)',
    uiText: '#edf7fa',
    uiMuted: '#99b6c7',
    uiBorder: '#98f5e1'
  }),
  def(42, 5, 'playful', 'Sakura Slime Picnic', 'sakura', 'slime', 'confetti', 'sun', false, {
    sky: ['#3d2352', '#703d78', '#b56396', '#f29eb8'],
    ground: ['#36593f', '#233d2a', '#132418'],
    accent: '#ff70a6',
    accent2: '#ffd670',
    particle: ['#ff70a6', '#ffd670', '#70d6ff'],
    uiBg: 'rgba(35, 22, 46, 0.88)',
    uiText: '#fff5fa',
    uiMuted: '#d4adc4',
    uiBorder: '#ff70a6'
  }),

  // ======================== SATURDAY (day: 6) ========================
  def(43, 6, 'calm', 'Twilight Cliff Beam', 'lighthouse', 'sailboat', 'stars', 'crescent', true, {
    sky: ['#0c1821', '#1b2a41', '#324a5f', '#5c7c99'],
    ground: ['#14202e', '#0c141d', '#05090e'],
    accent: '#ffd166',
    accent2: '#7bdff2',
    particle: ['#ffffff', '#caf0f8'],
    uiBg: 'rgba(12, 20, 29, 0.88)',
    uiText: '#f0f7ff',
    uiMuted: '#98b2cc',
    uiBorder: '#ffd166'
  }),
  def(44, 6, 'focused', 'Desert Mesa Signal', 'desert', 'windmill', 'stars', 'eclipse', false, {
    sky: ['#191426', '#332545', '#593b63', '#8c537a'],
    ground: ['#3d2331', '#26141e', '#14090f'],
    accent: '#f4a261',
    accent2: '#e9c46a',
    particle: ['#ffffff', '#f4a261'],
    uiBg: 'rgba(26, 15, 22, 0.88)',
    uiText: '#fff4eb',
    uiMuted: '#c7a1b1',
    uiBorder: '#f4a261'
  }),
  def(45, 6, 'energetic', 'Neon Grid Overdrive', 'cybergrid', 'ufo', 'lightning', 'eclipse', false, {
    sky: ['#080314', '#1a0638', '#380b6e', '#7209b7'],
    ground: ['#140429', '#24074a', '#090114'],
    accent: '#f72585',
    accent2: '#4cc9f0',
    particle: ['#4cc9f0', '#f72585'],
    uiBg: 'rgba(13, 3, 28, 0.88)',
    uiText: '#ffffff',
    uiMuted: '#c59ce0',
    uiBorder: '#f72585'
  }),
  def(46, 6, 'cozy', 'Forest Cabin Snowfall', 'forest', 'lanterns', 'snow', 'moon', false, {
    sky: ['#111c24', '#1d303d', '#2c4859', '#41687d'],
    ground: ['#cbd8e3', '#7f9aad', '#101b21'],
    accent: '#ffb703',
    accent2: '#fb8500',
    particle: ['#ffffff', '#e2eff7'],
    uiBg: 'rgba(16, 27, 33, 0.88)',
    uiText: '#fff8ed',
    uiMuted: '#9fb8c7',
    uiBorder: '#ffb703'
  }),
  def(47, 6, 'dreamy', 'Starlight Jelly Reef', 'space', 'jellyfish', 'shootingStars', 'doubleMoon', false, {
    sky: ['#04081f', '#0d1847', '#1e2f78', '#3d4ea8'],
    ground: ['#0d153b', '#070b21', '#030510'],
    accent: '#80ffdb',
    accent2: '#e0aaff',
    particle: ['#80ffdb', '#ffffff'],
    uiBg: 'rgba(7, 11, 33, 0.88)',
    uiText: '#f0f7ff',
    uiMuted: '#99abd9',
    uiBorder: '#80ffdb'
  }),
  def(48, 6, 'melancholic', 'Midnight Alley Cat', 'city', 'cat', 'rain', 'moon', true, {
    sky: ['#0b0e17', '#141a2b', '#202a42', '#314061'],
    ground: ['#101521', '#090c14', '#04060a'],
    accent: '#f77f00',
    accent2: '#4ea8de',
    particle: ['#7aa2c4', '#b8d4eb'],
    uiBg: 'rgba(9, 12, 20, 0.90)',
    uiText: '#e8eef5',
    uiMuted: '#8899b0',
    uiBorder: '#f77f00'
  }),
  def(49, 6, 'playful', 'Sunny Critter Island', 'meadow', 'dragonfly', 'bubbles', 'pixelStar', false, {
    sky: ['#14746f', '#248277', '#56ab91', '#99e2b4'],
    ground: ['#1b4332', '#2d6a4f', '#081c15'],
    accent: '#ffd166',
    accent2: '#ff6b6b',
    particle: ['#ffffff', '#ffd166'],
    uiBg: 'rgba(10, 33, 25, 0.88)',
    uiText: '#f2fff9',
    uiMuted: '#9ed6bd',
    uiBorder: '#ffd166'
  }),

  // ======================== #50 BONUS SPECIAL ========================
  { ...def(50, null, 'special', 'Pixel Zenith Sanctuary', 'arcade', 'aurora', 'shootingStars', 'planet', true, {
    sky: ['#07031a', '#1b0b42', '#3b1578', '#8325ab'],
    ground: ['#160936', '#0d0421', '#050110'],
    accent: '#00f5d4',
    accent2: '#ffbe0b',
    particle: ['#ffbe0b', '#00f5d4', '#ff007f'],
    uiBg: 'rgba(13, 4, 33, 0.88)',
    uiText: '#ffffff',
    uiMuted: '#c7b3eb',
    uiBorder: '#00f5d4'
  }), calmWater: true },
  ...EXTRA_ENVIRONMENTS
];

export function resolveTheme({ mood, dayOverride, specialId, worldId }) {
  if (worldId !== null && worldId !== undefined) {
    const world = WORLD_ANIMATIONS.find((w) => w.id === Number(worldId));
    if (world) {
      return world;
    }
  }
  if (specialId !== null && specialId !== undefined) {
    const exact = ANIMATIONS.find((a) => a.id === Number(specialId));
    if (exact) {
      return exact;
    }
  }
  const activeDay =
    dayOverride === 'auto' || dayOverride === undefined || dayOverride === null
      ? new Date().getDay()
      : Number(dayOverride);

  const match = ANIMATIONS.find((a) => a.day === activeDay && a.mood === mood);
  return match || ANIMATIONS[0];
}

export function getEffectiveDay(dayOverride) {
  if (dayOverride === 'auto' || dayOverride === undefined || dayOverride === null) {
    return new Date().getDay();
  }
  return Number(dayOverride);
}
