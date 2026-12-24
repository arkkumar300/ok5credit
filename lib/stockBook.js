import { prices } from './stockOptions';

export const clean = x => String(x ?? '').trim().toLowerCase().replace(/\s+/g,' ');
export const dateKey = (d = new Date()) => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
export const local = s => new Date(s+'T12:00:00');
export const shift = days => {
  const d = new Date();
  d.setDate(d.getDate()+days);
  return dateKey(d);
};
export function range(period, from, to) {
  const now = new Date();
  if(period==='Custom') return [from,to];
  const start = period==='This week' ? shift(-((now.getDay()+6)%7))
    : period==='This month' ? dateKey(new Date(now.getFullYear(),now.getMonth(),1))
    : period==='Last 3 months' ? dateKey(new Date(now.getFullYear(),now.getMonth()-2,1))
    : '0001-01-01';
  return [start,dateKey()];
}
export function check(ok,msg) { if(!ok) throw new Error(msg); }
export function number(value,label,places=3) {
  const s=String(value??'').trim();
  check(/^\d+(\.\d+)?$/.test(s) && (s.split('.')[1]||'').length<=places && +s<=999999999,
    'Enter a valid '+label+' with up to '+places+' decimal places.');
  return +s;
}
export function priceValue(k,v) {
  if(!String(v??'').trim() && !['mrp','price'].includes(k)) return null;
  const n=number(v,prices[k],2);
  check(!['gst','cess'].includes(k)||n<=100,'Percentage cannot exceed 100.');
  return n;
}
export function duplicate(items,f) {
  return items.find(p=>clean(p.sku)===clean(f.sku) ||
    (clean(p.name)===clean(f.name) && clean(p.pack).replace(/\s/g,'')===clean(f.pack).replace(/\s/g,'')));
}
export const round = n=>Math.round(n*1000)/1000;
export function move(p,delta,type,date=dateKey(),note='') {
  check(!p.archived,'Archived products are read-only.');
  check(date>=p.created && date<=dateKey() && dateKey(local(date))===date,'Select a date between creation and today.');
  check(delta!==0 || type==='Opening','Quantity must be positive.');
  let qty=0;
  const rows=[...p.rows,{date,type,note,delta,unitPrice:['Sale','Customer return'].includes(type)?p.price:null}]
    .sort((a,b)=>a.date.localeCompare(b.date))
    .map(r=>{
      qty=round(qty+r.delta);
      check(qty>=0,'Insufficient stock on '+r.date+'.');
      return {...r,balance:qty};
    });
  return {...p,qty,rows};
}
export function product(f,items,created=dateKey()) {
  check(clean(f.name)&&clean(f.sku)&&f.unit,'Enter product name, code and unit.');
  check(!duplicate(items,f),'This item code or product and pack already exists.');
  const priority=number(f.priority||1000,'priority',0);
  check(priority>=1&&priority<=1000,'Priority must be 1 to 1000.');
  const p={id:clean(f.sku),name:f.name.trim(),sku:f.sku.trim(),pack:(f.pack||'').trim(),
    unit:f.unit,category:f.category||'',low:number(f.low||0,'alert'),priority,created,rows:[]};
  for(const k of Object.keys(prices)) p[k]=priceValue(k,f[k]);
  return move(p,number(f.qty,'opening quantity'),'Opening',created);
}
export function archive(p) {
  check(!p.qty,'Stock must be zero before archiving.');
  return {...p,archived:true};
}
export function report(p,[start,end],kind='All movements') {
  check(start<=end,'Choose a start date before or equal to the end date.');
  const before=p.rows.filter(r=>r.date<start);
  const opening=before.length?before[before.length-1].balance:0;
  const rows=p.rows.filter(r=>r.date>=start&&r.date<=end);
  const sum=sign=>round(rows.reduce((s,r)=>s+Math.max(0,sign*r.delta),0));
  const added=sum(1),removed=sum(-1);
  const visible=rows.filter(r=>kind==='All movements'||kind===r.type||
    (kind==='Added'&&r.delta>0)||(kind==='Debited'&&r.delta<0));
  return {opening,added,removed,closing:round(opening+added-removed),rows:visible,
    start:start==='0001-01-01'?p.created:start,end,kind};
}
export function seed() {
  const categories=['Shrimp Feed','Fish Feed','Medicines','Minerals','Equipment','Chemicals','Supplements'];
  const items=[
    ['Avanti Shrimp Feed','25 kg','Bags',0,1000,1200,1450],
    ['Mineral Mix','1 kg','Packets',3,8,250,300],
    ['Water Probiotic','1 L','Bottles',2,0,null,420],
    ['Water Test Kit','10 tests','Boxes',4,24,600,950]
  ].map(([name,pack,unit,c,qty,cost,price],i)=>product({name,pack,unit,sku:'INV-00'+(i+1),
    category:categories[c],qty,cost,price,mrp:price+50,priority:i+1,low:10},[],shift(-8)));
  for(const [n,t,d,note] of [[-200,'Sale',-5,'Kiran'],[-300,'Damaged',-4,''],[700,'Restock',-3,''],[-200,'Sale',-2,'Suresh']])
    items[0]=move(items[0],n,t,shift(d),note);
  return {items,categories};
}
