import * as T from 'three';

/*
 * How Arti moves. Every paw has a target (the floor, a table edge, a wall) and the
 * legs bend to reach it, so she really stands on things and really touches them.
 *
 * Units are "dog units" (her own scale). A pose lives in a flat side view:
 *   f = forward, h = up, seen from the point on the floor under her belly.
 * Legs: 0 and 1 are the hind legs (left, right), 2 and 3 the front legs.
 */
export const SCALE = 0.8;
export const HIP = [-0.43, 0.66];
const SPINE = 0.77; // hip to shoulder
const NECK = [0.34, 0.88];
const HEAD = [0.58 - NECK[0], 1.22 - NECK[1]];
const NOSE = 0.43;
const SOLE = 0.07; // ankle height above the sole
const STRETCH = 1.18;

const HIND = { knee: [-0.075 * STRETCH, -0.37], ankle: [-0.04 * STRETCH, -0.59], side: -1 };
const FRONT = { knee: [0.005 * STRETCH, -0.33], ankle: [0.02 * STRETCH, -0.59], side: 1 };
const REST = [HIP[0] + HIND.ankle[0], HIP[0] + HIND.ankle[0], 0.34 + FRONT.ankle[0], 0.34 + FRONT.ankle[0]];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const turned = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

/* ---------- poses ---------- */
const feet = (hind = 0) => [[REST[0] + hind, SOLE, 0], [REST[1] + hind, SOLE, 0], [REST[2], SOLE, 0], [REST[3], SOLE, 0]];
const base = { f: HIP[0], h: HIP[1], p: 0, neck: 0, hy: 0, hz: 0, fold: 1, wag: 1, tail: 0 };
const make = (o, paws = feet()) => ({ ...base, ...o, paws });

export const stand = (o) => make(o);
export const sit = (o) => make({ f: -0.36, h: 0.18, p: 0.62, neck: -0.35, fold: 0.42, wag: 0.7, ...o }, [[-0.2, SOLE, 0], [-0.2, SOLE, 0], [0.29, SOLE, 0], [0.29, SOLE, 0]]);
export const lie = (o) => make({ f: -0.36, h: 0.18, p: 0.03, fold: 0.36, wag: 0.4, ...o }, [[-0.12, SOLE, 0], [-0.12, SOLE, 0], [0.9, SOLE, 0], [0.84, SOLE, 0]]);
export const bow = (o) => make({ h: 0.63, p: -0.46, neck: 0.45, hz: 0.15, ...o }, [[REST[0], SOLE, 0], [REST[1], SOLE, 0], [0.74, SOLE, 0], [0.7, SOLE, 0]]);
export const beg = (o) => make({ f: -0.3, h: 0.19, p: 1.2, neck: -0.95, fold: 0.42, ...o }, [[-0.12, SOLE, 0], [-0.12, SOLE, 0], [0.26, 0.76, -1.2], [0.24, 0.7, -1.3]]);
/* a Stabij is a pointing dog: one paw up, tail straight, everything still */
export const point = (o) => make({ p: 0.03, neck: -0.3, tail: 0.75, wag: 0, ...o }, [[REST[0] - 0.05, SOLE, 0], [REST[1], SOLE, 0], [REST[2], SOLE, 0], [0.31, 0.36, -1.5]]);

/* where the ankle is when the sole rests on a point of a surface with slope `a` (0 floor, PI/2 wall) */
export const onto = (f, h, a = 0) => [f - Math.sin(a) * SOLE, h + Math.cos(a) * SOLE, a];
export const shoulder = (P) => { const [x, y] = turned(SPINE, 0, P.p); return [P.f + x, P.h + y]; };

/* up on her hind legs, front paws flat on something */
export function rear(paw, { step = 0, ...o } = {}) {
    const P = make({ f: -0.4 + step, h: 0.655, neck: -0.7, ...o }, [[REST[0] + step + 0.04, SOLE, 0], [REST[1] + step - 0.03, SOLE, 0], [...paw], [...paw]]);
    let best = 9;
    for (let p = 1.4; p > 0.1; p -= 0.01) {
        P.p = p;
        const [x, y] = shoulder(P);
        const miss = Math.abs(Math.hypot(paw[0] - x, paw[1] - y) - 0.565);
        if (miss < best - 1e-6) { best = miss; P.at = p; }
        else if (best < 0.012) break; // the tall way up, so her legs come from above
    }
    P.p = P.at;
    delete P.at;
    return P;
}

/* bend the neck until her nose touches a point (`side` = how far to her left) */
export function nose(P, f, h, side = 0) {
    const out = { ...P, paws: P.paws.map((x) => [...x]) };
    let best = 9;
    for (let lean = 0; lean <= 0.16; lean += 0.02) for (const s of lean ? [-1, 1] : [1]) for (let n = -1.35; n < 0.7; n += 0.025) {
        const q = { ...P, f: P.f + lean * s, neck: n };
        const [x, y] = headAt(q);
        const d = Math.hypot(f - x, side);
        const miss = Math.abs(Math.hypot(d, h - y) - NOSE) + lean * 0.25 + Math.abs(n - P.neck) * 0.004;
        if (f > x && miss < best) { best = miss; out.f = q.f; out.neck = n; out.hz = Math.atan2(h - y, d) + 0.1; out.hy = Math.atan2(side, f - x); }
    }
    return out;
}
export function headAt(P) {
    const [a, b] = turned(NECK[0] - HIP[0], NECK[1] - HIP[1], P.p);
    const [c, d] = turned(HEAD[0], HEAD[1], P.p + P.neck);
    return [P.f + a + c, P.h + b + d];
}

const blend = (A, B, k, lift = 0) => {
    const o = {};
    for (const n in base) o[n] = mix(A[n], B[n], k);
    o.paws = A.paws.map((a, i) => {
        const b = B.paws[i], far = Math.hypot(a[0] - b[0], a[1] - b[1]);
        return [mix(a[0], b[0], k), mix(a[1], b[1], k) + Math.sin(Math.PI * k) * lift * Math.min(0.14, far * 0.4), mix(a[2], b[2], k)];
    });
    return o;
};
const copy = (P) => blend(P, P, 0);
/* key frames: [[time, ...values], ...] */
const track = (u, keys) => {
    let i = 1;
    while (i < keys.length - 1 && u > keys[i][0]) i++;
    const a = keys[i - 1], b = keys[i], k = ease((u - a[0]) / (b[0] - a[0]));
    return a.slice(1).map((v, n) => mix(v, b[n + 1], k));
};

/* ---------- legs that bend ---------- */
const BEND = `uniform vec4 uKnee;uniform vec3 uAnkle;uniform float uFold;
vec2 bTurn(vec2 p,vec2 c,float a){p-=c;float s=sin(a),k=cos(a);return c+vec2(p.x*k-p.y*s,p.x*s+p.y*k);}
float bA(float y){return uAnkle.z*(1.-smoothstep(uAnkle.y-.02,uAnkle.y+.05,y));}
float bK(float y){return uKnee.z*(1.-smoothstep(uKnee.y-.08,uKnee.y+.08,y));}
vec3 bendAt(vec3 q){vec3 p=q;p.xy=bTurn(p.xy,uAnkle.xy,bA(q.y));p.xy=bTurn(p.xy,uKnee.xy,bK(q.y));vec2 d=normalize(uKnee.xy);float l=length(uKnee.xy);p.xy-=d*l*(1.-uFold)*clamp(dot(q.xy,d)/l,0.,1.);return p;}
`;
function bendable(material, u) {
    material.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, u);
        s.vertexShader = s.vertexShader
            .replace('#include <common>', '#include <common>\n' + BEND)
            .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal.xy=bTurn(objectNormal.xy,vec2(0.),bA(position.y)+bK(position.y));')
            .replace('#include <begin_vertex>', 'vec3 transformed=bendAt(position);');
    };
    material.customProgramCacheKey = () => 'arti-leg';
    return material;
}

export function createMoves({ arti, legs, neck, head, tail, ears }) {
    const joints = legs.map((leg, i) => {
        const J = i < 2 ? HIND : FRONT;
        const u = { uKnee: { value: new T.Vector4(...J.knee, 0, 0) }, uAnkle: { value: new T.Vector3(...J.ankle, 0) }, uFold: { value: 1 } };
        leg.traverse((m) => {
            if (!m.isMesh) return;
            m.geometry.scale(STRETCH, 1, 1.3);
            m.material = bendable(m.material.clone(), u);
            m.customDepthMaterial = bendable(new T.MeshDepthMaterial(), u);
            m.frustumCulled = false;
        });
        leg.scale.set(1, 1, 1);
        const [kx, ky] = J.knee, [ax, ay] = J.ankle;
        return { leg, u, side: J.side, l1: Math.hypot(kx, ky), l2: Math.hypot(ax - kx, ay - ky), t1: Math.atan2(ky, kx), t2: Math.atan2(ay - ky, ax - kx) };
    });
    head.rotation.order = 'YZX';

    const b = { x: 0, y: 0, z: 0, yaw: 0 };
    let pose = stand(), phase = 0, from = null, fade = 1, steps = [], step = null, q = 0, clock = 0;

    function reach(i, P) {
        const j = joints[i], fold = i < 2 ? P.fold : 1, l1 = j.l1 * fold;
        const [hx, hy] = i < 2 ? [P.f, P.h] : shoulder(P);
        const [f, h, a] = P.paws[i];
        const [x, y] = turned(f - hx, h - hy, -P.p);
        const d = clamp(Math.hypot(x, y), Math.abs(l1 - j.l2) + 0.01, l1 + j.l2 - 0.001);
        const way = Math.atan2(y, x), cos = (l1 * l1 + d * d - j.l2 * j.l2) / (2 * l1 * d);
        const p1 = way + j.side * Math.acos(clamp(cos, -1, 1));
        const p2 = Math.atan2(Math.sin(way) * d - Math.sin(p1) * l1, Math.cos(way) * d - Math.cos(p1) * l1);
        const r1 = p1 - j.t1, r2 = p2 - j.t2;
        j.leg.rotation.z = r1;
        j.u.uKnee.value.z = wrap(r2 - r1);
        j.u.uAnkle.value.z = wrap(a - P.p - r2);
        j.u.uFold.value = fold;
    }
    function shape(P) { for (let i = 0; i < 4; i++) reach(i, P); }

    function place(P, t) {
        shape(P);
        const [x, y] = turned(-HIP[0], -HIP[1], P.p), f = (P.f + x) * SCALE, h = (P.h + y) * SCALE;
        arti.rotation.set(0, b.yaw, P.p);
        arti.position.set(b.x + Math.cos(b.yaw) * f, b.y + h, b.z - Math.sin(b.yaw) * f);
        neck.rotation.z = P.neck;
        const calm = P.wag ? 1 : 0.15;
        head.rotation.set(0, P.hy + Math.sin(t * 0.7) * 0.07 * calm, P.hz - P.p - P.neck + Math.sin(t * 1.1) * 0.03 * calm);
        tail.rotation.set(Math.sin(t * 9) * 0.55 * P.wag, 0, P.tail);
    }

    /* walking: a paw on the floor stays where it is while her body moves over it */
    function gait(dt, v, spin = 0) {
        const pace = Math.max(Math.abs(v), Math.abs(spin) * 0.5), on = ease(pace / 0.9), run = ease((Math.abs(v) - 4) / 3);
        const long = 0.75 + 0.28 * Math.abs(v), travel = Math.min(0.5, long * 0.5), duty = travel / long, turnOnly = Math.abs(v) < 0.2;
        phase += (dt * (turnOnly ? pace : Math.abs(v)) * (v < 0 ? -1 : 1)) / long;
        const P = stand(), beat = phase * Math.PI * 2, offs = [[0, 0], [0.5, 0.13], [0.5, 0.5], [0, 0.63]];
        P.h -= on * (0.055 + run * 0.03 * Math.sin(beat * 2 + 1));
        P.p = run * 0.1 * Math.sin(beat + 0.6);
        P.neck = -0.25 * run;
        P.paws.forEach((paw, i) => {
            const c = phase + mix(offs[i][0], offs[i][1], run), k = c - Math.floor(c), span = turnOnly ? 0 : travel;
            let f, h, a;
            if (k < duty) { const u = k / duty, off = Math.max(0, u - 0.7) / 0.3; f = span * (0.5 - u); h = off * 0.035; a = -off * 0.45; }
            else { const u = (k - duty) / (1 - duty); f = span * (ease(u) - 0.5); h = 0.035 * (1 - u) + Math.sin(Math.PI * u) * (0.13 + run * 0.08); a = -0.45 * (1 - u) - Math.sin(Math.PI * u) * 0.8; }
            paw[0] += f * on; paw[1] += h * on; paw[2] = a * on;
        });
        const flap = on * Math.abs(Math.sin(beat)) * 0.22;
        ears.forEach((e, i) => (e.rotation.x = (i ? -1 : 1) * (flap + Math.sin(clock * 1.3) * 0.03)));
        return P;
    }

    /* ---------- one jump: crouch, push off, tuck, reach out, land ---------- */
    function jump(s, dt) {
        const { to } = s, o = s.o, up = to.y - o.y, far = Math.hypot(to.x - o.x, to.z - o.z);
        const t1 = 0.26, t2 = 0.36 + Math.abs(up) * 0.12 + far * 0.08, t3 = 0.34, top = up > 0 ? 0.2 + up * 0.36 : 0.16;
        if (q < t1) return [blend(s.start, make({ h: 0.5, p: up > 0 ? 0.12 : -0.12, neck: -0.2, hz: up > 0 ? 0.35 : -0.35 }), ease(q / t1)), false];
        const u = clamp((q - t1) / t2);
        b.x = mix(o.x, to.x, u); b.z = mix(o.z, to.z, u); b.y = o.y + up * u + 4 * top * u * (1 - u);
        const rise = up > 0 ? 0.5 : 0.12, fall = up > 0 ? -0.22 : -0.42;
        const [h, p, hz] = track(u, [[0, 0.5, up > 0 ? 0.12 : -0.12, up > 0 ? 0.35 : -0.35], [0.25, 0.66, rise, 0.25], [0.6, 0.66, 0, 0], [1, 0.63, fall, -0.1]]);
        const hind = track(u, [[0, REST[0], SOLE, 0], [0.22, REST[0] - 0.3, 0.1, -0.8], [0.55, -0.3, 0.32, -0.7], [1, REST[0], 0.2, -0.2]]);
        const front = track(u, [[0, REST[2], SOLE, 0], [0.3, 0.5, 0.45, -1.1], [0.75, 0.62, 0.22, -0.2], [1, REST[2] + 0.08, SOLE, 0]]);
        const air = make({ h, p, hz, neck: -0.2, wag: 0.2 }, [hind, [hind[0] + 0.06, hind[1], hind[2]], front, [front[0] - 0.06, front[1], front[2]]]);
        if (u < 1) return [air, false];
        const w = (q - t1 - t2) / t3, k = ease(w / 0.45);
        const soft = blend(air, make({ h: 0.54 + 0.12 * ease((w - 0.35) / 0.65), p: -0.1 * (1 - ease(w)) }), k);
        return [soft, w >= 1];
    }

    const kinds = {
        pose(s) { const k = ease(q / s.d); return [blend(s.start, s.pose, k, s.lift ?? 1), q >= s.d]; },
        hold(s, dt) { const P = copy(s.start); s.live && s.live(P, q, dt); return [P, q >= s.hold]; },
        turn(s, dt) {
            s.d ??= Math.max(0.3, Math.abs(s.by) / 5.2);
            const was = b.yaw; b.yaw = s.o.yaw + s.by * ease(q / s.d);
            const P = gait(dt, 0, Math.min(6, Math.abs(b.yaw - was) / Math.max(dt, 1e-3)));
            return [blend(s.start, P, ease(q / 0.2)), q >= s.d];
        },
        walk(s, dt) {
            const d = Math.abs(s.walk) / 1.1 + 0.15, k = ease(q / d), was = s.gone || 0; s.gone = s.walk * k;
            b.x = s.o.x + Math.cos(b.yaw) * s.gone; b.z = s.o.z - Math.sin(b.yaw) * s.gone;
            return [blend(s.start, gait(dt, (s.gone - was) / SCALE / Math.max(dt, 1e-3)), ease(q / 0.2)), q >= d];
        },
        jump,
    };
    function next() {
        step = steps.shift() || null; q = 0;
        if (!step) return;
        if (typeof step === 'function') { step(); return next(); }
        step = { ...step, start: copy(pose), o: { ...b } };
        if ('turn' in step) { const to = typeof step.turn === 'function' ? step.turn(b) : step.turn; step.by = step.full ? step.full * Math.PI * 2 : wrap(to - b.yaw); if (Math.abs(step.by) < 0.06) return next(); }
        step.run = kinds[Object.keys(kinds).find((k) => k in step)];
        step.begin && step.begin();
    }

    return {
        b, joints,
        get pose() { return pose; },
        get busy() { return !!step; },
        play(list) { steps = list.flat(9); next(); },
        /* same, but a jump that has started is finished first */
        after(list) { if (step && 'jump' in step && b.y > 0.05) steps = list.flat(9); else this.play(list); },
        stop() { steps = []; step = null; },
        /* standing or walking under someone else's control; speed in world units */
        move(dt, t, speed, spin = 0) {
            clock = t;
            if (step) this.stop();
            const P = gait(dt, speed / SCALE, spin);
            if (!this.free) { from = copy(pose); fade = 0; this.free = true; }
            fade = Math.min(1, fade + dt / 0.22);
            pose = fade < 1 ? blend(from, P, ease(fade)) : P;
            place(pose, t);
        },
        act(dt, t) {
            clock = t; this.free = false;
            const was = q; q += dt;
            if (step) {
                const s = step, [P, done] = s.run(s, dt);
                pose = P;
                if (s.at) for (const [when, fn] of s.at) if (was < when && q >= when) fn();
                if (done) { s.end && s.end(); next(); }
            }
            place(pose, t);
        },
        /* in the yard something else moves her: legs only */
        trot(dt, t, on) {
            clock = t;
            const P = gait(dt, on * 3.4);
            P.f = HIP[0]; P.h = HIP[1]; P.p = 0;
            pose = P; this.free = true; fade = 1;
            shape(P); neck.rotation.z = 0;
        },
        reset(x, y, z, yaw) { Object.assign(b, { x, y, z, yaw }); steps = []; step = null; pose = stand(); this.free = true; fade = 1; place(pose, 0); },
        /* the real place of a paw's sole, worked out the way the graphics card does it */
        paw(i) {
            arti.updateMatrixWorld(true);
            const { leg, u } = joints[i], k = u.uKnee.value, a = u.uAnkle.value, l = Math.hypot(k.x, k.y);
            let [x, y] = turned(0, -SOLE, a.z); x += a.x; y += a.y;
            const [m, n] = turned(x - k.x, y - k.y, k.z); x = m + k.x; y = n + k.y;
            const cut = 1 - u.uFold.value;
            return leg.localToWorld(new T.Vector3(x - (k.x / l) * l * cut, y - (k.y / l) * l * cut, 0));
        },
        nosePoint() { arti.updateMatrixWorld(true); return head.localToWorld(new T.Vector3(0.345, -0.03, 0)); },
    };
}
