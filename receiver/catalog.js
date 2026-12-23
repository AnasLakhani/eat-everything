// Shared by the game and the receiver. Only these fixed labels may leave the game.
export const islands = ['Snack City', 'Jungle', 'Antarctica', 'Candy Cove', 'Pepper Peak', 'Moon Base', 'Christmas Village', 'Wild West']
export const stages = ['Corner Café', 'Side Street', 'Pizza Plaza', 'Rush Hour', 'Double Dash', 'Burger Break',
  'Coral Pier', 'Sandcastles', 'Shell Trail', 'Crab Crossing', 'Boardwalk', 'Coconut Cove',
  'Toy Town', 'Marble Run', 'Spring Street', 'Train Table', 'Brick Maze', 'Rocket Room',
  'Cloud Kitchen', 'Syrup Street', 'Butter Bounce', 'Balloon Café', 'Rainbow Run', 'Sky Bakery',
  'Dino Valley', 'Fossil Falls', 'Lava Loop', 'Boulder Bowl', 'Stampede', 'Volcano Feast',
]
const heroes = ['Munch', 'Sprout', 'Flurry', 'Nova', 'Taffy', 'Orbit', 'Pip', 'Bubbles', 'Ziggy']
const tiles = [...islands, ...heroes]
export const labels = {
  feedback: ['Fun', 'Too easy', 'Too hard', 'Controls', 'Sound', 'Bug'],
  button: ['levelJump', 'levels', 'stage', 'news', 'news_close', 'feedback', 'feedback_close', 'sendFeedback', 'play', 'maps', 'heroes', 'rank', 'achievements', 'sound', 'info', 'pause', 'dash',
    'newBadges', 'characters', 'privacy', 'home', 'retry', 'next', 'replay', 'close',
    'map_close', 'character_close', 'achievements_close', 'help_done', 'preview_close',
    'preview_back', 'newBadges_close', 'newBadges_back', 'privacy_back', 'pause_home',
    'result_home', 'timeout_home', 'timeout_newBadges', 'result_newBadges',
    'sound_on', 'sound_off',
    'resume', 'back', 'privacy_on', 'startup_retry', ...tiles],
  screen: [ 'news', 'feedback', 'home', 'play', 'map', 'character', 'preview', 'result', 'timeout', 'pause',
    'achievements', 'newBadges', 'help', 'privacy'],
  selected: [...tiles, ...stages],
  locked: tiles,
  round: ['opened', 'started', 'won', 'timed_out', 'left', 'cancelled', 'first_clear'],
  hero: heroes,
  unlocked: tiles,
  badge: ['First bites', 'Combo chef', 'Dash diner', 'Burger bandit', 'Jungle king',
    'Ice breaker', 'Cake thief', 'Hot stuff', 'Space ace', 'Fast food', 'No rush',
    'Bottomless', 'Sleigh bells', 'Gold rush', 'City champ', 'Beach star', 'Toy master', 'Sky chef', 'Dino king'],
  control: ['start_keyboard', 'start_monster', 'steer_touch', 'steer_mouse', 'steer_keyboard',
    'steer_stop', 'dash_keyboard', 'dash_blocked', 'pause_keyboard', 'resume_keyboard',
    'dismiss', 'sound_on', 'sound_off', 'pause_auto', 'resumed'],
  gameplay: ['dash', 'bell', 'horseshoe', 'magnet', 'spring', 'large', 'ice', 'lava', 'chase', 'bite',
    'dash_bite', 'chomp', 'size_2', 'size_3', 'size_4', 'size_5', 'size_6',
    'combo_2', 'combo_3', 'combo_4', 'combo_5', 'rank_up'],
  item: ('aqua banana beacon berry blueDrop bongo burger burgerShop cab cabin cactus cactusBloom ' +
    'cakeShop can candyCastle cane canopy cap cocoa cone cookie corn corvette crystal cupcake donut ' +
    'donutShop drop festiveTree fries friesShop gift gingerHouse gingerbread glacier goldBell greenGift ' +
    'hut hydrant igloo kapok lab lolly macaron mango melon mini moonCheese moonPie palm peak pepper ' +
    'peppermint pine pineapple pizza pizzaShop planet pop rocket satellite sauce scoop shroom sky sled ' +
    'snowman soda sodaShop starCandy taco tacoStand temple tomato volcano wrapped ' +
    'strawberry castle shell coconut block marble springPad wheel brickWall toyRocket pancake waffle butter balloon croissant egg fossil boulder dinoDonut ' +
    'pie beans watermelon horseshoe barrel wagon sheriff bank waterTower mesa').split(' '),
  xp: ['earned', 'bonus'],
  system: ['ready', 'background', 'foreground', 'startup_failed', 'runtime_error', 'save_failed'],
}

export function allowed(group, action, level, count) {
  return typeof group === 'string' && Object.hasOwn(labels, group) && labels[group].includes(action)
    && (group !== 'feedback' || count === 1)
    && (islands.includes(level) || stages.includes(level)) && Number.isInteger(count) && count > 0 && count <= (group === 'xp' ? 100000 : 2000)
}
