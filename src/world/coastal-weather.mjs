const clamp=x=>Math.max(0,Math.min(1,x));
function ramp(start,end,hour){
  const t=clamp((hour-start)/(end-start));
  return t*t*(3-2*t);
}

// Prefer continuous transitions over changing the light at the top of an hour.
// The existing rain override remains useful for reproducible dry and wet drives.
export function coastalWeather(hour,rainOverride=null){
  const rain=rainOverride??(hour>=20 && hour<22);
  const mist=rain?0:ramp(5,6.5,hour)*(1-ramp(7.25,9,hour));
  const clouds=rain?1:ramp(17,19,hour)*(1-ramp(22,23.5,hour));
  return {
    rain, mist, clouds,
    cover:Math.max(mist*.72,clouds*.9),
    sunScale:1-.7*clouds-.42*mist,
    label:rain?'COASTAL RAIN · 21°C':mist>.35?'MORNING FOG · 19°C':clouds>.35?'OVERCAST · 22°C':null,
  };
}

export function weatherFog({near,far},weather,altitude=0){
  const low=1-ramp(25,220,altitude);
  const density=Math.max(weather.mist,weather.rain ? .58 : weather.clouds*.23)*low;
  return {near:near*(1-.91*density),far:far*(1-.47*density)};
}
