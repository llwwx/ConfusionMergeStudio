
"use strict";
const need=(condition,message)=>{if(!condition)throw Error(message)};
const finite=x=>typeof x==="number"&&Number.isFinite(x);
const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
const str=x=>typeof x==="string"&&x.trim().length>0;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const sum=a=>a.reduce((s,x)=>s+x,0);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const result=(summary,details,artifact=null)=>({schema_version:1,summary,details,artifact});
function table(headers,rows,heat=null){return '<div class="scroll"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join("")+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr>'+r.map((v,j)=>'<td'+(heat&&heat[i]?.[j]!==null?' style="background:rgba(71,202,180,'+Math.max(0,Math.min(.75,heat[i][j]*.75))+')"':'')+'>'+esc(v===null?"—":v)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';}
function bars(rows,scale){return '<div class="barlist">'+rows.slice(0,100).map(r=>'<div class="barrow"><span>'+esc(r.label)+'</span><div class="track"><i style="left:'+100*r.start/scale+'%;width:'+100*(r.end-r.start)/scale+'%"></i></div><b>'+esc(r.value)+'</b></div>').join("")+'</div>';}

function analyze(d,mode="count"){
 const {labels,counts,groups}=d,n=labels?.length;
 need(Array.isArray(labels)&&n>0&&n<=40&&labels.every(str)&&new Set(labels).size===n&&Array.isArray(groups)&&groups.length===n&&groups.every(str)&&Array.isArray(counts)&&counts.length===n&&counts.every(r=>Array.isArray(r)&&r.length===n&&r.every(v=>int(v,0,1e9))),"Invalid matrix");
 need(["count","row","column"].includes(mode),"Unknown normalization");
 const names=[...new Set(groups)],m=names.length,c=Array.from({length:m},()=>Array(m).fill(0));
 let old=0,total=0;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=counts[i][j];total+=v;if(i===j)old+=v;c[names.indexOf(groups[i])][names.indexOf(groups[j])]+=v;}
 need(total>0,"Empty matrix");const rs=c.map(sum),cs=names.map((_,j)=>sum(c.map(r=>r[j]))),hits=sum(c.map((r,i)=>r[i]));
 const view=c.map((r,i)=>r.map((v,j)=>mode==="count"?v:((mode==="row"?rs[i]:cs[j])?v/(mode==="row"?rs[i]:cs[j]):null)));
 return result({classes:m,samples:total,original_accuracy:old/total,merged_accuracy:hits/total},{names,counts:c,view,mode,classes:names.map((name,i)=>({name,precision:cs[i]?c[i][i]/cs[i]:null,recall:rs[i]?c[i][i]/rs[i]:null}))});
}
function render(r){const {names,view,mode}=r.details,max=mode==="count"?Math.max(1,...view.flat()):1;return table(["Truth ↓ / Pred →",...names],view.map((v,i)=>[names[i],...v.map(x=>x===null?"—":mode==="count"?x:(100*x).toFixed(1)+"%")]),view.map(v=>[null,...v.map(x=>x===null?0:x/max)]));}

if(typeof module!=="undefined")module.exports={analyze,render};
