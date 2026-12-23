export const escape = (x: unknown): string => String(x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function el<T extends HTMLElement = HTMLElement>(selector:string,root:ParentNode=document):T {const n=root.querySelector<T>(selector);if(!n)throw Error('Missing control '+selector);return n;}
export function table(headers:string[],rows:unknown[][],label='Experiment data'):string{return '<div class="table-wrap" tabindex="0" role="region" aria-label="'+escape(label)+'"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+escape(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+escape(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
export function metrics(values:[string,unknown][]):string{return '<div class="metrics">'+values.map(([label,value])=>'<div class="metric"><strong>'+escape(value)+'</strong><span>'+escape(label)+'</span></div>').join('')+'</div>';}
export function field(id:string,label:string,value:string,type='text'):string{return '<div class="field"><label for="'+id+'">'+escape(label)+'</label><input id="'+id+'" type="'+type+'" value="'+escape(value)+'" autocomplete="off" spellcheck="false"></div>';}
export function select(id:string,label:string,options:[string,string][]):string{return '<div class="field"><label for="'+id+'">'+escape(label)+'</label><select id="'+id+'">'+options.map(([v,t])=>'<option value="'+escape(v)+'">'+escape(t)+'</option>').join('')+'</select></div>';}
export function verdict(kind:'alarm'|'pass'|'warn',title:string,body:string,marker=''):string{return '<div class="verdict '+kind+'" '+(marker?'data-verdict="'+marker+'"':'')+'><strong>'+escape(title)+'</strong><p>'+escape(body)+'</p></div>';}
export function decimal(id:string,maxDigits=620):bigint {const s=el<HTMLInputElement>(id).value.trim();if(!/^\d+$/.test(s)||s.length>maxDigits)throw Error('Use a non-negative decimal integer with at most '+maxDigits+' digits.');return BigInt(s);}
export function integer(id:string,min:number,max:number):number{const x=decimal(id,8);if(x<BigInt(min)||x>BigInt(max))throw Error('Choose a value from '+min+' to '+max+'.');return Number(x);}
export function setError(out:HTMLElement,error:unknown):void{out.innerHTML=verdict('warn','Input refused',error instanceof Error?error.message:String(error));}
export function histogram(values:number[],label:string):string{if(!values.length)return '';const max=Math.max(...values,1);const h=220;return '<svg class="chart" viewBox="0 0 600 250" role="img" aria-label="'+escape(label)+'"><title>'+escape(label)+'</title>'+values.map((v,i)=>'<rect x="'+(30+i*550/values.length)+'" y="'+(h-v/max*170)+'" width="'+Math.max(2,550/values.length-4)+'" height="'+(v/max*170)+'"/><text x="'+(30+i*550/values.length)+'" y="240">'+(i+1)+'</text>').join('')+'<text x="10" y="18">'+max+'</text></svg>';}
export type Exhibit = {id:string;label:string;render:(panel:HTMLElement)=>void};
const number=(i:number):string=>'<span class="exhibit-strip-num" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span>';
/** Draw the page. The exhibits share one panel, and the Challenge is the last tab with a panel of its own.
 * The tab list is the exhibit strip: each tab a two-digit number (hidden from screen readers) above its title. */
export function mount(title:string,subtitle:string,intro:string,why:string,exhibits:Exhibit[],mountChallenge:(host:HTMLElement)=>void):void{
 const app=el('#app');app.innerHTML='<div class="cl-hero"><div class="cl-hero-main"><h1 class="cl-hero-title">'+escape(title)+'</h1><p class="cl-hero-sub">'+escape(subtitle)+'</p><p class="cl-hero-desc">'+escape(intro)+'</p></div><div class="cl-hero-why" role="group" aria-label="Why it matters"><span class="cl-hero-why-label">WHY IT MATTERS</span><p class="cl-hero-why-text">'+escape(why)+'</p></div></div><aside class="challenge-callout" aria-label="Student challenge"><a href="#challenge">🎯 Challenge — write your own attack in Python and measure it →</a></aside><nav class="exhibit-strip" role="tablist" aria-label="Experiments">'+exhibits.map((x,i)=>'<button class="exhibit-strip-item" id="tab-'+x.id+'" role="tab" aria-controls="panel" aria-selected="'+(i===0)+'" tabindex="'+(i===0?0:-1)+'" data-tab="'+x.id+'">'+number(i)+' '+escape(x.label)+'</button>').join('')+'<button class="exhibit-strip-item" id="tab-challenge" role="tab" aria-controls="panel-challenge" aria-selected="false" tabindex="-1" data-tab="challenge">'+number(exhibits.length)+' Challenge</button></nav><section class="panel" id="panel" role="tabpanel" tabindex="0"></section><section class="challenge-shell" id="panel-challenge" role="tabpanel" aria-labelledby="tab-challenge" tabindex="0" hidden><div id="challenge"></div></section><div class="scope-note"><p><strong>Teaching scope.</strong> Real computations in your browser. Not production cryptography. JavaScript BigInt is not constant-time. Nothing secret is persisted.</p></div>';
 const ids=[...exhibits.map(x=>x.id),'challenge'];
 const tabs=[...app.querySelectorAll<HTMLButtonElement>('[data-tab]')];
 const panel=el('#panel'),challengePanel=el('#panel-challenge'),challenge=el('#challenge');
 let current='';let challengeMounted=false;
 const activate=(id:string)=>{
  if(id===current)return;
  window.dispatchEvent(new Event('lab-retire'));
  current=id;
  for(const b of tabs){b.setAttribute('aria-selected',String(b.dataset.tab===id));b.tabIndex=b.dataset.tab===id?0:-1;}
  panel.hidden=id==='challenge';
  challengePanel.hidden=id!=='challenge';
  panel.innerHTML='';
  if(id==='challenge'){
   // Mounted once and then only shown or hidden, so a student's program survives a change of tab.
   if(!challengeMounted){challengeMounted=true;mountChallenge(challenge);}
   return;
  }
  panel.setAttribute('aria-labelledby','tab-'+id);
  exhibits.find(x=>x.id===id)!.render(panel);
 };
 // Links with these names open the Challenge. Earlier links in the Crypto Lab catalog used the last two.
 const setAddress=(hash:string)=>history.replaceState(null,'',location.pathname+location.search+hash);
 const sharedProgram=()=>location.hash.startsWith('#share=');
 const addressOpensChallenge=()=>sharedProgram()||['#challenge','#student-adversary','#attack-challenge'].includes(location.hash);
 const followAddress=():boolean=>{
  if(!addressOpensChallenge())return false;
  activate('challenge');
  if(!sharedProgram())setAddress('#challenge');
  challenge.scrollIntoView({block:'start'});
  return true;
 };
 const choose=(id:string)=>{
  activate(id);
  if(id==='challenge'){if(!addressOpensChallenge())setAddress('#challenge');}
  else if(addressOpensChallenge())setAddress('');
 };
 // A click also brings the top of the shown panel to just under the sticky top bar.
 // Only a click: arrow keys keep the focused tab in view.
 const showPanelTop=()=>{
  const shown=current==='challenge'?challengePanel:panel;
  const bar=document.querySelector<HTMLElement>('.cl-topbar')?.offsetHeight??0;
  window.scrollTo({top:shown.getBoundingClientRect().top+window.scrollY-bar-12});
 };
 for(const b of tabs){
  b.addEventListener('click',()=>{choose(b.dataset.tab!);showPanelTop();});
  b.addEventListener('keydown',e=>{
   const index=ids.indexOf(current);let next=index;
   if(e.key==='ArrowRight')next=(index+1)%ids.length;
   else if(e.key==='ArrowLeft')next=(index+ids.length-1)%ids.length;
   else if(e.key==='Home')next=0;
   else if(e.key==='End')next=ids.length-1;
   else return;
   e.preventDefault();choose(ids[next]);el('#tab-'+ids[next]).focus();
  });
 }
 if(!followAddress())activate(exhibits[0].id);
 window.addEventListener('hashchange',followAddress);
}
export function retirement(panel:HTMLElement,out:HTMLElement,cancel:()=>void=()=>{}):()=>void {
 const controls=[...panel.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>('input,select,textarea')];const previous=new Map(controls.map(c=>[c,c.value]));
 const retire=()=>{cancel();if(out.textContent?.trim())out.innerHTML=verdict('warn','Retired: inputs changed','Run the experiment again with these inputs.');};
 for(const c of controls)c.addEventListener('input',()=>{if(previous.get(c)===c.value)return;previous.set(c,c.value);retire();});
 // A preset or explicit run can commit current field values without firing input events.
 return () => { for (const c of controls) previous.set(c, c.value); };
}
