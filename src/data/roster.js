// Authentic Blood Brothers Warlords & Familiar Roster (Wiki Sprite Assets)

export const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'warlord'];

export const RARITY_META = {
  common:    { label: 'Common',    short: 'C',  maxLv: 30, color: '#9ca3af', bg: '#262930', skillXp: 9,    sellGold: 180,  captureBase: 0.65 },
  uncommon:  { label: 'Uncommon',  short: 'UC', maxLv: 40, color: '#4ade80', bg: '#162d20', skillXp: 45,   sellGold: 420,  captureBase: 0.48 },
  rare:      { label: 'Rare',      short: 'R',  maxLv: 70, color: '#60a5fa', bg: '#16283e', skillXp: 90,   sellGold: 950,  captureBase: 0.34 },
  epic:      { label: 'Epic',      short: 'EP', maxLv: 99, color: '#a855f7', bg: '#2a163b', skillXp: 1000, sellGold: 2400, captureBase: 0.22 },
  legendary: { label: 'Legendary', short: 'L',  maxLv: 99, color: '#e5b94c', bg: '#352a12', skillXp: 1800, sellGold: 5500, captureBase: 0.14 },
  mythic:    { label: 'Mythic',    short: 'M',  maxLv: 99, color: '#e04248', bg: '#381417', skillXp: 3000, sellGold: 9900, captureBase: 0.08 },
  warlord:   { label: 'Warlord',   short: 'WL', maxLv: 99, color: '#f3d27a', bg: '#3a2315', skillXp: 0,    sellGold: 0,    captureBase: 0 },
};

export const WARLORDS = [
  {
    "id": "the_white_knight",
    "name": "The White Knight",
    "shortName": "White Knight",
    "race": "Knight",
    "archetype": "Balanced Vanguard",
    "desc": "Versatile iron paladin with high DEF and sturdy ATK. Excels at guarding allies and countering.",
    "img": "./art/familiars/the_white_knight.webp",
    "rarity": "warlord",
    "maxLevel": 99,
    "maxStars": 1,
    "baseStats": {
      "hp": 5844,
      "atk": 6019,
      "def": 6430,
      "wis": 5397,
      "agi": 5655
    },
    "maxStats": {
      "hp": 13916,
      "atk": 14332,
      "def": 15311,
      "wis": 12851,
      "agi": 13466
    },
    "defaultSkills": [
      "bulwark",
      "bone_crush",
      "cloak_and_dagger"
    ],
    "isWarlord": true
  },
  {
    "id": "the_red_samurai",
    "name": "The Red Samurai",
    "shortName": "Red Samurai",
    "race": "Samurai",
    "archetype": "Swift Executioner",
    "desc": "Relentless crimson swordsman combining lethal ATK with blazing AGI.",
    "img": "./art/familiars/the_red_samurai.webp",
    "rarity": "warlord",
    "maxLevel": 99,
    "maxStars": 1,
    "baseStats": {
      "hp": 5641,
      "atk": 6208,
      "def": 5863,
      "wis": 5404,
      "agi": 6019
    },
    "maxStats": {
      "hp": 13432,
      "atk": 14783,
      "def": 13961,
      "wis": 12869,
      "agi": 14333
    },
    "defaultSkills": [
      "strength_of_blades",
      "crimson_cleave",
      "payback"
    ],
    "isWarlord": true
  },
  {
    "id": "the_golden_lance",
    "name": "The Golden Lance",
    "shortName": "Golden Lance",
    "race": "Lizardman",
    "archetype": "Lightning Lancer",
    "desc": "Highest HP and AGI among Warlords \u2014 strikes first and pierces enemy formations.",
    "img": "./art/familiars/the_golden_lance.webp",
    "rarity": "warlord",
    "maxLevel": 99,
    "maxStars": 1,
    "baseStats": {
      "hp": 6074,
      "atk": 5877,
      "def": 5019,
      "wis": 5135,
      "agi": 7059
    },
    "maxStats": {
      "hp": 14462,
      "atk": 13994,
      "def": 11951,
      "wis": 12227,
      "agi": 16809
    },
    "defaultSkills": [
      "grace_of_winds",
      "tears_of_the_hideous",
      "grin_and_bear_it"
    ],
    "isWarlord": true
  },
  {
    "id": "the_black_brute",
    "name": "The Black Brute",
    "shortName": "Black Brute",
    "race": "Ape",
    "archetype": "Colossal Juggernaut",
    "desc": "Unmatched physical ATK and sheer bulk. Slow, brutal, and devastating in Front row.",
    "img": "./art/familiars/the_black_brute.webp",
    "rarity": "warlord",
    "maxLevel": 99,
    "maxStars": 1,
    "baseStats": {
      "hp": 5986,
      "atk": 7195,
      "def": 5816,
      "wis": 4953,
      "agi": 4913
    },
    "maxStats": {
      "hp": 14254,
      "atk": 17131,
      "def": 13848,
      "wis": 11794,
      "agi": 11699
    },
    "defaultSkills": [
      "rally_cry",
      "head_bash",
      "payback"
    ],
    "isWarlord": true
  },
  {
    "id": "the_purple_knife",
    "name": "The Purple Knife",
    "shortName": "Purple Knife",
    "race": "Dark Elf",
    "archetype": "Glass-Cannon Assassin",
    "desc": "Lethal dual-stat killer with extreme ATK and WIS, lethal with offensive spells or bursts.",
    "img": "./art/familiars/the_purple_knife.webp",
    "rarity": "warlord",
    "maxLevel": 99,
    "maxStars": 1,
    "baseStats": {
      "hp": 5768,
      "atk": 6838,
      "def": 4499,
      "wis": 6627,
      "agi": 5709
    },
    "maxStats": {
      "hp": 13735,
      "atk": 16281,
      "def": 10712,
      "wis": 15779,
      "agi": 13595
    },
    "defaultSkills": [
      "boon_mind_blade",
      "torrent_of_flame",
      "curse_foil"
    ],
    "isWarlord": true
  },
  {
    "id": "the_grey_mage",
    "name": "The Grey Mage",
    "shortName": "Grey Mage",
    "race": "Goblin",
    "archetype": "Tempest Archmage",
    "desc": "Blistering AGI and massive WIS. Buffs party speed and wipes brigades before they act.",
    "img": "./art/familiars/the_grey_mage.webp",
    "rarity": "warlord",
    "maxLevel": 99,
    "maxStars": 1,
    "baseStats": {
      "hp": 5634,
      "atk": 5811,
      "def": 4499,
      "wis": 6663,
      "agi": 6972
    },
    "maxStats": {
      "hp": 13415,
      "atk": 13838,
      "def": 10712,
      "wis": 15865,
      "agi": 16602
    },
    "defaultSkills": [
      "grace_of_winds",
      "lightning_web",
      "grin_and_bear_it"
    ],
    "isWarlord": true
  },
  {
    "id": "the_blue_beard",
    "name": "The Blue Beard",
    "shortName": "Blue Beard",
    "race": "Dwarf",
    "archetype": "Runic Bastion",
    "desc": "Towering DEF and WIS. Anchors the rear line with potent wards, buffs, and arcane storms.",
    "img": "./art/familiars/the_blue_beard.webp",
    "rarity": "warlord",
    "maxLevel": 99,
    "maxStars": 1,
    "baseStats": {
      "hp": 5452,
      "atk": 4764,
      "def": 6546,
      "wis": 6532,
      "agi": 5681
    },
    "maxStats": {
      "hp": 12982,
      "atk": 11344,
      "def": 15588,
      "wis": 15554,
      "agi": 13527
    },
    "defaultSkills": [
      "boon_mind_shield",
      "lightning_web",
      "shield_and_dagger"
    ],
    "isWarlord": true
  },
  {
    "id": "the_green_healer",
    "name": "The Green Healer",
    "shortName": "Green Healer",
    "race": "High Elf",
    "archetype": "Verdant Oracle",
    "desc": "Master of high WIS and DEF. Sustains brigades through punishing raids and wars of attrition.",
    "img": "./art/familiars/the_green_healer.webp",
    "rarity": "warlord",
    "maxLevel": 99,
    "maxStars": 1,
    "baseStats": {
      "hp": 5783,
      "atk": 4433,
      "def": 6870,
      "wis": 6438,
      "agi": 5710
    },
    "maxStats": {
      "hp": 13770,
      "atk": 10556,
      "def": 16359,
      "wis": 15329,
      "agi": 13596
    },
    "defaultSkills": [
      "magic_ward",
      "healing_light",
      "syphon"
    ],
    "isWarlord": true
  }
];

export const FAMILIARS = [
  {
    "id": "sigiled_skeleton_axeman_ii",
    "name": "Sigiled Skeleton Axeman",
    "shortName": "Sigiled Axeman",
    "rarity": "common",
    "race": "Undead",
    "role": "Bruiser",
    "img": "./art/familiars/sigiled_skeleton_axeman_ii.webp",
    "maxLevel": 30,
    "maxStars": 4,
    "growth": "fast",
    "realm": 0,
    "baseStats": {
      "hp": 2004,
      "atk": 1242,
      "def": 1777,
      "wis": 2510,
      "agi": 1835
    },
    "maxStats": {
      "hp": 7307,
      "atk": 4529,
      "def": 6480,
      "wis": 9151,
      "agi": 6691
    },
    "skills": [
      "bone_crush"
    ],
    "evolvedSkills": [
      "bone_crush",
      "crimson_cleave"
    ]
  },
  {
    "id": "beheading_scarecrow_ii",
    "name": "Beheading Scarecrow",
    "shortName": "Scarecrow",
    "rarity": "common",
    "race": "Construct",
    "role": "Striker",
    "img": "./art/familiars/beheading_scarecrow_ii.webp",
    "maxLevel": 30,
    "maxStars": 4,
    "growth": "fast",
    "realm": 0,
    "baseStats": {
      "hp": 1803,
      "atk": 2334,
      "def": 1780,
      "wis": 1866,
      "agi": 1585
    },
    "maxStats": {
      "hp": 6573,
      "atk": 8510,
      "def": 6489,
      "wis": 6806,
      "agi": 5779
    },
    "skills": [
      "head_bash"
    ],
    "evolvedSkills": [
      "head_bash",
      "reapers_scythe"
    ]
  },
  {
    "id": "goblin_king_ii",
    "name": "Goblin King",
    "shortName": "Goblin King",
    "rarity": "common",
    "race": "Goblin",
    "role": "Skirmisher",
    "img": "./art/familiars/goblin_king_ii.webp",
    "maxLevel": 30,
    "maxStars": 4,
    "growth": "fast",
    "realm": 0,
    "baseStats": {
      "hp": 1761,
      "atk": 1803,
      "def": 1384,
      "wis": 2197,
      "agi": 2223
    },
    "maxStats": {
      "hp": 6421,
      "atk": 6575,
      "def": 5046,
      "wis": 8010,
      "agi": 8104
    },
    "skills": [
      "rush"
    ],
    "evolvedSkills": [
      "rush",
      "venom_barrage"
    ]
  },
  {
    "id": "wicker_man_ii",
    "name": "Wicker Man",
    "shortName": "Wicker Man",
    "rarity": "common",
    "race": "Construct",
    "role": "Pyromancer",
    "img": "./art/familiars/wicker_man_ii.webp",
    "maxLevel": 30,
    "maxStars": 4,
    "growth": "normal",
    "realm": 0,
    "baseStats": {
      "hp": 2264,
      "atk": 932,
      "def": 1589,
      "wis": 2273,
      "agi": 2309
    },
    "maxStats": {
      "hp": 8257,
      "atk": 3397,
      "def": 5795,
      "wis": 8289,
      "agi": 8419
    },
    "skills": [
      "torrent_of_flame"
    ],
    "evolvedSkills": [
      "torrent_of_flame",
      "flash_of_rage"
    ]
  },
  {
    "id": "rustom_zombie_ape_ii",
    "name": "Rustom, Zombie Ape",
    "shortName": "Rustom",
    "rarity": "common",
    "race": "Undead",
    "role": "Tank",
    "img": "./art/familiars/rustom_zombie_ape_ii.webp",
    "maxLevel": 30,
    "maxStars": 4,
    "growth": "fast",
    "realm": 0,
    "baseStats": {
      "hp": 2154,
      "atk": 2121,
      "def": 2170,
      "wis": 674,
      "agi": 2248
    },
    "maxStats": {
      "hp": 7855,
      "atk": 7734,
      "def": 7913,
      "wis": 2457,
      "agi": 8199
    },
    "skills": [
      "head_bash"
    ],
    "evolvedSkills": [
      "head_bash",
      "payback"
    ]
  },
  {
    "id": "clockwork_viper_ii",
    "name": "Clockwork Viper",
    "shortName": "Viper",
    "rarity": "common",
    "race": "Beast",
    "role": "Venom",
    "img": "./art/familiars/clockwork_viper_ii.webp",
    "maxLevel": 30,
    "maxStars": 4,
    "growth": "fast",
    "realm": 0,
    "baseStats": {
      "hp": 2068,
      "atk": 1792,
      "def": 2068,
      "wis": 1076,
      "agi": 2362
    },
    "maxStats": {
      "hp": 7541,
      "atk": 6536,
      "def": 7541,
      "wis": 3925,
      "agi": 8614
    },
    "skills": [
      "venom_barrage"
    ],
    "evolvedSkills": [
      "venom_barrage",
      "plague_miasma"
    ]
  },
  {
    "id": "fiendish_bat_demon_ii",
    "name": "Fiendish Bat Demon",
    "shortName": "Bat Demon",
    "rarity": "common",
    "race": "Demon",
    "role": "Drain",
    "img": "./art/familiars/fiendish_bat_demon_ii.webp",
    "maxLevel": 30,
    "maxStars": 4,
    "growth": "fast",
    "realm": 0,
    "baseStats": {
      "hp": 1835,
      "atk": 2075,
      "def": 1851,
      "wis": 1745,
      "agi": 1861
    },
    "maxStats": {
      "hp": 6690,
      "atk": 7567,
      "def": 6749,
      "wis": 6364,
      "agi": 6787
    },
    "skills": [
      "blood_drain_slash"
    ],
    "evolvedSkills": [
      "blood_drain_slash",
      "soul_siphon"
    ]
  },
  {
    "id": "infested_minotaur_ii",
    "name": "Infested Minotaur",
    "shortName": "Infested Minotaur",
    "rarity": "common",
    "race": "Beast",
    "role": "Vanguard",
    "img": "./art/familiars/infested_minotaur_ii.webp",
    "maxLevel": 30,
    "maxStars": 4,
    "growth": "normal",
    "realm": 0,
    "baseStats": {
      "hp": 1873,
      "atk": 2092,
      "def": 2193,
      "wis": 1284,
      "agi": 1925
    },
    "maxStats": {
      "hp": 6829,
      "atk": 7629,
      "def": 7997,
      "wis": 4684,
      "agi": 7018
    },
    "skills": [
      "bone_crush"
    ],
    "evolvedSkills": [
      "bone_crush",
      "bulwark"
    ]
  },
  {
    "id": "gargoyle_gatekeeper_ii",
    "name": "Gargoyle Gatekeeper",
    "shortName": "Gargoyle Gatekeeper",
    "rarity": "common",
    "race": "Construct",
    "role": "Guardian",
    "img": "./art/familiars/gargoyle_gatekeeper_ii.webp",
    "maxLevel": 30,
    "maxStars": 4,
    "growth": "normal",
    "realm": 1,
    "baseStats": {
      "hp": 1811,
      "atk": 2042,
      "def": 1682,
      "wis": 1740,
      "agi": 2092
    },
    "maxStats": {
      "hp": 6602,
      "atk": 7446,
      "def": 6135,
      "wis": 6346,
      "agi": 7629
    },
    "skills": [
      "shield_and_dagger"
    ],
    "evolvedSkills": [
      "shield_and_dagger",
      "bulwark"
    ]
  },
  {
    "id": "gorgon_ii",
    "name": "Gorgon",
    "shortName": "Gorgon",
    "rarity": "common",
    "race": "Monster",
    "role": "Hexer",
    "img": "./art/familiars/gorgon_ii.webp",
    "maxLevel": 30,
    "maxStars": 4,
    "growth": "normal",
    "realm": 1,
    "baseStats": {
      "hp": 1733,
      "atk": 2120,
      "def": 1475,
      "wis": 2177,
      "agi": 1862
    },
    "maxStats": {
      "hp": 6321,
      "atk": 7730,
      "def": 5378,
      "wis": 7939,
      "agi": 6790
    },
    "skills": [
      "curse_of_ages"
    ],
    "evolvedSkills": [
      "curse_of_ages",
      "plague_miasma"
    ]
  },
  {
    "id": "phantom_assassin_ii",
    "name": "Phantom Assassin",
    "shortName": "Phantom Assassin",
    "rarity": "common",
    "race": "Shadow",
    "role": "Assassin",
    "img": "./art/familiars/phantom_assassin_ii.webp",
    "maxLevel": 30,
    "maxStars": 4,
    "growth": "fast",
    "realm": 1,
    "baseStats": {
      "hp": 1889,
      "atk": 1951,
      "def": 1552,
      "wis": 2006,
      "agi": 1969
    },
    "maxStats": {
      "hp": 6888,
      "atk": 7114,
      "def": 5661,
      "wis": 7313,
      "agi": 7181
    },
    "skills": [
      "rush"
    ],
    "evolvedSkills": [
      "rush",
      "tears_of_the_hideous"
    ]
  },
  {
    "id": "griffin_mount_ii",
    "name": "Griffin Mount",
    "shortName": "Griffin",
    "rarity": "common",
    "race": "Beast",
    "role": "Lancer",
    "img": "./art/familiars/griffin_mount_ii.webp",
    "maxLevel": 30,
    "maxStars": 4,
    "growth": "fast",
    "realm": 1,
    "baseStats": {
      "hp": 1784,
      "atk": 1487,
      "def": 2160,
      "wis": 2141,
      "agi": 1795
    },
    "maxStats": {
      "hp": 6506,
      "atk": 5423,
      "def": 7876,
      "wis": 7806,
      "agi": 6546
    },
    "skills": [
      "whirlwind_lance"
    ],
    "evolvedSkills": [
      "whirlwind_lance",
      "grace_of_winds"
    ]
  },
  {
    "id": "banshee_rider_ii",
    "name": "Banshee Rider",
    "shortName": "Banshee",
    "rarity": "uncommon",
    "race": "Undead",
    "role": "Wailer",
    "img": "./art/familiars/banshee_rider_ii.webp",
    "maxLevel": 40,
    "maxStars": 4,
    "growth": "normal",
    "realm": 1,
    "baseStats": {
      "hp": 2778,
      "atk": 1887,
      "def": 2532,
      "wis": 2913,
      "agi": 2185
    },
    "maxStats": {
      "hp": 9646,
      "atk": 6554,
      "def": 8794,
      "wis": 10116,
      "agi": 7588
    },
    "skills": [
      "curse_of_ages"
    ],
    "evolvedSkills": [
      "curse_of_ages",
      "tears_of_the_hideous"
    ]
  },
  {
    "id": "darkwind_wyvern",
    "name": "Darkwind Wyvern",
    "shortName": "Darkwind Wyvern",
    "rarity": "uncommon",
    "race": "Dragon",
    "role": "Striker",
    "img": "./art/familiars/darkwind_wyvern.webp",
    "maxLevel": 40,
    "maxStars": 4,
    "growth": "normal",
    "realm": 1,
    "baseStats": {
      "hp": 3089,
      "atk": 1150,
      "def": 2692,
      "wis": 2909,
      "agi": 2455
    },
    "maxStats": {
      "hp": 10728,
      "atk": 3994,
      "def": 9347,
      "wis": 10103,
      "agi": 8525
    },
    "skills": [
      "dragon_fang"
    ],
    "evolvedSkills": [
      "dragon_fang",
      "torrent_of_flame"
    ]
  },
  {
    "id": "flesh_collector_golem_ii",
    "name": "Flesh Collector Golem",
    "shortName": "Flesh Collector Golem",
    "rarity": "uncommon",
    "race": "Construct",
    "role": "Juggernaut",
    "img": "./art/familiars/flesh_collector_golem_ii.webp",
    "maxLevel": 40,
    "maxStars": 4,
    "growth": "normal",
    "realm": 1,
    "baseStats": {
      "hp": 3137,
      "atk": 2613,
      "def": 3252,
      "wis": 1557,
      "agi": 1736
    },
    "maxStats": {
      "hp": 10893,
      "atk": 9074,
      "def": 11292,
      "wis": 5408,
      "agi": 6031
    },
    "skills": [
      "head_bash"
    ],
    "evolvedSkills": [
      "head_bash",
      "grin_and_bear_it"
    ]
  },
  {
    "id": "impregnable_iron_golem",
    "name": "Impregnable Iron Golem",
    "shortName": "IIG",
    "rarity": "uncommon",
    "race": "Construct",
    "role": "Protector",
    "img": "./art/familiars/impregnable_iron_golem.webp",
    "maxLevel": 40,
    "maxStars": 4,
    "growth": "normal",
    "realm": 1,
    "baseStats": {
      "hp": 3161,
      "atk": 2722,
      "def": 2871,
      "wis": 1152,
      "agi": 2390
    },
    "maxStats": {
      "hp": 10978,
      "atk": 9451,
      "def": 9969,
      "wis": 4001,
      "agi": 8299
    },
    "skills": [
      "bulwark"
    ],
    "evolvedSkills": [
      "bulwark",
      "shield_and_dagger"
    ]
  },
  {
    "id": "mari_the_witch",
    "name": "Mari the Witch",
    "shortName": "Mari",
    "rarity": "uncommon",
    "race": "Human",
    "role": "Caster",
    "img": "./art/familiars/mari_the_witch.webp",
    "maxLevel": 40,
    "maxStars": 4,
    "growth": "normal",
    "realm": 1,
    "baseStats": {
      "hp": 2257,
      "atk": 2360,
      "def": 2332,
      "wis": 2874,
      "agi": 2472
    },
    "maxStats": {
      "hp": 7838,
      "atk": 8196,
      "def": 8099,
      "wis": 9980,
      "agi": 8584
    },
    "skills": [
      "lightning_web"
    ],
    "evolvedSkills": [
      "lightning_web",
      "boon_mind_blade"
    ]
  },
  {
    "id": "phantasmal_succubus_ii",
    "name": "Phantasmal Succubus",
    "shortName": "Phantasmal Succubus",
    "rarity": "uncommon",
    "race": "Demon",
    "role": "Siphoner",
    "img": "./art/familiars/phantasmal_succubus_ii.webp",
    "maxLevel": 40,
    "maxStars": 4,
    "growth": "normal",
    "realm": 1,
    "baseStats": {
      "hp": 2785,
      "atk": 2103,
      "def": 3094,
      "wis": 2658,
      "agi": 1654
    },
    "maxStats": {
      "hp": 9673,
      "atk": 7305,
      "def": 10743,
      "wis": 9231,
      "agi": 5746
    },
    "skills": [
      "soul_siphon"
    ],
    "evolvedSkills": [
      "soul_siphon",
      "curse_foil"
    ]
  },
  {
    "id": "black_knight_soul_hunter_ii",
    "name": "Black Knight, Soul Hunter",
    "shortName": "Black Knight",
    "rarity": "uncommon",
    "race": "Undead",
    "role": "Reaper",
    "img": "./art/familiars/black_knight_soul_hunter_ii.webp",
    "maxLevel": 40,
    "maxStars": 4,
    "growth": "normal",
    "realm": 2,
    "baseStats": {
      "hp": 2364,
      "atk": 3009,
      "def": 2172,
      "wis": 2163,
      "agi": 2587
    },
    "maxStats": {
      "hp": 8209,
      "atk": 10448,
      "def": 7544,
      "wis": 7512,
      "agi": 8984
    },
    "skills": [
      "reapers_scythe"
    ],
    "evolvedSkills": [
      "reapers_scythe",
      "payback"
    ]
  },
  {
    "id": "grim_executioner_ii",
    "name": "Grim Executioner",
    "shortName": "Grim",
    "rarity": "uncommon",
    "race": "Human",
    "role": "Executioner",
    "img": "./art/familiars/grim_executioner_ii.webp",
    "maxLevel": 40,
    "maxStars": 4,
    "growth": "normal",
    "realm": 2,
    "baseStats": {
      "hp": 2372,
      "atk": 2813,
      "def": 1916,
      "wis": 2809,
      "agi": 2385
    },
    "maxStats": {
      "hp": 8237,
      "atk": 9770,
      "def": 6655,
      "wis": 9754,
      "agi": 8282
    },
    "skills": [
      "bone_crush"
    ],
    "evolvedSkills": [
      "bone_crush",
      "reapers_scythe"
    ]
  },
  {
    "id": "danzo_falcon_ninja_ii",
    "name": "Danzo, Falcon Ninja",
    "shortName": "Danzo",
    "rarity": "uncommon",
    "race": "Easterner",
    "role": "Ninja",
    "img": "./art/familiars/danzo_falcon_ninja_ii.webp",
    "maxLevel": 40,
    "maxStars": 4,
    "growth": "fast",
    "realm": 2,
    "baseStats": {
      "hp": 2250,
      "atk": 2632,
      "def": 2265,
      "wis": 2691,
      "agi": 2457
    },
    "maxStats": {
      "hp": 7815,
      "atk": 9139,
      "def": 7867,
      "wis": 9345,
      "agi": 8531
    },
    "skills": [
      "rush"
    ],
    "evolvedSkills": [
      "rush",
      "whirlwind_lance"
    ]
  },
  {
    "id": "moren_rime_mage_ii",
    "name": "Moren, Rime Mage",
    "shortName": "Moren",
    "rarity": "uncommon",
    "race": "Human",
    "role": "Cryomancer",
    "img": "./art/familiars/moren_rime_mage_ii.webp",
    "maxLevel": 40,
    "maxStars": 4,
    "growth": "normal",
    "realm": 2,
    "baseStats": {
      "hp": 1994,
      "atk": 2655,
      "def": 1820,
      "wis": 3941,
      "agi": 1885
    },
    "maxStats": {
      "hp": 6925,
      "atk": 9219,
      "def": 6320,
      "wis": 13687,
      "agi": 6548
    },
    "skills": [
      "ice_fist"
    ],
    "evolvedSkills": [
      "ice_fist",
      "blizzard_storm"
    ]
  },
  {
    "id": "soura_inferno_shaman_ii",
    "name": "Soura, Inferno Shaman",
    "shortName": "Soura",
    "rarity": "uncommon",
    "race": "Human",
    "role": "Shaman",
    "img": "./art/familiars/soura_inferno_shaman_ii.webp",
    "maxLevel": 40,
    "maxStars": 4,
    "growth": "normal",
    "realm": 2,
    "baseStats": {
      "hp": 2211,
      "atk": 2257,
      "def": 1457,
      "wis": 3117,
      "agi": 3253
    },
    "maxStats": {
      "hp": 7679,
      "atk": 7839,
      "def": 5061,
      "wis": 10824,
      "agi": 11295
    },
    "skills": [
      "torrent_of_flame"
    ],
    "evolvedSkills": [
      "torrent_of_flame",
      "flash_of_rage"
    ]
  },
  {
    "id": "amazon_berserker_ii",
    "name": "Amazon Berserker",
    "shortName": "Amazon",
    "rarity": "uncommon",
    "race": "Human",
    "role": "Berserker",
    "img": "./art/familiars/amazon_berserker_ii.webp",
    "maxLevel": 40,
    "maxStars": 4,
    "growth": "fast",
    "realm": 2,
    "baseStats": {
      "hp": 2645,
      "atk": 2933,
      "def": 2472,
      "wis": 1412,
      "agi": 2834
    },
    "maxStats": {
      "hp": 9185,
      "atk": 10185,
      "def": 8583,
      "wis": 4903,
      "agi": 9841
    },
    "skills": [
      "crimson_cleave"
    ],
    "evolvedSkills": [
      "crimson_cleave",
      "strength_of_blades"
    ]
  },
  {
    "id": "spartacus_rebel_gladiator_ii",
    "name": "Spartacus, Rebel Gladiator",
    "shortName": "Spartacus",
    "rarity": "uncommon",
    "race": "Human",
    "role": "Gladiator",
    "img": "./art/familiars/spartacus_rebel_gladiator_ii.webp",
    "maxLevel": 40,
    "maxStars": 4,
    "growth": "normal",
    "realm": 2,
    "baseStats": {
      "hp": 3111,
      "atk": 2930,
      "def": 3002,
      "wis": 1857,
      "agi": 1395
    },
    "maxStats": {
      "hp": 10803,
      "atk": 10176,
      "def": 10426,
      "wis": 6448,
      "agi": 4845
    },
    "skills": [
      "bone_crush"
    ],
    "evolvedSkills": [
      "bone_crush",
      "payback"
    ]
  },
  {
    "id": "crystalwing_roc_ii",
    "name": "Crystalwing Roc",
    "shortName": "Roc",
    "rarity": "uncommon",
    "race": "Beast",
    "role": "Tempest",
    "img": "./art/familiars/crystalwing_roc_ii.webp",
    "maxLevel": 40,
    "maxStars": 4,
    "growth": "fast",
    "realm": 2,
    "baseStats": {
      "hp": 2198,
      "atk": 2709,
      "def": 2287,
      "wis": 2094,
      "agi": 3006
    },
    "maxStats": {
      "hp": 7634,
      "atk": 9409,
      "def": 7942,
      "wis": 7273,
      "agi": 10440
    },
    "skills": [
      "grace_of_winds"
    ],
    "evolvedSkills": [
      "grace_of_winds",
      "whirlwind_lance"
    ]
  },
  {
    "id": "hati_icetail_wolf_ii",
    "name": "Hati, Icetail Wolf",
    "shortName": "Hati",
    "rarity": "rare",
    "race": "Beast",
    "role": "Frost Hunter",
    "img": "./art/familiars/hati_icetail_wolf_ii.webp",
    "maxLevel": 70,
    "maxStars": 4,
    "growth": "normal",
    "realm": 2,
    "baseStats": {
      "hp": 3327,
      "atk": 1806,
      "def": 2390,
      "wis": 3930,
      "agi": 3769
    },
    "maxStats": {
      "hp": 11199,
      "atk": 6079,
      "def": 8045,
      "wis": 13228,
      "agi": 12687
    },
    "skills": [
      "ice_fist"
    ],
    "evolvedSkills": [
      "ice_fist",
      "blizzard_storm"
    ]
  },
  {
    "id": "samedi_dark_necromancer_ii",
    "name": "Samedi, Dark Necromancer",
    "shortName": "Samedi",
    "rarity": "rare",
    "race": "Undead",
    "role": "Necromancer",
    "img": "./art/familiars/samedi_dark_necromancer_ii.webp",
    "maxLevel": 70,
    "maxStars": 4,
    "growth": "normal",
    "realm": 2,
    "baseStats": {
      "hp": 3865,
      "atk": 1587,
      "def": 3712,
      "wis": 3709,
      "agi": 2349
    },
    "maxStats": {
      "hp": 13008,
      "atk": 5342,
      "def": 12495,
      "wis": 12485,
      "agi": 7907
    },
    "skills": [
      "plague_miasma"
    ],
    "evolvedSkills": [
      "plague_miasma",
      "soul_siphon"
    ]
  },
  {
    "id": "skeleton_king_ii",
    "name": "Skeleton King",
    "shortName": "Skeleton King",
    "rarity": "rare",
    "race": "Undead",
    "role": "Monarch",
    "img": "./art/familiars/skeleton_king_ii.webp",
    "maxLevel": 70,
    "maxStars": 4,
    "growth": "normal",
    "realm": 2,
    "baseStats": {
      "hp": 3573,
      "atk": 3455,
      "def": 3803,
      "wis": 1105,
      "agi": 3288
    },
    "maxStats": {
      "hp": 12025,
      "atk": 11629,
      "def": 12799,
      "wis": 3719,
      "agi": 11067
    },
    "skills": [
      "crimson_cleave"
    ],
    "evolvedSkills": [
      "crimson_cleave",
      "rally_cry"
    ]
  },
  {
    "id": "twar_ghost_archmage_ii",
    "name": "Twar, Ghost Archmage",
    "shortName": "Twar",
    "rarity": "rare",
    "race": "Undead",
    "role": "Archmage",
    "img": "./art/familiars/twar_ghost_archmage_ii.webp",
    "maxLevel": 70,
    "maxStars": 4,
    "growth": "late",
    "realm": 3,
    "baseStats": {
      "hp": 3459,
      "atk": 2087,
      "def": 2681,
      "wis": 3243,
      "agi": 3753
    },
    "maxStats": {
      "hp": 11643,
      "atk": 7024,
      "def": 9024,
      "wis": 10915,
      "agi": 12632
    },
    "skills": [
      "lightning_web"
    ],
    "evolvedSkills": [
      "lightning_web",
      "boon_mind_blade"
    ]
  },
  {
    "id": "melusine_the_witch_ii",
    "name": "Melusine the Witch",
    "shortName": "Melusine",
    "rarity": "rare",
    "race": "Fae",
    "role": "Oracle",
    "img": "./art/familiars/melusine_the_witch_ii.webp",
    "maxLevel": 70,
    "maxStars": 4,
    "growth": "normal",
    "realm": 3,
    "baseStats": {
      "hp": 2963,
      "atk": 3108,
      "def": 2722,
      "wis": 3520,
      "agi": 2909
    },
    "maxStats": {
      "hp": 9973,
      "atk": 10462,
      "def": 9163,
      "wis": 11847,
      "agi": 9792
    },
    "skills": [
      "healing_light"
    ],
    "evolvedSkills": [
      "healing_light",
      "boon_mind_shield"
    ]
  },
  {
    "id": "olan_tricky_succubus_ii",
    "name": "Olan, Tricky Succubus",
    "shortName": "Olan",
    "rarity": "rare",
    "race": "Demon",
    "role": "Trickster",
    "img": "./art/familiars/olan_tricky_succubus_ii.webp",
    "maxLevel": 70,
    "maxStars": 4,
    "growth": "normal",
    "realm": 3,
    "baseStats": {
      "hp": 3656,
      "atk": 3113,
      "def": 3128,
      "wis": 1502,
      "agi": 3824
    },
    "maxStats": {
      "hp": 12305,
      "atk": 10478,
      "def": 10527,
      "wis": 5056,
      "agi": 12871
    },
    "skills": [
      "curse_of_ages"
    ],
    "evolvedSkills": [
      "curse_of_ages",
      "soul_siphon"
    ]
  },
  {
    "id": "prismatic_wyvern",
    "name": "Prismatic Wyvern",
    "shortName": "Prismatic",
    "rarity": "rare",
    "race": "Dragon",
    "role": "Wyvern",
    "img": "./art/familiars/prismatic_wyvern.webp",
    "maxLevel": 70,
    "maxStars": 4,
    "growth": "normal",
    "realm": 3,
    "baseStats": {
      "hp": 3627,
      "atk": 2181,
      "def": 3170,
      "wis": 3521,
      "agi": 2723
    },
    "maxStats": {
      "hp": 12208,
      "atk": 7343,
      "def": 10671,
      "wis": 11850,
      "agi": 9166
    },
    "skills": [
      "dragon_fang"
    ],
    "evolvedSkills": [
      "dragon_fang",
      "magic_ward"
    ]
  },
  {
    "id": "ancient_tree_golem_ii",
    "name": "Ancient Tree Golem",
    "shortName": "Tree Golem",
    "rarity": "rare",
    "race": "Construct",
    "role": "Wardenshield",
    "img": "./art/familiars/ancient_tree_golem_ii.webp",
    "maxLevel": 70,
    "maxStars": 4,
    "growth": "normal",
    "realm": 3,
    "baseStats": {
      "hp": 4029,
      "atk": 3829,
      "def": 4029,
      "wis": 2686,
      "agi": 650
    },
    "maxStats": {
      "hp": 13560,
      "atk": 12887,
      "def": 13560,
      "wis": 9041,
      "agi": 2190
    },
    "skills": [
      "bulwark"
    ],
    "evolvedSkills": [
      "bulwark",
      "syphon"
    ]
  },
  {
    "id": "vivian_griffinrider_ii",
    "name": "Vivian Griffinrider",
    "shortName": "Vivian",
    "rarity": "rare",
    "race": "Human",
    "role": "Sky Lancer",
    "img": "./art/familiars/vivian_griffinrider_ii.webp",
    "maxLevel": 70,
    "maxStars": 4,
    "growth": "fast",
    "realm": 3,
    "baseStats": {
      "hp": 2958,
      "atk": 3598,
      "def": 3069,
      "wis": 2639,
      "agi": 2958
    },
    "maxStats": {
      "hp": 9957,
      "atk": 12110,
      "def": 10331,
      "wis": 8883,
      "agi": 9957
    },
    "skills": [
      "whirlwind_lance"
    ],
    "evolvedSkills": [
      "whirlwind_lance",
      "grace_of_winds"
    ]
  },
  {
    "id": "danniel_golden_paladin_ii",
    "name": "Danniel, Golden Paladin",
    "shortName": "Danniel",
    "rarity": "rare",
    "race": "Human",
    "role": "Paladin",
    "img": "./art/familiars/danniel_golden_paladin_ii.webp",
    "maxLevel": 70,
    "maxStars": 4,
    "growth": "normal",
    "realm": 3,
    "baseStats": {
      "hp": 3582,
      "atk": 3798,
      "def": 3261,
      "wis": 2120,
      "agi": 2462
    },
    "maxStats": {
      "hp": 12056,
      "atk": 12782,
      "def": 10975,
      "wis": 7136,
      "agi": 8288
    },
    "skills": [
      "cloak_and_dagger"
    ],
    "evolvedSkills": [
      "cloak_and_dagger",
      "healing_light"
    ]
  },
  {
    "id": "onra_ogre_lord_ii",
    "name": "Onra, Ogre Lord",
    "shortName": "Onra",
    "rarity": "rare",
    "race": "Demon",
    "role": "Warlord",
    "img": "./art/familiars/onra_ogre_lord_ii.webp",
    "maxLevel": 70,
    "maxStars": 4,
    "growth": "normal",
    "realm": 3,
    "baseStats": {
      "hp": 3461,
      "atk": 3615,
      "def": 3335,
      "wis": 1477,
      "agi": 3335
    },
    "maxStats": {
      "hp": 11649,
      "atk": 12166,
      "def": 11225,
      "wis": 4972,
      "agi": 11225
    },
    "skills": [
      "head_bash"
    ],
    "evolvedSkills": [
      "head_bash",
      "payback"
    ]
  },
  {
    "id": "pele_volcano_shamaness_ii",
    "name": "Pele, Volcano Shamaness",
    "shortName": "Pele",
    "rarity": "rare",
    "race": "Elemental",
    "role": "Pyromancer",
    "img": "./art/familiars/pele_volcano_shamaness_ii.webp",
    "maxLevel": 70,
    "maxStars": 4,
    "growth": "normal",
    "realm": 3,
    "baseStats": {
      "hp": 3252,
      "atk": 3529,
      "def": 3102,
      "wis": 2020,
      "agi": 3320
    },
    "maxStats": {
      "hp": 10947,
      "atk": 11878,
      "def": 10442,
      "wis": 6799,
      "agi": 11173
    },
    "skills": [
      "torrent_of_flame"
    ],
    "evolvedSkills": [
      "torrent_of_flame",
      "flash_of_rage"
    ]
  },
  {
    "id": "millarca_lady_of_thorns_ii",
    "name": "Millarca, Lady of Thorns",
    "shortName": "Millarca",
    "rarity": "rare",
    "race": "Vampire",
    "role": "Blood Mage",
    "img": "./art/familiars/millarca_lady_of_thorns_ii.webp",
    "maxLevel": 70,
    "maxStars": 4,
    "growth": "normal",
    "realm": 3,
    "baseStats": {
      "hp": 2877,
      "atk": 2005,
      "def": 2926,
      "wis": 4022,
      "agi": 3393
    },
    "maxStats": {
      "hp": 9684,
      "atk": 6750,
      "def": 9849,
      "wis": 13536,
      "agi": 11419
    },
    "skills": [
      "blood_drain_slash"
    ],
    "evolvedSkills": [
      "blood_drain_slash",
      "curse_foil"
    ]
  },
  {
    "id": "ortlinde_silent_valkyrie_ii",
    "name": "Ortlinde, Silent Valkyrie",
    "shortName": "Ortlinde",
    "rarity": "rare",
    "race": "Celestial",
    "role": "Valkyrie",
    "img": "./art/familiars/ortlinde_silent_valkyrie_ii.webp",
    "maxLevel": 70,
    "maxStars": 4,
    "growth": "normal",
    "realm": 3,
    "baseStats": {
      "hp": 3747,
      "atk": 3442,
      "def": 3107,
      "wis": 2217,
      "agi": 2710
    },
    "maxStats": {
      "hp": 12611,
      "atk": 11585,
      "def": 10459,
      "wis": 7462,
      "agi": 9120
    },
    "skills": [
      "tears_of_the_hideous"
    ],
    "evolvedSkills": [
      "tears_of_the_hideous",
      "grace_of_winds"
    ]
  },
  {
    "id": "achilles_fallen_hero_ii",
    "name": "Achilles, Fallen Hero",
    "shortName": "Achilles",
    "rarity": "epic",
    "race": "Hero",
    "role": "Duelist",
    "img": "./art/familiars/achilles_fallen_hero_ii.webp",
    "maxLevel": 99,
    "maxStars": 4,
    "growth": "normal",
    "realm": 3,
    "baseStats": {
      "hp": 3759,
      "atk": 4323,
      "def": 3142,
      "wis": 2932,
      "agi": 4580
    },
    "maxStats": {
      "hp": 12238,
      "atk": 14072,
      "def": 10229,
      "wis": 9546,
      "agi": 14911
    },
    "skills": [
      "crimson_cleave"
    ],
    "evolvedSkills": [
      "crimson_cleave",
      "payback"
    ]
  },
  {
    "id": "adara_luck_shot_ii",
    "name": "Adara Luck Shot",
    "shortName": "Adara",
    "rarity": "epic",
    "race": "Human",
    "role": "Counter Sniper",
    "img": "./art/familiars/adara_luck_shot_ii.webp",
    "maxLevel": 99,
    "maxStars": 4,
    "growth": "normal",
    "realm": 3,
    "baseStats": {
      "hp": 4549,
      "atk": 3444,
      "def": 5002,
      "wis": 3082,
      "agi": 2660
    },
    "maxStats": {
      "hp": 14808,
      "atk": 11213,
      "def": 16283,
      "wis": 10033,
      "agi": 8659
    },
    "skills": [
      "payback"
    ],
    "evolvedSkills": [
      "payback",
      "tears_of_the_hideous"
    ]
  },
  {
    "id": "aletheia_knight_templar_ii",
    "name": "Aletheia, Knight Templar",
    "shortName": "Aletheia",
    "rarity": "epic",
    "race": "Human",
    "role": "Templar",
    "img": "./art/familiars/aletheia_knight_templar_ii.webp",
    "maxLevel": 99,
    "maxStars": 4,
    "growth": "normal",
    "realm": 3,
    "baseStats": {
      "hp": 4162,
      "atk": 4237,
      "def": 3851,
      "wis": 2438,
      "agi": 4049
    },
    "maxStats": {
      "hp": 13550,
      "atk": 13794,
      "def": 12536,
      "wis": 7937,
      "agi": 13181
    },
    "skills": [
      "cloak_and_dagger"
    ],
    "evolvedSkills": [
      "cloak_and_dagger",
      "bulwark"
    ]
  },
  {
    "id": "edgardo_grand_inquisitor_ii",
    "name": "Edgardo, Grand Inquisitor",
    "shortName": "Edgardo",
    "rarity": "epic",
    "race": "Human",
    "role": "Inquisitor",
    "img": "./art/familiars/edgardo_grand_inquisitor_ii.webp",
    "maxLevel": 99,
    "maxStars": 4,
    "growth": "normal",
    "realm": 4,
    "baseStats": {
      "hp": 3167,
      "atk": 4498,
      "def": 4179,
      "wis": 2607,
      "agi": 4286
    },
    "maxStats": {
      "hp": 10310,
      "atk": 14642,
      "def": 13605,
      "wis": 8489,
      "agi": 13951
    },
    "skills": [
      "flash_of_rage"
    ],
    "evolvedSkills": [
      "flash_of_rage",
      "magic_ward"
    ]
  },
  {
    "id": "kagemaru_master_ninja_ii",
    "name": "Kagemaru, Master Ninja",
    "shortName": "Kagemaru",
    "rarity": "epic",
    "race": "Easterner",
    "role": "Shadow Master",
    "img": "./art/familiars/kagemaru_master_ninja_ii.webp",
    "maxLevel": 99,
    "maxStars": 4,
    "growth": "fast",
    "realm": 4,
    "baseStats": {
      "hp": 3664,
      "atk": 4343,
      "def": 3567,
      "wis": 3434,
      "agi": 3728
    },
    "maxStats": {
      "hp": 11929,
      "atk": 14140,
      "def": 11613,
      "wis": 11180,
      "agi": 12136
    },
    "skills": [
      "tears_of_the_hideous"
    ],
    "evolvedSkills": [
      "tears_of_the_hideous",
      "rush"
    ]
  },
  {
    "id": "waltraute_valiant_valkyrie_ii",
    "name": "Waltraute, Valiant Valkyrie",
    "shortName": "Waltraute",
    "rarity": "epic",
    "race": "Celestial",
    "role": "Valkyrie",
    "img": "./art/familiars/waltraute_valiant_valkyrie_ii.webp",
    "maxLevel": 99,
    "maxStars": 4,
    "growth": "normal",
    "realm": 4,
    "baseStats": {
      "hp": 4521,
      "atk": 4185,
      "def": 3897,
      "wis": 1961,
      "agi": 4173
    },
    "maxStats": {
      "hp": 14718,
      "atk": 13625,
      "def": 12687,
      "wis": 6383,
      "agi": 13584
    },
    "skills": [
      "whirlwind_lance"
    ],
    "evolvedSkills": [
      "whirlwind_lance",
      "rally_cry"
    ]
  },
  {
    "id": "demonblade_countess",
    "name": "Demonblade Countess",
    "shortName": "Demonblade",
    "rarity": "epic",
    "race": "Vampire",
    "role": "Blood Knight",
    "img": "./art/familiars/demonblade_countess.webp",
    "maxLevel": 99,
    "maxStars": 4,
    "growth": "normal",
    "realm": 4,
    "baseStats": {
      "hp": 4544,
      "atk": 1929,
      "def": 3852,
      "wis": 4590,
      "agi": 3822
    },
    "maxStats": {
      "hp": 14792,
      "atk": 6281,
      "def": 12539,
      "wis": 14944,
      "agi": 12442
    },
    "skills": [
      "blood_drain_slash"
    ],
    "evolvedSkills": [
      "blood_drain_slash",
      "reapers_scythe"
    ]
  },
  {
    "id": "behemoth_thunder_beast_ii",
    "name": "Behemoth, Thunder Beast",
    "shortName": "Behemoth",
    "rarity": "epic",
    "race": "Beast",
    "role": "Thunder Titan",
    "img": "./art/familiars/behemoth_thunder_beast_ii.webp",
    "maxLevel": 99,
    "maxStars": 4,
    "growth": "late",
    "realm": 4,
    "baseStats": {
      "hp": 3540,
      "atk": 4199,
      "def": 3776,
      "wis": 3523,
      "agi": 3699
    },
    "maxStats": {
      "hp": 11526,
      "atk": 13669,
      "def": 12292,
      "wis": 11469,
      "agi": 12042
    },
    "skills": [
      "lightning_web"
    ],
    "evolvedSkills": [
      "lightning_web",
      "head_bash"
    ]
  },
  {
    "id": "abyssal_rahab_ii",
    "name": "Abyssal Rahab",
    "shortName": "Rahab",
    "rarity": "epic",
    "race": "Leviathan",
    "role": "Abyssal Tide",
    "img": "./art/familiars/abyssal_rahab_ii.webp",
    "maxLevel": 99,
    "maxStars": 4,
    "growth": "late",
    "realm": 4,
    "baseStats": {
      "hp": 3882,
      "atk": 3475,
      "def": 4275,
      "wis": 2483,
      "agi": 4622
    },
    "maxStats": {
      "hp": 12638,
      "atk": 11312,
      "def": 13917,
      "wis": 8085,
      "agi": 15045
    },
    "skills": [
      "blizzard_storm"
    ],
    "evolvedSkills": [
      "blizzard_storm",
      "curse_of_ages"
    ]
  },
  {
    "id": "cegila_dragonian_incantator_ii",
    "name": "Cegila, Dragonian Incantator",
    "shortName": "Cegila",
    "rarity": "epic",
    "race": "Dragon",
    "role": "Incantator",
    "img": "./art/familiars/cegila_dragonian_incantator_ii.webp",
    "maxLevel": 99,
    "maxStars": 4,
    "growth": "normal",
    "realm": 4,
    "baseStats": {
      "hp": 3589,
      "atk": 3137,
      "def": 2593,
      "wis": 4778,
      "agi": 4639
    },
    "maxStats": {
      "hp": 11685,
      "atk": 10213,
      "def": 8441,
      "wis": 15556,
      "agi": 15103
    },
    "skills": [
      "boon_mind_blade"
    ],
    "evolvedSkills": [
      "boon_mind_blade",
      "torrent_of_flame"
    ]
  },
  {
    "id": "moloch_soul_reaper_ii",
    "name": "Moloch, Soul Reaper",
    "shortName": "Moloch",
    "rarity": "epic",
    "race": "Demon",
    "role": "Soul Harvester",
    "img": "./art/familiars/moloch_soul_reaper_ii.webp",
    "maxLevel": 99,
    "maxStars": 4,
    "growth": "late",
    "realm": 4,
    "baseStats": {
      "hp": 4016,
      "atk": 2142,
      "def": 3477,
      "wis": 4497,
      "agi": 4605
    },
    "maxStats": {
      "hp": 13074,
      "atk": 6974,
      "def": 11318,
      "wis": 14641,
      "agi": 14990
    },
    "skills": [
      "reapers_scythe"
    ],
    "evolvedSkills": [
      "reapers_scythe",
      "soul_siphon"
    ]
  },
  {
    "id": "lahamu_royal_viper_ii",
    "name": "Lahamu, Royal Viper",
    "shortName": "Lahamu",
    "rarity": "epic",
    "race": "Serpent",
    "role": "Venom Queen",
    "img": "./art/familiars/lahamu_royal_viper_ii.webp",
    "maxLevel": 99,
    "maxStars": 4,
    "growth": "normal",
    "realm": 4,
    "baseStats": {
      "hp": 3875,
      "atk": 2979,
      "def": 4420,
      "wis": 4423,
      "agi": 3039
    },
    "maxStats": {
      "hp": 12614,
      "atk": 9699,
      "def": 14390,
      "wis": 14400,
      "agi": 9895
    },
    "skills": [
      "plague_miasma"
    ],
    "evolvedSkills": [
      "plague_miasma",
      "venom_barrage"
    ]
  },
  {
    "id": "alyssa_black_cat_witch_ii",
    "name": "Alyssa, Black Cat Witch",
    "shortName": "Alyssa",
    "rarity": "epic",
    "race": "Fae",
    "role": "Hex Witch",
    "img": "./art/familiars/alyssa_black_cat_witch_ii.webp",
    "maxLevel": 99,
    "maxStars": 4,
    "growth": "normal",
    "realm": 4,
    "baseStats": {
      "hp": 4111,
      "atk": 2004,
      "def": 3815,
      "wis": 4717,
      "agi": 4089
    },
    "maxStats": {
      "hp": 13385,
      "atk": 6525,
      "def": 12420,
      "wis": 15356,
      "agi": 13312
    },
    "skills": [
      "curse_foil"
    ],
    "evolvedSkills": [
      "curse_foil",
      "lightning_web"
    ]
  },
  {
    "id": "garuda_ii",
    "name": "Garuda",
    "shortName": "Garuda",
    "rarity": "epic",
    "race": "Celestial",
    "role": "Sky Sovereign",
    "img": "./art/familiars/garuda_ii.webp",
    "maxLevel": 99,
    "maxStars": 4,
    "growth": "fast",
    "realm": 4,
    "baseStats": {
      "hp": 3650,
      "atk": 3716,
      "def": 3565,
      "wis": 4003,
      "agi": 3803
    },
    "maxStats": {
      "hp": 11882,
      "atk": 12096,
      "def": 11605,
      "wis": 13033,
      "agi": 12381
    },
    "skills": [
      "grace_of_winds"
    ],
    "evolvedSkills": [
      "grace_of_winds",
      "judgment_bolt"
    ]
  },
  {
    "id": "aegis_the_bulwark",
    "name": "Aegis, the Bulwark",
    "shortName": "Aegis",
    "rarity": "legendary",
    "race": "Construct",
    "role": "Aegis Sentinel",
    "img": "./art/familiars/aegis_the_bulwark.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 4,
    "baseStats": {
      "hp": 5357,
      "atk": 4150,
      "def": 5714,
      "wis": 3900,
      "agi": 3716
    },
    "maxStats": {
      "hp": 16884,
      "atk": 13080,
      "def": 18009,
      "wis": 12292,
      "agi": 11712
    },
    "skills": [
      "shield_and_dagger"
    ],
    "evolvedSkills": [
      "shield_and_dagger",
      "bulwark"
    ]
  },
  {
    "id": "ah_puch_lord_of_death",
    "name": "Ah Puch, Lord of Death",
    "shortName": "Ah Puch",
    "rarity": "legendary",
    "race": "Deity",
    "role": "Death Lord",
    "img": "./art/familiars/ah_puch_lord_of_death.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 4,
    "baseStats": {
      "hp": 5817,
      "atk": 2360,
      "def": 4717,
      "wis": 5425,
      "agi": 4517
    },
    "maxStats": {
      "hp": 18334,
      "atk": 7438,
      "def": 14867,
      "wis": 17100,
      "agi": 14239
    },
    "skills": [
      "reapers_scythe"
    ],
    "evolvedSkills": [
      "reapers_scythe",
      "curse_of_ages"
    ]
  },
  {
    "id": "anubis_keeper_of_the_dead_ii",
    "name": "Anubis, Keeper of the Dead",
    "shortName": "Anubis",
    "rarity": "legendary",
    "race": "Deity",
    "role": "Soul Judge",
    "img": "./art/familiars/anubis_keeper_of_the_dead_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 4,
    "baseStats": {
      "hp": 4779,
      "atk": 5671,
      "def": 4172,
      "wis": 3543,
      "agi": 4671
    },
    "maxStats": {
      "hp": 15063,
      "atk": 17876,
      "def": 13150,
      "wis": 11168,
      "agi": 14721
    },
    "skills": [
      "soul_siphon"
    ],
    "evolvedSkills": [
      "soul_siphon",
      "boon_mind_blade"
    ]
  },
  {
    "id": "sekhmet_aflame_ii",
    "name": "Sekhmet Aflame",
    "shortName": "Sekhmet",
    "rarity": "legendary",
    "race": "Deity",
    "role": "Solar Fury",
    "img": "./art/familiars/sekhmet_aflame_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 4054,
      "atk": 5430,
      "def": 4479,
      "wis": 4400,
      "agi": 4473
    },
    "maxStats": {
      "hp": 12778,
      "atk": 17114,
      "def": 14118,
      "wis": 13869,
      "agi": 14098
    },
    "skills": [
      "torrent_of_flame"
    ],
    "evolvedSkills": [
      "torrent_of_flame",
      "flash_of_rage"
    ]
  },
  {
    "id": "xuan_wu_ii",
    "name": "Xuan Wu",
    "shortName": "Xuan Wu",
    "rarity": "legendary",
    "race": "Celestial",
    "role": "Northern Tortoise",
    "img": "./art/familiars/xuan_wu_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 5079,
      "atk": 5247,
      "def": 4804,
      "wis": 3897,
      "agi": 3808
    },
    "maxStats": {
      "hp": 16009,
      "atk": 16539,
      "def": 15142,
      "wis": 12283,
      "agi": 12004
    },
    "skills": [
      "bulwark"
    ],
    "evolvedSkills": [
      "bulwark",
      "blizzard_storm"
    ]
  },
  {
    "id": "thor_god_of_lightning_ii",
    "name": "Thor, God of Lightning",
    "shortName": "Thor",
    "rarity": "legendary",
    "race": "Deity",
    "role": "Thunder God",
    "img": "./art/familiars/thor_god_of_lightning_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 3862,
      "atk": 4946,
      "def": 4409,
      "wis": 5169,
      "agi": 4450
    },
    "maxStats": {
      "hp": 12174,
      "atk": 15589,
      "def": 13897,
      "wis": 16292,
      "agi": 14026
    },
    "skills": [
      "lightning_web"
    ],
    "evolvedSkills": [
      "lightning_web",
      "judgment_bolt"
    ]
  },
  {
    "id": "freyja_earth_goddess_ii",
    "name": "Freyja, Earth Goddess",
    "shortName": "Freyja",
    "rarity": "legendary",
    "race": "Deity",
    "role": "Lifegiver",
    "img": "./art/familiars/freyja_earth_goddess_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 4907,
      "atk": 5713,
      "def": 4679,
      "wis": 3407,
      "agi": 4130
    },
    "maxStats": {
      "hp": 15466,
      "atk": 18007,
      "def": 14749,
      "wis": 10739,
      "agi": 13017
    },
    "skills": [
      "healing_light"
    ],
    "evolvedSkills": [
      "healing_light",
      "boon_mind_shield"
    ]
  },
  {
    "id": "phoenix_the_metempsychosis_ii",
    "name": "Phoenix, the Metempsychosis",
    "shortName": "Phoenix",
    "rarity": "legendary",
    "race": "Celestial",
    "role": "Immortal Flame",
    "img": "./art/familiars/phoenix_the_metempsychosis_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 4674,
      "atk": 3734,
      "def": 4016,
      "wis": 6345,
      "agi": 4067
    },
    "maxStats": {
      "hp": 14733,
      "atk": 11769,
      "def": 12658,
      "wis": 19998,
      "agi": 12818
    },
    "skills": [
      "grin_and_bear_it"
    ],
    "evolvedSkills": [
      "grin_and_bear_it",
      "torrent_of_flame"
    ]
  },
  {
    "id": "rasiel_angel_all_knowing_ii",
    "name": "Rasiel, Angel All-Knowing",
    "shortName": "Rasiel",
    "rarity": "legendary",
    "race": "Celestial",
    "role": "Archangel",
    "img": "./art/familiars/rasiel_angel_all_knowing_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 4000,
      "atk": 5224,
      "def": 3960,
      "wis": 5964,
      "agi": 3688
    },
    "maxStats": {
      "hp": 12608,
      "atk": 16465,
      "def": 12482,
      "wis": 18799,
      "agi": 11623
    },
    "skills": [
      "boon_mind_blade"
    ],
    "evolvedSkills": [
      "boon_mind_blade",
      "judgment_bolt"
    ]
  },
  {
    "id": "ramiel_angel_of_the_storm_ii",
    "name": "Ramiel, Angel of the Storm",
    "shortName": "Ramiel",
    "rarity": "legendary",
    "race": "Celestial",
    "role": "Storm Angel",
    "img": "./art/familiars/ramiel_angel_of_the_storm_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 4796,
      "atk": 4298,
      "def": 4145,
      "wis": 5057,
      "agi": 4539
    },
    "maxStats": {
      "hp": 15118,
      "atk": 13548,
      "def": 13064,
      "wis": 15940,
      "agi": 14307
    },
    "skills": [
      "judgment_bolt"
    ],
    "evolvedSkills": [
      "judgment_bolt",
      "grace_of_winds"
    ]
  },
  {
    "id": "princeps_angel_of_doom_ii",
    "name": "Princeps, Angel of Doom",
    "shortName": "Princeps",
    "rarity": "legendary",
    "race": "Celestial",
    "role": "Doom Seraph",
    "img": "./art/familiars/princeps_angel_of_doom_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 4138,
      "atk": 4762,
      "def": 4277,
      "wis": 4501,
      "agi": 5158
    },
    "maxStats": {
      "hp": 13043,
      "atk": 15010,
      "def": 13480,
      "wis": 14187,
      "agi": 16257
    },
    "skills": [
      "crimson_cleave"
    ],
    "evolvedSkills": [
      "crimson_cleave",
      "reapers_scythe"
    ]
  },
  {
    "id": "tiamat_mother_of_dragons_ii",
    "name": "Tiamat, Mother of Dragons",
    "shortName": "Tiamat",
    "rarity": "legendary",
    "race": "Dragon",
    "role": "Dragon Matriarch",
    "img": "./art/familiars/tiamat_mother_of_dragons_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 3936,
      "atk": 4222,
      "def": 4738,
      "wis": 5420,
      "agi": 4520
    },
    "maxStats": {
      "hp": 12405,
      "atk": 13307,
      "def": 14935,
      "wis": 17083,
      "agi": 14248
    },
    "skills": [
      "dragon_fang"
    ],
    "evolvedSkills": [
      "dragon_fang",
      "abyssal_nova"
    ]
  },
  {
    "id": "surtr_the_fervent_ii",
    "name": "Surtr the Fervent",
    "shortName": "Surtr",
    "rarity": "legendary",
    "race": "Giant",
    "role": "Ashen Lord",
    "img": "./art/familiars/surtr_the_fervent_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 5221,
      "atk": 5784,
      "def": 5101,
      "wis": 2372,
      "agi": 4358
    },
    "maxStats": {
      "hp": 16455,
      "atk": 18231,
      "def": 16077,
      "wis": 7477,
      "agi": 13737
    },
    "skills": [
      "abyssal_nova"
    ],
    "evolvedSkills": [
      "abyssal_nova",
      "payback"
    ]
  },
  {
    "id": "nergal_abyssal_overseer_ii",
    "name": "Nergal, Abyssal Overseer",
    "shortName": "Nergal",
    "rarity": "legendary",
    "race": "Deity",
    "role": "Abyss Lord",
    "img": "./art/familiars/nergal_abyssal_overseer_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 4336,
      "atk": 5131,
      "def": 3982,
      "wis": 3881,
      "agi": 5506
    },
    "maxStats": {
      "hp": 13667,
      "atk": 16172,
      "def": 12552,
      "wis": 12233,
      "agi": 17355
    },
    "skills": [
      "curse_of_ages"
    ],
    "evolvedSkills": [
      "curse_of_ages",
      "abyssal_nova"
    ]
  },
  {
    "id": "fafnir_fireclad_dragon_ii",
    "name": "Fafnir, Fireclad Dragon",
    "shortName": "Fafnir",
    "rarity": "mythic",
    "race": "Dragon",
    "role": "Inferno Wyrm",
    "img": "./art/familiars/fafnir_fireclad_dragon_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 6622,
      "atk": 6231,
      "def": 5494,
      "wis": 3730,
      "agi": 4858
    },
    "maxStats": {
      "hp": 20693,
      "atk": 19474,
      "def": 17171,
      "wis": 11659,
      "agi": 15181
    },
    "skills": [
      "abyssal_nova"
    ],
    "evolvedSkills": [
      "abyssal_nova",
      "dragon_fang"
    ]
  },
  {
    "id": "nidhogg_iceclad_dragon_ii",
    "name": "Nidhogg, Iceclad Dragon",
    "shortName": "Nidhogg",
    "rarity": "mythic",
    "race": "Dragon",
    "role": "Glacial Wyrm",
    "img": "./art/familiars/nidhogg_iceclad_dragon_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 6393,
      "atk": 4165,
      "def": 5716,
      "wis": 6004,
      "agi": 4658
    },
    "maxStats": {
      "hp": 19978,
      "atk": 13017,
      "def": 17862,
      "wis": 18763,
      "agi": 14557
    },
    "skills": [
      "blizzard_storm"
    ],
    "evolvedSkills": [
      "blizzard_storm",
      "curse_of_ages"
    ]
  },
  {
    "id": "jormungandr_world_serpent_ii",
    "name": "Jormungandr, World Serpent",
    "shortName": "Jormungandr",
    "rarity": "mythic",
    "race": "Leviathan",
    "role": "World Serpent",
    "img": "./art/familiars/jormungandr_world_serpent_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 5193,
      "atk": 6686,
      "def": 4688,
      "wis": 4032,
      "agi": 6336
    },
    "maxStats": {
      "hp": 16230,
      "atk": 20896,
      "def": 14650,
      "wis": 12601,
      "agi": 19800
    },
    "skills": [
      "plague_miasma"
    ],
    "evolvedSkills": [
      "plague_miasma",
      "payback"
    ]
  },
  {
    "id": "ares_god_of_ruin_ii",
    "name": "Ares, God of Ruin",
    "shortName": "Ares",
    "rarity": "mythic",
    "race": "Deity",
    "role": "War God",
    "img": "./art/familiars/ares_god_of_ruin_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 6748,
      "atk": 5647,
      "def": 5584,
      "wis": 4337,
      "agi": 4618
    },
    "maxStats": {
      "hp": 21090,
      "atk": 17649,
      "def": 17452,
      "wis": 13553,
      "agi": 14434
    },
    "skills": [
      "crimson_cleave"
    ],
    "evolvedSkills": [
      "crimson_cleave",
      "rally_cry"
    ]
  },
  {
    "id": "ammit_soul_destroyer_ii",
    "name": "Ammit, Soul Destroyer",
    "shortName": "Ammit",
    "rarity": "mythic",
    "race": "Deity",
    "role": "Devourer",
    "img": "./art/familiars/ammit_soul_destroyer_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 5091,
      "atk": 6534,
      "def": 5145,
      "wis": 5142,
      "agi": 5022
    },
    "maxStats": {
      "hp": 15911,
      "atk": 20421,
      "def": 16080,
      "wis": 16071,
      "agi": 15694
    },
    "skills": [
      "reapers_scythe"
    ],
    "evolvedSkills": [
      "reapers_scythe",
      "soul_siphon"
    ]
  },
  {
    "id": "adranus_lava_beast_ii",
    "name": "Adranus, Lava Beast",
    "shortName": "Adranus",
    "rarity": "mythic",
    "race": "Elemental",
    "role": "Magma Titan",
    "img": "./art/familiars/adranus_lava_beast_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 5434,
      "atk": 6319,
      "def": 5335,
      "wis": 5000,
      "agi": 4849
    },
    "maxStats": {
      "hp": 16981,
      "atk": 19747,
      "def": 16672,
      "wis": 15625,
      "agi": 15153
    },
    "skills": [
      "flash_of_rage"
    ],
    "evolvedSkills": [
      "flash_of_rage",
      "bulwark"
    ]
  },
  {
    "id": "azi_dahaka_ii",
    "name": "Azi Dahaka",
    "shortName": "Azi",
    "rarity": "mythic",
    "race": "Dragon",
    "role": "Three-Headed Bane",
    "img": "./art/familiars/azi_dahaka_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 5400,
      "atk": 5354,
      "def": 5328,
      "wis": 6069,
      "agi": 4785
    },
    "maxStats": {
      "hp": 16875,
      "atk": 16732,
      "def": 16650,
      "wis": 18965,
      "agi": 14955
    },
    "skills": [
      "dragon_fang"
    ],
    "evolvedSkills": [
      "dragon_fang",
      "abyssal_nova"
    ]
  },
  {
    "id": "camazo_knight_of_bats_ii",
    "name": "Camazo, Knight of Bats",
    "shortName": "Camazo",
    "rarity": "mythic",
    "race": "Vampire",
    "role": "Crimson Sovereign",
    "img": "./art/familiars/camazo_knight_of_bats_ii.webp",
    "maxLevel": 99,
    "maxStars": 2,
    "growth": "late",
    "realm": 5,
    "baseStats": {
      "hp": 5991,
      "atk": 5980,
      "def": 5871,
      "wis": 4273,
      "agi": 4821
    },
    "maxStats": {
      "hp": 18723,
      "atk": 18688,
      "def": 18347,
      "wis": 13354,
      "agi": 15066
    },
    "skills": [
      "blood_drain_slash"
    ],
    "evolvedSkills": [
      "blood_drain_slash",
      "cloak_and_dagger"
    ]
  }
];

export const ALL_TEMPLATES = [...WARLORDS, ...FAMILIARS];
export const TEMPLATE_BY_ID = Object.fromEntries(ALL_TEMPLATES.map((t) => [t.id, t]));
