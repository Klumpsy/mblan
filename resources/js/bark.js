/**
 * Arti barks. A real dog: "George vuf 1996" by Broadbeer on Wikimedia Commons,
 * public domain. Twice in a row, never at exactly the same pitch.
 */
let ctx;
let sound;

export async function bark() {
    try {
        ctx ??= new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
        sound ??= fetch('/sounds/woef.mp3').then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b));
        const buffer = await sound;
        const pitch = 1.08 + Math.random() * 0.16;
        [0, 0.36].forEach((wait, i) => {
            const source = ctx.createBufferSource();
            const gain = ctx.createGain();
            source.buffer = buffer;
            source.playbackRate.value = pitch * (i ? 0.95 : 1);
            gain.gain.value = i ? 0.45 : 0.55;
            source.connect(gain).connect(ctx.destination);
            source.start(ctx.currentTime + wait);
        });
    } catch {
        sound = undefined; // no sound, she still jumps
    }
}

/** Let an Arti on the page jump, say woof and bark. */
export function pet(button) {
    button.classList.remove('woof');
    void button.offsetWidth; // restart the animation
    button.classList.add('woof');
    clearTimeout(button.woof);
    button.woof = setTimeout(() => button.classList.remove('woof'), 1100);
    bark();
}
