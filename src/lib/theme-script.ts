/* Runs before first paint: the same sun formula as src/scene/sky.ts, boiled
   down, so the page never flashes the wrong theme. */
export const themeScript = `(function(){var e=document.documentElement,t=null;e.setAttribute("data-js","");try{t=localStorage.getItem("light")}catch(_){}
if(t!=="light"&&t!=="dark"){var r=Math.PI/180,d=Date.now()/864e5+2440587.5-2451545,s=Math.sin,c=Math.cos,g=(357.529+.98560028*d)*r,l=(280.459+.98564736*d+1.915*s(g)+.02*s(2*g))*r,o=23.439*r,a=Math.atan2(s(l)*c(o),c(l)),k=Math.asin(s(o)*s(l)),h=(280.46061837+360.98564736629*d-71.41)*r-a,f=41.83*r;t=Math.asin(s(f)*s(k)+c(f)*c(k)*c(h))/r>-2?"light":"dark"}
e.setAttribute("data-theme",t)})()`;
