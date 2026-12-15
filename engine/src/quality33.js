// 3.3 spatial supersampling: fixed output size, larger internal raster.
// No temporal history, so independently rendered chunks remain consistent.
export function rasterSize(w,h,requested=1){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1)throw new Error('Invalid output dimensions');
 const factor=Number(requested);
 if(!Number.isFinite(factor)||factor<1||factor>2)throw new Error('SSAA must be between 1 and 2');
 return {W:w,H:h,RW:Math.round(w*factor),RH:Math.round(h*factor),factor};
}
export function quality33Look(look){
 // Keep the intended focus pulse, reduce only the baseline depth-of-field softness.
 return {...look,coc:Math.max(0,(look.coc??0)-.7)};
}
