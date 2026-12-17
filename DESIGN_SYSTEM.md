# Blood Codex — Design System v1

The single visual language for every screen. Source: [`src/styles/design-system.css`](src/styles/design-system.css); screen compositions live in [`src/styles/screens.css`](src/styles/screens.css).

## Principles
1. **It's a game, not a webpage.** Every surface is a physical object: leather, brass, parchment, stone, arcane light. No plain boxes, no `<select>`, no prose walls, no emojis.
2. **Art first.** Units are shown as art (card, medallion, pedestal), never just names. Use real assets from `public/art/`.
3. **One hero action per screen.** A single `.ds-btn--hero` (FIGHT!, EVOLVE, SUMMON). Everything else is `--iron` or `--sm`.
4. **Numbers are rewards.** Use `.ds-num` / Cinzel for stats, animate changes (count-up, glow).
5. **Rarity is color.** Always via `--ds-r-*` / `.ds-r-*`, never ad-hoc.

## Tokens
| Group | Tokens |
|---|---|
| Palette | `--ds-void` `--ds-leather-1/2` `--ds-brass(-hi/-lo)` `--ds-blood(-hi/-lo)` `--ds-parch(-hi/-lo)` `--ds-ivory` `--ds-ink` `--ds-mute` `--ds-arcane` `--ds-venom` |
| Rarity | `--ds-r-common` `uncommon` `rare` `epic` `legendary` `mythic` |
| Type | `--ds-font-title` (Cinzel) `--ds-font-body`; `--ds-t-hero/h1/h2/body/label` |
| Space | `--ds-s1`…`--ds-s5` |
| Radius / depth | `--ds-r-sm/md/lg`, `--ds-depth-1/2/3`, `--ds-ease-pop` |

## Components
| Class | Use |
|---|---|
| `.ds-frame` | Leather panel with brass rim + rivets — default container |
| `.ds-parchment` | Lore, quest text, NPC dialogue |
| `.ds-plate` | Engraved section banner / screen title |
| `.ds-label`, `.ds-num` | Small caps label; stat numbers |
| `.ds-btn` + `--blood` `--iron` `--hero` `--sm` `--pulse` | Buttons |
| `.ds-chip` | Currency / status pill |
| `.ds-medallion` (`--rc` ring) | Round portrait for pickers, paths, avatars |
| `.ds-pedestal` | Unit standing on a stone base (squads, arena) |
| `.ds-card` (`__art __name __stars __ribbon`, `--ghost`) | Collectible card |
| `.ds-meter > i` | Progress / HP / league bar |

## Screen patterns
- **VS Arena (Coliseum):** league crest + meter → rival medallion picker → face-off (champion vs mirrored rival, pulsing VS, verdict) → power bar → squads on pedestals → hero FIGHT!.
- **Evolution Altar:** rotating arcane circle; `Spawn + Seed ➜ Result` cards; evolution path of medallions; stat before/after bars; 8-slot Perfect Evolution tracker.
- **Ceremonies (summon, evolve):** fullscreen overlay, staged classes (`stage-in → merge → flash → reveal → out`), tap to skip, sfx on each stage.

## Rules for new screens
- Compose from `ds-*` components; add only layout classes in `screens.css` with a screen prefix (`vs-`, `evo-`, …).
- Image URLs must be relative (`./art/...`) and set inline or via a CSS var — the site is served from a sub-path.
- Check at 375px width.
