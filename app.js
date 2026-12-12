const DAYS=['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];
const SHORT=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const KEY='moe-raspisanie-data-v1';
const CLOUD_KEY='moe-raspisanie-cloud-v1';
const DEMO=[
  ['Понедельник','08:00','08:45','Математика','12',''],['Понедельник','08:55','09:40','Русский язык','18',''],['Понедельник','09:50','10:35','История','24',''],['Понедельник','10:55','11:40','Английский язык','16',''],['Понедельник','11:50','12:35','Физкультура','Спортзал',''],
  ['Вторник','08:00','08:45','Русский язык','18',''],['Вторник','08:55','09:40','Математика','12',''],['Вторник','09:50','10:35','Биология','21',''],['Вторник','10:55','11:40','Литература','18',''],['Вторник','11:50','12:35','География','27',''],
  ['Среда','08:00','08:45','Математика','12',''],['Среда','08:55','09:40','Английский язык','16',''],['Среда','09:50','10:35','Физика','22',''],['Среда','10:55','11:40','Русский язык','18',''],['Среда','11:50','12:35','Информатика','Компьютерный класс',''],
  ['Четверг','08:00','08:45','История','24',''],['Четверг','08:55','09:40','Математика','12',''],['Четверг','09:50','10:35','Химия','23',''],['Четверг','10:55','11:40','Литература','18',''],['Четверг','11:50','12:35','Английский язык','16',''],
  ['Пятница','08:00','08:45','Математика','12',''],['Пятница','08:55','09:40','Русский язык','18',''],['Пятница','09:50','10:35','Биология','21',''],['Пятница','10:55','11:40','География','27',''],['Пятница','11:50','12:35','Физкультура','Спортзал',''],
].map(([day,start,end,name,room,teacher])=>({id:crypto.randomUUID(),day,start,end,name,room,teacher}));
let lessons=loadData(); let selectedDay=dayFromDate(new Date()); let toastTimer; let cloudConfig=loadCloudConfig(); let syncInProgress=false;
const $=id=>document.getElementById(id);
function loadData(){try{const parsed=JSON.parse(localStorage.getItem(KEY));return Array.isArray(parsed)?parsed:DEMO}catch{return DEMO}}
function save(){localStorage.setItem(KEY,JSON.stringify(lessons));localStorage.setItem('moe-local-changed',String(Date.now()));if(cloudConfig)syncCloud('push')}
function loadCloudConfig(){try{return JSON.parse(localStorage.getItem(CLOUD_KEY))}catch{return null}}
function dayFromDate(d){return (d.getDay()+6)%7}
function mins(t){const [h,m]=t.split(':').map(Number);return h*60+m}
function sorted(items){return [...items].sort((a,b)=>mins(a.start)-mins(b.start))}
function clockLabel(t){return t}
function dateLabel(d){return new Intl.DateTimeFormat('ru-RU',{weekday:'long',day:'numeric',month:'long'}).format(d)}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function dayLessons(index){return sorted(lessons.filter(x=>DAYS.indexOf(x.day)===index))}
function nearestLesson(now){const day=dayFromDate(now),minute=now.getHours()*60+now.getMinutes();for(let offset=0;offset<7;offset++){const idx=(day+offset)%7,arr=dayLessons(idx),item=arr.find(x=>offset>0||mins(x.start)>minute);if(item)return {item,day:idx,offset}}return null}
function render(){
  const now=new Date();$('todayLabel').textContent=dateLabel(now);$('dayTabs').innerHTML=SHORT.map((d,i)=>`<button class="day-tab ${selectedDay===i?'active':''}" data-day="${i}"><b>${d}</b><span>${dayLessons(i).length} урок.</span></button>`).join('');
  $('dayTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{selectedDay=+b.dataset.day;render()});
  $('listTitle').textContent=DAYS[selectedDay]; renderDashboard(now); renderList();
}
function renderDashboard(now){
  const day=dayFromDate(now), arr=dayLessons(day), minute=now.getHours()*60+now.getMinutes(), today=selectedDay===day;
  if(!today){$('dashboard').innerHTML=`<div class="empty-state"><strong>${DAYS[selectedDay]} — расписание</strong>Выбранный день недели. Сегодня: ${DAYS[day].toLowerCase()}.</div>`;return}
  const current=arr.find(x=>minute>=mins(x.start)&&minute<mins(x.end)); const next=arr.find(x=>mins(x.start)>minute); const upcoming=nearestLesson(now);
  let hero;
  if(current){const remaining=mins(current.end)-minute;hero=`<article class="hero"><p class="eyebrow">СЕЙЧАС ИДЁТ УРОК</p><h2>${esc(current.name)}</h2><div class="room">${current.room?`Кабинет ${esc(current.room)}`:'Кабинет не указан'} · до ${current.end}</div><div class="countdown"><strong>${remaining}</strong><span>минут до конца</span></div></article>`}
  else {let message;if(!arr.length)message='На сегодня уроков нет';else if(!next)message='Уроки на сегодня закончились';else if(minute<mins(arr[0].start))message='Уроки ещё не начались';else message='Сейчас перемена';hero=`<article class="hero"><p class="eyebrow">СЕЙЧАС</p><h2>${message}</h2><div class="room">${next?'Можно немного отдохнуть перед следующим уроком.':'Хорошего дня!'}</div></article>`}
  let nextHtml;if(upcoming){const n=upcoming.item,delta=upcoming.offset*1440+mins(n.start)-minute;nextHtml=`<article class="next-card"><p class="eyebrow">${current?'СЛЕДУЮЩИЙ УРОК':'БЛИЖАЙШИЙ УРОК'}</p><h2>${esc(n.name)}</h2><div class="next-time"><strong>${clockLabel(n.start)}</strong> · кабинет ${esc(n.room||'—')}${upcoming.offset?` · ${DAYS[upcoming.day].toLowerCase()}`:''}</div><div class="muted">${upcoming.offset?'Осталось примерно '+Math.floor(delta/60)+' ч. '+(delta%60)+' мин.':'Начнётся через '+delta+' мин.'}</div></article>`}else nextHtml=`<article class="next-card"><p class="eyebrow">ДАЛЬШЕ ПО РАСПИСАНИЮ</p><h2>Расписание пусто</h2><div class="next-time">Добавьте уроки, чтобы увидеть следующий</div></article>`;
  $('dashboard').innerHTML=hero+nextHtml;
}
function renderList(){const arr=dayLessons(selectedDay),now=new Date(),currentDay=dayFromDate(now),minute=now.getHours()*60+now.getMinutes();if(!arr.length){$('lessonList').innerHTML='<div class="empty-state"><strong>Пока пусто</strong>Добавьте урок кнопкой выше.</div>';return}$('lessonList').innerHTML=arr.map(x=>{const curr=selectedDay===currentDay&&minute>=mins(x.start)&&minute<mins(x.end);return `<article class="lesson ${curr?'current':''}"><div class="lesson-time">${x.start}<br>${x.end}</div><div><div class="lesson-name">${esc(x.name)}</div><div class="lesson-detail">Кабинет ${esc(x.room||'—')}${x.teacher?' · '+esc(x.teacher):''}</div></div><div><span class="lesson-tag">${curr?'СЕЙЧАС':''}</span><br><button class="edit-btn" data-id="${esc(x.id)}" aria-label="Изменить ${esc(x.name)}">Изменить</button></div></article>`}).join('');$('lessonList').querySelectorAll('.edit-btn').forEach(b=>b.onclick=()=>openEditor(b.dataset.id))}
function openEditor(id){const x=id?lessons.find(y=>y.id===id):null;$('lessonForm').reset();$('formTitle').textContent=x?'Изменить урок':'Новый урок';$('lessonId').value=x?.id||'';$('dayInput').innerHTML=DAYS.map((d,i)=>`<option value="${esc(d)}" ${i===selectedDay?'selected':''}>${d}</option>`).join('');$('startInput').value=x?.start||'08:00';$('endInput').value=x?.end||'08:45';$('nameInput').value=x?.name||'';$('roomInput').value=x?.room||'';$('teacherInput').value=x?.teacher||'';$('deleteBtn').classList.toggle('hidden',!x);$('lessonDialog').showModal()}
function showToast(s){const e=$('toast');e.textContent=s;e.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.classList.remove('show'),2600)}
function setSyncStatus(text){const el=$('syncStatus');if(el)el.textContent=text}
function cloudEndpoint(){return cloudConfig.url.replace(/\/+$/,'')+'/rest/v1/schedule_sync'}
function cloudHeaders(){const h={'apikey':cloudConfig.anonKey,'Content-Type':'application/json','x-sync-key':cloudConfig.syncKey};if(!cloudConfig.anonKey.startsWith('sb_publishable_'))h.Authorization='Bearer '+cloudConfig.anonKey;return h}
async function syncCloud(mode='auto'){
  if(!cloudConfig||!navigator.onLine||syncInProgress)return;
  syncInProgress=true;setSyncStatus('Синхронизация с облаком…');
  try{
    const url=cloudEndpoint()+'?sync_key=eq.'+encodeURIComponent(cloudConfig.syncKey)+'&select=lessons,updated_at';
    const response=await fetch(url,{headers:cloudHeaders()});
    if(!response.ok)throw Error('Проверьте адрес, ключ Supabase и SQL-настройку.');
    const rows=await response.json();
    const localTime=Number(localStorage.getItem('moe-local-changed')||0);
    if(rows.length){
      const remoteTime=Date.parse(rows[0].updated_at)||0;
      if(mode==='push'||localTime>remoteTime){await pushCloud();return}
      lessons=Array.isArray(rows[0].lessons)?rows[0].lessons:lessons;
      localStorage.setItem(KEY,JSON.stringify(lessons));localStorage.setItem('moe-local-changed',String(remoteTime));render();
    }else{await pushCloud();return}
    setSyncStatus('Облако синхронизировано · '+new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}));
  }catch(err){setSyncStatus('Не удалось синхронизировать. Проверьте интернет и настройки облака.');console.warn('Cloud sync:',err)}finally{syncInProgress=false}
}
async function pushCloud(){
  const endpoint=cloudEndpoint()+'?on_conflict=sync_key';
  const response=await fetch(endpoint,{method:'POST',headers:{...cloudHeaders(),'Prefer':'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({sync_key:cloudConfig.syncKey,lessons,updated_at:new Date().toISOString()})});
  if(!response.ok)throw Error('Не удалось записать расписание в облако.');
  localStorage.setItem('moe-local-changed',String(Date.now()));setSyncStatus('Облако синхронизировано · '+new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}));
}
function newSyncKey(){const bytes=new Uint8Array(24);crypto.getRandomValues(bytes);return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')}
async function copyWidgetLink(){
  if(!cloudConfig){showToast('Сначала подключите облако');return}
  const handoff={type:'moe-schedule-cloud-config',url:cloudConfig.url,anonKey:cloudConfig.anonKey,syncKey:cloudConfig.syncKey};
  try{await navigator.clipboard.writeText(JSON.stringify(handoff));showToast('Связка скопирована. Один раз вставьте её в Scriptable и запустите скрипт.')}catch{showToast('Разрешите копирование в браузере и попробуйте ещё раз.')}
}
$('addBtn').onclick=()=>openEditor();$('closeDialog').onclick=$('cancelBtn').onclick=()=> $('lessonDialog').close();$('lessonForm').onsubmit=e=>{e.preventDefault();const start=$('startInput').value,end=$('endInput').value;if(mins(end)<=mins(start)){showToast('Время окончания должно быть позже начала');return}const id=$('lessonId').value;const item={id:id||crypto.randomUUID(),day:$('dayInput').value,start,end,name:$('nameInput').value.trim(),room:$('roomInput').value.trim(),teacher:$('teacherInput').value.trim()};lessons=id?lessons.map(x=>x.id===id?item:x):[...lessons,item];selectedDay=DAYS.indexOf(item.day);save();$('lessonDialog').close();render();showToast(id?'Изменения сохранены':'Урок добавлен')};
$('deleteBtn').onclick=()=>{const id=$('lessonId').value;lessons=lessons.filter(x=>x.id!==id);save();$('lessonDialog').close();render();showToast('Урок удалён')};
$('cloudBtn').onclick=()=>{$('supabaseUrl').value=cloudConfig?.url||'';$('supabaseKey').value=cloudConfig?.anonKey||'';$('cloudCode').value='';$('cloudDialog').showModal()};
$('closeCloud').onclick=$('cancelCloud').onclick=()=> $('cloudDialog').close();
$('cloudForm').onsubmit=e=>{e.preventDefault();try{const transfer=$('cloudCode').value.trim();let cfg;if(transfer){cfg=JSON.parse(transfer);if(cfg.type!=='moe-schedule-cloud-config'||!cfg.url||!cfg.anonKey||!cfg.syncKey)throw Error()}else{const url=$('supabaseUrl').value.trim().replace(/\/+$/,'');const anonKey=$('supabaseKey').value.trim();if(!url.startsWith('https://')||!anonKey)throw Error();const same=cloudConfig&&cloudConfig.url===url&&cloudConfig.anonKey===anonKey;cfg={url,anonKey,syncKey:same?cloudConfig.syncKey:newSyncKey()}}cloudConfig={url:cfg.url.replace(/\/+$/,''),anonKey:cfg.anonKey,syncKey:cfg.syncKey};localStorage.setItem(CLOUD_KEY,JSON.stringify(cloudConfig));$('cloudDialog').close();showToast('Подключено. Проверяю облако…');syncCloud('auto')}catch{showToast('Проверьте адрес и ключ или вставьте полный код подключения')}};
$('themeBtn').onclick=()=>{document.body.classList.toggle('dark');localStorage.setItem('moe-theme',document.body.classList.contains('dark')?'dark':'light');$('themeBtn').textContent=document.body.classList.contains('dark')?'☀':'☾'};
if(localStorage.getItem('moe-theme')!=='light'){document.body.classList.add('dark');$('themeBtn').textContent='☀'}
$('exportBtn').onclick=()=>{const blob=new Blob([JSON.stringify({app:'moe-raspisanie',version:1,lessons},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='moe-raspisanie.json';a.click();URL.revokeObjectURL(a.href);showToast('Файл расписания сохранён')};
$('importFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const json=JSON.parse(await f.text()),list=Array.isArray(json)?json:json.lessons;if(!Array.isArray(list)||list.some(x=>!DAYS.includes(x.day)||!x.start||!x.end||!x.name))throw Error();lessons=list.map(x=>({id:x.id||crypto.randomUUID(),day:x.day,start:x.start,end:x.end,name:String(x.name),room:String(x.room||''),teacher:String(x.teacher||'')}));save();render();showToast('Расписание импортировано')}catch{showToast('Не удалось прочитать файл расписания')}e.target.value=''};
$('widgetBtn').onclick=copyWidgetLink;
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&cloudConfig)syncCloud('auto')});window.addEventListener('online',()=>{if(cloudConfig)syncCloud('auto')});
if(cloudConfig)syncCloud('auto');
setInterval(()=>{renderDashboard(new Date());renderList();if(cloudConfig&&!document.hidden)syncCloud('auto')},60000);render();
