'use strict';
const DistributedModel=(()=>{
 const choices={requests:{link:['lan','wan','down','lost'],deadline:[100,150],retry:['none','new','same'],dedupe:[false,true]},vms:{placement:['shared','separate'],ram:[2,3,4],fault:['none','guestA','host1']},cloud:{design:['single','shared','separate','cloud'],fault:['none','host1','wan'],clients:['campus','remote']}};
 const defaults={requests:{link:'lan',deadline:100,retry:'none',dedupe:false},vms:{placement:'shared',ram:3,fault:'none'},cloud:{design:'single',fault:'none',clients:'campus'}};
 const designs={single:{name:'One local VM on Host 1',cost:3,hosts:['Host 1']},shared:{name:'Two local VMs on Host 1',cost:4,hosts:['Host 1','Host 1']},separate:{name:'Two local VMs on separate hosts',cost:6,hosts:['Host 1','Host 2']},cloud:{name:'Remote cloud service',cost:4,hosts:['Provider']}};
 function clean(kind,c){if(!Object.hasOwn(defaults,kind))throw Error('Unknown experiment');return Object.fromEntries(Object.entries(defaults[kind]).map(([k,v])=>[k,choices[kind][k].includes(c?.[k])?c[k]:v]));}
 function requests(c){c=clean('requests',c);const rtt=c.link==='wan'?90:10,replyTime=rtt+20,attempts=c.retry==='none'?1:2,trace=[],ids=new Set();let committed=0,ack=false,elapsed=0;
  for(let i=0;i<attempts;i++){
   const id=i===0||c.retry==='same'?'R1':'R2',start=elapsed;
   trace.push(`${start} ms: client sends reserve-one request ${id}.`);
   if(c.link==='down'){elapsed=start+c.deadline;trace.push(`${elapsed} ms: no route to service; client timeout. No request reaches the server.`);continue;}
   const commitAt=start+rtt/2+20,duplicate=c.dedupe&&ids.has(id);
   if(!duplicate){committed++;ids.add(id);}
   trace.push(`${start+rtt/2} ms: request arrives. Application work 8 ms; storage operation or deduplication lookup 12 ms.`);
   trace.push(`${commitAt} ms: ${duplicate?'stored result for R1 reused; no second reservation':'reservation committed'}; total ${committed}.`);
   const received=c.link!=='lost'&&replyTime<=c.deadline;
   if(received){ack=true;elapsed=start+replyTime;trace.push(`${elapsed} ms: client receives confirmation. No retry is needed.`);break;}
   elapsed=start+c.deadline;
   trace.push(`${elapsed} ms: client times out. ${c.link==='lost'?'The reply was lost.':`The reply would arrive at ${start+replyTime} ms, after the deadline; this model discards late replies.`}`);
  }
  return {kind:'requests',config:c,committed,ack,elapsed,replyTime:c.link==='down'||c.link==='lost'?null:replyTime,trace,summary:ack?`Confirmed after ${elapsed} ms; ${committed} reservation(s).`:`No confirmation after ${elapsed} ms; server committed ${committed} reservation(s).`,limit:'Fresh counter starts at zero for each run. Fixed delays; no queueing or packet variability. Deduplication records persist across the two attempts only. The client cannot see server state; the teaching view can.'};
 }
 function vms(c){c=clean('vms',c);const trace=[],hosts=c.placement==='shared'?['Host 1','Host 1']:['Host 1','Host 2'],allocated=c.placement==='shared'?2*c.ram:c.ram,capacity=6,admitted=allocated<=capacity,healthy=[];
  trace.push(`Each host: 8 GiB physical RAM minus 2 GiB reserved for the host/hypervisor = 6 GiB guest budget.`);
  trace.push(`VM A and VM B each request ${c.ram} GiB; each workload needs at least 3 GiB. No memory overcommit is allowed in this model.`);
  for(let i=0;i<2;i++){let reason='running';if(!admitted)reason='not admitted: host guest-memory budget exceeded';else if(c.ram<3)reason='workload unavailable: guest allocation below 3 GiB';else if(c.fault==='host1'&&hosts[i]==='Host 1')reason='unavailable: physical Host 1 is down';else if(c.fault==='guestA'&&i===0)reason='unavailable: VM A has crashed';healthy.push(reason==='running');trace.push(`VM ${i===0?'A':'B'} on ${hosts[i]}: ${reason}.`);}
  const running=healthy.filter(Boolean).length;
  return {kind:'vms',config:c,allocated,capacity,admitted,healthy,hosts,running,trace,summary:`${running}/2 VM workloads available; ${allocated} GiB requested per used host.`,limit:'Both VMs are admitted together or rejected together. Hardware and guest OS are compatible. No paging, ballooning, overcommit, CPU contention, live migration or automatic restart. Separate hosts still share risks such as power or the LAN.'};
 }
 function cloud(c){c=clean('cloud',c);const d=designs[c.design],remote=c.design==='cloud',available=c.clients==='remote'?remote:remote?c.fault!=='wan':d.hosts.some(h=>c.fault!=='host1'||h!=='Host 1'),latency=available?(remote?100:20):null;
  const trace=[`20 sequential, read-only catalogue requests. All replicas contain the same preloaded version; there are no writes or shared database dependencies.`,c.clients==='remote'?'Clients are at home with working independent internet paths to the provider. Local college services are private: no VPN, public gateway or tunnel is configured.':'Clients are on the college LAN. Cloud access uses the college WAN link.',`Design: ${d.name}. Illustrative resource cost: ${d.cost} units.`,c.fault==='none'?'No injected fault.':c.fault==='wan'?'The college-to-provider WAN link is down. Other internet paths, local LAN and hosts remain working.':'Physical Host 1 is down. Clients, LAN, WAN and Host 2 remain working.',available?`A reachable replica serves 20/20 reads at ${latency} ms each; total sequential time ${latency*20} ms.`:'No reachable service: 0/20 reads succeed. Failed requests time out; no successful latency is reported.'];
  return {kind:'cloud',config:c,cost:d.cost,success:available?20:0,latency,total:available?latency*20:null,trace,summary:`${available?20:0}/20 reads succeeded · ${d.cost} model cost units${available?' · '+latency+' ms per read':''}.`,limit:'Cost units and timings are invented comparison inputs, not provider prices or benchmarks. Routing to a healthy replica is instantaneous. A test count is not a long-term availability percentage or an SLA. Power, shared LAN faults, provider failures, replication and concurrent writes are not modelled.'};
 }
 const run=(kind,c)=>({requests,vms,cloud}[kind]||(()=>{throw Error('Unknown experiment');}))(c);
 return {choices,defaults,designs,clean,run};
})();
if(typeof module!=='undefined')module.exports=DistributedModel;
