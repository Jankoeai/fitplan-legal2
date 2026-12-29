{
const $=i=>document.getElementById(i), nf=n=>Number(n).toLocaleString('de-DE');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const last=a=>a[a.length-1], sum=a=>a.reduce((x,y)=>x+(y||0),0), tip=t=>` data-t="${esc(t)}"`, n1=(n,a,b)=>`${nf(n)} ${n==1?a:b}`;
const median=a=>{const s=a.slice().sort((x,y)=>x-y);return s[Math.floor((s.length-1)/2)]};
let D=window.COCKPIT, range=12, metric='active', plan='p', only='', who='', acct=null, done={};
const land=(()=>{let f;try{f=new Intl.DisplayNames('de',{type:'region'})}catch{}return c=>c=='ZZ'?'Unbekannt':f&&/^[A-Z]{2}$/.test(c)?f.of(c):c})();

// --- Bausteine ---
const none=(t='Noch keine Daten.')=>`<p class="no">${t}</p>`;
const cell=(span,title,sub,body,cls='',right='')=>`<section class="c ${cls}" style="--s:${span}"><div class="hd"><div><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}</div>${right}</div>${body||none()}</section>`;
const kpi=(l,v,sub,cls='',span=3)=>`<div class="k ${cls}" style="--s:${span}"><span class="l">${l}</span><strong>${v}</strong><small>${sub}</small></div>`;
const hb=(a,u='',max,hot)=>{if(!a?.length)return '';const m=max||Math.max(...a.map(x=>x[1]),1);return `<div class="hb">${a.map((x,i)=>`<span>${esc(x[0])}</span><i${hot===i?' class="x"':''} style="width:${x[1]/m*100}%"></i><b>${nf(x[1])}${esc(u)}</b>`).join('')}</div>`};
const leg=a=>`<div class="leg">${a.map(x=>`<span><i style="background:var(--${x[0]})"></i>${x[1]}</span>`).join('')}</div>`;
const seg=(name,opts,cur)=>`<span class="seg">${opts.map(o=>`<button data-${name}="${o[0]}" aria-pressed="${o[0]==cur}">${o[1]}</button>`).join('')}</span>`;
const heat=(w,cols,rows,max,fmt,label)=>`<div class="hm" style="grid-template-columns:${w}px repeat(${cols.length},minmax(0,1fr))"><span></span>${cols.map(c=>`<span class="t">${esc(c)}</span>`).join('')}${rows.map(r=>`<span>${esc(r[0])}</span>${cols.map((c,i)=>r[1][i]==null?'<b></b>':`<i class="${r[1][i]/max>.68?'w':''}" style="--p:${Math.round(Math.min(1,r[1][i]/max)*100)}"${tip(label(r[0],c,r[1][i]))}>${fmt(r[1][i])}</i>`).join('')}`).join('')}</div>`;
const nice=m=>{const p=10**Math.floor(Math.log10(Math.max(m,1)));return [1,2,4,5,10].map(x=>x*p).find(x=>x>=m)};
const grid=(m,y,l,W,u='')=>[0,.5,1].filter(q=>Number.isInteger(m*q)).map(q=>`<line class="g" x1="${l}" x2="${W}" y1="${y(m*q)}" y2="${y(m*q)}"/><text x="${l-10}" y="${y(m*q)+4}" text-anchor="end">${nf(m*q)}${u}</text>`).join('');

// Kennzahlen, mit denen das große Diagramm umschaltet
const M={
 downloads:['Downloads','zum ersten Mal geladen',0],
 fresh:['Neue Konten','Profil angelegt',0],
 active:['Aktive Nutzer','haben in der Woche Daten abgeglichen',1],
 purchases:['Neue Käufe','Abo oder Lifetime, ohne Verlängerungen',0]
};
// Zeitraum gegen den gleich langen davor; „Aktiv“ ist ein Stand und keine Summe
const change=k=>{const a=D[k],now=M[k][2]?last(a):sum(a.slice(-range)),past=M[k][2]?a[a.length-1-range]:a.length>=2*range?sum(a.slice(-2*range,-range)):null;
 if(past==null)return [now,'<small>noch kein Vergleich</small>'];const d=now-past,t=past>=20?`${Math.abs(Math.round(d/past*100))} %`:nf(Math.abs(d));
 return [now,`<small><span class="${d<0?'dn':d?'up':''}">${d<0?'↓':d?'↑':''} ${d?t:'unverändert'}</span>, vorher ${nf(past)}</small>`]};

// Diagramme in echter Breite
const draws={
 main(el){const a=D[metric].slice(-range),wk=D.weeks.slice(-range),W=el.clientWidth,H=270,l=44,b=26,t=14,r=8,m=nice(Math.max(...a.map(v=>v||0),4)),bw=(W-l-r)/a.length,x=i=>l+(i+.5)*bw,y=v=>H-b-v/m*(H-b-t),st=Math.ceil(52/bw);
  const pts=a.map((v,i)=>v==null?null:[x(i),y(v)]).filter(Boolean),lv=M[metric][2];
  return `<svg height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${M[metric][0]} pro Woche">${grid(m,y,l,W)}${lv?(pts.length>1?`<polygon points="${pts[0][0]},${y(0)} ${pts.map(p=>p.join()).join(' ')} ${last(pts)[0]},${y(0)}" fill="var(--b)" opacity=".1"/><polyline points="${pts.map(p=>p.join()).join(' ')}" fill="none" stroke="var(--b)" stroke-width="2.5" stroke-linejoin="round"/>`:'')+pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--b)"/>`).join(''):a.map((v,i)=>`<rect x="${x(i)-Math.min(bw*.36,22)}" width="${Math.min(bw*.72,44)}" y="${y(v||0)}" height="${y(0)-y(v||0)}" rx="2" fill="var(--b)"/>`).join('')}
  ${wk.map((w,i)=>(a.length-1-i)%st?'':`<text x="${x(i)}" y="${H-4}" text-anchor="middle">${esc(w)}</text>`).join('')}${a.map((v,i)=>`<rect x="${l+i*bw}" y="0" width="${bw}" height="${H-b}" fill="transparent"${tip(v==null?`Woche ab ${wk[i]}: noch nicht gezählt`:`Woche ab ${wk[i]}: ${nf(v)}`)}/>`).join('')}</svg>`},
 keep(el){const c=D.cohorts,W=el.clientWidth,H=230,l=48,b=26,t=26,n=Math.max(...c.map(x=>x[1].length)),av=Array.from({length:n},(_,i)=>{const q=c.filter(x=>x[1][i]!=null),z=sum(q.map(x=>x[2]));return z?Math.round(sum(q.map(x=>x[1][i]*x[2]))/z):null}),p=[100,...av],x=i=>l+6+i*(W-l-30)/(p.length-1),y=v=>H-b-v/100*(H-b-t),q=p.map((v,i)=>v==null?null:[x(i),y(v),v,i]).filter(Boolean);
  return `<svg height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Anteil noch aktiver Nutzer je Woche nach der Anmeldung">${grid(100,y,l,W,' %')}<polyline points="${q.map(z=>z[0]+','+z[1]).join(' ')}" fill="none" stroke="var(--b)" stroke-width="2.5" stroke-linejoin="round"/>${q.map(z=>`<g${tip(z[3]?`Nach ${n1(z[3],'Woche','Wochen')} sind noch ${z[2]} % aktiv`:'Alle neuen Konten')}><circle cx="${z[0]}" cy="${z[1]}" r="14" fill="transparent"/><circle cx="${z[0]}" cy="${z[1]}" r="4" fill="var(--b)"/></g>${[1,4,8].includes(z[3])?`<text class="v" x="${z[0]+(z[3]==1?10:0)}" y="${z[1]-(z[3]==1?6:12)}" text-anchor="${z[3]==1?'start':'middle'}">${z[2]} %</text>`:''}<text x="${z[0]}" y="${H-4}" text-anchor="middle">${z[3]||'Start'}</text>`).join('')}</svg>`},
 days(el,a=D.ai.questions){const W=el.clientWidth,H=190,l=36,m=nice(Math.max(...a,4)),w=(W-l)/a.length,y=v=>H-24-v/m*(H-36);
  return `<svg height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Anfragen pro Tag">${grid(m,y,l,W)}${a.map((v,i)=>`<rect x="${l+i*w+1}" width="${Math.max(2,w-3)}" y="${y(v)}" height="${y(0)-y(v)}" rx="2" fill="var(--b)"${tip(i==a.length-1?`Heute: ${v}`:`Vor ${n1(a.length-1-i,'Tag','Tagen')}: ${v}`)}/>`).join('')}<text x="${l}" y="${H-4}">vor 4 Wochen</text><text x="${W}" y="${H-4}" text-anchor="end">heute</text></svg>`},
 one(el){return draws.days(el,acct.days)},
 plan1(el){return draws.done(el,acct.training.weeks)},
 done(el,a=D.done){const W=el.clientWidth,H=230,l=28,b=26,m=nice(Math.max(8,...a.map(r=>r[1]))),g=(W-l)/a.length,bw=Math.min(24,g*.32),y=v=>H-b-v/m*(H-b-10);
  return `<svg height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Geplante und erledigte Einheiten pro Woche">${grid(m,y,l,W)}${a.map((r,i)=>{const x=l+g*(i+.5),[p,q]=r.slice(-2);return `<g${tip(`${r.length>2?`Woche ab ${r[0]}: ${r[1]} geplant, ${r[2]} erledigt`:`${r[0]} geplant, im Schnitt ${nf(r[1])} erledigt`}`)}><rect x="${x-g/2}" y="0" width="${g}" height="${H-b}" fill="transparent"/><rect x="${x-bw-1}" width="${bw}" y="${y(p)}" height="${y(0)-y(p)}" rx="2" fill="var(--bl)"/><rect x="${x+1}" width="${bw}" y="${y(q)}" height="${y(0)-y(q)}" rx="2" fill="var(--b)"/></g><text x="${x}" y="${H-4}" text-anchor="middle">${esc(r[0])}</text>`}).join('')}</svg>`}
};
const chart=k=>`<div data-draw="${k}"></div>`;

// --- Alarme ---
const st=a=>D.demo?done['a'+a.key]:a.state;
const alarmText=a=>a.bad?`${esc(a.f)}: ${nf(a.rejected)} Versuche nach dem Limit`:a.kind=='cost'?`${esc(a.f)}: Kostengrenze von ${nf(a.limit)} $ im Monat erreicht`:`${esc(a.f)}: Limit von ${nf(a.limit)} ${{day:'am Tag',month:'im Monat',once:'Probeanfragen'}[a.kind]} erreicht`;
const alarm=a=>`<div class="li al${a.bad&&!st(a)?' x':''}"><div><b>${alarmText(a)}</b><small>${esc(a.plan)}-Konto ${D.acc?`<a href="#konten/${esc(a.id)}">${esc(a.id)}</a>`:esc(a.id)}, ${esc(a.t)}${a.days?`, ${nf(sum(a.days))} Anfragen in 7 Tagen`:''}</small></div><div class="bt">${st(a)?`<button class="b" data-act="undo" data-key="${esc(a.key)}">${st(a)=='paused'?'Pausiert':'Erledigt'}, zurücknehmen</button>`:`<button class="b" data-act="ok" data-key="${esc(a.key)}">In Ordnung</button><button class="b${a.bad?' p':''}" data-act="pause" data-key="${esc(a.key)}"${tip('Das Konto kann dann keine KI-Funktionen mehr nutzen')}>KI sperren</button>`}</div></div>`;
const openAlarms=()=>D.ai.alarms.filter(a=>!st(a)), hs=h=>D.demo?done['h'+h.key]||'new':h.state, openHints=()=>(D.hints||[]).filter(h=>hs(h)=='new');

const limits=(rows=D.ai.features[plan],what=['Nutzer mit den meisten Anfragen','Noch keine Anfragen'])=>`<div class="tb"><table><thead><tr><th>Funktion</th><th class="w" aria-label="Verbrauch"></th><th>Wenigste</th><th>Üblich</th><th>Meiste</th><th>Limit</th><th>Am Limit</th></tr></thead><tbody>${rows.map(f=>{const v=f[3],n=v.length,mx=Math.max(...v),L=f[2],W=L||Math.max(mx,1),md=n?median(v):0,h=L?v.filter(q=>q>=L).length:0;
 return `<tr><td>${esc(f[0])}<small>${n1(n,'Konto','Konten')}, ${f[1]=='einmalig'?'einmalig':'pro '+esc(f[1])}</small></td><td class="w"><div class="bar${h?' x':''}"${tip(n?`Üblich ${nf(md)}, meiste ${nf(mx)}, ${L?'Limit '+nf(L):'kein Limit'}`:what[1])}>${n?`<i style="width:${Math.min(100,mx/W*100)}%"></i><i style="width:${Math.min(100,md/W*100)}%"></i>`:''}</div></td><td>${n?nf(Math.min(...v)):'–'}</td><td>${n?nf(md):'–'}</td><td>${n?nf(mx):'–'}</td><td>${L?nf(L):'keins'}</td><td class="${h?'o':''}">${L?nf(h):'–'}</td></tr>`}).join('')}</tbody></table></div>${leg([['b','Üblicher Nutzer (Median)'],['bl',what[0]],['o','Jemand hat das Limit erreicht']])}`;
const rated=()=>{const [g,b]=D.ai.ratings||[0,0];return g+b?`<div class="big">${Math.round(g/(g+b)*100)} % <small>von ${n1(g+b,'Bewertung','Bewertungen')}</small></div><div class="mt"><i style="width:${g/(g+b)*100}%"></i></div><p class="no">${nf(g)} hilfreich, ${nf(b)} nicht hilfreich</p>`:none('Noch keine Bewertungen.')};
const chats=()=>D.ai.chats.map(c=>Array.isArray(c)?{q:c[0],a:c[1]}:c).filter(c=>!only||c.good===false).map(c=>`<div class="ch"><p>${esc(c.q)}</p><p>${c.refused?'Der Coach hat nicht geantwortet.':esc(c.a)}</p>${c.topic?`<small${c.good===false?' class="dn"':''}>${[c.day,c.topic,c.good==null?'':c.good?'Hilfreich':'Nicht hilfreich'].filter(Boolean).map(esc).join(', ')}</small>`:''}</div>`).join('')||none(only?'Keine schlecht bewerteten Antworten.':'Noch keine geteilten Chats.');
const cost=()=>{const p=D.ai.cost/D.ai.budget*100;return `<div class="big">${D.ai.cost.toFixed(2).replace('.',',')} $ <small>von ${nf(D.ai.budget)} $</small></div><div class="mt${p>80?' w':''}"><i style="width:${Math.min(100,p)}%"></i></div><p class="no">${Math.round(p)} % des Monatsbudgets verbraucht</p>`};
const funnel=()=>D.funnel&&`<div class="fu">${D.funnel.map((f,i)=>`<span>${esc(f[0])}</span><i style="width:${f[1]/D.funnel[0][1]*100}%"></i><b>${nf(f[1])}<small>${Math.round(f[1]/D.funnel[0][1]*100)} %</small></b>`).join('')}</div>`;
const todo=()=>{const a=openAlarms(),bad=a.filter(x=>x.bad),h=openHints(),e=D.errors[0],f=(D.feedback||[]).filter(x=>x.status=='neu'||x.status=='new').length,o=[];
 if(bad.length)o.push(['ki',n1(bad.length,'Konto fragt','Konten fragen')+' trotz Limit weiter an','Verdacht auf Missbrauch',1]);
 if(a.length-bad.length)o.push(['ki',n1(a.length-bad.length,'Konto ist','Konten sind')+' am Limit','Prüfen, ob das Limit passt']);
 if(f)o.push(['nutzer',n1(f,'neue Nachricht','neue Nachrichten')+' von Nutzern','Ideen und Fehler']);
 if(e)o.push(['nutzer',`App-Fehler: ${esc(e[0])}`,`auf ${n1(e[1],'Gerät','Geräten')} in 30 Tagen`]);
 if(h.length)o.push(['hinweise',n1(h.length,'neuer Vorschlag','neue Vorschläge')+' aus den Daten','Vormerken oder verwerfen']);
 return o.map(x=>`<a class="li${x[3]?' x':''}" href="#${x[0]}"><div><b>${x[1]}</b><small>${x[2]}</small></div></a>`).join('')||none('Gerade ist nichts zu tun.')};
// --- Konten ---
const ST={neu:['Neu','in den letzten 7 Tagen angelegt'],aktiv:['Aktiv','in den letzten 7 Tagen da'],ruhig:['Ruhig','seit 1 bis 4 Wochen nicht da'],weg:['Weg','seit über 30 Tagen nicht da']};
const de=d=>String(d).split('-').reverse().map(Number).join('.'), ago=n=>n<=0?'heute':n==1?'gestern':`vor ${nf(n)} Tagen`, usd=n=>Number(n).toFixed(2).replace('.',',')+' $';
const tag=a=>`<span class="tg ${a.state=='aktiv'||a.state=='neu'?'g':''}">${ST[a.state]?.[0]??''}</span>${a.blocked?'<span class="tg r">KI gesperrt</span>':''}${a.admin?'<span class="tg">Admin</span>':''}`;
const wk8=a=>`<div class="w8"${tip(a.weeks.map((w,i)=>`${i==7?'Diese Woche':'Vor '+n1(7-i,'Woche','Wochen')}: ${w==null?'nicht gezählt':w?'da':'nicht da'}`).filter((_,i)=>a.weeks[i]!=null).join('\n')||'Noch nicht gezählt')}>${a.weeks.map(w=>`<i class="${w==null?'n':w?'y':''}"></i>`).join('')}</div>`;
const plan1=a=>a.plan?esc(a.plan):`<span${tip('Ob ein Konto Premium hat, erfährt der Server bei der ersten KI-Anfrage')}>–</span>`;
const people=(rows,full)=>{const mx=Math.max(...rows.map(a=>a.ai),1);return `<div class="tb"><table class="ac"><thead><tr><th>Konto</th><th>Zuletzt da</th><th class="l">8 Wochen</th>${full?'<th class="m">Dabei seit</th><th class="m">Tarif</th>':''}<th class="l m">KI-Anfragen im Monat</th>${full?'<th class="m">Fehler</th>':''}</tr></thead><tbody>${rows.map(a=>`<tr data-go="${esc(a.key)}"><td><a href="#konten/${esc(a.key)}">${esc(a.key.slice(0,4))}</a>${tag(a)}</td><td>${ago(a.ago)}</td><td class="l">${wk8(a)}</td>${full?`<td class="m">${de(a.since)}</td><td class="m">${plan1(a)}</td>`:''}<td class="l m"><div class="nb"><i style="width:${a.ai/mx*70}%"></i><b>${nf(a.ai)}</b></div></td>${full?`<td class="m${a.errors?' o':''}">${a.errors?nf(a.errors):'–'}</td>`:''}</tr>`).join('')}</tbody></table></div>${full?'<div class="leg"><span><i style="background:var(--b)"></i>In der Woche da</span><span><i style="background:var(--soft)"></i>Nicht da</span><span><i style="border:1px solid var(--line)"></i>Vor der Anmeldung oder nicht gezählt</span></div>':''}`};
const uses=()=>D.acc?.n?`<div class="hb">${D.acc.uses.map(x=>`<span>${esc(x[0])}</span><i style="width:${x[1]/D.acc.n*100}%"${tip(`${nf(x[1])} von ${n1(D.acc.n,'Konto','Konten')}`)}></i><b>${Math.round(x[1]/D.acc.n*100)} %</b>`).join('')}</div>`:'';
const RS={done:'Erledigt',other:'An einem anderen Tag',missed:'Ausgelassen',open:'Offen'}, TG={reserve:'zu leicht',done:'passend',missed:'zu schwer'};
const person=()=>{const a=(D.acc?.list||[]).find(x=>x.key.startsWith(sub())),d=acct?.key==a?.key?acct:null,back='<div class="bk"><a href="#konten">‹ Alle Konten</a></div>';
 if(!a)return back+cell(12,'Konto nicht gefunden','',none('Vielleicht wurde es gelöscht.'),'e');
 const top=back+kpi('Zuletzt da',ago(a.ago),de(a.last))+kpi('Dabei seit',n1(Math.round((new Date(a.last)-new Date(a.since))/864e5)+a.ago,'Tag','Tagen'),de(a.since))+kpi('Tarif',plan1(a),a.plan?'Stand der letzten KI-Anfrage':'noch nicht geprüft')+kpi('KI-Kosten',usd(a.usd),`${n1(a.ai,'Anfrage','Anfragen')} in diesem Monat`,'e');
 if(!d)return top+cell(12,'Verlauf','',none(acct?.failed==a.key?'Das Konto ließ sich nicht laden.':'Wird geladen …'),'e');
 const t=d.training,ic={start:'b',ai:'b',plus:'up',limit:'o',err:'o',msg:'mut'};
 return top+cell(7,'KI-Anfragen pro Tag','Letzte 4 Wochen, ohne Studio-Scan',sum(d.days)?chart('one'):none('Keine Anfragen in den letzten 4 Wochen.'))
 +cell(5,'Welche KI-Funktionen?',`Seit Beginn, zusammen ${usd(d.usdTotal)}`,sum(d.ai.map(x=>x[2]))?hb(d.ai.map(x=>[x[0],x[2]]).sort((x,y)=>y[1]-x[1])):none('Noch keine KI-Funktion benutzt.'),'e')
 +(t?cell(7,'Training','Geplante und erledigte Einheiten pro Woche',sum(t.weeks.map(w=>w[1]))?chart('plan1')+leg([['bl','Geplant'],['b','Erledigt']]):none('Noch keine Einheiten geplant.'))+cell(5,'Letzte Einheiten',`${n1(t.changes,'Änderung','Änderungen')} am Plan in 4 Wochen`,t.last.length?t.last.map(x=>`<div class="ro"><span>${esc(x[0])}</span><b>${esc(x[1])}</b><span class="${x[2]=='missed'?'o':''}">${RS[x[2]]||''}${TG[x[3]]?', '+TG[x[3]]:''}</span></div>`).join(''):none('Noch keine Einheiten.'),'e')
  :cell(12,'Training','',none('Dieses Konto hat der Auswertung nicht zugestimmt. Trainingsdaten bleiben deshalb verborgen.'),'e'))
 +cell(7,'Verlauf',`Anmeldung mit ${esc(d.login)}${d.version?`, App-Version ${esc(d.version)}`:''}`,d.events.map(x=>`<div class="ro ev"><span>${esc(x[0])}</span><i style="background:var(--${ic[x[1]]||'mut'})"></i><b>${esc(x[2])}</b></div>`).join(''))
 +cell(5,'Nachrichten und Fehler','',(d.feedback.map(f=>`<div class="li"><div><b>${esc(f.title||f.body)}</b>${f.title?esc(f.body):''}<small>${esc(f.day)}</small></div></div>`).join('')+d.errors.map(x=>`<div class="li x"><div><b>Fehler auf ${esc(x[1])}</b><small>${esc(x[0])}, Version ${esc(x[2]||'unbekannt')}, ${esc(x[3]||'')}</small></div></div>`).join(''))||none('Keine Nachrichten und keine Fehler.'),'e')};
const DAYS=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
const consent=()=>cell(12,'Zustimmung zur Auswertung','Trainingsdaten zählen nur von Nutzern, die zugestimmt haben.',`<div class="big">${nf(D.consent)} <small>von ${nf(D.total)} Konten</small></div><div class="mt"><i style="width:${D.consent/Math.max(1,D.total)*100}%"></i></div>`,'e');

const V={
uebersicht:['Übersicht',()=>Object.keys(M).map((k,i)=>{const c=change(k);return `<button class="k${i==3?' e':''}" style="--s:3" data-metric="${k}" aria-pressed="${k==metric}"><span class="l">${M[k][0]}</span><strong>${c[0]==null?'–':nf(c[0])}</strong>${c[1]}</button>`}).join('')
 +cell(12,`${M[metric][0]} pro Woche`,M[metric][1],chart('main'),'e')
 +cell(6,'Zu erledigen','',todo())
 +(D.funnel?cell(6,'Vom Konto zum Kauf','Neue Konten der letzten 4 Wochen',funnel(),'e'):cell(6,'KI-Kosten in diesem Monat','',cost(),'e'))
 +(D.acc?.n?cell(7,'Zuletzt aktive Konten','Zeile anklicken für die Einzelansicht',people(D.acc.list.slice(0,6)))+cell(5,'Was wird genutzt?',`Anteil von ${n1(D.acc.n,'Konto','Konten')}`,uses(),'e'):'')],
konten:['Konten',()=>!D.acc?cell(12,'Konten','',none('Die Konten ließen sich nicht laden.'),'e'):sub()?person():
 Object.keys(ST).map((k,i)=>`<button class="k${i==3?' e':''}" style="--s:3" data-who="${k}" aria-pressed="${k==who}"><span class="l">${ST[k][0]}</span><strong>${nf(D.acc.states?.[k]||0)}</strong><small>${ST[k][1]}</small></button>`).join('')
 +cell(12,who?`${ST[who][0]}: ${n1(D.acc.states?.[who]||0,'Konto','Konten')}`:'Alle Konten','Ohne Name und E-Mail-Adresse. Zeile anklicken für die Einzelansicht.',(l=>l.length?people(l,1):none('Kein Konto in dieser Gruppe.'))(D.acc.list.filter(a=>!who||a.state==who)),'e',who?'<button class="b" data-who="">Alle zeigen</button>':'')
 +cell(12,'Was wird genutzt?',`Anteil von ${n1(D.acc.n,'Konto','Konten')}`,uses(),'e')],
nutzer:['Nutzer',()=>cell(5,'Wie viele bleiben dabei?','Anteil noch aktiver Nutzer, Wochen nach der Anmeldung',D.cohorts.length?chart('keep'):none('Die Zählung läuft seit dem 28.12. Die ersten Werte kommen nach einer vollen Woche.'))
 +cell(7,'Nach Startwoche','So viel Prozent waren in der jeweiligen Woche noch aktiv',D.cohorts.length?heat(62,[1,2,3,4,5,6,7,8],D.cohorts,70,v=>v+' %',(r,c,v)=>`Start am ${r}: in Woche ${c} noch ${v} % aktiv`)+'<p class="ax">Woche nach der Anmeldung</p>':'','e')
 +cell(5,'Nachrichten von Nutzern','',(D.feedback||[]).length?D.feedback.slice(0,6).map(f=>`<div class="li"><div><b>${esc(f.title||f.body)}</b>${f.title?`${esc(f.body)}`:''}<small>${({idea:'Idee',bug:'Fehler',feedback:'Rückmeldung'})[f.kind]||esc(f.kind)}, ${esc(f.day)}</small></div></div>`).join(''):none('Noch keine Nachrichten.'))
 +cell(4,'Downloads nach Land','Letzte 90 Tage',hb(D.countries.map(c=>[land(c[0]),c[1]])))+cell(3,'App-Fehler','Betroffene Geräte in 30 Tagen',D.errors.length?hb(D.errors):none('Keine Fehler.'),'e')],
training:['Training',()=>!D.outcome?consent()+cell(12,'Training','',none(D.consent>=(D.need||5)?'Noch keine geplanten Einheiten in den letzten 4 Wochen.':`Ab ${D.need||5} Zustimmungen steht hier, wann trainiert wird, was ausfällt und was am Plan geändert wird. So lässt sich keine Zahl einer einzelnen Person zuordnen.`),'e'):
 kpi('Einheiten erledigt',D.outcome[0]+D.outcome[1]+' %','von allen geplanten')+kpi('An einem anderen Tag',D.outcome[1]+' %','von allen geplanten')+kpi('Ausgelassen',D.outcome[2]+' %','von allen geplanten')+kpi('Haben zugestimmt',Math.round(D.consent/D.total*100)+' %',`${nf(D.consent)} von ${nf(D.total)} Konten`,'e')
 +cell(5,'Geplant und erledigt','Einheiten pro Woche, nach Größe des Plans',chart('done')+leg([['bl','Geplant'],['b','Wirklich erledigt']]))
 +cell(7,'Wann wird trainiert?','Anteil der Einheiten eines Tages nach Uhrzeit',heat(84,['6','8','10','12','14','16','18','20'],DAYS.map((d,i)=>[d,D.when[i]]),Math.max(...D.when.flat(),1),v=>v+' %',(r,c,v)=>`${r} ab ${c} Uhr: ${v} % der Einheiten`)+'<p class="ax">Beginn, Uhr</p>','e')
 +cell(5,'War es zu schwer?','Bewertung nach der Einheit',`<div class="hb">${D.feel.map(r=>`<span>${esc(r[0])}</span><div class="st"${tip(`${r[1]} % zu leicht, ${r[2]} % passend, ${r[3]} % zu schwer`)}><i style="background:var(--bl);width:${r[1]}%"></i><i style="background:var(--soft);width:${r[2]}%"></i><i style="background:var(--o);width:${r[3]}%"></i></div><b>${r[3]} %</b>`).join('')}</div>${leg([['bl','Zu leicht'],['soft','Passend'],['o','Zu schwer']])}`)
 +cell(4,'Was wird am Plan geändert?','Änderungen in 4 Wochen',hb(D.edits))+cell(3,'Sportarten','Anteil der Nutzer',hb(D.sports,' %',100),'e')],
ki:['KI und Limits',()=>cell(8,'Anfragen pro Nutzer',`${plan=='p'?'Premium-Mitglieder':'Nutzer ohne Premium'}, verglichen mit dem Limit`,limits(),'',seg('plan',[['p','Premium'],['g','Gratis']],plan))
 +cell(4,'KI-Kosten in diesem Monat','',cost()+(D.ai.accepted[0]?`<div style="margin-top:34px"><h2>Vorschläge des Coachs</h2><div class="big" style="margin-top:12px">${Math.round(D.ai.accepted[1]/D.ai.accepted[0]*100)} % <small>übernommen</small></div><div class="mt"><i style="width:${D.ai.accepted[1]/D.ai.accepted[0]*100}%"></i></div><p class="no">${nf(D.ai.accepted[1])} von ${nf(D.ai.accepted[0])} in geteilten Chats</p></div>`:''),'e')
 +(D.device?cell(12,'Weitere Funktionen mit Limit',`Nutzung pro Nutzer, nur mit Zustimmung gezählt. ${plan=='p'?'Mit Premium gibt es kein Limit.':'Ohne Premium.'}`,limits(D.device[plan],['Nutzer mit der stärksten Nutzung','Noch keine Nutzung']),'e'):'')
 +cell(12,'Alarme','Konten, die in den letzten 7 Tagen an ein Limit gestoßen sind. Gesperrte Konten bleiben stehen.',D.ai.alarms.length?D.ai.alarms.map(alarm).join(''):none('Niemand hat ein Limit erreicht.'),'e')
 +cell(12,'Fragen an den Coach',`${nf(sum(D.ai.questions))} in 4 Wochen`,chart('days'),'e')
 +cell(7,'Worum geht es?','Fragen aus geteilten Chats, 30 Tage',D.ai.topics?.length?hb(D.ai.topics):none('Noch keine geteilten Chats.'))
 +cell(5,'Waren die Antworten hilfreich?','Daumen unter den Antworten, 4 Wochen',rated(),'e')
 +cell(12,'Geteilte Chats','Nur mit Erlaubnis und ohne Namen',chats(),'e',seg('chats',[['','Alle'],['bad','Nicht hilfreich']],only))],
hinweise:['Vorschläge',()=>(D.hints||[]).map(h=>`<section class="c e" style="--s:12"><div class="hi"><div><h2>${esc(h.t)}</h2><p>${esc(h.n)}</p><p class="s"><b>Vorschlag</b>${esc(h.d)}</p></div><div><p class="cp">${esc(h.c)}</p>${hb(h.b,h.u,0,h.b.findIndex(b=>b[0]==h.x))}</div><div class="bt">${hs(h)!='new'?`<button class="b" data-hint="${esc(h.key)}" data-v="new">${hs(h)=='noted'?'Vorgemerkt':'Verworfen'}, zurücknehmen</button>`:`<button class="b p" data-hint="${esc(h.key)}" data-v="noted">Vormerken</button><button class="b" data-hint="${esc(h.key)}" data-v="dropped">Verwerfen</button>`}</div></div></section>`).join('')||(D.consent>=30?cell(12,'Vorschläge','Neue Auswertung jeden Montag',none('Diese Woche fällt in den Daten nichts auf.'),'e')
 :cell(12,'Noch zu wenig Daten','Ab 30 Zustimmungen stehen hier jeden Montag Vorschläge.',`<div class="big">${nf(D.consent)} <small>von 30 Zustimmungen</small></div><div class="mt"><i style="width:${D.consent/30*100}%"></i></div>`,'e'))]
};
const at=()=>location.hash.slice(1).split('/'), cur=()=>Object.hasOwn(V,at()[0])?at()[0]:'uebersicht', sub=()=>/^[0-9A-F]{4,16}$/.test(at()[1]||'')?at()[1]:'';
// Einzelansicht nachladen; kommt die Antwort erst nach einem Wechsel, zählt sie nicht mehr
const fetchOne=async()=>{const a=cur()=='konten'&&sub()&&D.acc?.list.find(x=>x.key.startsWith(sub()));if(!a||acct?.key==a.key)return;const h=location.hash,d=await window.cockpitAccount?.(a.key).catch(()=>null);if(location.hash!=h)return;acct=d||{failed:a.key};show()};
const draw=()=>document.querySelectorAll('[data-draw]').forEach(e=>{if(e.clientWidth)e.innerHTML=draws[e.dataset.draw](e)});
const show=()=>{const k=cur(),n={ki:openAlarms().length,hinweise:openHints().length};$('tip').hidden=true;$('state').textContent=D.demo?'Beispielzahlen':'Stand '+D.stand;$('title').textContent=k=='konten'&&sub()?'Konto '+sub().slice(0,4):V[k][0];
 $('range').innerHTML=k=='uebersicht'?`<span>Vergleich mit dem Zeitraum davor</span>${seg('range',[[4,'4 Wochen'],[12,'12 Wochen']],range)}`:'';
 $('nav').innerHTML=Object.keys(V).map(x=>`<a href="#${x}"${x==k?' aria-current="page"':''}>${V[x][0]}${n[x]?`<i>${n[x]}</i>`:''}</a>`).join('');$('main').innerHTML=V[k][1]();const c=$('nav').querySelector('[aria-current]');$('nav').scrollLeft=c.offsetLeft-60;draw()};
window.cockpitShow=d=>{D=d;acct=null;show();fetchOne()};
addEventListener('hashchange',()=>{if(D){show();scrollTo(0,0);fetchOne()}});
let w=innerWidth;addEventListener('resize',()=>{if(D&&innerWidth!=w){w=innerWidth;draw()}});
document.addEventListener('click',async e=>{const b=e.target.closest('button'),row=e.target.closest('[data-go]');if(row&&!e.target.closest('a')){location.hash='konten/'+row.dataset.go;return}if(!b||!D)return;const d=b.dataset,again=q=>{show();document.querySelector(q)?.focus()};
 if(d.metric){metric=d.metric;again(`[data-metric=${metric}]`)}
 else if(d.range){range=+d.range;again(`[data-range="${range}"]`)}
 else if(d.chats!=null){only=d.chats;again(`[data-chats="${only}"]`)}
 else if(d.who!=null){who=who==d.who?'':d.who;again(who?`[data-who=${who}]`:'.k')}
 else if(d.plan){plan=d.plan;again(`[data-plan=${plan}]`)}
 else if(d.hint){if(D.demo){done['h'+d.hint]=d.v;show()}else{b.disabled=true;await window.cockpitHint?.(d.hint,d.v)}}
 else if(d.act){if(D.demo){done['a'+d.key]={ok:'ok',pause:'paused',undo:''}[d.act];show()}else{b.disabled=true;await window.cockpitAct?.(+d.key,d.act)}}});
const mv=e=>{const t=e.target.closest?.('[data-t]'),p=$('tip');p.hidden=!t;if(t){p.textContent=t.dataset.t;const r=p.getBoundingClientRect();p.style.left=Math.max(6,Math.min(e.clientX+12,innerWidth-r.width-6))+'px';p.style.top=Math.max(6,e.clientY-r.height-10)+'px'}};
addEventListener('pointermove',mv);addEventListener('pointerdown',mv);
if(D)show();
document.fonts?.ready.then(()=>D&&draw());
}
