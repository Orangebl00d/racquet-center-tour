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
  function svg(id) {
    if(!tennis[id]&&!pickleball[id]) throw Error('Unknown glazing view '+id);
    return '<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="1152" viewBox="0 0 1024 576">'+
      '<defs><linearGradient id="smoke" x1="0" y1="0" x2="0.06" y2="1">'+
      '<stop stop-color="#30414a"/><stop offset=".4" stop-color="#13272e"/>'+
      '<stop offset="1" stop-color="#071819"/></linearGradient></defs>'+
      panes(tennis[id],.80)+panes(pickleball[id],.70)+'</svg>';
  }
  const urls=new Map();
  function url(id) {
    if(!urls.has(id)) urls.set(id,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(id)));
    return urls.get(id);
  }
  if(typeof window==='undefined') module.exports={svg};
  else window.glazing={url};
})();
