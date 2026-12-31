/* Biscayne Shores. Render-only plantings, in project feet. Static batches keep
   draw cost independent of the number of individual twigs and leaflets. */
window.addLandscape = function addLandscape(THREE, scene) {
  if (scene.getObjectByName('Biscayne foliage')) return;
  const {sin, cos, PI, sqrt} = Math, TAU = 2 * PI, ft = 0.3048;
  let seed = 542681;
  function rand() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const range = (a,b) => a + (b-a)*rand();

  // A single locally grown cutout atlas. Each island is padded for mipmaps.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const pen = canvas.getContext('2d');
  if (!pen) return;
  function green(l,h=0) {
    return 'rgb('+Math.round(83*l+h)+','+Math.round(108*l)+','+Math.round(54*l-h*.4)+')';
  }
  function dab(x,y,w,h,angle,c) {
    pen.fillStyle=c;
    pen.beginPath();
    pen.ellipse(x,y,w,h,angle,0,TAU);
    pen.fill();
  }
  // Offset clusters along branch tips. Thin growth at the outer edge gives
  // the sky a chance to show through and keeps the trees out of silhouette.
  for (let i=0;i<2;i++) {
    const ox = 256+i*512;
    for(let n=0;n<70;n++){
      const a=rand()*TAU, r=sqrt(rand()), x=ox+160*r*cos(a), y=256+151*r*sin(a);
      const size=range(27,46), brightness=range(.55,.93)+(240-y)*.001;
      dab(x,y,size,size*.76,a,green(brightness*.8));
      for(let m=0;m<24;m++){
        const t=rand()*TAU, radius=sqrt(rand())*size, dx=radius*cos(t),dy=radius*sin(t)*.84;
        const tone=brightness+range(-.12,.29)-dy*.004;
        dab(x+dx,y+dy,range(7,17),range(5,11),t,green(tone,i*5));
        for(let j=0;j<5;j++){
          dab(x+dx+range(-15,15),y+dy+range(-12,12),range(2,6),range(1.7,3.4),rand()*PI,green(tone+range(-.17,.35),i*8));
        }
      }
    }
  }
  for(let side of [-1,1]) {
    for(let x=49;x<990;x+=range(6,10)){
      const f=(x-40)/950;
      const y=640+side*range(1,5), width=Math.pow(sin(f*PI),.55)*range(76,111);
      const tip=x+width*range(.36,1.21), bend=side*width*.7;
      pen.beginPath();
      pen.moveTo(x,y);
      pen.quadraticCurveTo(x+6,y+bend,tip,y+side*width);
      pen.quadraticCurveTo(x+17,y+bend,x+range(6,12),y);
      pen.fillStyle=green(range(.78,1.24),range(-3,12));
      pen.fill();
    }
  }
  pen.fillStyle='#9a9b55';
  pen.beginPath();
  pen.moveTo(14,634);pen.lineTo(1007,639);pen.lineTo(1007,641);pen.lineTo(14,646);pen.fill();
  // A broken distant canopy backed by dark understory, rendered on two
  // staggered rings beyond the nearby roofs. Vary the scale and orientation.
  pen.fillStyle='#304538'; pen.fillRect(0,929,1024,95);
  for (let i=0;i<95;i++){
    const x=range(-45,1060),w=range(56,168), y=range(787,934);
    pen.drawImage(canvas,rand()<.5?0:512,0,512,512,x,y,w,w*.93);
  }
  const atlas = new THREE.CanvasTexture(canvas);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy=2;
  const near = [], distant = [], wood = [];
  // Store planar X, northing, elevation in feet until the final conversion.
  function vertex(out,p,u,v,tone,warm=0){
    out.push(p[0]*ft,p[2]*ft,-p[1]*ft,u/1024,1-v/1024,tone+warm,tone,tone-warm*.36);
  }
  function quad(out,a,b,c,d,u,v,w,h,l,top=l,warm=0){
    vertex(out,a,u,v+h,l,warm);vertex(out,b,u+w,v+h,l,warm);
    vertex(out,c,u+w,v,top,warm);vertex(out,d,u,v,top,warm);
  }
  function limb(x,y,z,X,Y,Z,r,tip){
    const off=(a,x,y,z,r)=>[x+cos(a)*r,y+sin(a)*r,z];
    for(let i=0;i<6;i++){
      const a=i*PI/3,b=a+PI/3;
      quad(wood,off(a,x,y,z,r),off(b,x,y,z,r),off(b,X,Y,Z,tip),off(a,X,Y,Z,tip),0,0,0,0,.69,.94);
    }
  }
  function spray(batch,x,y,z,w,h,a,tilt,tone,warm=0){
    const dx=.5*w*cos(a),dy=.5*w*sin(a),ux=h*tilt*sin(a),uy=-h*tilt*cos(a);
    quad(batch,[x-dx,y-dy,z],[x+dx,y+dy,z],[x+dx+ux,y+dy+uy,z+h],[x-dx+ux,y-dy+uy,z+h],
      rand()<.5?5:517,5,502,502,tone*.55,tone*1.28,warm);
  }
  function tree(x,y,h,spread=1,existing=false){
    const radius=h*.42*spread, a0=rand()*TAU, tone=range(.69,1.1),warm=range(-.11,.17);
    if (!existing) limb(x,y,-.35,x,y,h*.48,h*.022,h*.012);
    for (let i=0;i<7;i++) {
      const angle=a0+i*2.4, dist=i===6?0:radius*range(.41,.62);
      const dx=dist*cos(angle),dy=dist*sin(angle), z=h*(i===6?.61:range(.29,.49));
      if(!existing && i<4) limb(x,y,h*.31,x+dx*.86,y+dy*.86,z+h*.2,h*.013,h*.005);
      for (let j=0;j<3;j++){
        spray(near,x+dx,y+dy,z,radius*range(1.14,1.66),h*range(.38,.56),
          angle+j*PI/3+.15,range(-.61,.61),tone*(1-dx*.32/radius+(i===6?.15:0)),warm);
      }
    }
  }
  function palm(x,y,h){
    const lean=range(-.054,.054)*h, head=h*.85, X=x+lean;
    limb(x,y,-.24,X,y,head*.95,.54,.34);
    limb(X,y,head*.95,X,y,head,.44,.37);
    const start=rand()*TAU;
    for(let i=0;i<19;i++){
      const a=start+i*2.4,c=cos(a),s=sin(a),level=i/18;
      const length=h*range(.27,.34)*(1-level*.5),spread=range(1.2,2.1);
      const slope=range(.08,.39)+level*1.65,bend=range(.59,.83)+.09*level;
      const tone=range(.55,.94)+level*.4;
      const point=(t,k)=>{
        const u=length*t, v=k*spread+.07*length*t*t;
        return [X+c*u-s*v,y+s*u+c*v,head+u*(slope-bend*t)-Math.abs(k)*.28+k*t*.67];
      };
      for(let m=0;m<7;m++){
        const t=m/7,q=(m+1)/7;
        quad(near,point(t,-1),point(t,1),point(q,1),point(q,-1),
          14+992*t,518,992/7,244,tone*(.73+t*.4),tone*(.73+q*.4));
        // Frond length follows U, not V, on this rectangular atlas island.
        const i0=near.length-32;
        for(let k=0;k<4;k++){
          near[i0+k*8+3]=(14+992*(k<2?t:q))/1024;
          near[i0+k*8+4]=1-((k===0||k===3)?518:762)/1024;
        }
      }
    }
  }

  // Preserve the street view, all gates and both walking aisles. The only
  // interior foliage is low planting on the two specified grass panels.
  for(const [left,right] of [[5,54],[88,305]]){
    for(let x=left;x<right;x+=range(13,24)){
      for(let j=0;j<7;j++) {
        const y=-30+range(-5,5),xx=x+range(-3,3),h=range(1.1,2.6);
        for(let i=0;i<3;i++) spray(near,xx,y,-.16,4.7,h,rand()*TAU,range(-.43,.43),.94,.16);
      }
    }
  }
  // The eastern park already has mature trees. Add irregular outer sprays
  // anchored to the same trunk centers, without duplicating their trunks.
  for (const [x,y,h] of [[505,112,36],[545,118,40],[585,112,44],[640,118,48],
    [508,14,36],[552,4,40],[596,-18,44],[520,-52,48],[640,-40,36],[692,58,40]]) tree(x,y,h,.98,true);

  // Follow the tree masses in the aerial around backyards, field edges
  // and lawn. Keep all stems outside paths, parking bays and buildings.
  for (const [x,y,h] of [
    [-211,8,33],[-207,111,34],[-69,94,28],[526,-22,29],[617,5,35],
    [657,-71,32],[570,104,28],[795,14,38],[787,103,33],
    [-266,18,41],[-268,-88,38],[-270,-255,44],[-353,8,37],[-409,-131,33],
    [35,-177,28],[57,-188,37],[126,-188,26],[343,-177,45],[388,-167,33],
    [493,-170,41],[583,-184,35],[663,-173,30],[809,-156,30],
    [-161,-272,40],[-123,-287,45],[-87,-299,37],[135,-282,28],[189,-290,47],
    [208,-291,39],[264,-300,33],[378,-295,32],[416,-296,35],[671,-291,38],
    [-191,200,34],[-131,198,24],[-66,202,28],[105,227,39],[195,245,37],
    [297,230,36],[413,265,47],[523,256,47],[566,227,42],[693,250,43],
    [576,321,47],[612,295,35],[683,319,41],[878,-69,35]
  ]) tree(x,y,h);
  for(const [x,y,h] of [
    [-207,-70,42],[-73,122,46],[-13,99,38],[498,-66,44],[584,-119,52],
    [624,-124,44],[592,58,47],[682,103,42],[483,-191,45],
    [-159,-235,38],[-41,-275,49],[72,-226,42],[216,-255,46],[318,-261,42],
    [454,-272,46],[558,-284,51],[-195,249,39],[102,203,41],[290,206,43],
    [451,202,49],[465,199,40],[551,211,48],[678,208,40],[812,81,38]
  ]) palm(x,y,h);

  for(const [x0,x1,y0] of [[-198,388,289],[447,817,421],[-185,488,562],[-203,583,-482],[-420,530,-654]]) {
    for(let x=x0;x<x1;x+=range(17,55)) tree(x,y0+range(-8,8),range(27,57));
  }
  for (const [radius,count] of [[927,29],[1187,31],[1598,37],[1856,43]]) {
    const step=TAU/count;
    for (let i=0;i<count;i++) {
      const a=i*step+radius*.01,b=a+step*1.16;
      const height=range(38,66)*(radius/927)**.7;
      const edge=(angle,z)=>[285+cos(angle)*radius,sin(angle)*radius,z];
      quad(distant,edge(a,-5),edge(b,-5),edge(b,height),edge(a,height),5,773,1014,246,.71,.98);
    }
  }
  function batch(source,mat,name,shadow) {
    const count=source.length/8,geo=new THREE.BufferGeometry();
    const positions=new Float32Array(count*3),colors=new Float32Array(count*3),uv=new Float32Array(count*2);
    const indices=count<65536?new Uint16Array(count*1.5):new Uint32Array(count*1.5);
    for(let i=0;i<count;i++){
      const s=i*8,v=i*3;
      for(let k=0;k<3;k++){positions[v+k]=source[s+k];colors[v+k]=source[s+5+k]}
      uv[2*i]=source[s+3];uv[2*i+1]=source[s+4];
      if(i%4===0)indices.set([i,i+1,i+2,i,i+2,i+3],i*1.5);
    }
    geo.setIndex(new THREE.BufferAttribute(indices,1));
    geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,mat);
    mesh.castShadow=shadow;mesh.receiveShadow=source===wood;mesh.name=name;
    scene.add(mesh);
  }
  const leaves=new THREE.MeshBasicMaterial({map:atlas,vertexColors:true,alphaTest:.36,side:THREE.DoubleSide});
  leaves.shadowSide=THREE.DoubleSide;
  batch(near,leaves,'Biscayne foliage',true);
  batch(distant,leaves,'Distant treeline',false);
  batch(wood,new THREE.MeshLambertMaterial({color:0x867465,vertexColors:true,side:THREE.DoubleSide}),'Tree trunks',true);
};
