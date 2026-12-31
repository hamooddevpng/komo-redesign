"use strict";

const glyphs = {
  play: '<path d="m8 5 12 7-12 7z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M9 5v14m6-14v14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  search: '<circle cx="10.8" cy="10.8" r="5.8"/><path d="m15 15 4.5 4.5"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  home: '<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14m10-14v14M3 10h4m-4 4h4m10-4h4m-4 4h4"/>',
  tv: '<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M9 21h6"/>',
  save: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  user: '<circle cx="12" cy="8" r="3"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/>',
  compass: '<circle cx="12" cy="12" r="8"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  rewind: '<path d="M5 11a7 7 0 1 1 2 6m-2-12v6h6"/>'
};
const icon = (name) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + glyphs[name] + '</svg>';
const art = (name) => 'art/' + name;
const stories = {
  ott: [
    ['highland','Beyond the Highlands','Series','Adventure','highlands.webp','Across the ridgelines of Papua New Guinea, a mountain guide retraces a route that connects three generations.','PNG stories','60% 47%'],
    ['tide','Where the Tide Turns','Movies','Drama','coast.webp','Two siblings return to the coast and find that the place they once called home has changed with the sea.','Feature','58% 43%'],
    ['village','Every Road Home','Series','Documentary','village.jpg','A journey through the communities keeping their stories alive across the islands.','PNG stories','52% 45%'],
    ['festival','The Day We Danced','Movies','Culture','festival.webp','A portrait of the people and preparations behind a festival day.','Editors’ pick','55% 37%'],
    ['blue','The Blue Hour','Movies','Adventure','horizon.jpg','The last light of day changes everything for two travellers crossing unfamiliar ground.','Feature','70% 43%'],
    ['shore','Life Along the Shore','Series','Documentary','coast.webp','Follow the changing coastline through the seasons with the people who know it best.','Nature','30% 42%']
  ],
  komo: [
    ['movie-night','Movie Night','Movies','Bollywood','movies.avif','Browse a selection of Bollywood film, from sweeping romances to big-screen drama.','Collection','50% 56%'],
    ['after-hours','After Hours','Series','Drama','wall.avif','An evening collection of character-led stories and short-form dramas.','Collection','57% 48%'],
    ['table','The Weekend Table','Lifestyle','Food','festival.webp','From familiar favourites to new flavours, find something to share at the table.','Lifestyle','50% 39%'],
    ['way','The Long Way Round','Lifestyle','Travel','coast.webp','Take the scenic route through coastlines, communities and new conversations.','Lifestyle','48% 47%'],
    ['serial','One More Episode','Series','Drama','launch.avif','Pick a new series for the evening or get back to an episode you started.','Collection','56% 57%'],
    ['roads','Roadside Stories','Lifestyle','Travel','village.jpg','Small stops and unexpected stories from the road.','Travel','45% 42%']
  ]
};
const catalogue = Object.fromEntries(Object.entries(stories).map(([key, entries]) => [key, entries.map(
  ([id, name, format, genre, image, description, label, position]) => ({id, name, format, genre, image, description, label, position})
)]));
const main = document.querySelector('#main');
const header = document.querySelector('#header');
const mobile = document.querySelector('#mobile');
const sheet = document.querySelector('#sheet');
const sheetBody = document.querySelector('#sheet-body');
const opening = document.querySelector('#opening');
const toast = document.querySelector('#toast');
const viewLabels = { home:'Home', movies:'Movies', series:'Series', lifestyle:'Lifestyle', list:'My List' };
const defaults = {ott:{highland:48,tide:28,village:65},komo:{serial:50,way:30,'movie-night':65}};
let mode, view, items, state, slide = 0, filter = 'All', timer, toastTimer, activePlayer;
let introTimer;
let openingSequence = 0;

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* The preview remains usable when browser storage is unavailable. */ }
}
function saveState() {
  write('telikom-streaming-' + mode, state);
}
function loadLocation() {
  stopPlayer();
  if (sheet.open) sheet.close();
  if (opening.open) opening.close();
  const url = new URL(location.href);
  const nextMode = url.searchParams.get('app') === 'komo' ? 'komo' : 'ott';
  const requestedView = url.searchParams.get('view');
  view = Object.hasOwn(viewLabels, requestedView) && (requestedView !== 'lifestyle' || nextMode === 'komo') ? requestedView : 'home';
  const modeChanged = mode !== nextMode;
  if (modeChanged) {
    mode = nextMode;
    items = catalogue[mode];
    state = read('telikom-streaming-' + mode, { watch:defaults[mode], saved:[], prefs:{data:false,captions:false}, profile:false });
    slide = 0;
  }
  filter = 'All';
  document.documentElement.dataset.mode = mode;
  document.title = (mode === 'ott' ? 'Pacific Screen' : 'KOMO') + ' · Telikom Design Preview';
  render();
  window.scrollTo(0,0);
  if (modeChanged && view === 'home' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const seenKey = 'telikom-opening-' + mode;
    let seen = false;
    try {
      seen = Boolean(sessionStorage.getItem(seenKey));
      sessionStorage.setItem(seenKey,'1');
    } catch { /* The opening can still play with browser storage disabled. */ }
    if (!seen) showOpening(true);
  }
}
function href(selectedMode, selectedView) {
  return '?app=' + selectedMode + (selectedView === 'home' ? '' : '&view=' + selectedView);
}
function go(selectedMode, selectedView) {
  if (selectedMode === mode && selectedView === view) { window.scrollTo({top:0}); return; }
  history.pushState(null,'',href(selectedMode, selectedView));
  loadLocation();
}
function button(label, action, symbol, variant = 'ghost', extra = '') {
  return '<button type="button" class="' + variant + '" data-action="' + action + '" ' + extra + '>' + (symbol ? icon(symbol) : '') + label + '</button>';
}
function round(label, action, symbol, extra = '') {
  return button('', action, symbol, 'circle', 'aria-label="' + label + '" title="' + label + '" ' + extra);
}
function brand(link = true) {
  const inside = mode === 'ott'
    ? '<i class="mark" aria-hidden="true"></i><span>Pacific Screen<small>by Telikom</small></span>'
    : '<img src="' + art('komo.png') + '" alt=""><span>KOMO<small>by Telikom</small></span>';
  return link ? '<a class="brand" data-view="home" href="' + href(mode,'home') + '">' + inside + '</a>' : '<div class="brand">' + inside + '</div>';
}
function navLink(value, symbol) {
  return '<a href="' + href(mode,value) + '" data-view="' + value + '"' + (value === view ? ' aria-current="page"' : '') + '>' + (symbol ? icon(symbol) : '') + viewLabels[value] + '</a>';
}
function updateNavigation() {
  document.querySelectorAll('[data-mode]').forEach((link) => {
    if (link.tagName !== 'A') return;
    if (link.dataset.mode === mode) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  const screens = mode === 'ott' ? ['home','movies','series','list'] : ['home','movies','series','lifestyle','list'];
  header.innerHTML = brand() + '<nav class="desktop-nav" aria-label="Main navigation">' + screens.map((value) => navLink(value)).join('') +
    '</nav><div class="mast-actions">' + round('Search','search','search') + '<button class="avatar" type="button" aria-label="Profile" data-action="profile">' +
    (state.profile ? 'P' : icon('user')) + '</button></div>';
  const mobileLinks = [['home','home'],['movies','film'],['series','tv']];
  if (mode === 'komo') mobileLinks.push(['lifestyle','compass']);
  mobileLinks.push(['list','save']);
  mobile.innerHTML = mobileLinks.map(([value,symbol]) => navLink(value,symbol)).join('');
  document.querySelector('#footer').innerHTML = '<span>Telikom · Design preview</span><span class="footer-actions"><button data-action="intro">Replay opening</button>' +
    (mode === 'komo' ? '<a href="https://play.google.com/store/apps/details?id=com.release.komo" target="_blank" rel="noopener">Google Play</a>' : '') + '</span>';
}
function picture(item, lazy = true) {
  return '<img src="' + art(item.image) + '" alt="" style="object-position:' + item.position + '"' + (lazy ? ' loading="lazy"' : '') + '>';
}
function tile(item, progress) {
  return '<article class="tile"><button type="button" data-action="details" data-id="' + item.id + '" aria-label="' + item.name + '"><div class="tile-art">' +
    picture(item) + '<span class="tile-tag">' + item.label + '</span><strong>' + item.name + '</strong>' +
    (progress ? '<span class="progress" aria-label="' + progress + '% watched"><i style="width:' + progress + '%"></i></span>' : '') +
    '</div><div class="tile-caption"><span>' + item.genre + '</span><span>' + (progress ? progress + '% watched' : item.format) + '</span></div></button></article>';
}
function rail(id, title, entries, continuing = false, description = '') {
  if (!entries.length) return '';
  return '<section class="rail ' + (continuing ? 'continue' : '') + '" aria-labelledby="' + id + '-title"><div class="rail-head"><div><h2 id="' + id + '-title">' + title + '</h2>' +
    (description ? '<p>' + description + '</p>' : '') + '</div><div class="rail-actions">' +
    round('Scroll ' + title + ' left','scroll','left','data-rail="' + id + '" data-direction="-1"') +
    round('Scroll ' + title + ' right','scroll','right','data-rail="' + id + '" data-direction="1"') + '</div></div>' +
    '<div class="rail-track" id="' + id + '">' + entries.map((item) => tile(item, continuing ? state.watch[item.id] : 0)).join('') + '</div></section>';
}
function hero() {
  const features = mode === 'ott' ? [items[0],items[1],items[3]] : [items[0],items[3],items[1]];
  const item = features[slide];
  const branded = mode === 'komo' && slide === 0;
  const title = branded ? 'Good stories.<br><em>On the go.</em>' : ({
    highland:'Beyond the<br><em>Highlands</em>',
    tide:'Where the<br><em>Tide Turns</em>',
    festival:'The Day<br><em>We Danced</em>',
    way:'The Long<br><em>Way Round</em>',
    'after-hours':'After<br><em>Hours</em>'
  })[item.id];
  const image = branded ? art('wall.avif') : art(item.image);
  const copy = branded ? 'Bollywood favourites, binge-worthy series and lifestyle finds on your Telikom mobile.' : item.description;
  const id = 'data-id="' + item.id + '"';
  return '<section class="hero ' + (branded ? 'compact-theme' : '') + '">' +
    '<img class="hero-art" src="' + image + '" alt="" fetchpriority="high" style="object-position:' + item.position + '"><div class="hero-shade"></div>' +
    (branded ? '<img class="hero-person" src="' + art('viewer.avif') + '" alt="">' : '') + '<div class="hero-copy"><div class="eyebrow">' + (branded ? 'KOMO MOBILE ENTERTAINMENT' : 'FEATURED · ' + item.label) +
    '</div><h1>' + title + '</h1><div class="meta">' + (branded ? '<span>Movies</span><span>Series</span><span>Lifestyle</span>' : '<span>' + item.genre + '</span><span>' + item.format + '</span>') +
    '</div><p>' + copy + '</p><div class="actions">' + button(branded ? 'Explore movies' : 'Play preview',branded ? 'movies' : 'play',branded ? 'arrow' : 'play','primary',id) +
    button(branded ? 'View passes' : 'More info',branded ? 'plans' : 'details',branded ? '' : 'plus','ghost',id) + '</div></div><div class="featured-pager" aria-label="Featured selections">' +
    round('Previous featured selection','feature-prev','left') + '<span class="slide-count"><strong>0' + (slide + 1) + '</strong> / 03</span>' +
    round('Next featured selection','feature-next','right') + '</div></section>';
}
function home() {
  const watched = Object.keys(state.watch).map((id) => items.find((item) => item.id === id)).filter(Boolean);
  return hero() + '<div class="content">' +
    rail('continue','Continue watching',watched,true) +
    rail('featured',mode === 'ott' ? 'Explore the catalogue' : 'Popular on KOMO',items,false) +
    (mode === 'ott' ? rail('local-stories','Stories from PNG',items.filter((item) => ['highland','village','festival','shore'].includes(item.id)),false) : rail('lifestyle','Food, travel & lifestyle',items.filter((item) => item.format === 'Lifestyle'))) +
    (mode === 'komo' ? '<aside class="device-panel"><div><h2>Find your KOMO pass</h2><p>Explore Entry and Monthly access.</p></div>' + button('Compare passes','plans','arrow') + '</aside>' : '') +
    '</div>';
}
function browse() {
  const saved = view === 'list';
  const group = items.filter((item) => saved ? state.saved.includes(item.id) : item.format === viewLabels[view]);
  const filters = ['All',...new Set(group.map((item) => item.genre))];
  const selection = group.filter((item) => filter === 'All' || item.genre === filter);
  return '<section class="content catalog"><h1>' + viewLabels[view] + '</h1>' +
    (filters.length > 1 && !saved ? '<div class="pills" aria-label="Filter titles">' + filters.map((name) => button(name,'filter','','','data-filter="' + name + '" aria-pressed="' + (name === filter) + '"')).join('') + '</div>' : '') +
    (selection.length ? '<div class="grid">' + selection.map((item) => tile(item)).join('') + '</div>' : '<div class="empty"><p>Save a title from its details to see it here.</p>' + button('Browse movies','movies','arrow','primary') + '</div>') + '</section>';
}
function render() {
  updateNavigation();
  main.innerHTML = view === 'home' ? home() : browse();
}
function notice(message) {
  toast.textContent = message;
  toast.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('on'),2200);
}
function dialog(content) {
  stopPlayer();
  sheetBody.innerHTML = round('Close','close','x').replace('class="circle"','class="circle sheet-close"') + content;
  if (!sheet.open) sheet.showModal();
}
function details(item) {
  const saved = state.saved.includes(item.id);
  const id = 'data-id="' + item.id + '"';
  dialog('<img class="sheet-art" src="' + art(item.image) + '" style="object-position:' + item.position + '" alt=""><div class="sheet-copy"><h2 id="dialog-title">' + item.name +
    '</h2><div class="meta"><span>' + item.format + '</span><span>' + item.genre + '</span></div><p>' + item.description + '</p><div class="actions">' +
    button(state.watch[item.id] ? 'Resume preview' : 'Play preview','play','play','primary',id) +
    button(saved ? 'Saved to My List' : 'Add to My List','save',saved ? 'check' : 'plus','ghost',id + ' aria-pressed="' + saved + '"') + '</div></div>');
}
function plans() {
  dialog('<div class="sheet-copy"><h2 id="dialog-title">KOMO passes</h2><p>Choose which pass to explore in the preview.</p><div class="plans">' +
    '<article class="plan"><h3>Entry</h3><p>Food, travel and lifestyle programmes.</p>' + button('Explore Entry','choose-pass','','ghost','data-pass="Entry"') + '</article>' +
    '<article class="plan"><h3>Monthly</h3><p>30-day access to movies, series and lifestyle.</p>' + button('Explore Monthly','choose-pass','','primary','data-pass="Monthly"') + '</article>' +
    '</div></div>');
}
function profile() {
  dialog('<div class="sheet-copy"><h2 id="dialog-title">' + (state.profile ? 'Preview profile' : 'Your profile') + '</h2><p>' +
    (state.profile ? 'Preferences apply to this browser preview.' : (mode === 'komo' ? 'KOMO uses a Telikom mobile number for sign-in. ' : '') + 'Open a demo profile to explore the account screen.') +
    '</p>' + (state.profile ? '<div class="prefs"><label><input type="checkbox" data-pref="data"' + (state.prefs.data ? ' checked' : '') + '> Reduce preview motion</label>' +
    '<label><input type="checkbox" data-pref="captions"' + (state.prefs.captions ? ' checked' : '') + '> Show captions in preview</label></div>' +
    button('Sign out','sign-out','','ghost') : button('Use demo profile','sign-in','arrow','primary')) + '</div>');
}
function search() {
  dialog('<div class="sheet-copy"><h2 id="dialog-title">Search</h2><label class="field-label" for="query">Titles and genres</label><input class="field" type="search" id="query" placeholder="Try travel or drama" autocomplete="off"><div id="results"></div></div>');
  const input = document.querySelector('#query');
  input.focus();
  showResults(input.value);
}
function showResults(query) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = items.filter((item) => terms.every((term) => (item.name + ' ' + item.genre + ' ' + item.format).toLowerCase().includes(term)));
  document.querySelector('#results').innerHTML = matches.length ? '<div class="grid">' + matches.map((item) => tile(item)).join('') + '</div>' : '<p role="status">No titles found.</p>';
}
function stopPlayer() {
  clearInterval(timer);
  activePlayer = null;
}
function setPlayer(seconds) {
  if (!activePlayer) return;
  const player = activePlayer;
  player.seconds = Math.max(0,Math.min(20,seconds));
  document.querySelector('#seek').value = player.seconds;
  document.querySelector('#clock').textContent = '0:' + String(Math.floor(player.seconds)).padStart(2,'0') + ' / 0:20';
  state.watch[player.item.id] = Math.round(player.seconds * 5);
  saveState();
  if (player.seconds === 20 && player.playing) togglePlayer();
}
function togglePlayer() {
  if (!activePlayer) return;
  const player = activePlayer;
  if (!player.playing && player.seconds >= 20) setPlayer(0);
  player.playing = !player.playing;
  const control = document.querySelector('#transport');
  control.innerHTML = icon(player.playing ? 'pause' : 'play');
  control.setAttribute('aria-label',player.playing ? 'Pause motion preview' : 'Play motion preview');
  document.querySelector('.player').classList.toggle('paused',!player.playing || (state.profile && state.prefs.data));
  clearInterval(timer);
  if (player.playing) timer = setInterval(() => setPlayer(player.seconds + 0.25),250);
}
function play(item) {
  dialog('<div class="player paused">' + picture(item,false) + '<span class="player-label">' + (state.profile && state.prefs.captions ? 'Silent preview · ' + item.name : 'Silent motion preview') +
    '</span></div><div class="sheet-copy"><h2 id="dialog-title">' + item.name + '</h2><div class="player-controls">' +
    round('Play motion preview','transport','play','id="transport"') + round('Restart preview','restart','rewind') +
    '<input id="seek" type="range" min="0" max="20" step="0.25" value="0" aria-label="Seek preview"><span id="clock" class="clock"></span></div></div>');
  activePlayer = { item, playing:false, seconds:0 };
  setPlayer((state.watch[item.id] ?? 0) / 5);
  togglePlayer();
}
const KOMO_GRID = 16;
const komoTiles = new Promise((resolve) => {
  const image = new Image();
  const size = KOMO_GRID * 20;
  image.onload = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext('2d');
      // Crop to the white K and bird in the supplied KOMO icon.
      const unit = image.naturalWidth / 480;
      context.drawImage(image,90 * unit,78 * unit,332 * unit,332 * unit,0,0,size,size);
      const pixels = context.getImageData(0,0,size,size);
      const occupancy = new Float64Array(KOMO_GRID ** 2);
      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          const index = (y * size + x) * 4;
          const lowest = Math.min(pixels.data[index],pixels.data[index + 1],pixels.data[index + 2]);
          const alpha = Math.min(pixels.data[index + 3],Math.max(0,(lowest - 158) * 3));
          pixels.data[index + 3] = alpha;
          const cell = Math.floor(y / 20) * KOMO_GRID + Math.floor(x / 20);
          occupancy[cell] += alpha / 255;
        }
      }
      context.putImageData(pixels,0,0);
      const cells = Array.from(occupancy.entries())
        .filter(([, coverage]) => coverage > 8)
        .map(([index]) => ({column:index % KOMO_GRID,row:Math.floor(index / KOMO_GRID)}));
      resolve({mask:canvas.toDataURL(),cells});
    } catch { resolve(null); }
  };
  image.onerror = () => resolve(null);
  image.src = art('komo.png');
});

function ottOpeningArt() {
  let frames = '';
  let mosaic = '';
  for (let index = 0; index < 36; index += 1) {
    const item = items[(index * 5 + Math.floor(index / 6)) % items.length];
    const column = index % 6;
    const row = Math.floor(index / 6);
    const angle = index * 2.39996;
    const horizontal = Math.cos(angle) * (38 + index % 7 * 4);
    const vertical = Math.sin(angle) * (32 + index % 5 * 6);
    const rotation = (index % 2 ? 1 : -1) * (17 + index % 12);
    const cell = '<img src="' + art(item.image) + '" alt="">';
    mosaic += cell;
    frames += '<div class="flight-frame" style="--col:' + column + ';--row:' + row + ';--from-x:' + horizontal + 'vw;--from-y:' + vertical +
      'vh;--tilt:' + rotation + 'deg;--delay:' + ((column + row) * .045 + index % 4 * .032) + 's">' + cell + '</div>';
  }
  return '<div class="opening-grid" aria-hidden="true">' + frames + '</div><div class="opening-mosaic" aria-hidden="true">' + mosaic + '</div>';
}

function buildKomoOpening(stage, stencil) {
  const mosaic = stage.querySelector('.komo-stroke');
  mosaic.style.setProperty('--stencil','url("' + stencil.mask + '")');
  mosaic.style.setProperty('--cols',KOMO_GRID);
  const scalePosition = (cell) => (100 * cell / (KOMO_GRID - 1)).toFixed(5) + '%';
  mosaic.innerHTML = stencil.cells.map(({column,row}, index) => {
    const item = items[(column * 5 + row * 3) % items.length];
    const angle = index * 2.39996;
    const x = Math.cos(angle) * (23 + index % 11 * 2.3);
    const y = Math.sin(angle) * (24 + index % 13 * 2.1);
    const rotation = ((index % 2 ? 1 : -1) * (12 + index % 15)) + 'deg';
    const delay = column * .033 + row * .013 + index % 7 * .023;
    const style = '--column:' + column + ';--row:' + row + ';--mask-x:' + scalePosition(column) + ';--mask-y:' + scalePosition(row) +
      ';--from-x:' + x.toFixed(2) + 'vw;--from-y:' + y.toFixed(2) + 'vh;--tilt:' + rotation + ';--delay:' + delay.toFixed(3) + 's';
    const cell = '<img src="' + art(item.image) + '" alt="" style="object-position:' + item.position + '">';
    return '<div class="komo-tile" style="' + style + '"><div class="komo-tile-flight">' + cell + '</div><div class="komo-tile-landed">' + cell + '</div></div>';
  }).join('');
}

function showOpening(automatic) {
  clearTimeout(introTimer);
  const sequence = ++openingSequence;
  const isKomo = mode === 'komo';
  const currentMode = mode;
  const artwork = isKomo ? '<div class="komo-stroke" aria-hidden="true"></div>' : ottOpeningArt();
  document.querySelector('#opening-body').innerHTML = '<div class="opening-stage opening-' + currentMode + '">' +
    '<div class="opening-light" aria-hidden="true"></div>' + artwork + '<div class="opening-brand">' + brand(false) + '</div>' +
    button('Skip opening','close-intro','arrow','ghost intro-done') + '</div>';
  if (!opening.open) opening.showModal();
  if (isKomo) {
    komoTiles.then((stencil) => {
      if (stencil && openingSequence === sequence && opening.open) {
        buildKomoOpening(opening.querySelector('.opening-stage'),stencil);
      }
    });
  }
  if (automatic) introTimer = setTimeout(() => {
    if (openingSequence === sequence && opening.open) opening.close();
  },isKomo ? 4950 : 4400);
}
document.addEventListener('click',(event) => {
  const link = event.target.closest('a[data-mode],a[data-view]');
  if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    go(link.dataset.mode ?? mode,link.dataset.view ?? 'home');
    return;
  }
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const item = items.find((entry) => entry.id === control.dataset.id);
  switch (control.dataset.action) {
    case 'intro': showOpening(false); break;
    case 'close-intro': opening.close(); break;
    case 'movies': if (sheet.open) sheet.close(); go(mode,'movies'); break;
    case 'search': search(); break;
    case 'plans': plans(); break;
    case 'choose-pass':
      notice(control.dataset.pass + ' pass selected for preview');
      sheet.close();
      go(mode,control.dataset.pass === 'Entry' ? 'lifestyle' : 'movies');
      break;
    case 'profile': profile(); break;
    case 'sign-in':
    case 'sign-out':
      state.profile = control.dataset.action === 'sign-in';
      saveState();
      updateNavigation();
      profile();
      break;
    case 'details': if (item) details(item); break;
    case 'play': if (item) play(item); break;
    case 'transport': togglePlayer(); break;
    case 'restart': setPlayer(0); break;
    case 'close': sheet.close(); break;
    case 'save':
      if (!item) break;
      if (state.saved.includes(item.id)) {
        state.saved = state.saved.filter((id) => id !== item.id);
        notice('Removed from My List');
      } else {
        state.saved.push(item.id);
        notice('Added to My List');
      }
      saveState();
      details(item);
      sheet.querySelector('[data-action="save"]').focus();
      if (view === 'list') main.innerHTML = browse();
      break;
    case 'feature-prev':
    case 'feature-next': {
      const change = control.dataset.action === 'feature-next' ? 1 : -1;
      slide = (slide + change + 3) % 3;
      main.querySelector('.hero').outerHTML = hero();
      main.querySelector('[data-action="' + control.dataset.action + '"]').focus({preventScroll:true});
      break;
    }
    case 'scroll': {
      const track = document.getElementById(control.dataset.rail);
      track.scrollBy({left:Math.round(track.clientWidth * .8) * Number(control.dataset.direction),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
      break;
    }
    case 'filter':
      filter = control.dataset.filter;
      main.innerHTML = browse();
      main.querySelector('[aria-pressed="true"]').focus();
      break;
  }
});
document.addEventListener('input',(event) => {
  if (event.target.id === 'query') showResults(event.target.value);
  if (event.target.id === 'seek') setPlayer(Number(event.target.value));
});
document.addEventListener('change',(event) => {
  if (!event.target.dataset.pref) return;
  state.prefs[event.target.dataset.pref] = event.target.checked;
  saveState();
  notice('Preference saved');
});
sheet.addEventListener('close',() => {
  if (activePlayer) {
    stopPlayer();
    if (view === 'home') main.innerHTML = home();
  }
});
opening.addEventListener('close',() => { if (!opening.open) clearTimeout(introTimer); });
window.addEventListener('popstate',loadLocation);
loadLocation();
