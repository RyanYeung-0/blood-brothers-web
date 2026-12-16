# Blood Brothers — Web Revival RPG

A dark-fantasy familiar-collecting tactical RPG inspired by classic **Blood Brothers** (DeNA/Mobage), built with authentic Blood Brothers Wiki sprites & region maps, hand-painted isometric zone boards, diorama 5v5 formation combat with 60fps Canvas VFX, Evolution & Blood Brothers rituals, Raid Bosses, and a 5v5 PvP Battle Simulator.

## Features
- **8 Immortal Warlords**: Choose from all 8 classic Warlords (*White Knight*, *Red Samurai*, *Golden Lance*, *Black Brute*, *Purple Knife*, *Grey Mage*, *Blue Beard*, *Green Healer*) with customizable Opening, Active, and Reactive Warlord Skill Medallions.
- **World of Arnashia (Wiki-Driven Campaign)**: 6 Regions × 5 Areas (30 zones) with real Blood Brothers Wiki maps, area level ranges, explicit monster encounter tables, Area Bosses, NPC story cutscenes, and a reusable Fandom Wiki sync script (`scripts/sync_wiki.py`).
- **Hand-Painted Isometric Zone Boards**: Branching cobblestone roads, clickable 3D directional arrows, visible familiar miniatures, authentic wiki chests, Blood Shrines, smooth hop-movement, and familiar capture with Horns of Pact.
- **Diorama 5v5 Combat & 60fps Canvas VFX**: Authentic Blood Brothers combat formulas (12 five-unit formations, Front/Mid/Rear `1.2 / 1.0 / 0.8` modifiers, physical/magical mitigation, Wards, Buffs/Debuffs, and Reactive skills including *Payback*, *Cloak & Dagger*, *Shield & Dagger*, *Grin and Bear It*, *Syphon*, and *Curse Foil*).
- **Rituals & Progression**: Perfect Evolution (`10% PE` / `5% NPE` Seed inheritance), Blood Brothers skill leveling (`Lv.1 → Lv.20` with Shades & Sanguine Shades), Crystal Empowerment, Merge XP training, and Silver/Gold/Blood Pacts.
- **Raid Bosses & 5v5 PvP Simulator**: Persistent-HP Dragon/God Raid Bosses with All-Out `1.5×` strikes, Ranked Coliseum Gauntlet, and a deck-style 5v5 PvP Battle Simulator with 100-battle Monte Carlo win-rate testing.

## Run Locally
```bash
npm install
npm run dev
```

## Build for Production
```bash
npm run build
npm run preview
```

## Expand Content from the Blood Brothers Wiki
```bash
python3 scripts/sync_wiki.py "Bone Meadow" "Blackhill" "Ubo Abo Bog" "Hellfire Gorge"
```
