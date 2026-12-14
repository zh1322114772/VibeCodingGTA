// The site order also selects the cast and the local errand. Save keys use
// the region ID so moving a stall never awards its first visit twice.
export const markets = [
  ['Lantern Market','Night buses start here after the lanterns come on.','plums'],
  ['Palm Court Hotel','The cinema crew buy breakfast here after the late show.','oranges'],
  ['Seabreeze Cafe','The pier lights make a fine backdrop for the last set.','lemons'],
  ['Harbor Exchange','The dock crews time their breaks to the ferry horn.','pears'],
  ['Terrace Gardens','The gardeners bring the first fruit down from the ridge.','figs'],
  ['Coral Point Cabins','The tide pools are full of tiny crabs this morning.','limes'],
  ['Runway View Cafe','The pilots call this the best seat off the runway.','apples'],
  ['Suburbia Park','The school band rehearses here on the grass.','berries'],
  ['Golden Valley Farmstand','The orchard carts beat the delivery trucks here every day.','peaches'],
  ['Dry Creek Camp','The shade moves fast out here. Keep your water close.','dates'],
  ['North Range Trailhead','The high pass throws the drumbeat right back at us.','cherries'],
  ['Fern Hollow Picnic Area','Stand still by the clearing and you might see a doe.','blackberries'],
  ['Reedbank Picnic Point','You can hear the marina bell across the reeds.','grapes'],
  ['West Cape Fishing Village','The lighthouse keeper always asks for an encore.','apricots'],
];
const surnames=['Kwan','Costa','Vinh','Amari','Bell','Ríos','Neri','Park','Hale','Patel','Roux','Avery','Chen','Singh'];
const names=['Jo','Remy','Kai','Aya','Ellis','Zuri','Sol','Pia','Jin','Otis','Fran','Ivy','Miro','Lea'];
export const roles=['drummer','vendor','shopper','reader','friend'];
export const marketKey=id=>'market-'+id;

export function marketCast(index){
  return roles.map((role,i)=>({
    role, name:names[(index+3*i)%names.length]+' '+surnames[(index+2*i)%surnames.length],
  }));
}

export function findClearing(anchor,clear,seed=0){
  for(let ring=1;ring<=24;ring++){
    const samples=Math.max(24,ring*4);
    for(let i=0;i<samples;i++){
      const angle=(i+seed*.37+ring*.45)*2*Math.PI/samples;
      const x=anchor.x+6*ring*Math.cos(angle),z=anchor.z+6*ring*Math.sin(angle);
      if(clear(x,z))return {x,z};
    }
  }
  return null;
}

// Conversations are optional and coexist with the main mission. Only a
// completed favour persists. Leaving a stall never locks an objective.
export function marketEvent(index,done=false,place=markets[index][0]){
  const [,local,fruit]=markets[index], cast=marketCast(index);
  const [drummer,vendor,shopper,reader,friend]=cast.map(p=>p.name);
  const errands=[
    [
      ['drummer',`I'm playing an encore at ${place}. Could you get my spare shakers from ${vendor} at the stall?`],
      ['vendor',`Here are the shakers. Take them back to ${drummer} by the drum.`],
      ['drummer',`That's the sound! Here's your share of the tips.`],
    ],
    [
      ['vendor',`Could you bring this bag of ${fruit} to ${reader} on the bench?`],
      ['reader',`My picnic! Would you tell ${friend} beside me there's enough to share?`],
      ['friend',`Perfect timing. Let me pay you for the delivery.`],
    ],
    [
      ['shopper',`I lost my bike key at ${place}. Could you ask ${reader} on the bench?`],
      ['reader',`A brass key? I picked it up by the path. Please take it to ${shopper} near the stall.`],
      ['shopper',`That's mine! You saved me a long walk home.`],
    ],
  ];
  const route=errands[index%errands.length];
  const smallTalk=[local,`The ${fruit} are fresh. I saved the best for the regulars.`,
    `I came for the ${fruit} and stayed for the music.`,local,`Meet us at ${place} next time you're in town.`];
  let step=done ? route.length : 0;
  return {
    cast,
    get step(){return step;},
    get target(){return route[step]?.[0] ?? null;},
    talk(role,{rain=false,night=false}={}){
      const i=roles.indexOf(role);
      if(i<0)throw Error('Unknown market role');
      if(route[step]?.[0]!==role){
        const wet=[
          'Hear that? The rain is keeping time on the awning.',
          'Come under the awning. I’ll wrap the fruit so it stays dry.',
          'I timed my walk home badly. I hope this bag holds up.',
          'One wet page and the ink starts to run.',
          'We picked the one bench without a roof!',
        ];
        const late=[
          'One last quiet set before we pack up.',
          `The ${fruit} are going home with me if nobody wants them.`,
          'I always forget how early the last bus leaves.',
          'I should have brought my reading light.',
          `Look back at ${place} after dark. The whole place changes.`,
        ];
        return {line:(rain?wet:night?late:smallTalk)[i],reward:0};
      }
      const line=route[step++][1];
      return step===route.length ? {line:line+'  +$45',reward:45} : {line,reward:0};
    },
  };
}
