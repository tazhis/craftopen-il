export type Material = { name:string; grams:number; perKg:number };
export const exampleJob={
  materials:[{name:'PLA',grams:80,perKg:90}] as Material[],
  hours:3, minutes:15, watts:120, kWh:0.65, machine:3, reserve:8,
  setup:20, finishing:8, hourly:80, extras:2, delivery:0, quantity:4, markup:35, vat:18,
};
export type PrintJob=typeof exampleJob;

const pennies=(n:number)=>Math.round(n*100)/100;
export function printQuote(job:PrintJob) {
  const {materials,quantity:q,hours,minutes,watts,kWh,machine,reserve,setup,finishing,hourly,
    extras,delivery,markup,vat}=job;
  if(!Number.isInteger(q) || q<1 || !materials.length ||
     ![q,hours,minutes,watts,kWh,machine,reserve,setup,finishing,hourly,extras,delivery,markup,vat,
       ...materials.flatMap(m=>[m.grams,m.perKg])].every(n=>Number.isFinite(n) && n>=0))
    throw new RangeError('בדקו את הערכים שהזנתם');
  const duration=hours+minutes/60;
  const grams=materials.reduce((g,m)=>g+m.grams,0);
  const filament=materials.reduce((sum,m)=>sum+m.grams*m.perKg/1000,0)*q;
  const electricity=duration*watts/1000*kWh*q;
  const wear=duration*machine*q;
  const allowance=(filament+electricity+wear)*reserve/100;
  const labor=finishing*hourly/60*q;
  const fixed=setup*hourly/60+delivery;
  const costs=[filament,electricity,wear,allowance,labor,extras*q,fixed];
  const cost=costs.reduce((a,b)=>a+b,0);
  // Quote whole agorot per unit. Multiply the quoted unit, not an unrounded value.
  const unit=Math.ceil(cost*(1+markup/100)*(1+vat/100)*100/q-1e-8)/100;
  const total=pennies(unit*q);
  const net=pennies(total/(1+vat/100));
  const tax=pennies(total-net);
  return {grams:grams*q,duration:duration*q,costs,cost,unit,total,net,tax,profit:pennies(net-cost)};
}

export function initialJob(model:string|null) {
  const [g,m]=(model??'').split(',').map(Number);
  if(!Number.isFinite(g)||!Number.isInteger(m)||g<=0||g>1e6||m<=0||m>1e6) return exampleJob;
  return {...exampleJob,quantity:1,materials:[{...exampleJob.materials[0],grams:g}],
    hours:Math.floor(m/60),minutes:m%60};
}
