// Select the actual wall behind each window, including the asymmetric
// garage wing and recessed courtyard. The garage has its own clerestory.
export function frontWindows(layout,y,palette){
  const {main,wings,form}=layout;
  const windows=[];
  for(const side of [-1,1]){
    let x=main.x+side*.27*main.width;
    const wing=wings.find(w=>y<w.height && Math.abs(x-w.x)<w.width/2);
    if(wing && (form==='ranch'||(layout.bayWindow && side===(palette%2?1:-1))))continue;
    const wall=wing??main;
    const width=Math.min(1.65,main.width*.13,wall.width*.56);
    if(wing)x=wing.x+side*(form==='craftsman'?wing.width*.29:0);
    windows.push({x,z:wall.z+wall.depth/2+.065,width});
  }
  return windows;
}

export function houseFrontage(parcel,layout){
  const {main,wings,form,porchWidth:w}=layout;
  const front=parcel.depth/2;
  const parts=[];
  const box=(kind,x,y,z,width,h,d,color)=>parts.push({kind,x,y,z,w:width,h,d,color});
  const modern=form==='coastal-modern',craft=form==='craftsman';
  const wood=parcel.hub==='pinewood'?'#66432c':modern?'#976843':'#80573a';
  const trim=modern?'#f3f0db':craft?'#ded1b3':'#e5d7bd';
  const accent=['#355c54','#8f4836','#346073','#6c4433'][parcel.palette%4];
  const wall=craft?wings[0]:main;
  const wallZ=wall.z+wall.depth/2;
  // Fill the recess inside the existing collision footprint with an entry hall.
  const recess=Math.max(0,front-wallZ);
  box('wall',0,1.56,wallZ+recess/2,2.52,3.12,recess+.04,trim);
  box('threshold',0,.12,front+.7,w,.24,1.4,craft?'#948678':'#c7b99f');
  box('jamb',0,1.39,front+.07,1.56,2.36,.14,wood);
  box('door',0,1.36,front+.17,1.31,2.23,.1,accent);
  box('handle',.47,1.21,front+.25,.06,.27,.08,'#d6b574');
  if(modern){
    for(let i=0;i<5;i++)box('slat',-.27,1+i*.29,front+.23,.57,.13,.04,'#99c2c0');
    for(let i=0;i<4;i++)box('screen',-w*.39+i*.19,1.59,front+.76,.09,2.7,.65,wood);
  }else{
    box('light',0,1.92,front+.24,.94,.67,.05,'#7b9d9e');
    box('bar',0,1.92,front+.28,.06,.67,.05,trim);
  }
  box('roof',0,3.05,front+.68,w,.22,1.52,modern?trim:wood);
  for(const side of [-1,1]){
    const x=side*w*.42;
    box('trim',side*w*.52,1.35,front+.12,.12,2.1,.12,trim);
    box('post',x,1.59,front+1.06,craft ? .25 : .16,2.7,.18,modern?wood:trim);
    if(craft)box('plinth',x,.66,front+1.06,.47,.84,.47,'#88796b');
    if(form==='courtyard'){
      box('rail',side*w*.36,.96,front+1.06,w*.22,.12,.16,wood);
      box('baluster',side*w*.26,.59,front+1.06,.1,.75,.1,trim);
    }
  }
  if(form==='ranch'){
    const wing=wings[0],z=wing.z+wing.depth/2;
    const width=wing.width-.68;
    box('garage',wing.x,1.41,z+.14,width,2.72,.13,wood);
    for(let i=0;i<4;i++)box('panel',wing.x,.42+i*.53,z+.23,width-.12,.48,.08,trim);
    for(const side of [-1,1])box('glass',wing.x+side*width*.24,2.5,z+.23,width*.43,.32,.08,'#57777e');
  }
  return parts;
}
