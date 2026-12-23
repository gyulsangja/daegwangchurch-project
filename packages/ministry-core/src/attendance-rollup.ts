const rank={PRESENT:4,ONLINE:3,EXCUSED:2,ABSENT:1};
export function rollup<T extends {date:string;event:string;memberId:string;value:keyof typeof rank}>(entries:T[]){
 const selected=new Map<string,T>(), conflicts=new Set<string>();
 for(const row of entries){
  const key=JSON.stringify([row.date,row.event.normalize('NFC').replace(/\s/g,''),row.memberId]);
  const old=selected.get(key);
  if(old&&old.value!==row.value)conflicts.add(key);
  if(!old||rank[old.value]<rank[row.value])selected.set(key,row);
 }
 return {rows:[...selected.values()],conflicts:conflicts.size};
}