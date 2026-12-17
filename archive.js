const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const menu=$('#menu'), reader=$('#reader'), search=$('#search'), stairs=$('#stairs'), play=$('#play'), range=$('#wave input')
const form=$('form'),record=$('#record'),save=$('#save'),preview=$('#preview'),file=$('#file')
menu.onclick=()=>menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded')!=='true')
document.addEventListener('click',e=>{if(e.target!==menu)menu.setAttribute('aria-expanded',false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.setAttribute('aria-expanded',false)})
let personal=[],category='Все',current
const filters=all('#filters button')
function setArtwork(el,r,full=false){
 const poster=rooms.includes(r)
 const img=el.querySelector('img')
 el.classList.toggle('poster',poster)
 if(poster){
  const height=[1040,1067,1074,980][series.indexOf(r.series)]
  img.width=735
  img.height=height
  img.src=full?'posters/'+r.image:r.image+'?v=4'
  if(full){
   el.href=img.src
   el.title='Открыть плакат в полном размере'
   img.alt='Плакат «'+r.title+'» в полном размере'
  }
 }else{
  el.removeAttribute('href')
  el.removeAttribute('title')
  img.removeAttribute('width')
  img.removeAttribute('height')
  img.alt=''
  img.src=r.image||'light.webp'
 }
}
function render(){
 const query=search.value.toLowerCase().trim().replaceAll('ё','е')
 const list=$('#rooms')
 list.replaceChildren()
 filters.at(-1).hidden=!personal.length
 if(!personal.length&&category==='Мои')category='Все'
 for(const btn of filters)btn.setAttribute('aria-pressed',btn.textContent===category)
 for(const r of [...personal,...rooms]){
  if(!(category==='Все'||(category==='Мои'&&r.id)||category===r.type||r.id&&(category==='Фото'&&r.photo||category==='Звук'&&r.audio||category==='Рассказы'&&r.body)))continue
  if(!r.title.toLowerCase().replaceAll('ё','е').includes(query))continue
  const b=document.createElement('button')
  b.className='room'
  b.innerHTML='<span><img loading="lazy" alt=""></span><small></small><strong></strong>'
  setArtwork(b.querySelector('span'),r)
  b.querySelector('small').textContent=(r.id?'Моя комната':r.series)+' · '+(r.type==='Рассказы'?'Рассказ':r.type)
  b.querySelector('strong').textContent=r.title
  b.onclick=()=>show(r)
  list.append(b)
 }
 $('#empty').hidden=!!list.children.length
}
search.oninput=render
for(const btn of filters)btn.onclick=()=>{category=btn.textContent;render()}
$('#reset').onclick=()=>{category='Все';search.value='';render()}
render()
const stories=[door,chair,...rooms]
function show(r){
 current=r
 const voice=$('#voice')
 voice.pause()
 stairs.pause()
 preview.pause()
 $('#viewer').hidden=$('#picture').hidden=!r.image
 setArtwork($('#viewer'),r,true)
 $('#title').textContent=r.title
 $('#type').textContent=r.id?'Моя комната':r.series||r.type
 $('#story').textContent=r.body
 $('#credit').textContent=r.by?'Фото · '+r.by:''
 voice.hidden=!r.src
 if(r.src)voice.src=r.src
 $('#remove').hidden=!r.id
 $('#next').hidden=!!r.id
 $('#share').textContent=r.id?'Скачать комнату ↓':'Скопировать ссылку ↗'
 if(!reader.open)reader.showModal()
 reader.scrollTop=0
 if(!r.id)history.replaceState(null,'','#room-'+r.slug)
}
function deepLink(){
 const item=stories.find(r=>'#room-'+r.slug===location.hash)
 if(item)show(item)
}
window.addEventListener('hashchange',deepLink)
$('#door').onclick=()=>show(door)
all('[data-room]').forEach(b=>b.onclick=()=>show(stories.find(r=>r.slug===b.dataset.room)))
$('#next').onclick=()=>show(stories[(stories.indexOf(current)+1)%stories.length])
$('.close').onclick=()=>reader.close()
reader.onclick=e=>{if(e.target===reader)reader.close()}
reader.onclose=()=>{
 $('#voice').pause()
 if(location.hash.startsWith('#room-'))history.replaceState(null,'',location.pathname+location.search)
}
deepLink()
$('#remove').onclick=async()=>{
 const r=current
 if(!r.id||!confirm('Удалить эту комнату из браузера?'))return
 try{
  await store('delete',r.id)
  personal=personal.filter(t=>r!==t)
  reader.close()
  render()
  if(r.image)URL.revokeObjectURL(r.image)
  if(r.src)URL.revokeObjectURL(r.src)
 }catch{alert('Не удалось удалить комнату.')}
}
function dataUrl(blob){
 return new Promise((ok,fail)=>{
 const f=new FileReader()
 f.onload=()=>ok(f.result)
 f.onerror=fail
 f.readAsDataURL(blob)
 })
}
$('#share').onclick=async()=>{
 const r=current
 if(!r.id){
  try{await navigator.clipboard.writeText(location.href);$('#share').textContent='Ссылка скопирована'}
  catch{prompt('Ссылка на комнату',location.href)}
  return
 }
 try{
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const html=['<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>',escape(r.title),'</title><style>body{margin:5vh auto;max-width:640px;padding:24px;background:#f1ece0;color:#293428;font:21px/1.5 Georgia;overflow-wrap:anywhere}p{white-space:pre-wrap}img,audio{width:100%}small{font:14px monospace;color:#883826}</style><small>ОБЩИЙ ДОСТУП</small><h1>',escape(r.title),'</h1>',r.photo?'<img alt="" src="'+await dataUrl(r.photo)+'">':'','<p>',escape(r.body),'</p>',r.audio?'<audio controls src="'+await dataUrl(r.audio)+'"></audio>':'','</html>'].join('')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}))
  a.download=r.title+'.html'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch{alert('Не удалось скачать файл. Попробуйте ещё раз.')}
}
const pageImage=$('#page img')
let index=0
const film=pages.map(([name],i)=>{
 const btn=document.createElement('button')
 btn.innerHTML='<img alt="" src="summer'+i+'.webp">'
 btn.setAttribute('aria-label',name)
 btn.onclick=()=>turnPage(i)
 $('#film').append(btn)
 return btn
})
function turnPage(i){
 index=(i+pages.length)%pages.length
 const [name,memory,time]=pages[index]
 pageImage.src='summer'+index+'.webp'
 pageImage.alt=name
 $('#date').textContent='Июль 1997 · '+time
 $('#note').textContent=name
 $('#memory').textContent=memory
 film.forEach((b,j)=>b.setAttribute('aria-pressed',j===index))
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)pageImage.animate([{opacity:.4,transform:'rotateY(-30deg)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'})
}
turnPage(0)
const arrows=all('.arrows button')
arrows[0].onclick=()=>turnPage(index-1)
arrows[1].onclick=$('#page').onclick=()=>turnPage(index+1)
$('#album').onkeydown=e=>{
 if(e.key==='ArrowRight')turnPage(index+1)
 if(e.key==='ArrowLeft')turnPage(index-1)
}
let touchX
$('#page').ontouchstart=e=>touchX=e.touches[0].clientX
$('#page').ontouchend=e=>{
 const dx=touchX-e.changedTouches[0].clientX
 if(Math.abs(dx)>40){e.preventDefault();turnPage(index+Math.sign(dx))}
}
const flip=$('.flip')
$('#turn').onclick=flip.onclick=()=>{
 const back=flip.getAttribute('aria-pressed')==='false'
 flip.setAttribute('aria-pressed',back)
 flip.setAttribute('aria-label',back?'Показать фотографию':'Показать оборот фотографии')
 $('#turn').textContent=back?'Вернуть снимок ↻':'Перевернуть снимок ↻'
}
const tracks=all('#tracks button')
const audioData=[['stairs',peaks,'Шаги по лестнице, ключи и хлопок двери.'],['rain',rainPeaks,'Дождь стучит по жестяному отливу.'],['tram',tramPeaks,'Колёса на стыках рельсов и двойной звонок.']]
const bars=peaks.map(()=>{
 const bar=document.createElement('span')
 $('#wave').append(bar)
 return bar
})
function update(){
 range.value=stairs.currentTime
 $('#time').textContent='0:'+String(Math.ceil(Math.max(0,24-stairs.currentTime))).padStart(2,'0')
 bars.forEach((b,i)=>b.classList.toggle('past',i/bars.length<range.value/24))
}
stairs.ontimeupdate=update
range.oninput=()=>{stairs.currentTime=+range.value;update()}
stairs.onplay=stairs.onpause=()=>{
 play.classList.toggle('active',!stairs.paused)
 play.textContent=stairs.paused?'Слушать':'Пауза'
}
function listen(){
 preview.pause()
 stairs.play().catch(()=>{if(stairs.paused)play.textContent='Повторить'})
}
play.onclick=()=>stairs.paused?listen():stairs.pause()
function track(i,start=true){
 const [name,values,description]=audioData[i]
 if(stairs.getAttribute('src')!==name+'.mp3')stairs.src=name+'.mp3'
 $('#description').textContent=description
 bars.forEach((b,j)=>b.style.height=values[j]+'px')
 tracks.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 if(start)listen()
}
tracks.forEach((b,i)=>b.onclick=()=>track(i))
track(0,false)
$('.listen').onclick=()=>{track(0);$('#sound').scrollIntoView({block:'center'})}
preview.onplay=()=>stairs.pause()

function store(method,value){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('obshchiy-dostup-photoarchive',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('rooms',{keyPath:'id'})
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
   const db=request.result
   const tx=db.transaction('rooms',method==='getAll'?'readonly':'readwrite')
   const result=tx.objectStore('rooms')[method](value)
   tx.oncomplete=()=>{db.close();resolve(result.result)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
function localRoom(r){
 return {...r,image:r.photo&&URL.createObjectURL(r.photo),src:r.audio&&URL.createObjectURL(r.audio)}
}
const notice=s=>$('#notice').textContent=s
store('getAll').then(list=>{personal=list.reverse().map(localRoom);render()}).catch(()=>notice('Хранилище браузера недоступно.'))
const thumb=$('#thumb')
function clearPhoto(){
 URL.revokeObjectURL(thumb.src)
 thumb.hidden=$('#clear').hidden=true
 file.value=''
 $('#choose').textContent='＋ Выбрать фотографию'
}
$('#clear').onclick=clearPhoto
file.onchange=async()=>{
 const f=file.files[0]
 if(!f)return clearPhoto()
 if(f.size>12000000||!['image/png','image/jpeg','image/webp'].includes(f.type)){
  clearPhoto()
  return notice('Выберите JPG, PNG или WebP до 12 МБ.')
 }
 URL.revokeObjectURL(thumb.src)
 thumb.src=URL.createObjectURL(f)
 try{
  await thumb.decode()
  thumb.hidden=$('#clear').hidden=false
  $('#choose').textContent='Заменить фотографию'
  notice('')
 }catch{clearPhoto();notice('Не удалось открыть фото.')}
}
let clip,recorder,timer
function clearAudio(){
 preview.pause()
 URL.revokeObjectURL(preview.src)
 preview.removeAttribute('src')
 preview.hidden=$('#discard').hidden=true
 clip=null
 record.textContent='Записать голос'
}
$('#discard').onclick=clearAudio
function stop(){
 clearInterval(timer)
 if(recorder?.state==='recording')recorder.stop()
 recorder?.stream.getTracks().forEach(t=>t.stop())
}
window.addEventListener('pagehide',stop)
record.onclick=async()=>{
 if(recorder?.state==='recording')return stop()
 record.disabled=save.disabled=true
 stairs.pause()
 preview.pause()
 notice('Разрешите доступ к микрофону.')
 let stream
 try{
  if(!window.MediaRecorder)throw Error()
  stream=await navigator.mediaDevices.getUserMedia({audio:true})
  const chunks=[]
  recorder=new MediaRecorder(stream)
  recorder.ondataavailable=e=>chunks.push(e.data)
  recorder.onstop=()=>{
   clearInterval(timer)
   stream.getTracks().forEach(t=>t.stop())
   save.disabled=false
   record.classList.remove('on')
   record.textContent='Записать голос'
   if(!chunks.some(c=>c.size))return notice('Запись пустая. Попробуйте ещё раз.')
   clearAudio()
   clip=new Blob(chunks,{type:recorder.mimeType})
   preview.src=URL.createObjectURL(clip)
   preview.hidden=$('#discard').hidden=false
   record.textContent='Записать заново'
   notice('')
  }
  recorder.start()
  record.classList.add('on')
  record.textContent='Остановить запись'
  $('#discard').hidden=true
  let seconds=0
  notice('Идёт запись · 0:00')
  timer=setInterval(()=>{
   seconds++
   notice('Идёт запись · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'))
   if(seconds>=180)stop()
  },1000)
 }catch{
  stream?.getTracks().forEach(t=>t.stop())
  save.disabled=false
  notice('Микрофон недоступен. Проверьте разрешение или добавьте текст и фото.')
 }finally{record.disabled=false}
}
form.onsubmit=async e=>{
 e.preventDefault()
 if(save.disabled)return
 const title=$('#name').value.trim(),body=$('#text').value.trim(),photo=file.files[0]
 if(!title||!(body||photo||clip))return notice('Укажите название и добавьте текст, фото или запись.')
 if(photo&&thumb.hidden)return notice('Проверьте фотографию.')
 const room={title,body,photo,audio:clip,id:Date.now(),type:photo?'Фото':clip?'Звук':'Рассказы'}
 save.disabled=true
 try{
  await store('add',room)
  personal.unshift(localRoom(room))
  form.reset()
  clearAudio()
  clearPhoto()
  notice('')
  category='Мои'
  search.value=''
  render()
  $('#catalog').scrollIntoView()
  show(personal[0])
 }catch{notice('Не удалось сохранить комнату. Проверьте свободное место и доступ к хранилищу браузера.')}
 finally{save.disabled=false}
}
