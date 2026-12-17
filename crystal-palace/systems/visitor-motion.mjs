// Interpolate both the sprite and its label in world space, including stairs.
export function followVisitor(p, target, seconds) {
  const dt=Math.min(.15, Math.max(0,seconds));
  if (!dt) return;
  const dx=target.x-p.x,dy=(target.y??0)-p.y,dz=target.z-p.z;
  const distance=Math.hypot(dx,dy,dz);
  const snap=distance>6 || distance<.012;
  const fraction=snap ? 1 : 1-Math.exp(-dt*10);
  p.x+=dx*fraction;p.y+=dy*fraction;p.z+=dz*fraction;
  const angle=target.heading-p.heading;
  p.heading+=Math.atan2(Math.sin(angle),Math.cos(angle))*(snap?1:1-Math.exp(-dt*16));
  p.speed=snap ? 0 : Math.min(9,Math.hypot(dx,dz)*fraction/dt);
  p.moving=p.speed>.14;
}
