// A small Canvas 2D renderer for ordinary desktop input. Coordinates stay in
// CSS pixels. Only the live effects' bounding box needs a backing store.
function createLightEffects(surface, fx) {
  const canvas = document.createElement('canvas');
  // Prefer software rasterization for this small surface. This avoids a cold
  // GPU stall on the first gradients in Edge. No pixel readback is needed.
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  if (!ctx) throw new Error('Canvas 2D unavailable');
  Object.assign(canvas.style, {position:'absolute', left:'0', top:'0', pointerEvents:'none'});
  surface.append(canvas);

  const clicks = [], points = [], sparks = [];
  const tau = 2 * Math.PI;
  const clamp = n => Math.max(0, Math.min(1, n));
  const random = (a,b) => a + Math.random() * (b-a);
  let frame = null, lastFrame = 0, width = 0, height = 0, scale = 1;
  let originX, originY, shardPath, frameInterval;
  let previous, pending, distance = 0;
  const getScale = () => Math.max(.1, innerHeight/1080*fx.scale/100);

  function request() {
    if (frame === null) frame = requestAnimationFrame(draw);
  }
  function idle() {
    lastFrame = 0;
    canvas.style.display = 'none';
    // Reuse a small click buffer. Don't retain a large drag in an idle window.
    if (canvas.width * canvas.height > 512 * 512) {
      canvas.width = canvas.height = 1;
      width = height = 0;
    } else {
      ctx.resetTransform();
      ctx.clearRect(0,0,canvas.width,canvas.height);
    }
  }
  function clear() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = previous = pending = null;
    distance = 0;
    clicks.length = points.length = sparks.length = 0;
    idle();
  }
  function shard(trail) {
    const angle = Math.random() * tau;
    return {
      dx:Math.cos(angle), dy:Math.sin(angle), sign:Math.random() < .5 ? -1 : 1,
      size:random(16,33), speed:trail ? random(33,50) : random(50,67),
      life:trail ? random(200,400) : random(600,700)
    };
  }
  function pointerDown({x,y}) {
    if (fx.click) {
      if (clicks.length === 6) clicks.shift();
      clicks.push({x, y, start:performance.now(),
        life:fx.shards ? 700 : fx.rings ? 600 : 200,
        rings:Array.from({length:fx.rings}, () => ({
          radius:random(69,80), angle:Math.random()*tau, speed:random(8,11)
        })),
        shards:Array.from({length:fx.shards}, () => shard(false))
      });
      request();
    }
    if (fx.trail !== 'off') previous = {x,y};
    return true;
  }
  function pointerMove({x,y}) {
    // Keep at most one unpainted position, even with a high-polling-rate mouse.
    if (!previous) previous = {x,y};
    else {
      pending = {x,y,time:performance.now()};
      request();
    }
    return true;
  }
  function sample(size) {
    const p = pending;
    pending = null;
    const dx = p.x-previous.x, dy = p.y-previous.y, length = Math.hypot(dx,dy);
    if (length < 2) return;
    if (points.at(-1) !== previous) {
      previous.time = p.time;
      previous.first = true;
      points.push(previous);
    }
    points.push(p);
    if (points.length > 160) points.splice(0, points.length-160);
    const spacing = Math.max(4, fx.spacing * size);
    distance %= spacing;
    for (let d=spacing-distance; d<=length && sparks.length<50; d+=spacing) {
      sparks.push({...shard(true), x:previous.x+dx*d/length, y:previous.y+dy*d/length, time:p.time});
    }
    distance = (distance+length) % spacing;
    previous = p;
  }
  function end() {
    if (pending) sample(getScale());
    pending = previous = null;
    distance = 0;
  }

  // Grow in steps, not on every mousemove. Widely separated clicks and long
  // diagonal strokes share a fixed pixel budget even on a 4K monitor.
  function fit() {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    function include({x,y}, radius) {
      left = Math.min(left,x-radius); right = Math.max(right,x+radius);
      top = Math.min(top,y-radius); bottom = Math.max(bottom,y+radius);
    }
    for (const c of clicks) include(c, 160*scale);
    for (const p of points) include(p, 24*scale);
    for (const s of sparks) include(s, 72*scale);
    const w = Math.max(width, Math.ceil((right-left)/128)*128);
    const h = Math.max(height, Math.ceil((bottom-top)/128)*128);
    if (width !== w || height !== h) {
      width = w; height = h;
      const ratio = Math.min(1, Math.sqrt(900000/(w*h)), 4096/Math.max(w,h));
      canvas.width = Math.max(1, Math.floor(w*ratio));
      canvas.height = Math.max(1, Math.floor(h*ratio));
      canvas.style.width = w+'px';
      canvas.style.height = h+'px';
    }
    const x = Math.floor((left+right-w)/2), y = Math.floor((top+bottom-h)/2);
    const sx = canvas.width/w, sy = canvas.height/h;
    if (originX!==x || originY!==y) {
      originX = x; originY = y;
      canvas.style.transform = 'translate('+x+'px,'+y+'px)';
    }
    if (canvas.style.display !== 'block') canvas.style.display = 'block';
    ctx.setTransform(sx,0,0,sy,-x*sx,-y*sy);
    ctx.clearRect(x,y,w,h);
    ctx.lineCap = 'round';
  }

  function drawShard(s, age, trail) {
    const t = age/s.life;
    if (t>=1) return;
    const r = (trail ? 25 : 50) + s.speed*age/1000;
    const size = s.size * Math.min(1,t/.155) * (1-clamp((t-.155)/.845)**2);
    ctx.save();
    ctx.translate(r*s.dx, r*s.dy);
    ctx.scale(size, s.sign*size);
    ctx.globalAlpha *= t<.29 ? 1 : .5+.5*Math.cos((t-.29)*33);
    ctx.fillStyle = t<.23 ? '#fff' : fx.color;
    ctx.fill(shardPath);
    ctx.restore();
  }
  function drawClick(c) {
    ctx.save();
    ctx.translate(c.x,c.y);
    ctx.scale(scale,scale);
    const t = clamp(c.age/600);
    const radius = 1-.59*(1-t)**3;
    const light = clamp(c.age/90) * (1-t*t);
    if (fx.bloom && t<1 && (c.rings.length || c.age<200)) {
      const glow = ctx.createRadialGradient(0,0,0,0,0,155);
      glow.addColorStop(0,fx.color+'14');
      glow.addColorStop(.47*radius,fx.color+'85');
      glow.addColorStop(.64*radius,fx.color+'38');
      glow.addColorStop(1,fx.color+'00');
      ctx.globalAlpha = clamp(light*fx.bloom*.52);
      ctx.fillStyle = glow;
      ctx.fillRect(-155,-155,310,310);
    }
    if (c.age<200) {
      ctx.globalAlpha = clamp((200-c.age)/45);
      ctx.fillStyle = c.age<20 ? '#fff' : fx.color;
      ctx.beginPath();
      ctx.arc(0,0,58*(1-.67*(1-c.age/200)**2.85),0,tau);
      ctx.fill();
    }
    if (t<1) for (const ring of c.rings) {
      const angle = ring.angle-ring.speed*t*.6*(1-.3*t);
      const span = tau*clamp(t/.19)*(1-clamp((t-.19)/.81))**1.4;
      const r = ring.radius*radius;
      ctx.beginPath();
      ctx.arc(0,0,r,angle,angle+span);
      if (fx.bloom) {
        const rim = ctx.createRadialGradient(0,0,r-14,0,0,r+14);
        rim.addColorStop(0,fx.color+'00');
        rim.addColorStop(.36,fx.color+'55');
        rim.addColorStop(.5,'#fff');
        rim.addColorStop(.64,fx.color+'55');
        rim.addColorStop(1,fx.color+'00');
        ctx.strokeStyle = rim;
        ctx.globalAlpha = clamp(.5*fx.bloom*(1-t));
        ctx.lineWidth = 28;
        ctx.stroke();
      }
      ctx.globalAlpha = clamp((1-t)*5);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = Math.max(.5,5.6*radius*(1-t));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const s of c.shards) drawShard(s,c.age,false);
    ctx.restore();
  }
  function drawTrail(now) {
    // Join at segment midpoints to round corners without extra input samples.
    ctx.lineCap = 'butt';
    for (let i=1; i<points.length; i++) {
      const a = points[i-1], b = points[i];
      if (b.first) continue;
      const c = points[i+1];
      const first = i===1 || a.first;
      const last = !c || c.first;
      const t = clamp(1-(now-b.time)/fx.life);
      ctx.beginPath();
      ctx.moveTo(first ? a.x : (a.x+b.x)/2, first ? a.y : (a.y+b.y)/2);
      ctx.quadraticCurveTo(b.x,b.y,last ? b.x : (b.x+c.x)/2,last ? b.y : (b.y+c.y)/2);
      ctx.strokeStyle = fx.color;
      if (fx.bloom) {
        ctx.globalAlpha = clamp(t*t*fx.bloom*.13);
        ctx.lineWidth = (fx.width+13)*scale*t;
        ctx.stroke();
        ctx.globalAlpha = clamp(ctx.globalAlpha*2);
        ctx.lineWidth = (fx.width+5)*scale*t;
        ctx.stroke();
      }
      ctx.globalAlpha = clamp(t*t);
      ctx.lineWidth = fx.width*scale*t;
      ctx.strokeStyle = t>.72 ? '#fff' : fx.color;
      ctx.stroke();
    }
    ctx.lineCap = 'round';
    ctx.globalAlpha = 1;
    for (const s of sparks) {
      ctx.save();
      ctx.translate(s.x,s.y);
      ctx.scale(scale,scale);
      drawShard(s,now-s.time,true);
      ctx.restore();
    }
  }
  function draw() {
    frame = null;
    const now = performance.now();
    if (lastFrame && now-lastFrame < frameInterval-.5) return request();
    lastFrame = now;
    scale = getScale();
    if (pending) sample(scale);
    while (points.length && now-points[0].time >= fx.life) points.shift();
    for (let i=sparks.length-1; i>=0; i--) {
      if (now-sparks[i].time >= sparks[i].life) sparks.splice(i,1);
    }
    for (let i=clicks.length-1; i>=0; i--) {
      const c = clicks[i];
      c.age = (now-c.start)*fx.speed/100;
      if (c.age >= c.life) clicks.splice(i,1);
    }
    if (!clicks.length && !sparks.length && points.length<2) {
      // Keep the anchor of a held pointer so movement can restart the trail.
      points.length = 0;
      idle();
      return;
    }
    fit();
    drawTrail(now);
    for (const c of clicks) drawClick(c);
    request();
  }
  function configure(next) {
    if (!shardPath || fx.round !== next.round) {
      const r = .27*next.round/100;
      shardPath = new Path2D();
      shardPath.moveTo(0,-.36);
      shardPath.arcTo(.48,-.36,0,.46,r);
      shardPath.arcTo(0,.46,-.48,-.36,r);
      shardPath.arcTo(-.48,-.36,0,-.36,r);
      shardPath.closePath();
    }
    frameInterval = 1000/(document.documentElement.dataset.codexPrismPerfMode==='performance' ? 60 : 120);
    if (next.speed !== fx.speed) {
      const now = performance.now();
      for (const c of clicks) c.start = now-(now-c.start)*fx.speed/next.speed;
    }
    fx = next;
    canvas.style.opacity = fx.opacity/100;
  }
  configure(fx);
  return {
    pointerDown, pointerMove, pointerUp:end, pointerCancel:end,
    configure,
    clear, destroy:clear
  };
}
