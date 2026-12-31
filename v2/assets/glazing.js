// Transparent glass pass for the six fixed cameras. The moving camera renders
// the same distinction directly from the PICKLEGLASS runs and clear padel kits.
// Coordinates refer to the 1024 x 576 composition, before object-fit cropping.
// Each polygon follows a visible PICKLEGLASS face. There is deliberately no
// polygon for the padel kits, including in views that show both products.
(() => {
  'use strict';
  const tennis = {
    hero: [
      // Tennis street frontage, ends, opposite baseline and dividing wings.
      '239,254 722,456 722,473 239,264',
      '722,456 822,373 821,389 722,473',
      '239,254 353,232 353,241 239,264',
      '353,232 822,373 821,389 352,241',
      '285,273 296,269 296,279 285,284',
      '323,289 333,285 333,295 323,300',
      '364,306 375,301 375,313 364,318',
      '413,327 425,321 425,333 413,339',
      '472,351 484,344 484,357 472,364',
      '540,380 551,373 551,387 540,394',
      '614,411 636,398 636,412 614,426',
      '388,243 373,247 373,255 388,251',
      '426,254 410,259 410,268 426,264',
      '469,267 454,273 454,282 469,277',
      '520,282 505,288 505,299 520,292',
      '579,300 562,306 562,317 579,311',
      '647,320 630,328 630,340 647,332',
      '726,344 710,354 710,367 726,357',
      // Court 9. End at the path beside the open padel court.
      '469,262 551,239 551,248 469,272',
      '473,220 554,238 554,247 473,229'
    ],
    street: [
      // Stay inside the powder-coated frame. The outside plantings are in front.
      '234,289 429,258 429,342 234,304',
      '432,258 480,250 480,353 432,343',
      '486,249 562,236 562,369 486,354',
      '570,235 716,213 716,402 630,384 610,378 598,377 570,371',
      '731,211 1024,164 1024,463 1009,459 1000,447 991,456 982,449 970,455 731,405'
    ],
    court: [
      '0,274 46,274 46,331 0,333',
      '48,282 81,285 81,313 48,329',
      '81,288 222,290 222,309 81,311',
      '222,290 627,279 627,326 480,318 407,313 222,309',
      '628,277 683,278 683,325 628,327',
      '685,278 1024,266 1024,340 685,325'
    ],
    ninth: [
      // The gate at the walkway separates the two tints on the shared run.
      '358,463 663,465 654,489 362,487',
      '414,119 604,119 599,146 410,144',
      '604,119 663,465 654,489 599,146',
      '377,412 423,174 424,186 381,424',
      // Foreground is the eight-court tennis bank. Padel is right of the path.
      '0,500 1024,502 1024,526 0,521',
      '165,501 184,501 161,576 140,576',
      '476,502 482,502 480,576 473,576',
      '773,503 792,503 809,576 785,576'
    ],
    padel: [
      // Only the tennis enclosure on the left. Cut around foreground benches.
      '0,265 273,290 273,308 252,310 252,306 246,306 246,311 229,313 229,309 219,310 219,314 185,319 185,313 166,314 166,321 66,335 66,324 29,328 29,340 0,344',
      '286,290 371,291 371,308 286,309'
    ]
  };
  const pickleball = {
    hero: [
      '355,219 413,234 413,249 355,234',
      '413,234 506,214 506,226 413,248'
    ],
    ninth: [
      '0,461 358,463 362,487 0,484',
      '330,443 407,117 411,147 343,459'
    ],
    pickleball: [
      // Outer wall, then the shorter dividers and gates. The white net stays clear.
      '0,265 513,276 513,313 0,325',
      '513,276 1024,257 1024,345 513,313',
      '0,316 96,300 96,326 0,380',
      '19,315 400,306 400,341 19,368',
      '288,296 401,303 401,338 288,315',
      '417,305 626,317 626,380 613,378 613,338 489,351 417,340',
      '513,300 812,306 812,346 513,326',
      '848,312 1024,316 1024,360 848,344',
      '689,324 1024,343 1024,457 689,393'
    ]
  };
  // Keep the sky reflection in the colour gradient. Apply opacity once per
  // sport, including where adjacent faces meet along the same post.
  function panes(faces,opacity){
    if(!faces)return '';
    const shapes=faces.map(points=>'<polygon points="'+points+'"/>').join('');
    return '<g fill="url(#smoke)" opacity="'+opacity+'">'+shapes+'</g>';
  }
  const levels=[0,50,80,100];
  let tint=80;
  // At full opacity the photo underneath contributes no detail. Project the
  // front of the rails and uprights over each pane, in the same order as the
  // return walls. Coordinates are camera positions, not construction dimensions.
  const posts={
    street:[[239,243,248,254,259,265,272,279,287,297,308,320,334,350,369,394]],
    court:[[14,34],[69],[95,127,154,181,204],
      [247,269,286,308,337,360,386,414,447,481,514,541,570,599],[658],[714,750,790,839,870,918,969]],
    pickleball:[[8,25,54,83,98,124,151,181,199,224,251,269,287,310,336,360,383,403,415,441,465,486],
      [535,558,582,599,621,647,674,706,740,778,818,866,919,977],
      [19,48,67,82],[48,97,141,239,289,360,381],[310,335,359,382],[462,527,570,610],
      [551,600,652,707,762],[859,921,977],[770,922]],
    padel:[[12,29,49,68,85,102,117,133,147,160,174,187,198,210,221,231,240,249,258,266],[305,326,348]],
    hero:[[251,263,274,285,296,309,323,336,349,364,379,396,413,432,451,472,493,516,540,563,588,614,641,667,694],
      [735,749,762,774,785,795,805,814],[249,260,271,282,293,304,314,324,334,344],
      [371,388,407,426,447,469,495,520,549,579,612,647,685,726,771]],
    ninth:[[365,407,452,498,520,566,612],[423,453,483,511,542,571],[],[],
      [33,96,165,217,277,343,408,478,555,626,702,778,859,940],[],[],[],
      [14,74,129,182,233,287,341]]
  };
  function opaquePane(id,face,i){
    const points=face.split(' ').map(p=>p.split(',').map(Number));
    const top=points[0], end=points[1];
    const width=id==='hero'?.7:id==='ninth'?1.9:id==='street'?3:1.8;
    const uprights=(posts[id][i]||[]).map(x=>{
      const ys=[];
      points.forEach(([a,b],k)=>{
        const [c,d]=points[(k+1)%points.length];
        if(x>=Math.min(a,c)&&x<Math.max(a,c))ys.push(b+(x-a)/(c-a)*(d-b));
      });
      if(ys.length<2)return '';
      const y=Math.min(...ys),bar=Math.max(...ys)-y;
      const size=Math.min(width*2,Math.max(.7,bar*.047));
      return '<rect x="'+(x-size/2).toFixed(2)+'" y="'+y.toFixed(2)+'" width="'+size.toFixed(2)+'" height="'+bar.toFixed(2)+'" fill="url(#metal)"/>';
    }).join('');
    return '<polygon points="'+face+'" fill="url(#smoke)" stroke="#0c1011" stroke-linejoin="round" stroke-width="'+width+'"/>'+
      '<polygon points="'+face+'" fill="url(#sheen)"/>'+uprights+
      '<path d="M'+top+' L'+end+'" stroke="#ddd4ba" stroke-opacity=".56" stroke-width="'+(width*.4)+'"/>';
  }
  function svg(id,percent=80) {
    if(!tennis[id]&&!pickleball[id]) throw Error('Unknown glazing view '+id);
    if(!levels.includes(percent))throw Error('Unknown glass opacity');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="1152" viewBox="0 0 1024 576">'+
      '<defs><linearGradient id="smoke" x1="0" y1="0" x2="0.06" y2="1">'+
      '<stop stop-color="#30414a"/><stop offset=".4" stop-color="#13272e"/>'+
      '<stop offset="1" stop-color="#071819"/></linearGradient>'+
      (percent===100?
        '<linearGradient id="metal"><stop stop-color="#71746a"/><stop offset=".19" stop-color="#222424"/><stop offset=".38" stop-color="#131310"/><stop offset=".88" stop-color="#0b0b09"/><stop offset="1" stop-color="#54534e"/></linearGradient>'+
        '<linearGradient id="sheen" x1="0" x2="1" y1="0" y2=".35" stop-color="#c4ddf1">'+
        '<stop stop-opacity="0"/><stop offset=".2" stop-opacity=".08"/><stop offset=".31" stop-opacity=".015"/><stop offset=".7" stop-opacity="0"/><stop offset=".92" stop-opacity=".09"/><stop offset="1" stop-opacity=".035"/></linearGradient>':'')+
      '</defs>'+
      (percent===100?[...tennis[id]||[],...pickleball[id]||[]].map((face,i)=>opaquePane(id,face,i)).join(''):
        panes(tennis[id],percent/100)+panes(pickleball[id],percent/100))+'</svg>';
  }
  const urls=new Map();
  function url(id,percent=tint) {
    const key=id+':'+percent;
    if(!urls.has(key)) urls.set(key,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(id,percent)));
    return urls.get(key);
  }
  if(typeof window==='undefined') module.exports={svg};
  else window.glazing={url,get tint(){return tint},set tint(value){tint=levels.includes(value)?value:80}};
})();
