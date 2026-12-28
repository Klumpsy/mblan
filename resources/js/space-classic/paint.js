/**
 * Drawing helpers for Arti in Space. Glows are painted once per colour and
 * then stamped, because canvas shadows are too slow for phones.
 */
const stamps = new Map();

export function glow(ctx, x, y, radius, color, alpha = 1) {
    let stamp = stamps.get(color);
    if (!stamp) {
        stamp = document.createElement('canvas');
        stamp.width = stamp.height = 64;
        const c = stamp.getContext('2d');
        const mask = c.createRadialGradient(32, 32, 0, 32, 32, 32);
        mask.addColorStop(0, 'rgba(0,0,0,1)');
        mask.addColorStop(0.35, 'rgba(0,0,0,0.45)');
        mask.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = mask;
        c.fillRect(0, 0, 64, 64);
        c.globalCompositeOperation = 'source-in';
        c.fillStyle = color;
        c.fillRect(0, 0, 64, 64);
        stamps.set(color, stamp);
    }
    const before = ctx.globalAlpha;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.drawImage(stamp, x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalAlpha = before;
    ctx.globalCompositeOperation = 'source-over';
}

export function sprite(ctx, img, x, y, w, h, angle = 0) {
    if (!img?.complete || !img.naturalWidth) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
}

/** Night sky with the ringed planet that also hangs above the MBLAN27 barn. */
export function paintSky(width, height) {
    const sky = document.createElement('canvas');
    sky.width = width;
    sky.height = height;
    const c = sky.getContext('2d');
    c.scale(width / 320, height / 480);

    const base = c.createLinearGradient(0, 0, 0, 480);
    base.addColorStop(0, '#0a0b24');
    base.addColorStop(0.55, '#0b2036');
    base.addColorStop(1, '#0d3a48');
    c.fillStyle = base;
    c.fillRect(0, 0, 320, 480);

    for (const [x, y, r, color] of [[40, 330, 190, '120,70,220'], [300, 250, 170, '20,150,170'], [140, 60, 150, '70,50,170']]) {
        const cloud = c.createRadialGradient(x, y, 0, x, y, r);
        cloud.addColorStop(0, `rgba(${color},0.22)`);
        cloud.addColorStop(1, `rgba(${color},0)`);
        c.fillStyle = cloud;
        c.fillRect(0, 0, 320, 480);
    }

    // kept dark, so bullets always stand out in front of it
    c.save();
    c.translate(262, 372);
    c.rotate(-0.35);
    const ring = (from, to) => {
        for (const [r, a] of [[88, 0.16], [98, 0.26], [108, 0.14]]) {
            c.strokeStyle = `rgba(150,225,235,${a})`;
            c.lineWidth = 6;
            c.beginPath();
            c.ellipse(0, 0, r, r * 0.24, 0, from, to);
            c.stroke();
        }
    };
    ring(Math.PI, Math.PI * 2);
    const ball = c.createRadialGradient(-22, -26, 4, 0, 0, 62);
    ball.addColorStop(0, '#2b8b98');
    ball.addColorStop(0.6, '#125060');
    ball.addColorStop(1, '#0a2438');
    c.fillStyle = ball;
    c.beginPath();
    c.arc(0, 0, 60, 0, Math.PI * 2);
    c.fill();
    ring(0, Math.PI);
    c.restore();

    return sky;
}
