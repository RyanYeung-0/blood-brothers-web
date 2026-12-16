// Custom Forged Dark-Fantasy SVG Game Icons (Zero Emojis!)

export const ICONS = {
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5"/><path d="M10 20v-5h4v5"/></svg>`,
  heal: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6V4z"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 2 4 13.5h6.5L9.5 22 20 10.5h-6.5L13.5 2z"/></svg>`,
  flame: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.4 2.2c.6 3.2-1.8 5-2.6 6.8-.9 2 .4 3.4 1.6 3.4 1.3 0 2.3-1.2 2.4-2.8 2.6 1.8 4.4 4.4 4.4 7.3A6.2 6.2 0 0 1 12 23a6.2 6.2 0 0 1-6.2-6.2c0-4.3 3-8.1 6.6-14.6z"/></svg>`,
  xp: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 20 9l-8 13L4 9l8-7z"/></svg>`,
  blood: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5C8 8.5 5 11.8 5 15.5a7 7 0 0 0 14 0C19 11.8 16 8.5 12 2.5z"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>`,
  map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20V6.5z"/><path d="M9 4v13.5M15 6.5V20"/></svg>`,
  swords: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/><path d="M9.5 17.5 21 6V3h-3L6.5 14.5"/><path d="M11 19l-6-6"/><path d="M8 16l-4 4"/><path d="M5 21l-2-2"/></svg>`,
  dragon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18c2-1 4-1 6-3 1.5-1.5 1-4 3-6s5-3 7-2c-1 2-1 4-3 5 2 0 3 1 3 3-2 1-4 1-6 0-1 2-3 4-6 5-2 .5-4 0-4-2z"/><path d="M8 11 5 6l4 2 2-4 2 4"/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.8a9 9 0 0 1 0 12.4"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m22 9-6 6M16 9l6 6"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3 4 6.5v5.8c0 4.6 3.3 8.1 8 9.7 4.7-1.6 8-5.1 8-9.7V6.5L12 3z"/></svg>`,
  crown: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18zm1 2h16v2H4v-2z"/></svg>`,
  sparkles: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 14.4 9.6 22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2z"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
};

export function icon(name, cls = 'svg-ico') {
  return `<span class="${cls}" aria-hidden="true">${ICONS[name] || ''}</span>`;
}
