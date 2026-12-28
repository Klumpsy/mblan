import { pet } from '../bark';
import { countdownParts } from '../edition-countdown';

/** The page around the barn: texts, panels, photos. The 3D lives in scene.js. */
const $ = (id) => document.getElementById(id);
const editions = JSON.parse($('editions').textContent);
const body = document.body;
const SEEN = 'mblan.binnen';
const member = body.dataset.member === '1'; // only approved members get inside

let edition = editions[0];
let barn = null; // the 3D scene, or the flat stand-in
let current = null;
let photo = 0;
let timer = null;

const remember = () => { try { localStorage.setItem(SEEN, '1'); } catch { /* private mode */ } };
const known = () => { try { return localStorage.getItem(SEEN) === '1'; } catch { return false; } };

/* ---------- outside: which edition ---------- */
function showCopy() {
    clearInterval(timer);
    $('copy').replaceChildren($(`copy-${edition.key}`).content.cloneNode(true));
    const box = $('copy').querySelector('.cd');
    if (!box) return;
    const target = new Date(box.dataset.target).getTime();
    const tick = () => {
        const p = countdownParts(target, Date.now());
        box.innerHTML = [[p.days, 'dagen'], [p.hours, 'uur'], [p.minutes, 'min'], [p.seconds, 'sec']]
            .map(([n, label]) => `<div><b>${n}</b><span>${label}</span></div>`).join('');
    };
    tick();
    timer = setInterval(tick, 1000);
}

function paint() {
    for (const [k, v] of Object.entries(edition.css)) body.style.setProperty(k, v);
}

function choose(key) {
    if (!barn || key === edition.key || body.classList.contains('swap')) return;
    edition = editions.find((e) => e.key === key);
    document.querySelectorAll('[data-y]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.y === key));
    body.classList.add('swap');
    barn.setWorld(key);
    setTimeout(() => { paint(); showCopy(); body.classList.remove('swap'); }, 430);
}

/* ---------- inside: panels ---------- */
function fillPanel(id) {
    const source = $(id);
    $('pt').textContent = source.dataset.title;
    $('pb').replaceChildren(source.content.cloneNode(true));
    $('panel').querySelector('.body').scrollTop = 0;
    $('panel').classList.toggle('tall', id === 'p-login');
    $('panel').classList.add('on');
}

function open(spot) {
    current = spot;
    barn.pause(false);
    barn.light(null);
    barn.focus(spot);
    $('gal').classList.remove('on');
    $('bar').querySelectorAll('[data-s]').forEach((b) => {
        b.dataset.s === spot ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current');
    });
    const wall = spot === 'fotos';
    barn.setPanel(!wall);
    if (wall) {
        $('panel').classList.remove('on');
        setTimeout(() => current === 'fotos' && openGallery(), barn.flat ? 0 : 1500);
    } else {
        fillPanel(`p-${edition.key}-${spot}`);
    }
}

function close() {
    current = null;
    $('panel').classList.remove('on');
    if (!member) return;
    barn.pause(false);
    barn.light(null);
    barn.focus(null);
    barn.setPanel(false);
    ['gal', 'one'].forEach((id) => $(id).classList.remove('on'));
    $('bar').querySelectorAll('[data-s]').forEach((b) => b.removeAttribute('aria-current'));
}

function login() {
    if (body.dataset.mode === 'in') barn?.setPanel(true);
    fillPanel('p-login');
}

/* ---------- photos ---------- */
function openGallery() {
    const list = edition.gallery;
    $('gt').textContent = list.length ? `${list.length} foto's van ${edition.name}` : '';
    [$('wall').textContent, $('wall').href] = edition.wall;
    $('grid').replaceChildren(...list.map((p, i) => {
        const b = document.createElement('button');
        const img = new Image();
        b.type = 'button';
        b.dataset.i = i;
        b.setAttribute('aria-label', p.text ? `Open foto: ${p.text}` : `Open foto ${i + 1}`);
        img.loading = 'lazy';
        img.decoding = 'async';
        img.alt = '';
        img.src = p.small;
        b.append(img);
        return b;
    }));
    if (!list.length) {
        const p = document.createElement('p');
        p.className = 'none';
        p.textContent = `Er staan nog geen foto's van ${edition.name} op de site.`;
        $('grid').append(p);
    }
    $('gal').classList.add('on');
    // Nothing moves behind the photos, so the 3D can rest.
    setTimeout(() => current === 'fotos' && barn.pause(true), 800);
}

function showPhoto(i) {
    const list = edition.gallery;
    photo = (i + list.length) % list.length;
    const item = list[photo];
    const next = new Image();
    const wait = $('one').classList.contains('on') ? 200 : 0;
    $('one').classList.add('load', 'on');
    next.src = item.big;
    next.decode().catch(() => {}).then(() => setTimeout(() => {
        if (list[photo] !== item) return;
        $('big').src = item.big;
        $('big').alt = item.text || '';
        $('one').classList.remove('load');
    }, wait));
    $('cnt').textContent = [item.text, `${photo + 1} van ${list.length}`].filter(Boolean).join(' · ');
}

/* ---------- wiring ---------- */
document.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.id === 'arti') { pet(t); barn?.bark(); }
    else if (t.dataset.y) choose(+t.dataset.y);
    else if (t.hasAttribute('data-enter')) { $('panel').classList.remove('on'); if (member) barn?.enter(); }
    else if (t.id === 'login' || t.hasAttribute('data-login-open')) login();
    else if (t.id === 'px' || t.id === 'gx') barn ? close() : $('panel').classList.remove('on');
    else if (t.closest('#bar')) {
        if (t.dataset.s) open(t.dataset.s);
        else { close(); barn.leave(); }
    } else if (t.classList.contains('ed')) {
        const on = t.getAttribute('aria-pressed') === 'true';
        $('pb').querySelectorAll('.ed').forEach((b) => b.setAttribute('aria-pressed', !on && b === t));
        barn.light(on ? null : +t.dataset.k);
        barn.focus(on ? 'prijzen' : `kast${t.dataset.k}`);
    } else if (t.dataset.i) showPhoto(+t.dataset.i);
});

$('one')?.addEventListener('click', (e) => {
    const c = e.target.classList;
    if (c.contains('p')) showPhoto(photo - 1);
    else if (c.contains('n')) showPhoto(photo + 1);
    else if (e.target.id !== 'big') $('one').classList.remove('on');
});

addEventListener('keydown', (e) => {
    if ($('one')?.classList.contains('on')) {
        if (e.key === 'ArrowRight') showPhoto(photo + 1);
        if (e.key === 'ArrowLeft') showPhoto(photo - 1);
        if (e.key === 'Escape') $('one').classList.remove('on');
    } else if (e.key === 'Escape' && barn) {
        if (current || $('panel').classList.contains('on')) close();
        else barn.leave();
    }
});

/* ---------- start ---------- */
const onMode = (mode) => { body.dataset.mode = mode; };
const onMove = (inside, goal) => { if (inside) { remember(); if (goal) setTimeout(() => open(goal), 900); } };

/** Same page without WebGL2: still pictures instead of the scene. */
function flatBarn() {
    body.classList.add('flat');
    const go = (inside) => {
        body.classList.toggle('flat-in', inside);
        onMode(inside ? 'in' : 'out');
        onMove(inside, null);
    };
    const nothing = () => {};
    return { flat: true, setWorld: nothing, focus: nothing, setPanel: nothing, pause: nothing, light: nothing, bark: nothing, enter: () => go(true), leave: () => go(false), jumpIn: () => go(true) };
}

async function boot() {
    if (!editions.length) return flatBarn();
    if (!document.createElement('canvas').getContext('webgl2')) return flatBarn();
    try {
        const { startBarn } = await import('./scene');
        return startBarn({ holder: $('scene'), snap: $('snap'), dog: $('arti'), spots: $('spots'), editions, onSpot: open, onMode, onMove, canEnter: member });
    } catch (error) {
        console.error(error);
        $('scene').replaceChildren();
        return flatBarn();
    }
}

if (editions.length) showCopy();
if (body.dataset.login === '1') login();
boot().then((b) => {
    barn = b;
    const back = new URLSearchParams(location.search).has('binnen');
    if (!member) return;
    // The first time you walk in through the door, after that you know the way.
    if (known()) barn.jumpIn();
    else if (back) barn.enter();
});
