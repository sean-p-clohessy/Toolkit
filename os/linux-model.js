/* A deterministic teaching shell. No host commands, network calls or real disks. */
'use strict';
const LinuxModel=(()=>{
 const users={learner:{groups:['staff']},colleague:{groups:['staff']},guest:{groups:['visitors']}};
 const target='/srv/share/handover.txt',challengeTarget='/srv/projects/plan.txt';
 const originals={handover:'Northbridge internal handover\nController calibration: review with the staff team.\n',plan:'Northbridge project plan\nStaff may read and update this plan.\n'};
 const docs=[
 ['pwd','pwd','Print your current working directory. DOS/Windows: CD with no path.'],
 ['ls','ls [-l] [-a] [-d] [path]','List names; -l adds owner, group and permissions; -a includes dot names; -d lists the directory itself. Combined -la works. DOS/Windows: DIR.'],
 ['cd','cd [path]','Change directory. No argument or ~ goes home; .. names the parent; / is the root. cd is a shell built-in.'],
 ['mkdir','mkdir [-p] path','Create one directory; -p creates missing parents. DOS/Windows: MD or MKDIR.'],
 ['cp','cp source destination','Copy one file. An existing writable destination is replaced; there is no overwrite question in this model. Directory copies are not modelled. DOS/Windows: COPY.'],
 ['mv','mv source destination','Move or rename one file. An existing destination is replaced if directory permissions allow. DOS/Windows: MOVE or REN.'],
 ['rm','rm file','Remove one directory entry for a file. Parent-directory write and search permissions control removal; a read-only file can still be removed. Recursive deletion and prompts are not modelled. DOS/Windows: DEL.'],
 ['rmdir','rmdir path','Remove one empty directory; the parent needs write and search access. DOS/Windows: RD.'],
 ['cat','cat file','Read one text file. DOS/Windows: TYPE.'],
 ['echo','echo text [> file | >> file]','Display text, replace a file with >, or append with >>. Redirection is handled by the shell. No expansions or escape processing are modelled.'],
 ['touch','touch file','Create an empty file if absent. Existing contents remain; actual timestamps are omitted from this model.'],
 ['man','man command','Read a short built-in teaching manual, including a cd entry for convenience. On a real system use help cd for Bash built-ins. This is not a complete manual database.'],
 ['help','help [command]','List supported commands or read a teaching manual. Only the documented syntax is supported.'],
 ['chmod','chmod MODE path','Change the mode as the owner. Supported: three octal digits (e.g. 640) or explicit u/g/o/a with +, - or = and r/w/x (e.g. o-r, u=rw,g=r,o=). No ACLs or special bits.'],
 ['whoami','whoami','Show the simulated active user: learner.'],
 ['id','id','Show learner and the staff group. These are fictional local identities.'],
 ['uname','uname [-s | -a]','Show a fixed Linux teaching profile. No real kernel is running in the browser.'],
 ['grep','grep [-i] "text" file','Select lines containing literal text; -i ignores letter case. Regular expressions, pipes and multiple files are not modelled.'],
 ['audit-access','audit-access file','LAB-ONLY helper, not a standard Linux command. Test read/write access for learner, colleague and guest using the current virtual permissions. It does not scan a network or switch your real account.'],
 ['clear','clear','Clear the visible transcript, keeping files and command history. DOS/Windows: CLS.']
 ];
 const parent=p=>p==='/'?null:p.slice(0,p.lastIndexOf('/'))||'/';
 const base=p=>p==='/'?'/':p.slice(p.lastIndexOf('/')+1);
 function initial(){
  const fs={};const dir=(p,mode=0o755,owner='root',group='root')=>fs[p]={type:'dir',mode,owner,group};const file=(p,text,mode=0o644,owner='learner',group='staff')=>fs[p]={type:'file',text,mode,owner,group};
  for(const p of ['/','/home','/srv','/var','/var/log','/etc'])dir(p);
  dir('/home/learner',0o750,'learner','staff');dir('/home/learner/briefs',0o750,'learner','staff');dir('/home/learner/practice',0o750,'learner','staff');dir('/home/learner/practice/empty',0o750,'learner','staff');
  dir('/srv/share',0o755,'learner','staff');dir('/srv/projects',0o755,'learner','staff');
  file('/home/learner/briefs/Scope.txt','NORTHBRIDGE: AUTHORISED LOCAL SECURITY REVIEW\nInspect /srv/share/handover.txt in this simulation.\nKeep staff read access. Remove guest read access.\nPreserve the contents and the publicly readable public.txt.\nRecord the original exposure, your change and a retest.\n');
  file('/home/learner/briefs/scope.txt','This is a different, lowercase file. The authorised brief is Scope.txt.\n');
  file('/home/learner/practice/sample.txt','Practice example\n');file('/home/learner/practice/scratch.txt','Disposable practice note\n');file('/home/learner/.welcome','Dot-prefixed names are normally omitted by ls. Use ls -a.\n');
  file(target,originals.handover);file('/srv/share/public.txt','Northbridge opening hours: 09:00–17:00. Public information.\n');
  file(challengeTarget,originals.plan,0o666);file('/srv/projects/public.txt','Public project summary.\n');
  file('/var/log/share.log','SUPPLIED HISTORICAL EXAMPLE — not a live system log\n09:00 colleague READ /srv/share/handover.txt ALLOWED\n09:05 guest READ /srv/share/handover.txt ALLOWED\n09:06 guest READ /srv/share/public.txt ALLOWED\n',0o644,'root','root');
  file('/etc/os-release','NAME="Riverside Linux teaching model"\nThis is a simplified Linux/GNU-style shell, not an installed distribution.\n',0o644,'root','root');
  return {cwd:'/home/learner',user:'learner',fs,lines:[],events:[],last:'Ready. Start with pwd; type help for supported commands.'};
 }
 function path(raw,cwd='/home/learner'){
  if(!raw)raw='~';if(raw==='~'||raw.startsWith('~/'))raw='/home/learner'+raw.slice(1);
  if(/[\\\x00-\x1f<>|;&`$*?]/.test(raw))throw Error('Use / in Linux paths. This model does not expand wildcards, variables or shell operators.');
  if(raw.length>240)throw Error('Practice path is too long.');const parts=[];for(const p of (raw.startsWith('/')?raw:cwd+'/'+raw).split('/')){if(!p||p==='.')continue;if(p==='..'){parts.pop();continue;}parts.push(p);}if(parts.length>12)throw Error('At most 12 directory levels are modelled.');return '/'+parts.join('/');
 }
 function bits(f,user){return f.owner===user?{label:'owner',n:(f.mode>>6)&7}:users[user].groups.includes(f.group)?{label:'group',n:(f.mode>>3)&7}:{label:'others',n:f.mode&7};}
 const letters=n=>[4,2,1].map((b,i)=>n&b?'rwx'[i]:'-').join('');
 const modeText=f=>(f.type==='dir'?'d':'-')+[6,3,0].map(s=>letters((f.mode>>s)&7)).join('');
 function access(s,p,user,required=4){
  const parents=[];let next=parent(p);while(next){parents.unshift(next);next=parent(next);}
  for(const d of parents){const f=s.fs[d];if(!f)return {allowed:false,reason:'Missing directory '+d};if(f.type!=='dir')return {allowed:false,reason:d+' is not a directory'};const b=bits(f,user);if(!(b.n&1))return {allowed:false,reason:'No directory search (x) on '+d+' for '+b.label};}
  const f=s.fs[p];if(!f)return {allowed:false,reason:'No such file or directory: '+p};const b=bits(f,user);return {allowed:(b.n&required)===required,reason:b.label+' '+letters(b.n)+' on '+p,category:b.label};
 }
 function audit(s,p){return Object.fromEntries(Object.keys(users).map(u=>[u,{read:access(s,p,u,4),write:access(s,p,u,2)}]));}
 const children=(s,p)=>Object.keys(s.fs).filter(k=>parent(k)===p).sort();
 function tokenize(raw){const tokens=[];let value='',quote=null,started=false;for(const c of raw){if(quote){if(c===quote)quote=null;else value+=c;started=true;}else if(c==='"'||c==="'"){quote=c;started=true;}else if(/\s/.test(c)){if(started){tokens.push(value);value='';started=false;}}else{value+=c;started=true;}}if(quote)throw Error('Close the quote. Quote a complete path or text containing spaces.');if(started)tokens.push(value);return tokens;}
 function newMode(old,raw){if(/^[0-7]{3}$/.test(raw))return parseInt(raw,8);let mode=old;for(const spec of raw.split(',')){const m=/^([ugoa]+)([+=-])([rwx]*)$/.exec(spec);if(!m)throw Error('Use explicit classes, for example chmod o-r file or chmod 640 file. Only r/w/x and u/g/o/a are modelled.');const value=[...m[3]].reduce((n,c)=>n|({r:4,w:2,x:1}[c]),0);for(const [c,shift] of [['u',6],['g',3],['o',0]])if(m[1].includes(c)||m[1].includes('a')){const mask=7<<shift,add=value<<shift;mode=m[2]==='='?(mode&~mask)|add:m[2]==='+'?mode|add:mode&~add;}}return mode;}
 function command(s,raw){
  const before=s.cwd,event={raw,verb:'',ok:false,paths:[]};let output='';
  const need=(p,type)=>{const f=s.fs[p];if(!f)throw Error('No such file or directory: '+p+'. Names are case-sensitive; use ls to check spelling.');if(type&&f.type!==type)throw Error(p+' is '+(f.type==='dir'?'a directory':'a file')+'.');return f;};
  const allow=(p,n)=>{const a=access(s,p,s.user,n);if(!a.allowed)throw Error('Permission denied: '+a.reason+'. Use ls -l to inspect modes.');};
  const traverse=p=>allow(parent(p)||'/',1);
  const capacity=p=>{if(!s.fs[p]&&Object.keys(s.fs).length>=160)throw Error('Practice disk limit reached. Undo a command or reset this session.');};
  const writableFile=p=>{traverse(p);if(s.fs[p]){need(p,'file');allow(p,2);}else{allow(parent(p),3);capacity(p);}};
  const removeAccess=p=>{allow(parent(p),3);if(['/','/home/learner','/srv/share','/srv/projects'].includes(p))throw Error('The lab keeps its starting directories in place. Practise on your own files and folders.');};
  const arity=(a,min,max=min)=>{if(a.length<min||a.length>max)throw Error('Check the supported syntax with man '+event.verb+'. Run one command at a time.');};
  try{
   const all=tokenize(raw.trim()),cmd=all.shift()||'';event.verb=cmd;if(!cmd)return s;
   if(/[|;&`$]/.test(raw))throw Error('This practice runs one command at a time. Pipes, scripts, command substitution and variables are not modelled.');
   if(cmd==='man'||cmd==='help'||all[0]==='--help'){
    const name=cmd==='man'||cmd==='help'?all[0]:cmd,d=docs.find(x=>x[0]===name);output=name?(d?d[0]+' — teaching manual\n'+d[1]+'\n'+d[2]:'No teaching manual for '+name+'. Type help for the list.'):docs.map(d=>d[0].padEnd(14)+d[2]).join('\n');event.ok=!!d||!name;
   }else{
    if(cmd!=='echo'&&/[<>]/.test(raw))throw Error('Redirection is modelled only with echo.');
    let args=[...all],flags=[];if(['ls','mkdir','uname','grep'].includes(cmd)){flags=args.filter(a=>a.startsWith('-'));args=args.filter(a=>!a.startsWith('-'));const allowed={ls:/^-[lad]+$/,mkdir:/^-p$/,uname:/^-[sa]$/,grep:/^-i$/}[cmd];if(flags.some(f=>!allowed.test(f)))throw Error('Unsupported option. Use man '+cmd+'.');}else if(cmd!=='chmod'&&cmd!=='echo'&&args.some(a=>a.startsWith('-')))throw Error('That option is not modelled. Use man '+cmd+'.');
    if(cmd==='pwd'){arity(args,0);output=s.cwd;}
    else if(cmd==='whoami'){arity(args,0);output='learner';}
    else if(cmd==='id'){arity(args,0);output='uid=1000(learner) gid=1000(staff) groups=1000(staff) — simulated';}
    else if(cmd==='uname'){arity(args,0);output=flags.includes('-a')?'Linux northbridge-lab SIMULATED x86_64 GNU/Linux teaching profile':'Linux (simulated)';}
    else if(cmd==='clear'){arity(args,0);s.lines=[];}
    else if(cmd==='cd'){arity(args,0,1);const p=path(args[0],s.cwd);need(p,'dir');allow(p,1);s.cwd=p;event.paths=[p];}
    else if(cmd==='ls'){
     arity(args,0,1);const p=path(args[0]||s.cwd,s.cwd),f=need(p),opts=flags.join('');traverse(p);const list=f.type==='dir'&&!opts.includes('d')?(allow(p,opts.includes('l')?5:4),children(s,p).filter(k=>opts.includes('a')||!base(k).startsWith('.'))):[p];
     output=list.map(k=>{const f=s.fs[k];return opts.includes('l')?`${modeText(f)} ${f.owner.padEnd(8)} ${f.group.padEnd(6)} ${base(k)}`:base(k);}).join('\n')||'(empty directory)';event.paths=[p];event.long=opts.includes('l');
    }else if(cmd==='cat'||cmd==='grep'){
     arity(args,cmd==='grep'?2:1);const p=path(args.at(-1),s.cwd),f=need(p,'file');allow(p,4);event.paths=[p];if(cmd==='cat')output=f.text;else{event.query=args[0];const match=f.text.split('\n').filter(line=>flags.includes('-i')?line.toLowerCase().includes(args[0].toLowerCase()):line.includes(args[0]));output=match.join('\n')||'(no matching lines)';}
    }else if(cmd==='mkdir'){
     arity(args,1);const p=path(args[0],s.cwd);if(s.fs[p]){need(p,'dir');if(!flags.includes('-p'))throw Error('File exists: '+p);traverse(p);}else{let x=p,missing=[];while(!s.fs[x]){missing.unshift(x);x=parent(x);}need(x,'dir');allow(x,3);if(!flags.includes('-p')&&missing.length>1)throw Error('Parent directory is missing. Create it first or use mkdir -p.');if(Object.keys(s.fs).length+missing.length>160)throw Error('Practice disk limit reached.');for(const k of missing)s.fs[k]={type:'dir',owner:'learner',group:'staff',mode:0o755};}event.paths=[p];
    }else if(cmd==='touch'){
     arity(args,1);const p=path(args[0],s.cwd);writableFile(p);if(!s.fs[p])s.fs[p]={type:'file',owner:'learner',group:'staff',mode:0o644,text:''};event.paths=[p];
    }else if(cmd==='echo'){
     const body=raw.replace(/^\s*echo(?:\s+|$)/,''),m=body.match(/^(.*?)\s*(>>?)\s*("[^"]+"|'[^']+'|[^\s<>]+)\s*$/);if(m&&/[<>]/.test(m[1]))throw Error('Use one redirection: > replaces a file; >> appends.');
     if(!m){if(/[<>]/.test(body))throw Error('Use echo text > file, or echo text >> file.');output=tokenize(body).join(' ');}else{const p=path(tokenize(m[3])[0],s.cwd);writableFile(p);const text=(m[2]==='>>'?(s.fs[p]?.text||''):'')+tokenize(m[1]).join(' ')+'\n';if(text.length>8192)throw Error('Practice text limit: 8192 characters.');s.fs[p]=s.fs[p]?{...s.fs[p],text}:{type:'file',mode:0o644,owner:'learner',group:'staff',text};event.paths=[p];event.append=m[2]==='>>';}
    }else if(cmd==='cp'||cmd==='mv'){
     arity(args,2);const src=path(args[0],s.cwd),f=need(src,'file');let dst=path(args[1],s.cwd);if(s.fs[dst]?.type==='dir')dst=dst+'/'+base(src);if(src===dst)throw Error('Source and destination are the same file.');need(parent(dst),'dir');capacity(dst);
     if(cmd==='cp'){allow(src,4);writableFile(dst);s.fs[dst]=s.fs[dst]?{...s.fs[dst],text:f.text}:{...f,mode:f.mode&0o755,owner:'learner',group:'staff'};}else{traverse(src);removeAccess(src);allow(parent(dst),3);if(s.fs[dst])need(dst,'file');s.fs[dst]={...f};delete s.fs[src];}event.paths=[src,dst];
    }else if(cmd==='rm'||cmd==='rmdir'){
     arity(args,1);const p=path(args[0],s.cwd);need(p,cmd==='rm'?'file':'dir');removeAccess(p);if(cmd==='rmdir'){if(s.cwd===p||s.cwd.startsWith(p+'/'))throw Error('The model keeps your current directory. cd ~ first.');if(children(s,p).length)throw Error('Directory not empty. Inspect its contents before removing it.');}delete s.fs[p];event.paths=[p];
    }else if(cmd==='chmod'){
     arity(args,2);const p=path(args[1],s.cwd),f=need(p);traverse(p);if(f.owner!==s.user)throw Error('Operation not permitted: only the owner or an appropriately privileged process can change this mode. You are learner.');const previous=f.mode;f.mode=newMode(previous,args[0]);event.paths=[p];event.before=previous;event.after=f.mode;
    }else if(cmd==='audit-access'){
     arity(args,1);const p=path(args[0],s.cwd);need(p,'file');const a=audit(s,p);event.paths=[p];event.audit=a;event.mode=s.fs[p].mode;output='LAB-ONLY ACCESS TEST — current virtual permissions\n'+p+'  '+modeText(s.fs[p])+'\n'+Object.entries(a).map(([u,v])=>`${u.padEnd(10)} read: ${v.read.allowed?'ALLOWED':'DENIED'} | write: ${v.write.allowed?'ALLOWED':'DENIED'}\n  ${v.read.reason}`).join('\n')+'\nThis tests these identities and this path; it is not proof that the whole system is secure.';
    }else if(cmd==='sudo')throw Error('This exercise uses files owned by learner, so sudo is unnecessary. No root account or privilege escalation is simulated. Use ls -l to inspect ownership.');
    else throw Error('Command not modelled: '+cmd+'. '+(docs.some(d=>d[0]===cmd.toLowerCase())?'Linux command names here are case-sensitive; try '+cmd.toLowerCase()+'.':'Type help for the supported list.'));
    event.ok=true;
   }
  }catch(err){event.ok=false;output=err.message;}
  const prompt=before==='/home/learner'?'~':before.replace(/^\/home\/learner\//,'~/');if(cmdFor(event)!=='clear'||!event.ok)s.lines.push('learner@northbridge:'+prompt+'$ '+raw,output);s.lines=s.lines.slice(-100);s.last=output||'Command completed. Linux commands often produce no output on success; use ls, pwd or cat to verify.';s.events.push(event);return s;
 }
 const cmdFor=e=>e.verb;
 function replay(commands=[]){const s=initial();for(const c of commands)command(s,c);return s;}
 return {initial,replay,command,path,access,audit,bits,letters,modeText,children,base,docs,target,challengeTarget,originals,newMode};
})();
if(typeof module!=='undefined')module.exports=LinuxModel;
