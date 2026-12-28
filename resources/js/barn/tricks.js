import { SCALE, stand, sit, lie, bow, beg, point, onto, rear, nose } from './moves';

/*
 * What Arti does at each spot in the barn. All furniture she touches is listed here
 * in world units, so the scene and her paws use the same numbers.
 */
export const BALE = { x: 0, y: 0.7, z: -7.7, w: 1.4, d: 1 };
export const CRATES = {
    fotos: { x: -5.53, y: 1.05, z: -3, w: 1, d: 0.88 },
    nieuws: { x: 5.8, y: 0.95, z: -6.05, w: 1, d: 0.88 },
    ranglijst: { x: 4.95, y: 0.85, z: -8.38, w: 0.98, d: 0.9 },
};
export const PODIUM = [{ x: 5.4, y: 0.45, z: -4.1, w: 0.95, d: 0.8, n: 2 }, { x: 5.4, y: 0.85, z: -3.3, w: 0.95, d: 0.8, n: 1 }, { x: 5.4, y: 0.3, z: -2.5, w: 0.95, d: 0.8, n: 3 }];

/* a point in front of something that stands turned in the barn */
const at = (o, x, z) => [o.x + x * Math.cos(o.turn) + z * Math.sin(o.turn), o.z - x * Math.sin(o.turn) + z * Math.cos(o.turn)];
export const ARCADE = { x: -5.35, z: 3.3, turn: 0.62 }, BAR = { x: 5.25, z: 3.1, turn: -0.5 };
const ARCADE_Z = 0.81, BAR_X = -0.53, BAR_Z = 0.86;

/* where she stands when she arrives, and the way she faces there */
export const STAND = {
    programma: [0, -6.55], toernooien: [0.78, -1.06], deelnemers: [-0.7, -0.236], spel: at(ARCADE, 0, ARCADE_Z), pizza: at(BAR, BAR_X, BAR_Z),
    fotos: [-4.55, -2.8], prijzen: [4.4, -4.1], nieuws: [4.68, -6.05], ranglijst: [4.9, -7.3],
};
const into = (o) => Math.atan2(Math.cos(o.turn), -Math.sin(o.turn));
const EAST = 0, NORTH = Math.PI / 2, WEST = Math.PI, SOUTH = -Math.PI / 2;

/* the player who gives her a high five: the shoulder and the hand */
export const FIVE = { person: 5, shoulder: [-1.74, 1.22, -0.32], hand: [-1.382, 0.85, -0.32] };
export const NOTE = { x: 6.53, y: 2.37, z: -6.05 };

/*
 * c: poke(spot) lets the thing react, touch(spot, paw, point) is a paw landing on something,
 *    face() the way to the camera, mouth(what), five(on), party()
 */
export function tricks(c) {
    const to = (o) => ({ x: o.x, y: o.y, z: o.z });
    const say = (p, d = 0.4, lift = 1) => ({ pose: p, d, lift });
    const look = { turn: () => c.face() };
    const paws = (P, i, f, h, a) => { const o = { ...P, paws: P.paws.map((x) => [...x]) }; o.paws[i] = [f, h, a]; return o; };
    /* lift a paw and put it back on exactly the same place */
    const tap = (P, i, spot, hit, high = 0.17, d = 0.15) => {
        const [f, h, a] = P.paws[i], up = paws(P, i, f - Math.sin(a) * high - 0.03, h + Math.cos(a) * high, a - 0.25);
        return [say(up, d, 0), { ...say(P, d * 0.75, 0), end: () => c.touch(spot, i, hit) }];
    };
    const land = (spot, hit) => ({ hold: 0.12, begin: () => { c.touch(spot, 2, hit); c.touch(spot, 3, hit); } });
    const wagSit = (o) => say(sit({ hz: 0.12, ...o }), 0.5);
    const spin = { turn: 0, full: 1, d: 1.15 };
    /* what she does when she is done, never twice the same in a row */
    const ends = [
        () => [wagSit()],
        () => [say(bow(), 0.35), { hold: 0.5, live: (P, q) => { P.h += Math.sin(q * 14) * 0.015; } }, say(stand(), 0.3), spin, look, wagSit({ hy: 0.3 })],
        () => [say(sit({ hz: 0.5 }), 0.45), say(lie({ hz: 0.1 }), 0.6)],
        () => [wagSit(), say(paws(sit({ hz: 0.15 }), 3, 0.62, 0.62, 0.5), 0.3), { hold: 0.3 }, wagSit()],
    ];
    let turn = 0;
    const finish = () => ends[turn++ % ends.length]();

    return {
        /* onto the hay bale: sing to the moon, or lie down and watch */
        programma: (n) => {
            const up = [{ turn: NORTH }, { jump: true, to: { ...to(BALE), x: n % 2 ? 0.12 : 0 }, end: () => c.poke('programma') }, say(stand({ hz: 0.5, neck: 0.1 }), 0.35), { hold: 0.7 }];
            if (n % 2) return [up, { turn: WEST }, say(lie({ hy: -1.1, hz: 0.35 }), 0.6), { hold: 2.6 }, say(lie({ hy: 0.9, hz: 0.1 }), 0.5)];
            const sing = sit({ neck: 0.3, hz: 1.05, wag: 0.2 });
            return [up, look, say(sit(), 0.5), { hold: 0.25 }, say(sing, 0.4), { hold: 1.3, live: (P, q) => { P.hz += Math.sin(q * 9) * 0.04; } }, wagSit()];
        },

        /* front paws on the table: how is the match going? */
        toernooien: (n) => {
            const hit = { y: 0.965 }, P = rear(onto((1.26 - STAND.toernooien[0]) / SCALE, 0.965 / SCALE), { hy: 0.75, hz: 0.05 }), other = { ...P, hy: -0.35, hz: 0.1 };
            return [{ turn: EAST }, say(P, 0.45), land('toernooien', hit), { hold: 0.45 }, n % 2 ? [tap(P, 3, 'toernooien', hit), tap(P, 2, 'toernooien', hit)] : [tap(P, 3, 'toernooien', hit), tap(P, 3, 'toernooien', hit)],
                say(other, 0.35, 0), { hold: 0.7 }, say(stand(), 0.4), { walk: -0.35 }, look, finish()];
        },

        /* sit next to a player and give a high five */
        deelnemers: (n) => {
            const S = sit({ hz: 0.45 }), hit = { x: FIVE.hand[0] + 0.08 };
            const reach = -(hit.x - STAND.deelnemers[0]) / SCALE, H = 1.01, P = paws(S, 3, ...onto(reach, H, Math.PI / 2)), back = paws(S, 3, reach - 0.24, H - 0.1, 1);
            const clap = [say(back, 0.22, 0), { ...say(P, 0.12, 0), end: () => c.touch('deelnemers', 3, hit) }];
            return [{ turn: WEST }, { ...say(S, 0.4), begin: () => c.five(true) }, clap, { hold: 0.18 }, n % 2 ? [clap, { hold: 0.12 }, clap] : clap, { hold: 0.35 },
                { ...say(S, 0.35), begin: () => c.five(false) }, { hold: 0.2 }, say(sit({ hy: 0.95, hz: 0.15 }), 0.4), n % 2 ? [say(stand(), 0.3), spin, look, wagSit()] : []];
        },

        /* both paws on the controls, hitting the buttons */
        spel: (n) => {
            const y = 1.142, P = rear(onto((ARCADE_Z - 0.42) / SCALE, y / SCALE, 0.5), { hz: 0.12, wag: 1 }), hit = { y }, go = (i) => tap(P, i, 'spel', hit, 0.12, 0.1);
            return [{ turn: into(ARCADE) }, say(P, 0.45), land('spel', hit), { hold: 0.3 }, (n % 2 ? [3, 3, 2, 3, 2, 2, 3] : [3, 2, 3, 2, 3, 3]).map(go), { hold: 0.3 }, say({ ...P, hy: -0.9 }, 0.3, 0), { hold: 0.5 }, say(stand(), 0.4), { walk: -0.4 }, look, finish()];
        },

        /* paws on the bar, nose to the pizza, and gone is the slice */
        pizza: (n) => {
            const y = 1.165, P = rear(onto((BAR_Z - 0.42) / SCALE, y / SCALE)), hit = { y }, wedge = [(BAR_Z - 0.35) / SCALE, 1.27 / SCALE, -0.15 / SCALE];
            const N = nose(P, ...wedge), above = { ...N, hz: N.hz + 0.35, neck: N.neck + 0.12 };
            const ask = [{ walk: -0.3 }, say(beg({ hz: 0.45 }), 0.5), { hold: 0.9, live: (Q, q) => { for (const i of [2, 3]) Q.paws[i][1] += Math.sin(q * 11 + i) * 0.04; } }, say(stand(), 0.4), { walk: 0.3 }];
            return [{ turn: into(BAR) }, n % 2 ? ask : [], say(P, 0.45), land('pizza', hit), say(above, 0.35, 0), { hold: 0.35, live: (Q, q) => { Q.hz += Math.sin(q * 26) * 0.03; } }, { ...say(N, 0.18, 0), end: () => { c.nose('pizza', wedge); c.mouth('slice'); } }, { hold: 0.1 },
                say({ ...P, hz: 0.25 }, 0.25, 0), say(stand({ hz: 0.1 }), 0.4), { walk: -0.45 }, look, { hold: 0.1 }, { ...say(sit({ hz: 0.1 }), 0.5) }, { hold: 4, live: (Q, q) => { Q.hz += Math.sin(q * 15) * 0.05; } }];
        },

        /* onto the crate for a good sniff at the photos */
        fotos: (n) => {
            const o = CRATES.fotos, f = (o.x + 6.31) / SCALE, near = (side, h) => nose(stand(), f, (h - o.y) / SCALE, side);
            const A = near(0, 1.95), B = near(n % 2 ? 0.2 : -0.2, 1.72), sniff = (P) => ({ ...say(P, 0.32, 0), end: () => { c.nose('fotos', { x: -6.31 }); c.poke('fotos'); } });
            return [{ turn: WEST }, { jump: true, to: to(o) }, sniff(A), { hold: 0.5, live: (P, q) => { P.hz += Math.sin(q * 30) * 0.02; } }, say(stand({ hz: 0.2 }), 0.25, 0), sniff(B), { hold: 0.5 }, say(stand(), 0.3, 0), look, wagSit()];
        },

        /* she won! up the podium, step by step */
        prijzen: (n) => {
            const [two, one] = PODIUM, B = beg({ hz: 0.2 });
            const joy = { hold: 1.7, live: (P, q) => { for (const i of [2, 3]) { P.paws[i][1] += 0.1 + Math.sin(q * 10 + i * 1.6) * 0.1; P.paws[i][0] += 0.05; } } };
            return [{ turn: EAST }, { jump: true, to: to(two) }, { turn: SOUTH }, { jump: true, to: to(one), end: () => { c.poke('prijzen'); c.party(); } }, look, n % 2 ? [say(sit({ hz: 0.9, neck: 0.2 }), 0.45), { hold: 0.8 }] : [say(B, 0.5), joy], wagSit()];
        },

        /* onto the crate, up against the notice board, and she brings you the news */
        nieuws: (n) => {
            const o = { ...CRATES.nieuws, x: 5.74 }, wall = (6.55 - o.x) / SCALE, h = (1.99 - o.y) / SCALE, P = rear(onto(wall, h, Math.PI / 2), { step: 0.5, hz: 0.3 }), hit = { x: 6.55 };
            const N = nose(P, (NOTE.x - o.x) / SCALE, (NOTE.y - 0.1 - o.y) / SCALE);
            return [{ turn: EAST }, { jump: true, to: to(o) }, say(P, 0.45), land('nieuws', hit), { hold: 0.2 }, n % 2 ? [tap(P, 2, 'nieuws', hit), tap(P, 3, 'nieuws', hit)] : [tap(P, 3, 'nieuws', hit)], say(N, 0.35, 0), { hold: 0.2, begin: () => { c.nose('nieuws', NOTE); c.mouth('note'); c.poke('nieuws'); } },
                say(P, 0.25, 0), say(stand(), 0.45), look, wagSit({ hz: 0.05 })];
        },

        /* a pointing dog points: there, that is the winner */
        ranglijst: (n) => [{ turn: NORTH }, { jump: true, to: to(CRATES.ranglijst) }, say(stand({ hz: 0.4, wag: 0.3 }), 0.3), { hold: 0.35 }, { ...say(point({ hz: 0.5 }), 0.35), end: () => c.poke('ranglijst') }, { hold: 1.4 },
            say(point({ hz: 0.15, hy: n % 2 ? 1.1 : -1.1 }), 0.35, 0), { hold: 0.7 }, say(stand(), 0.3), look, n % 2 ? wagSit({ hy: 0.35 }) : wagSit()],

        /* nothing to do: stretch, sit, and after a while lie down */
        home: () => [{ hold: 3.2 }, say(bow({ wag: 0.4 }), 0.6), { hold: 0.7 }, say(stand(), 0.4), { hold: 0.6 }, wagSit(), { hold: 9 }, say(lie({ hz: 0.1 }), 0.7)],
    };
}
