// Biscayne Shores. Use a finer surface grain on the long stretches of paving
// and a second roughness scale on turf, so both court and overhead views work.
window.dressSite = function(T,world,stills){
  const scene=world.scene;
  let seed=628312;
  function rnd(){return (seed=seed*16807%2147483647)/2147483647}
  function grain(strength,grass){
    const c=document.createElement('canvas');
    const size=c.width=c.height=512, ctx=c.getContext('2d');
    let pixels=ctx.createImageData(size,size);
    const v=pixels.data;
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const offset=4*(i+j*size);
      const n=(rnd()+rnd()+rnd()-1.5)*strength;
      const patch=grass?Math.sin(i*.081+Math.sin(j*.041))*6+Math.sin(j*.16+i*.11)*3+Math.cos(j*.061-i*.032)*4:0;
      v[offset]=v[offset+1]=v[offset+2]=Math.min(255,213+n+patch);
      v[offset+3]=255;
    }
    ctx.putImageData(pixels,0,0);
    if(grass)for(let i=0;i<23000;i++){
      const x=rnd()*size,y=rnd()*size;
      ctx.strokeStyle=rnd()>.45?'#44513b38':'#fffcda42';
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rnd()*7-3,y-rnd()*7);ctx.stroke();
    }
    const m=new T.CanvasTexture(c);m.anisotropy=8;
    m.wrapS=m.wrapT=T.RepeatWrapping;
    m.colorSpace=T.SRGBColorSpace;m.repeat.setScalar(grass?.25:.38);return m;
  }
  const yard=grain(59,true), cement=grain(23,false);
  const pickleGlass=new Set();
  scene.traverse(o=>{
    if(o.isMesh){
      const m=o.material,key=o.name;
      if(key.includes('#5f8a45')){
        m.color.set('#70864b');m.map=yard;m.roughness=1;
      }
      if(key.includes('#3b3d40')||key.includes('#cfc9bb')||key.includes('#4a4c4f')){
        m.map=cement;m.roughness=1;
      }
      if(key.startsWith('court:')) {m.roughness=.88;m.color.setRGB(.92,.94,.98)}
      if(o.userData.glass){
        const tint=/^glass:pct(\d+):/.exec(key);
        if(tint)pickleGlass.add(m);
        m.envMapIntensity=.84;m.roughness=.085;
      }
      if(key==='netTape') m.color.set('#eeeae0');
      if(key==='palmLeaf'||key==='leaf'||key==='leafDark'){o.visible=!window.addLandscape}
      if(m.userData.daylight)m.emissiveIntensity=.57;
    }
    if(o.isHemisphereLight)o.intensity=.74;
    if(o.isDirectionalLight){o.intensity=3.28;o.shadow.radius=stills?2.8:1.8}
  });
  // Only PICKLEGLASS uses the percentage material. Clear keeps the
  // renderer's subtle reflection, identical to the separate padel kits.
  window.setPickleTint=percent=>{
    if(![0,50,80,100].includes(percent))return;
    for(const material of pickleGlass)material.opacity = percent===0 ? 0.08 : percent/100;
  };
  window.setPickleTint(80);
  if(window.addLandscape)window.addLandscape(T,scene);
  scene.environmentIntensity=.76;
  scene.backgroundIntensity=1.62;
  scene.fog=new T.Fog(0xc4d4d7,193,815);
}
