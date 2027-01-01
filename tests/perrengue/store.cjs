// Somente as operações PostgREST usadas pelos contratos, com unicidade no insert.
module.exports = function store() {
  const tables = { events:[], profiles:[], dodo_events:[], credit_debits:[], videos:[] }
  function from(name) {
    const table=tables[name]
    if (!table) throw Error(name)
    let filters=[], one=false, max=Infinity, cmp, patch, remove=false
    const value=(r,k)=>k.startsWith('metadata->>') ? r.metadata[k.slice(11)] == null ? null : String(r.metadata[k.slice(11)]) : r[k]
    const filter=f=>{filters.push(f);return q}
    const q={
      select:()=>q, limit:n=>{max=n;return q},
      order:(k,{ascending=true}={})=>{cmp=(a,b)=>(ascending?1:-1)*String(value(a,k)).localeCompare(String(value(b,k)));return q},
      eq:(k,x)=>filter(r=>value(r,k)===x),is:(k,x)=>q.eq(k,x),
      gt:(k,x)=>filter(r=>value(r,k)>x),lt:(k,x)=>filter(r=>value(r,k)<x),
      in:(k,x)=>filter(r=>x.includes(value(r,k))),
      contains:(k,x)=>filter(r=>Object.keys(x).every(f=>r[k][f]===x[f])),
      single:()=>q.maybeSingle(),maybeSingle:()=>{one=true;return q},
      update:data=>{patch=data;return q},delete:()=>{remove=true;return q},
      insert:async row=>{
        if(row.id && table.some(r=>r.id===row.id)) return {error:{code:'23505'}}
        table.push({created_at:new Date().toISOString(),...structuredClone(row)})
        return {error:null}
      },
      then(resolve,reject){
        const list=table.filter(r=>filters.every(f=>f(r)))
        if(cmp) list.sort(cmp)
        for(const r of list) {
          if(remove) table.splice(table.indexOf(r),1)
          if(patch) Object.assign(r,patch)
        }
        const data=structuredClone(list.slice(0,max))
        return Promise.resolve({data:one?data[0]??null:data,error:one&&data.length>1?{}:null,count:list.length}).then(resolve,reject)
      }
    }
    return q
  }
  return {from,...tables}
}
