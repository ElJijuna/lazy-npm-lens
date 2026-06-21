#!/usr/bin/env node
import * as blessed from 'blessed';

// ─── Types ────────────────────────────────────────────────────────────────────

type Tab = 'dashboard' | 'search' | 'favorites' | 'maintainers' | 'settings';

type Section =
  | 'info'
  | 'downloads'
  | 'dependencies'
  | 'github'
  | 'bundle'
  | 'score'
  | 'vulnerabilities'
  | 'files';

interface State {
  tab: Tab;
  focus: 'left' | 'right';
  leftIndex: number;
  section: Section;
  selectedPackage: string | null;
  searchQuery: string;
  searching: boolean;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_PACKAGES = [
  'react',
  'vue',
  'lodash',
  'axios',
  'typescript',
  'next',
  'express',
  'tailwindcss',
  'vite',
  'prettier',
  'eslint',
  'zod',
  'zustand',
  'prisma',
  'drizzle-orm',
];

const SECTIONS: Section[] = [
  'info',
  'downloads',
  'dependencies',
  'github',
  'bundle',
  'score',
  'vulnerabilities',
  'files',
];

const SECTION_LABELS: Record<Section, string> = {
  info: 'Info',
  downloads: 'Downloads',
  dependencies: 'Deps',
  github: 'GitHub',
  bundle: 'Bundle',
  score: 'Score',
  vulnerabilities: 'Vulns',
  files: 'Files',
};

const TABS: Array<{ key: Tab; label: string; shortcut: string }> = [
  { key: 'dashboard', label: 'Dashboard', shortcut: '1' },
  { key: 'search', label: 'Search', shortcut: '2' },
  { key: 'favorites', label: 'Favorites', shortcut: '3' },
  { key: 'maintainers', label: 'Maintainers', shortcut: '4' },
  { key: 'settings', label: 'Settings', shortcut: '5' },
];

const MOCK_DETAIL: Record<string, string> = {
  info: [
    ' {cyan-fg}{bold}react{/bold}{/cyan-fg} {grey-fg}v18.3.1{/grey-fg}   {grey-fg}•{/grey-fg}   {grey-fg}MIT{/grey-fg}',
    '',
    ' {white-fg}A declarative, efficient, and flexible JavaScript library',
    ' for building user interfaces.{/white-fg}',
    '',
    ' {grey-fg}Maintainer{/grey-fg}  facebook',
    ' {grey-fg}Home       {/grey-fg} react.dev',
    ' {grey-fg}GitHub     {/grey-fg} github.com/facebook/react',
    ' {grey-fg}Versions   {/grey-fg} 1,643 published',
    ' {grey-fg}Tags       {/grey-fg} latest: 18.3.1   next: 19.0.0-rc.1',
  ].join('\n'),

  downloads: [
    '',
    ' {grey-fg}Weekly downloads{/grey-fg}',
    ' {cyan-fg}{bold}25,200,000{/bold}{/cyan-fg}',
    '',
    ' {grey-fg}Last 30 days{/grey-fg}',
    ' {cyan-fg}▁▂▃▄▃▅▆▇█▇▆▅▄▆▇▇█▆▅▄▃▄▅▆▇▆▅▆▇▆{/cyan-fg}  peak: 3.8M',
  ].join('\n'),

  dependencies: [
    '',
    ' {grey-fg}Total runtime deps  {/grey-fg}{cyan-fg}{bold}2{/bold}{/cyan-fg}',
    '',
    ' {cyan-fg}Dependencies (2){/cyan-fg}',
    '   loose-envify    ^1.1.0',
    '   scheduler       ^0.23.2',
    '',
    ' {grey-fg}Peer (0){/grey-fg}',
    ' {grey-fg}Dev (10){/grey-fg}',
  ].join('\n'),

  github: [
    '',
    ' {cyan-fg}{bold}github.com/facebook/react{/bold}{/cyan-fg}',
    '',
    ' {grey-fg}★ Stars{/grey-fg}  228,000   {grey-fg}⑂ Forks{/grey-fg}  46,000   {grey-fg}⚠ Issues{/grey-fg}  930',
    '',
    ' {grey-fg}Last push{/grey-fg}   Jun 19, 2026',
    ' {grey-fg}Latest rel{/grey-fg}  {green-fg}v18.3.1{/green-fg}  Dec 5, 2024',
    '',
    ' {grey-fg}Topics  {/grey-fg}{cyan-fg}#javascript  #react  #ui  #frontend{/cyan-fg}',
  ].join('\n'),

  bundle: [
    '',
    ' {grey-fg}Minified       {/grey-fg}{cyan-fg}{bold}11.5 kB{/bold}{/cyan-fg}',
    ' {grey-fg}Minified+gzip  {/grey-fg}{bold}4.4 kB{/bold}',
    '',
    ' {grey-fg}Side effects   {/grey-fg}{yellow-fg}⚠ Yes{/yellow-fg}',
    '',
    ' {grey-fg}Publish size   {/grey-fg}326 kB  (34 files)',
    ' {grey-fg}Install size   {/grey-fg}1.2 MB  (117 files)',
  ].join('\n'),

  score: [
    '',
    ' {grey-fg}Overall  {/grey-fg}{cyan-fg}{bold}85%{/bold}{/cyan-fg}',
    '',
    ' {grey-fg}Quality      {/grey-fg}{cyan-fg}████████████░░░░{/cyan-fg}  78%',
    ' {grey-fg}Popularity   {/grey-fg}{cyan-fg}████████████████{/cyan-fg}  99%',
    ' {grey-fg}Maintenance  {/grey-fg}{cyan-fg}█████████████░░░{/cyan-fg}  82%',
  ].join('\n'),

  vulnerabilities: [
    '',
    ' {green-fg}✓ No known vulnerabilities for v18.3.1{/green-fg}',
  ].join('\n'),

  files: [
    '',
    ' {grey-fg}34 files{/grey-fg}',
    '',
    '  index.js              1.2 kB',
    '  cjs/react.development.js  317 kB',
    '  cjs/react.production.js   8.0 kB',
    '  jsx-runtime.js        0.3 kB',
    '  jsx-dev-runtime.js    0.3 kB',
    '  package.json          1.1 kB',
    '  LICENSE               1.1 kB',
    '  README.md             0.7 kB',
    '  ... 26 more',
  ].join('\n'),
};

// ─── App ──────────────────────────────────────────────────────────────────────

const screen = blessed.screen({
  smartCSR: true,
  title: 'lazy-npm-lens',
  fullUnicode: true,
  forceUnicode: true,
});

const state: State = {
  tab: 'dashboard',
  focus: 'left',
  leftIndex: 0,
  section: 'info',
  selectedPackage: 'react',
  searchQuery: '',
  searching: false,
};

// ── Tab bar ───────────────────────────────────────────────────────────────────

const tabBar = blessed.box({
  top: 0,
  left: 0,
  width: '100%',
  height: 1,
  tags: true,
  style: { bg: 'black' },
});
screen.append(tabBar);

// ── Left panel ────────────────────────────────────────────────────────────────

const leftPanel = blessed.box({
  top: 1,
  left: 0,
  width: 26,
  height: '100%-3',
  border: { type: 'line' },
  style: {
    border: { fg: 'gray' },
  },
  tags: true,
  scrollable: true,
  alwaysScroll: true,
});
screen.append(leftPanel);

// ── Right panel ───────────────────────────────────────────────────────────────

const rightPanel = blessed.box({
  top: 1,
  left: 26,
  width: '100%-26',
  height: '100%-3',
  border: { type: 'line' },
  style: {
    border: { fg: 'gray' },
  },
  tags: true,
  scrollable: true,
  alwaysScroll: true,
});
screen.append(rightPanel);

// ── Status bar ────────────────────────────────────────────────────────────────

const statusBar = blessed.box({
  bottom: 0,
  left: 0,
  width: '100%',
  height: 1,
  tags: true,
  style: { bg: 'black', fg: 'gray' },
});
screen.append(statusBar);

// ─── Render functions ─────────────────────────────────────────────────────────

function renderTabBar() {
  const parts = TABS.map((t) => {
    if (t.key === state.tab) {
      return ` {black-fg}{cyan-bg} [${t.shortcut}]${t.label} {/cyan-bg}{/black-fg}`;
    }
    return ` {grey-fg}[${t.shortcut}]${t.label}{/grey-fg}`;
  });
  tabBar.setContent(
    ` {cyan-fg}{bold}lazy-npm-lens{/bold}{/cyan-fg}   ` + parts.join('  '),
  );
}

function getLeftItems(): string[] {
  switch (state.tab) {
    case 'search':
    case 'dashboard':
      return MOCK_PACKAGES;
    case 'favorites':
      return ['react', 'lodash', 'axios', 'zod', 'zustand'];
    case 'maintainers':
      return ['sindresorhus', 'tj', 'feross', 'ljharb', 'nicolo-ribaudo'];
    case 'settings':
      return ['npm Token', 'GitHub Token', 'Number Format', 'Theme'];
    default:
      return [];
  }
}

function renderLeftPanel() {
  const isFocused = state.focus === 'left';
  leftPanel.style.border.fg = isFocused ? 'cyan' : 'gray';

  const title =
    state.tab.charAt(0).toUpperCase() + state.tab.slice(1);

  const items = getLeftItems();
  const lines: string[] = [`{bold} ${title}{/bold}`, ''];

  // Search input shown when on search tab
  if (state.tab === 'search') {
    const q = state.searching
      ? `{white-fg}${state.searchQuery}{/white-fg}█`
      : `{grey-fg}${state.searchQuery || 'Type / to search...'}{/grey-fg}`;
    lines.push(` 🔍 ${q}`, '');
  }

  items.forEach((item, i) => {
    const isSelected = i === state.leftIndex;
    if (isSelected && isFocused) {
      lines.push(`{black-fg}{cyan-bg} ▶ ${item.padEnd(20)}{/cyan-bg}{/black-fg}`);
    } else if (isSelected) {
      lines.push(`{cyan-fg} ▶ ${item}{/cyan-fg}`);
    } else {
      lines.push(`{grey-fg}   ${item}{/grey-fg}`);
    }
  });

  // Section list below package list (only when a package is selected)
  if (state.selectedPackage && (state.tab === 'dashboard' || state.tab === 'search' || state.tab === 'favorites')) {
    lines.push('', '{grey-fg} ─── Sections ────{/grey-fg}', '');
    SECTIONS.forEach((s) => {
      const isActive = s === state.section;
      if (isActive && state.focus === 'right') {
        lines.push(`{black-fg}{cyan-bg} ▶ ${SECTION_LABELS[s].padEnd(16)}{/cyan-bg}{/black-fg}`);
      } else if (isActive) {
        lines.push(`{cyan-fg} ▶ ${SECTION_LABELS[s]}{/cyan-fg}`);
      } else {
        lines.push(`{grey-fg}   ${SECTION_LABELS[s]}{/grey-fg}`);
      }
    });
  }

  leftPanel.setContent(lines.join('\n'));
}

function renderRightPanel() {
  const isFocused = state.focus === 'right';
  rightPanel.style.border.fg = isFocused ? 'cyan' : 'gray';

  if (!state.selectedPackage) {
    rightPanel.setContent(
      '\n {grey-fg}Select a package from the left panel{/grey-fg}\n {grey-fg}Press Enter or click to open details{/grey-fg}',
    );
    return;
  }

  // Section tab strip
  const sectionStrip = SECTIONS.map((s) => {
    if (s === state.section) {
      return `{black-fg}{cyan-bg} ${SECTION_LABELS[s]} {/cyan-bg}{/black-fg}`;
    }
    return `{grey-fg}${SECTION_LABELS[s]}{/grey-fg}`;
  }).join('  ');

  const body = MOCK_DETAIL[state.section] ?? '';

  rightPanel.setContent(
    ` ${sectionStrip}\n {grey-fg}────────────────────────────────────────{/grey-fg}\n${body}`,
  );
}

function renderStatusBar() {
  const hints: string[] = [];

  hints.push('{grey-fg}↑↓{/grey-fg} navigate');
  hints.push('{grey-fg}Tab{/grey-fg} switch panel');

  if (state.focus === 'left') {
    hints.push('{grey-fg}Enter{/grey-fg} open');
    if (state.tab === 'favorites') {
      hints.push('{grey-fg}a{/grey-fg} add');
      hints.push('{grey-fg}x{/grey-fg} remove');
    }
    if (state.tab === 'search' || state.tab === 'dashboard') {
      hints.push('{grey-fg}/{/grey-fg} search');
    }
  } else {
    hints.push('{grey-fg}↑↓{/grey-fg} sections');
    hints.push('{grey-fg}o{/grey-fg} open browser');
  }

  hints.push('{grey-fg}1-5{/grey-fg} tabs');
  hints.push('{grey-fg}?{/grey-fg} help');
  hints.push('{grey-fg}q{/grey-fg} quit');

  statusBar.setContent('  ' + hints.join('   '));
}

function render() {
  renderTabBar();
  renderLeftPanel();
  renderRightPanel();
  renderStatusBar();
  screen.render();
}

// ─── Keyboard handling ────────────────────────────────────────────────────────

screen.key(['q', 'C-c'], () => process.exit(0));

// Tab switching
screen.key(['1'], () => { state.tab = 'dashboard'; state.leftIndex = 0; state.focus = 'left'; render(); });
screen.key(['2'], () => { state.tab = 'search'; state.leftIndex = 0; state.focus = 'left'; render(); });
screen.key(['3'], () => { state.tab = 'favorites'; state.leftIndex = 0; state.focus = 'left'; render(); });
screen.key(['4'], () => { state.tab = 'maintainers'; state.leftIndex = 0; state.focus = 'left'; render(); });
screen.key(['5'], () => { state.tab = 'settings'; state.leftIndex = 0; state.focus = 'left'; render(); });

// Panel toggle
screen.key(['tab'], () => {
  if (state.focus === 'left' && state.selectedPackage) {
    state.focus = 'right';
  } else {
    state.focus = 'left';
  }
  render();
});

// Navigation
screen.key(['up', 'k'], () => {
  if (state.focus === 'right') {
    const i = SECTIONS.indexOf(state.section);
    if (i > 0) state.section = SECTIONS[i - 1]!;
  } else {
    if (state.leftIndex > 0) state.leftIndex--;
  }
  render();
});

screen.key(['down', 'j'], () => {
  if (state.focus === 'right') {
    const i = SECTIONS.indexOf(state.section);
    if (i < SECTIONS.length - 1) state.section = SECTIONS[i + 1]!;
  } else {
    const items = getLeftItems();
    if (state.leftIndex < items.length - 1) state.leftIndex++;
  }
  render();
});

// Select package
screen.key(['enter'], () => {
  if (state.focus === 'left') {
    const items = getLeftItems();
    const name = items[state.leftIndex];
    if (name) {
      state.selectedPackage = name;
      state.section = 'info';
      state.focus = 'right';
    }
  }
  render();
});

// Escape / back
screen.key(['escape'], () => {
  if (state.searching) {
    state.searching = false;
    state.searchQuery = '';
  } else if (state.focus === 'right') {
    state.focus = 'left';
  }
  render();
});

// Search activation
screen.key(['/'], () => {
  if (state.focus === 'left' && !state.searching) {
    state.tab = 'search';
    state.searching = true;
    render();
  }
});

// Typing while searching
screen.on('keypress', (ch: string) => {
  if (!state.searching || !ch) return;
  if (ch === '\x7f' || ch === '\b') {
    state.searchQuery = state.searchQuery.slice(0, -1);
  } else if (ch.length === 1 && ch !== '/' && ch !== '\r' && ch !== '\n') {
    state.searchQuery += ch;
  }
  render();
});

// Help overlay toggle
let helpOpen = false;
let helpBox: blessed.Widgets.BoxElement | null = null;

screen.key(['?'], () => {
  if (helpOpen && helpBox) {
    helpBox.destroy();
    helpBox = null;
    helpOpen = false;
    screen.render();
    return;
  }

  helpOpen = true;
  helpBox = blessed.box({
    top: 'center',
    left: 'center',
    width: 60,
    height: 26,
    border: { type: 'line' },
    style: { border: { fg: 'cyan' }, bg: 'black' },
    tags: true,
    label: ' {cyan-fg}Keyboard Reference{/cyan-fg} ',
    content: [
      '',
      '  {grey-fg}1–5{/grey-fg}        Switch tabs',
      '  {grey-fg}Tab{/grey-fg}        Toggle left ↔ right panel',
      '  {grey-fg}↑↓ / k j{/grey-fg}  Navigate list or sections',
      '  {grey-fg}Enter{/grey-fg}      Select / open package detail',
      '  {grey-fg}/{/grey-fg}          Activate search',
      '  {grey-fg}Esc{/grey-fg}        Cancel / go back',
      '',
      '  {grey-fg}a{/grey-fg}          Add favorite / follow maintainer',
      '  {grey-fg}x{/grey-fg}          Remove favorite / unfollow',
      '  {grey-fg}f{/grey-fg}          Toggle favorite',
      '  {grey-fg}v{/grey-fg}          Version picker',
      '  {grey-fg}o{/grey-fg}          Open npm page in browser',
      '  {grey-fg}g{/grey-fg}          Open GitHub repo in browser',
      '  {grey-fg}y{/grey-fg}          Copy package name',
      '',
      '  {grey-fg}p{/grey-fg}          Push to GitHub Gist (Sync)',
      '  {grey-fg}?{/grey-fg}          Toggle this help',
      '  {grey-fg}q{/grey-fg}          Quit',
      '',
      '  {grey-fg}Config: ~/.config/lazy-npm-lens/{/grey-fg}',
      '',
      '  {grey-fg}Press ? or Esc to close{/grey-fg}',
    ].join('\n'),
  });

  screen.append(helpBox);
  screen.render();
});

// ─── Boot ─────────────────────────────────────────────────────────────────────

render();
screen.render();
