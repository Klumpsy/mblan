import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { createMoves, HIP, shoulder } from './moves';
import { ARCADE, BALE, CRATES, PODIUM, STAND, tricks } from './tricks';

const boxes = [BALE, ...Object.values(CRATES), ...PODIUM];

function dog() {
    const arti = new T.Group(), neck = new T.Group(), head = new T.Group(), tail = new T.Group();
    arti.scale.setScalar(0.8);
    neck.position.set(0.34, 0.88, 0); head.position.set(0.24, 0.34, 0); head.scale.setScalar(1.24);
    neck.add(head); arti.add(neck, tail);
    const legs = [[HIP[0], -1], [HIP[0], 1], [0.34, -1], [0.34, 1]].map(([x, s]) => { const g = new T.Group(); g.position.set(x, 0.66, s * 0.105); g.add(new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 0, 0], 3)), new T.MeshStandardMaterial())); arti.add(g); return g; });
    return createMoves({ arti, legs, neck, head, tail, ears: [new T.Group(), new T.Group()] });
}

/* play a trick from start to end and look at every frame */
function play(spot, n, look = () => {}) {
    const E = dog(), log = { touches: [], noses: [], low: 0, off: 0 };
    const c = { poke() {}, five() {}, party() {}, mouth() {}, face: () => -1.1, touch: (s, i, hit) => log.touches.push([i, hit, E.paw(i), E.pose]), nose: (s, p) => log.noses.push([p, E.nosePoint(), { ...E.b }]) };
    const list = tricks(c)[spot](n), [x, z] = STAND[spot] || [0, 3.6];
    E.reset(x, 0, z, 0); E.play(list);
    let t = 0;
    while (E.busy && t < 40) { t += 1 / 60; E.act(1 / 60, t); look(E, t); }
    return { E, log, t };
}
const top = (x, z) => Math.max(0, ...boxes.filter((o) => Math.abs(x - o.x) <= o.w / 2 && Math.abs(z - o.z) <= o.d / 2).map((o) => o.y));

describe('Arti in the barn', () => {
    const spots = [...Object.keys(STAND), 'home'];
    for (const spot of spots) for (const n of [0, 1]) {
        it(`${spot} ${n + 1}: paws never go through the floor or a crate, and she ends standing on something`, () => {
            const { E, t } = play(spot, n, (E) => { for (let i = 0; i < 4; i++) { const p = E.paw(i); expect(p.y, `${spot} paw ${i}`).toBeGreaterThan(E.b.y > 0.02 ? -0.03 : -0.025); } });
            expect(t).toBeLessThan(39);
            const low = [0, 1, 2, 3].map((i) => E.paw(i));
            for (const p of low) expect(Math.abs(p.y - top(p.x, p.z)), `${spot} ends at ${p.toArray().map((v) => v.toFixed(2))}`).toBeLessThan(0.03);
        });
    }
    for (const spot of ['toernooien', 'deelnemers', 'spel', 'pizza', 'nieuws']) for (const n of [0, 1]) {
        it(`${spot} ${n + 1}: every tap really touches`, () => {
            const { log } = play(spot, n);
            expect(log.touches.length).toBeGreaterThan(1);
            for (const [i, hit, p] of log.touches) for (const k in hit) expect(Math.abs(p[k] - hit[k]), `paw ${i} ${k} ${p[k].toFixed(3)} for ${hit[k]}`).toBeLessThan(0.02);
        });
    }
    it('her legs come over the edge of a table, not through it', () => {
        // the front edge as she sees it: how far ahead, how high
        const edge = { toernooien: [(1.2 - STAND.toernooien[0]) / 0.8, 0.965 / 0.8], spel: [(0.81 - 0.564) / 0.8, 1.06 / 0.8], pizza: [(0.86 - 0.475) / 0.8, 1.165 / 0.8] };
        for (const spot in edge) for (const n of [0, 1]) for (const [i, , , P] of play(spot, n).log.touches) {
            const [x, y] = shoulder(P), [f, h] = P.paws[i], [ef, eh] = edge[spot];
            expect(y + ((h - y) * (ef - x)) / (f - x), `${spot} leg at the edge`).toBeGreaterThan(eh);
        }
    });
    it('her nose reaches the photos and the note', () => {
        for (const spot of ['fotos', 'nieuws']) for (const n of [0, 1]) {
            const { log } = play(spot, n);
            expect(log.noses.length).toBeGreaterThan(0);
            for (const [hit, p] of log.noses) expect(Math.abs(p.x - hit.x), `${spot} nose ${p.x.toFixed(3)} for ${hit.x}`).toBeLessThan(0.08);
        }
    });
    it('takes the slice from the pizza', () => {
        const { log } = play('pizza', 0), [[f, h, side], p, b] = log.noses[0];
        const forward = (p.x - b.x) * Math.cos(b.yaw) - (p.z - b.z) * Math.sin(b.yaw);
        expect(Math.abs(forward / 0.8 - f)).toBeLessThan(0.1);
        expect(Math.abs(p.y / 0.8 - h)).toBeLessThan(0.1);
        expect(ARCADE.turn).toBe(0.62); expect(side).toBeLessThan(0);
    });
    it('walks without sliding: a paw on the floor stays put', () => {
        for (const speed of [1.5, 3, 6.4]) {
            const E = dog(); E.reset(0, 0, 0, 0); let worst = 0, last = null;
            for (let i = 0; i < 240; i++) {
                E.b.x += speed / 60; E.move(1 / 60, i / 60, speed);
                const p = [0, 1, 2, 3].map((k) => E.paw(k));
                if (last && i > 60) p.forEach((q, k) => { if (q.y < 0.004 && last[k].y < 0.004) worst = Math.max(worst, Math.abs(q.x - last[k].x)); });
                last = p;
            }
            expect(worst, `speed ${speed}`).toBeLessThan(0.03);
        }
    });
});
