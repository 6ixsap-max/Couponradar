// Content and numbers in one place. Change a can here and the whole site follows.
const CANS = [
  { id: 'first', name: 'First Drop', color: '#ff4b1f', ink: '#fff1dc', acc: '#ff5a2e', on: '#1d0a04',
    taste: 'Blood orange, then chilli', text: 'The original. Bright for a second, then the heat arrives from behind.',
    bars: { Sour: 62, Sweet: 55, Heat: 78 }, sugar: 11, kcal: 110, on_ice: ['orange', 'orange', 'chilli', 'orange', 'chilli'] },
  { id: 'cloud', name: 'Cloudbase', color: '#ffd2a1', ink: '#a5371a', acc: '#ffd2a1', on: '#2b1206',
    taste: 'White peach and yuzu', text: 'Soft, hazy and lightly fizzed. The one for people who say they don’t like energy drinks.',
    bars: { Sour: 48, Sweet: 70, Heat: 6 }, sugar: 9, kcal: 90, on_ice: ['peach', 'yuzu', 'yuzu', 'peach', 'yuzu'] },
  { id: 'night', name: 'Night Jump', color: '#7d1848', ink: '#ffc9b0', acc: '#e0578c', on: '#23030f',
    taste: 'Blackcurrant and cold mint', text: 'Dark fruit going in, cold air coming out. Best straight from ice.',
    bars: { Sour: 74, Sweet: 46, Heat: 14 }, sugar: 10, kcal: 100, on_ice: ['currant', 'mint', 'currant', 'mint', 'currant'] },
  { id: 'thin', name: 'Thin Air', color: '#e3e549', ink: '#0d3f47', acc: '#e3e549', on: '#1a1c04',
    taste: 'Lime, cucumber, no sugar', text: 'Everything unnecessary was thrown out of the plane, starting with the sugar.',
    bars: { Sour: 86, Sweet: 22, Heat: 10 }, sugar: 0, kcal: 5, on_ice: ['lime', 'cucumber', 'cucumber', 'lime', 'lime'] },
  { id: 'up', name: 'Pink Updraft', color: '#ff9a94', ink: '#7a1430', acc: '#ff9a94', on: '#33060f',
    taste: 'Pink grapefruit and sea salt', text: 'Bitter, salty and hard to put down. It goes up before it comes down.',
    bars: { Sour: 70, Sweet: 40, Heat: 4 }, sugar: 8, kcal: 80, on_ice: ['grapefruit', 'grapefruit', 'cube', 'grapefruit', 'cube'] },
  { id: 'storm', name: 'Dry Storm', color: '#fbeed6', ink: '#0d4a52', acc: '#ffdf9a', on: '#2a1c04',
    taste: 'Lemon and raw ginger', text: 'No fruit to hide behind. Sharp lemon, then ginger straight up the nose.',
    bars: { Sour: 80, Sweet: 34, Heat: 60 }, sugar: 7, kcal: 70, on_ice: ['lemon', 'ginger', 'lemon', 'ginger', 'lemon'] }
];

// v = roughly the top falling speed in km/h
const FALLERS = [
  { id: 'falcon', name: 'Peregrine falcon', v: 320, svg: '<path fill="#fff6e8" d="M32 60c-5-6-7-14-6-22L12 14l16 10 2-14h4l2 14 16-10-14 24c1 8-1 16-6 22z"/><path fill="#10262b" d="M27 48h10l-5 14zM30 10h4l3-8h-10z"/><path fill="#ffb27a" d="M29 58h6l-3 6z"/>' },
  { id: 'head', name: 'Head-down skydiver', v: 290, svg: '<path fill="none" stroke="#fff6e8" stroke-width="6" stroke-linecap="round" d="M30 28 24 4M34 28 40 4M26 42 16 28M38 42 48 28"/><rect x="25" y="24" width="14" height="24" rx="6" fill="#ff6a3d"/><circle cx="32" cy="54" r="7" fill="#10262b"/><path fill="#ffd2a1" d="M27 56h10l-3 4h-4z"/>' },
  { id: 'belly', name: 'Belly-down skydiver', v: 195, svg: '<path fill="none" stroke="#fff6e8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M24 36 10 34 8 20M40 36l14-2 2-14M26 34 20 16M38 34l6-18"/><ellipse cx="32" cy="38" rx="14" ry="8" fill="#e3e549"/><circle cx="32" cy="46" r="7" fill="#10262b"/><path fill="#ffd2a1" d="M27 48h10l-3 4h-4z"/>' },
  { id: 'can', name: 'A full can', v: 90, svg: '<g transform="rotate(-24 32 32)"><rect x="21" y="8" width="22" height="48" rx="5" fill="var(--c,#ff4b1f)"/><path fill="#d8e2e0" d="M23 5h18v5H23zM23 54h18v5H23z"/><path fill="#fff6e8" d="M31 16h2v10h-2zM27 26h10l1 4c0 5-4 8-6 15-2-7-6-10-6-15z"/><path fill="#0002" d="M37 10h6v44h-6z"/></g>' },
  { id: 'wing', name: 'Wingsuit', v: 70, svg: '<path fill="#ff6a3d" d="M32 18 2 32l22 10-6 18h28l-6-18 22-10z"/><path fill="#c2411a" d="M32 18 2 32l22 10zM32 40l-14 20h14z"/><rect x="27" y="18" width="10" height="28" rx="5" fill="#fff6e8"/><circle cx="32" cy="15" r="7" fill="#10262b"/>' },
  { id: 'chute', name: 'Open parachute', v: 18, svg: '<path fill="none" stroke="#fff6e8" stroke-width="1.5" d="M5 24 32 54M20 24l12 30M44 24 32 54M59 24 32 54"/><path fill="#ffd2a1" d="M4 25C4 8 18 2 32 2s28 6 28 23c-4-4-10-4-14 0-4-4-10-4-14 0-4-4-10-4-14 0-4-4-10-4-14 0z"/><path fill="#ff6a3d" d="M18 25C18 10 26 2 32 2s14 8 14 23c-4-4-10-4-14 0-4-4-10-4-14 0z"/><circle cx="32" cy="53" r="3" fill="#10262b"/><path stroke="#fff6e8" stroke-width="4" stroke-linecap="round" d="M32 56v5"/>' }
];

// Sky by altitude: top, middle, bottom
const SKY = [
  [30000, '#021419', '#04303a', '#0b525b'],
  [22000, '#042d36', '#07505a', '#0d6a71'],
  [13000, '#074853', '#0b636c', '#128087'],
  [8500,  '#0b5c66', '#147a82', '#4aa8a4'],
  [6000,  '#d8ece4', '#f6eee0', '#ffe2c6'],
  [4000,  '#8fd0cb', '#d3ebe0', '#ffe3c4'],
  [1500,  '#7cc6c4', '#d9ebdc', '#ffd6aa'],
  [0,     '#6cbcbc', '#ffe0b8', '#ffb27f']
];
