// One transparent canvas sits on the same frosted sky as the academic views.
(() => {
  const root = document.querySelector('#miscellaneous');
  const get = selector => root.querySelector(selector);
  const canvas = get('canvas');
  const ctx = canvas.getContext('2d');
  const score = get('.battle-score'), controls = get('.battle-controls');
  const blue = get('#blue-count'), red = get('#red-count');
  const percent = get('#charge-text'), track = get('.charge-track');
  const meter = get('.charge-track i'), clock = get('#battle-time');
  const play = get('#battle-play'), speed = get('#battle-speed');
  const result = get('.battle-result'), invite = get('.battle-invite');
  const icons = new Image(), yoda = new Image(), destroyer = new Image();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tau = Math.PI * 2, step = 1/60;
  const colors = ['#1675dd', '#d13650'];
  const fire = {xwing:'#0473ff', falcon:'#00afca', tie:'#f6284e', destroyer:'#e77710',
    vader:'#fe1839', yoda:'#00ae74', station:'#08ce91'};
  const random = (lo, hi) => lo + (hi-lo) * Math.random();
  const unit = v => Math.max(0, Math.min(1,v));
  const ease = v => v*v*(3-2*v);
  let width, height, scale, top, density, match, loaded, active = false;
  let frame = 0, then = 0, lag = 0, rate = 1, paused = false, victoryTime = 0;
  let effects = [], trails = [], entrance = null, fadeIn = false;
  const sprites = [];
  function line(x, y, x2, y2, width, color) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x2,y2); ctx.stroke();
  }
  function circle(x,y,r,fill,stroke,weight=1) {
    ctx.beginPath(); ctx.arc(x,y,Math.max(r,.1),0,tau);
    if (fill) { ctx.fillStyle=fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=weight; ctx.stroke(); }
  }
  function glow(x,y,r,color) {
    const g = ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color+'db'); g.addColorStop(.36,color+'69'); g.addColorStop(1,color+'00');
    circle(x,y,r,g);
  }
  function light(x,y,x2,y2,w,color) {
    line(x,y,x2,y2,w*3.5,color+'24');
    line(x,y,x2,y2,w*1.85,color+'68');
    line(x,y,x2,y2,w,color);
    line(x,y,x2,y2,w*.39,'white');
  }
  function event(kind,u,x,y) {
    if (kind==='fire') {
      effects.push({x,y,kind,age:0,duration:.14,color:fire[u.kind]});
      return;
    }
    const big = kind==='burst';
    const size = big ? u.size : 18;
    const station = u===match.station;
    const color = big && match.phase==='beam' ? fire.station : fire[u.kind];
    effects.push({x,y,kind,size,age:0,duration:big ? (station?1.42:.82):.29, color, type:u.kind});
    const count = big ? (station?116:36) : 7;
    for (let i=0; i<count; i++) {
      const a=random(0,tau);
      const speed=big ? random(.6,3.4)*size : random(56,147);
      effects.push({x,y,kind:'spark',vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,age:0,
        duration:big ? random(.36,station?1.5:.92) : random(.12,.31),
        color:i%4===1?'#ffffff':big && i%3===0?'#ff9839':color,weight:random(1, big?4.8:2.3)});
    }
  }
  function drawEffects() {
    for (const e of effects) {
      const {x,y,color,type,size} = e;
      const p=e.age/e.duration, fade=1-p;
      ctx.save();
      ctx.globalAlpha=fade;
      if (e.kind==='spark') {
        const displacement = e.age*(1-p*.42);
        const length = Math.min(.05,e.age);
        line(x+e.vx*displacement, y+e.vy*displacement, x+e.vx*(displacement-length), y+e.vy*(displacement-length), e.weight, color);
      } else if (e.kind==='burst') {
        const r=size*(1-fade**3);
        ctx.translate(x,y);
        ctx.scale(1,type==='station' ? .76:1);
        circle(0,0,1.3*r,null,color,3*fade+1);
        circle(0,0,r,null,'white',5*fade);
        glow(0,0,size*(.48+p),color);
        if (type==='station'||type==='falcon') {
          const w=r*(type==='station'?4:2);
          light(-w,0,w,0,6*fade,color);
        } else if (type==='yoda') {
          for(let i=0;i<8;i++){
            ctx.rotate(tau/8);ctx.beginPath();
            ctx.ellipse(0,r,.11*size*fade,.34*size,.4,0,tau);
            ctx.fillStyle='#9bfdda';ctx.fill();ctx.lineWidth=2*fade;ctx.strokeStyle=color;ctx.stroke();
          }
        } else if (type==='vader') {
          for(let i=0;i<7;i++){
            ctx.rotate(tau/7);light(r*.24,0,r*1.5,0,4*fade,color);
          }
        } else if (type==='destroyer') {
          for(let i=-2;i<=2;i++) {
            glow(i*r*.48,Math.sin(i*2)*r*.25,size*.42,'#ff7e15');
            circle(i*r*.48,Math.sin(i*2)*r*.25,r*.3,null,'#ffcd5b',2);
          }
        } else if (type==='tie') {
          // Two detached wing panels tumble outwards.
          for(const side of [-1,1]) {
            ctx.save();ctx.translate(side*r*1.36,-r*.17);ctx.rotate(side*p*4);
            ctx.beginPath();ctx.moveTo(-8,-17);ctx.lineTo(5,-21);ctx.lineTo(9,15);ctx.lineTo(-5,20);ctx.closePath();
            ctx.fillStyle='#7999c5';ctx.fill();ctx.strokeStyle='#34577e';ctx.lineWidth=2;ctx.stroke();
            ctx.restore();
          }
        } else {
          ctx.rotate(.8);
          for(let i=0;i<4;i++){
            ctx.rotate(tau/4);line(.48*r,-.28*r,1.42*r,.28*r,6*fade,color);
          }
        }
        circle(0,0,size*.52*fade,'#ffffef');
      } else {
        glow(x,y,24*fade+6,color);
        circle(x,y,6*fade,'white');
        if (e.kind==='hit') circle(x,y,19*p,null,color,2.5*fade);
      }
      ctx.restore();
    }
  }
  function drawTrails() {
    for (const u of match.units) {
      const trail=trails[u.id];
      if (!u.hp || !trail.length || u===match.station || u.kind==='destroyer') continue;
      ctx.save();ctx.globalAlpha=.62;
      let b=u;
      for(let i=0;i<trail.length;i++) {
        const a=trail[i], w=1-i/trail.length;
        line(b.x,b.y,a.x,a.y,9*w,colors[u.team]+'34');
        line(b.x,b.y,a.x,a.y,3*w,'#ffffffcb');
        b=a;
      }
      ctx.restore();
    }
  }
  function drawShot(s) {
    if (s.from.melee) return;
    const v=s.target, kind=s.from.kind, color=fire[kind];
    const a=Math.atan2(v.y-s.y,v.x-s.x);
    const d=Math.max(9, Math.hypot(v.y-s.y,v.x-s.x)-v.radius*.82);
    const t=unit(s.age/s.travel), x=t*d;
    ctx.save();
    ctx.translate(s.x,s.y);
    ctx.rotate(a);
    if (kind==='xwing') {
      // Four staggered bolts converge from two pairs of wing tips.
      for(const offset of [-1,1]) for (let j=0;j<2;j++){
        const progress=unit(t*1.31-j*.31);
        if(progress<=0||progress>=1)continue;
        const at=progress*d, back=Math.max(0,at-38);
        const y=offset*(4+(1-progress)*(j?16:9));
        light(back,y+offset*2,at,y,3.1,color);
      }
    } else if (kind==='tie') {
      for (const side of [-1,1]) {
        const y=side*7;
        light(Math.max(0,x-65),y,x,y,4.3,color);
        circle(x,y,3.5,'white',color,1.6);
      }
    } else if (kind==='falcon') {
      light(Math.max(0,x-35),0,x,0,7,color);
      glow(x,0,24,color);
      circle(x,0,6,'white',color,2);
      for(let j=0;j<3;j++) {
        ctx.beginPath();ctx.ellipse(x-j*9,0,4+j,11+j*3,0,0,tau);
        ctx.strokeStyle=color;ctx.lineWidth=2.3-j*.53;ctx.stroke();
      }
    } else {
      // A staggered broadside, alternating between the two batteries.
      for (let j=0; j<4; j++) {
        const f=(t-j*.115)/.655;
        if(f<0 || f>1)continue;
        const side=j%2===0 ? 1 : -1;
        const front=d*f, back=Math.max(0,front-63);
        const offset=side*(1-f)*19;
        light(back,offset+side*3,front,offset,5.6,color);
        glow(front,offset,14,'#ffae22');
        circle(front,offset,4,'#ffffe8',color,1.8);
      }
    }
    ctx.restore();
  }
  function saber(u) {
    const yoda = u.kind==='yoda', color=fire[u.kind];
    const age=match.time-u.swing;
    const side=yoda?1:-1;
    const rest=yoda ? -.39 : -Math.PI+.61;
    const active=match.phase==='fight' && age<.48;
    const sweep=unit(age/(yoda?.245:.34));
    const back=yoda && age>.245;
    const phase=back?1-ease(unit((age-.245)/.225)):ease(sweep);
    let a=active ? u.bearing+side*(phase-.5)*2.24 : rest+.075*Math.sin(match.time*3);
    ctx.save();
    if(match.phase==='over')ctx.globalAlpha=.38;
    ctx.translate(u.x,u.y);
    if (active) {
      ctx.rotate(a);ctx.scale(1,side*(back?-1:1));
      const g=ctx.createRadialGradient(0,0,30,0,0,95);
      g.addColorStop(0,color+'00');g.addColorStop(1,color+'72');
      ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,93,-.98,0);
      ctx.closePath();ctx.fillStyle=g;ctx.fill();
      ctx.beginPath();ctx.arc(0,0,91,-.98,0);ctx.strokeStyle=color;ctx.lineWidth=2.5;ctx.stroke();
      ctx.translate(32,0);
    } else {
      ctx.translate(yoda?33:-30,18);
      ctx.rotate(a-.49*side);
    }
    line(-5,0,10,0,8,'#253958');line(-3,0,8,0,3.4,'#dae8f4');
    line(7,-4,7,4,3.6,'#395775');
    light(12,0,active?62:59,0,5.5,color);
    glow(12,0,11,color);
    ctx.restore();
  }
  // Fade in at the six positions on the page. Only the artwork eases.
  const liftTime=1.9;
  function planEntrance(age=0) {
    const box=canvas.getBoundingClientRect();
    const bottom=box.height/scale-top-height;
    const paths=[];
    const ofKind=kind=>match.units.filter(u=>u.kind===kind);
    const [wing,upperLeft,upperCenter,lowerLeft]=ofKind('xwing');
    const [upperRight,lowerCenter,tie]=ofKind('tie');
    const [destroyer]=ofKind('destroyer');
    const station=match.station;

    for (const icon of document.querySelectorAll('.margin-art i')) {
      const rect=icon.getBoundingClientRect(), style=getComputedStyle(icon);
      const kind=icon.className;
      const u=kind==='tie' ? tie : kind==='xwing' ? wing : ofKind(kind)[0];
      paths.push({
        u, x:(rect.left+rect.width/2-box.left)/scale,
        y:(rect.top+rect.height/2-box.top)/scale-top,
        size:parseFloat(style.width)/scale, alpha:Number(style.opacity),
        angle:parseFloat(style.getPropertyValue('--tilt'))*Math.PI/180
      });
    }

    // Allow the two slow ships to clear the edges before combat takes over.
    const origin=paths.find(p=>p.u===station);
    const dx=Math.max(77,origin.x-width+station.radius+15);
    const dy=Math.max(66,station.radius+24-origin.y);
    // Keep the velocity magnitude assigned by createBattle, not the speed cap.
    const speedOf=u=>Math.hypot(u.vx,u.vy);
    const approach=Math.max(Math.hypot(dx,dy)/speedOf(station),
      (bottom+destroyer.radius+22)/speedOf(destroyer));
    const lanes={
      falcon:[.23,.27], xwing:[.32,.48], yoda:[.32,.68],
      station:[(origin.x-dx)/width,(origin.y+dy)/height],
      vader:[.65,.46], tie:[.76,.70]
    };
    for (const p of paths) {
      const [x,y]=lanes[p.u.kind];
      p.toX=x*width;
      p.toY=y*height;
    }
    function join(u,x,edge,y) {
      paths.push({u,x:x*width,y:edge<0 ? -top : height+bottom,edge,toX:x*width,toY:y*height});
    }
    join(upperLeft,.37,-1,.31);
    join(upperCenter,.51,-1,.39);
    join(upperRight,.64,-1,.25);
    join(lowerLeft,.46,1,.68);
    join(lowerCenter,.59,1,.66);
    join(destroyer,Math.max(.67,.58+150/width),1,.78);

    // A short lane means leaving later, never speeding up or braking at the end.
    for (const p of paths) {
      const {u}=p;
      const distance=Math.hypot(p.toX-p.x,p.toY-p.y) || 1;
      const speed=speedOf(u);
      p.wait=Math.max(0,approach-distance/speed);
      u.vx=(p.toX-p.x)*speed/distance;
      u.vy=(p.toY-p.y)*speed/distance;
      u.bank=.48*u.vx/u.speed;
    }
    return {paths,age,approach};
  }

  function rotation(u) {
    if (u===match.station) return 0;
    if (u.kind==='falcon') return Math.atan2(u.vy,u.vx)+Math.PI/2;
    if (u.kind==='destroyer') return -u.vy*.0024;
    return u.bank*(u.melee ? .25 : 1);
  }

  function advanceEntrance() {
    const elapsed=entrance.age-liftTime;
    for (const p of entrance.paths) {
      const travel=Math.max(0,elapsed-p.wait);
      p.u.x=p.x+p.u.vx*travel;
      p.u.y=p.y+p.u.vy*travel;
    }
    if (elapsed>=entrance.approach) {
      entrance=null;
      root.dataset.phase='playing';
    }
  }

  function drawEntrance() {
    const lift=ease(unit(entrance.age/liftTime));
    for (const p of entrance.paths) {
      const {u}=p;
      const side=u.kind==='yoda' ? u.size*1.30 : u.size;
      let size=side, angle=rotation(u);
      ctx.save();
      ctx.translate(u.x,u.y);
      if (p.edge) {
        ctx.globalAlpha=unit(Math.abs(u.y-p.y)/u.radius);
      } else {
        // Keep large sprites inside the viewport as they lift off a narrow margin.
        ctx.globalAlpha=p.alpha+(1-p.alpha)*lift;
        size=Math.min(p.size+(side-p.size)*lift,2*u.x,2*(width-u.x));
        const turn=angle-p.angle;
        angle=p.angle+Math.atan2(Math.sin(turn),Math.cos(turn))*lift;
      }
      ctx.rotate(angle);
      ctx.drawImage(sprites[u.sprite],-size/2,-size/2,size,size);
      ctx.restore();
    }
  }
  function drawUnit(u, reveal=1) {
    const station=u===match.station;
    const color=colors[u.team];
    const hurt=match.phase==='fight' ? unit(1-(match.time-u.hurt)/.23) : 0;
    const r=u.radius, size=u.size;
    const alpha=match.phase==='over' ? .38 : 1;
    ctx.save();
    ctx.globalAlpha=alpha*reveal;
    ctx.translate(u.x,u.y);
    if (station) {
      // The rotating ring mirrors the progress indicator at the top.
      ctx.save();
      ctx.rotate(-Math.PI/2);
      circle(0,0,r+1,null,'#365a8533',4);
      ctx.beginPath();ctx.arc(0,0,r+1,0,tau*match.charge);ctx.lineWidth=4;ctx.strokeStyle='#039e82';ctx.stroke();
      ctx.rotate(tau*match.charge);
      circle(r+1,0,5,'#02b683','white',2);
      ctx.restore();
    }
    ctx.save();
    if (u.kind==='destroyer' && u.aim && u.aim.x>u.x) ctx.scale(-1,1);
    ctx.rotate(rotation(u));
    if (u.kind==='destroyer') {
      const pulse=6+Math.sin(match.time*9);
      for(const dy of [-6,9,23]) {
        glow(61,dy,pulse+6,'#36b8ff');
        light(59,dy,67+pulse,dy-1,3.1,'#6abfee');
      }
    }

    ctx.scale(1+.085*hurt,1+.085*hurt);
    const side=u.kind==='yoda' ? size*1.30 : size;
    ctx.globalAlpha=alpha;
    ctx.drawImage(sprites[u.sprite],-side/2,-side/2,side,side);
    ctx.restore();
    if(station) {
      const x=-.16*size, y=-.18*size;
      glow(x,y,8+match.charge*(17+6*Math.sin(7*match.time)),fire.station);
      circle(x,y,2+6*match.charge,'#f2fff2','#08b680',1.7);
    }
    if (hurt) {
      ctx.save();ctx.globalAlpha=hurt;
      circle(0,0,r*(1.25-hurt*.28),'#fff5',color,2.5);
      ctx.restore();
    }
    const w=station?157:u.kind==='destroyer'?105:u.kind==='falcon'?83:u.melee?67:54;
    const h=station?9:6;
    const y=u.kind==='destroyer' ? -58 : -r-(station?15:10);
    ctx.beginPath();ctx.roundRect(-w/2-1,y-1,w+2,h+2,h);
    ctx.fillStyle='#91a7c1';ctx.fill();
    ctx.strokeStyle='#ffffff';ctx.lineWidth=1.7;ctx.stroke();
    ctx.save();
    ctx.beginPath();ctx.roundRect(-w/2,y,w,h,h);ctx.clip();
    ctx.fillStyle=color;ctx.fillRect(-w/2,y,w*u.hp/u.max,h);
    if (station) {
      for(let i=1;i<8;i++)line(-w/2+w*i/8,y,-w/2+w*i/8,y+h,1,'#ffffffa0');
    }
    ctx.restore();
    ctx.restore();
  }
  function drawBeam() {
    const st=match.station, t=match.elapsed, lock=match.phase==='lock';
    const x=st.x-st.size*.16, y=st.y-st.size*.18;
    const first=match.targetIndex===0;
    const power=lock ? unit(t/(first ? 1.03 : .52)) : 1;
    ctx.save();
    ctx.fillStyle='rgba(11,35,65,'+(first ? power*.21 : .21)+')';
    ctx.fillRect(0,-top,width,canvas.height/(density*scale));
    for(let i=0;i<8;i++){
      const a=tau*i/8 + (lock?t:.1);
      const radius=24+68*(1-power);
      light(x+radius*Math.cos(a),y+radius*Math.sin(a),x,y,2.6,fire.station);
    }
    const v=match.targets[match.targetIndex];
    if(v){
      if(lock) {
        ctx.save();
        ctx.translate(v.x,v.y);
        ctx.rotate(t*2.9);
        const r=v.radius+10+(1-power)*34;
        for(let j=0;j<4;j++){
          ctx.rotate(Math.PI/2);
          ctx.beginPath();ctx.arc(0,0,r,-.5,.5);ctx.strokeStyle='#027f61';ctx.lineWidth=3.1;ctx.stroke();
          line(r-7,0,r+6,0,3.5,'white');
        }
        ctx.restore();
        ctx.setLineDash([4,10]);line(x,y,v.x,v.y,1.6,'#008866ad');ctx.setLineDash([]);
      } else {
        const age=t;
        const f=unit(age/.28);
        const X=x+(v.x-x)*f,Y=y+(v.y-y)*f;
        const w=18*unit((.71-age)/.34);
        light(x,y,X,Y,w,'#00ac65');
        light(x,y,X,Y,w*.6,'#70ff9c');
        glow(X,Y,42,'#2dff82');
      }
    }
    glow(x,y,48+power*54,'#16ee84');
    circle(x,y,6+power*14,'#fafff8');
    ctx.restore();
  }
  const transmission = get('#transmission');
  const projector = get('.projector');
  const hologram = get('#hologram');
  const dismiss = get('.holo-close');

  // Stacked faces give the letters depth as the projection slowly turns.
  function project(open, moveFocus = true) {
    if (open && transmission.hidden) return;
    if (open && !hologram.querySelector('.holo-depth')) {
      const face = get('.holo-name strong');
      for (let i = 12; i > 0; i--) {
        const layer = document.createElement('span');
        layer.className = 'holo-depth';
        layer.setAttribute('aria-hidden', 'true');
        layer.textContent = face.textContent;
        layer.style.setProperty('--depth', i);
        face.before(layer);
      }
    }
    hologram.hidden = !open;
    transmission.classList.toggle('is-open', open);
    projector.setAttribute('aria-expanded', String(open));
    projector.title = open ? 'Close hologram' : 'Play hologram';
    projector.setAttribute('aria-label', projector.title);
    result.inert = open;
    if (moveFocus) (open ? dismiss : projector).focus({preventScroll:true});
  }
  projector.addEventListener('click', () => project(hologram.hidden));
  hologram.addEventListener('click', () => project(false));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !hologram.hidden) project(false);
  });

  function victory() {
    const empire=match.winner===1;
    result.dataset.winner=empire?'empire':'republic';
    result.querySelector('use').setAttribute('href',empire?'#hex-mark':'#wing-mark');
    result.querySelector('h2').textContent=empire?'Empire victory':'Republic victory';
    result.querySelector('p').textContent=empire?'The Death Star reached full charge.':'The Death Star was destroyed.';
    const focusReplay=controls.contains(document.activeElement);
    controls.hidden=true;
    result.hidden=false;
    transmission.hidden=empire;
    if (focusReplay) result.querySelector('button').focus({preventScroll:true});
    victoryTime=0;
    const color=colors[match.winner];
    for(let i=0;i<128;i++){
      const a=i*tau/128, v=random(125,490);
      effects.push({kind:'spark',x:width/2,y:height/2,vx:Math.cos(a)*v,vy:Math.sin(a)*v,
        age:0,duration:random(1.4,2.7),color:i%3===0?'#ffffff':color,weight:random(2,6)});
    }
  }
  function refreshHUD() {
    const text=(node,newText)=>{ if(node.textContent!==String(newText)) node.textContent=newText; };
    text(blue,match.units.filter(u=>u.hp && u.team===0).length);
    text(red,match.units.filter(u=>u.hp && u.team===1).length);
    const value=Math.floor(match.charge*100);
    if (track.getAttribute('aria-valuenow')!==String(value)) track.setAttribute('aria-valuenow',value);
    text(percent, value+'%');
    meter.style.transform='scaleX('+match.charge+')';
    text(clock,'00:'+String(Math.floor(match.time)).padStart(2,'0'));
  }
  function paint() {
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.scale(density*scale,density*scale);
    ctx.translate(0,top);
    ctx.lineCap='round';
    if (entrance) return drawEntrance();
    const reveal=fadeIn ? ease(unit(match.time/.32)) : 1;
    if (match.phase==='fight') drawTrails();
    for (const u of match.units) if (u.hp) drawUnit(u,reveal);
    ctx.globalAlpha=reveal;
    for (const u of match.units) if (u.hp && u.melee) saber(u);
    ctx.globalAlpha=1;
    for (const shot of match.shots) drawShot(shot);
    if (match.phase==='lock' || match.phase==='beam') drawBeam();
    drawEffects();
    refreshHUD();
  }
  function tick() {
    for(const e of effects) e.age+=step;
    effects=effects.filter(e=>e.age<e.duration);
    if (match.phase==='over') { victoryTime+=step; return; }
    if (match.phase==='fight' && Math.round(match.time*60)%3===0) {
      for(const u of match.units) if (u.hp){
        trails[u.id].unshift({x:u.x,y:u.y});
        if(trails[u.id].length>13) trails[u.id].pop();
      }
    }
    match.step(step);
    if(match.phase==='over') victory();
  }
  function loop(now) {
    frame=0;
    if (!active || !match || paused || document.hidden) return;
    const dt=then ? Math.min(.12,(now-then)/1000) : 0;
    then=now;
    if (entrance) {
      entrance.age+=dt;
      advanceEntrance();
      paint();
    } else {
      lag+=dt*(match.phase==='over'?1:rate);
      if(lag>=step){
        while(lag>=step){ tick();lag-=step; }
        paint();
      }
    }
    if (match.phase!=='over' || victoryTime<2.8) frame=requestAnimationFrame(loop);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    then=lag=0;
    if(active && match && !paused && !document.hidden) frame=requestAnimationFrame(loop);
  }
  function resize(){
    if (!active || root.dataset.phase==='ready') return;
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if(w===0 || h===0)return;
    density=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(w*density);
    canvas.height=Math.round(h*density);
    const hud=score.offsetTop+score.offsetHeight+6;
    const bottom=parseFloat(getComputedStyle(root).getPropertyValue('--controls'));
    const area=Math.max(60,h-2*score.offsetTop-score.offsetHeight-bottom-12);
    scale=Math.min(Math.sqrt(w*area/(1380*680)),area/391,w/373);
    top=hud/scale;
    width=w/scale;
    height=area/scale;
    if (match) {
      match.resize(width,height);
      if (entrance) {
        entrance=planEntrance(entrance.age);
        advanceEntrance();
      }
      trails=match.units.map(()=>[]);
      effects=[];
      paint();
    }
  }
  function setPause(value) {
    paused=value;
    const title=paused?'Resume':'Pause';
    play.title=title;
    play.setAttribute('aria-label',title);
    play.querySelector('path').setAttribute('d',paused?'M6 3 21 12 6 21Z':'M6 4h4v16H6zm8 0h4v16h-4z');
    schedule();
  }
  function restart(initial=false) {
    if (!active || !sprites.length) return;
    const focusBack=result.contains(document.activeElement);
    root.dataset.phase=initial && !reduced ? 'entering' : 'playing';
    controls.hidden=false;
    result.hidden=true;
    project(false, false);
    transmission.hidden=true;
    if(focusBack)play.focus({preventScroll:true});
    match=null;
    resize();
    match=createBattle(width,height,event);
    effects=[];
    trails=match.units.map(()=>[]);
    fadeIn=root.dataset.phase==='entering';
    entrance=fadeIn ? planEntrance() : null;
    if (entrance) advanceEntrance();
    setPause(false);
    paint();
  }
  function navigate() {
    active=location.hash==='#miscellaneous';
    if (!active) {
      if(!hologram.hidden) project(false, false);
      transmission.hidden=result.hidden=true;
      match=entrance=null;
      invite.inert=false;
      root.dataset.phase='ready';
    }
    schedule();
  }
  async function start() {
    if (!active || invite.inert) return;
    invite.inert=true;
    root.focus({preventScroll:true});
    if(!loaded){
      icons.src='assets/sky/icons.svg';
      yoda.src='assets/battle/yoda.svg';
      destroyer.src='assets/battle/destroyer.svg';
      loaded=Promise.all([icons.decode(),yoda.decode(),destroyer.decode(),document.fonts.ready]).then(()=>{
        for(let i=0; i<=6; i++){
          const img=document.createElement('canvas');
          img.width=img.height=i===3?512:288;
          const source = i===6 ? yoda : i===5 ? destroyer : icons;
          img.getContext('2d').drawImage(source,i>=5 ? 0 : i*100,0,100,100,0,0,img.width,img.height);
          sprites.push(img);
        }
      });
    }
    try {
      await loaded;
    } catch (error) {
      loaded=null;
      invite.inert=false;
      console.error('Could not load the fleet artwork.',error);
      return;
    }
    if (active && invite.inert && !match) restart(true);
  }
  for (const button of invite.querySelectorAll('button')) button.addEventListener('click',start);
  play.addEventListener('click',()=>setPause(!paused));
  speed.addEventListener('click',()=>{
    rate=rate===1?2:1;
    speed.textContent=rate+'\u00d7';
    speed.setAttribute('aria-label','Speed '+rate+'x');
  });
  get('#battle-restart').addEventListener('click',()=>restart());
  result.querySelector('button').addEventListener('click',()=>restart());
  window.addEventListener('resize',resize);
  window.addEventListener('hashchange',navigate);
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('pagehide',()=>cancelAnimationFrame(frame));
  window.addEventListener('pageshow',e=>{if(e.persisted)navigate()});
  navigate();
})();
