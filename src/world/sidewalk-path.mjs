const directions=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// Short, bounded searches between exact curb positions. Validate every
// segment, including the last fractional step and any simplified bends.
export function sidewalkPath(start,end,safe,limit=220){
  if(!safe(start.x,start.z)||!safe(end.x,end.z))return null;
  function visible(a,b){
    const n=Math.ceil(distance(a,b)/.2);
    for(let i=1;i<n;i++)if(!safe(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;
    return true;
  }
  const first={x:start.x,z:start.z,i:0,j:0,cost:0,score:0};
  const open=[first],costs=new Map([[0,0]]);
  while(open.length && limit-->0){
    let best=0;
    for(let i=1;i<open.length;i++)if(open[i].score<open[best].score)best=i;
    const p=open[best];
    open[best]=open.at(-1);
    open.pop();
    const remaining=distance(p,end);
    if(remaining<1 && visible(p,end)){
      const nodes=[{x:end.x,z:end.z}];
      for(let q=p;q;q=q.previous)if(distance(q,nodes.at(-1))>1e-6)nodes.push({x:q.x,z:q.z});
      nodes.reverse();
      const points=[nodes[0]];
      for(let i=0;i<nodes.length-1;){
        let next=nodes.length-1;
        while(next>i+1&&!visible(nodes[i],nodes[next]))next--;
        points.push(nodes[next]);
        i=next;
      }
      return points;
    }
    for(const [di,dj] of directions){
      const i=p.i+di,j=p.j+dj,k=i*1024+j;
      const cost=p.cost+.6*Math.hypot(di,dj);
      if(cost>= (costs.get(k)??Infinity))continue;
      const x=start.x+i*.6,z=start.z+j*.6;
      if(!safe(x,z)){costs.set(k,-1);continue;}
      const q={x,z,i,j,cost,previous:p};
      if(!visible(p,q))continue;
      costs.set(k,cost);
      q.score=cost+1.2*distance(q,end);
      open.push(q);
    }
  }
  return null;
}
