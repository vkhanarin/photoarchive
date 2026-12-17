const $ = selector => document.querySelector(selector)
const menu = $('#menu'), reader = $('#reader'), editor = $('#editor')
const stairs = $('#stairs'), range = $('#wave input'), play = $('#play')
const search = $('#search'), form = $('form'), record = $('#record'), save = $('#save')
const setMenu = open => menu.setAttribute('aria-expanded', open)
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') !== 'true')
document.addEventListener('click', e => { if (e.target !== menu) setMenu(false) })
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false) })
for (const modal of [editor,reader]) {
 modal.querySelector('.close').onclick = () => modal.close()
 modal.onclick = e => { if (e.target === modal) modal.close() }
}
const door = {title:'Свет в подъезде', image:'light.webp', type:'Звук', body:'Вечером дверь хлопает громче обычного. По шагам на лестнице уже можно угадать, кто идёт. Папа перешагивает через ступеньку. Мама останавливается у почтовых ящиков. А я всегда сначала достаю ключи и только потом вспоминаю, что дома кто-то есть.'}
const originals = [
 {title:'Снимок у реки', image:'river.webp', type:'Фото', body:'Снимок пролежал в ящике двадцать лет.\n\nНашли его, когда искали инструкцию к швейной машинке. На обороте синим карандашом написано «Жара». Ни года, ни названия реки.\n\nПоказали бабушке. Она сразу узнала берег и спросила, есть ли второй кадр. На втором, сказала она, все уже в воде.'},
 {title:'Место рядом', image:'chair.webp', type:'Рассказы', body:'У круглого стола всегда был лишний стул.\n\nНа нём лежали газеты, клубки и иногда кот. Перед ужином бабушка всё это убирала. Кот возвращался почти сразу.\n\nОднажды я спросил, кого мы ждём. Бабушка пожала плечами и велела достать ещё одну тарелку. Минут через десять в дверь позвонила соседка с нижнего этажа. Принесла укроп и осталась до темноты.\n\nКогда мы переезжали, стол пришлось оставить. Он никак не проходил в дверь. А стул я забрал. Сейчас он стоит на кухне у окна. На нём лежат две книги и пакет с яблоками.'}
]
function show(item) {
 stairs.pause()
 $('#picture').hidden = !item.image
 if(item.image) $('#picture').src = item.image
 $('#title').textContent = item.title
 $('#type').textContent = item.id ? 'Моя комната' : item.type
 $('#story').textContent = item.body
 const audio = $('#voice')
 audio.hidden = !item.src
 if(item.src) audio.src = item.src
 $('#remove').hidden = !item.id
 $('#remove').onclick = async () => {
  if(!confirm('Удалить эту комнату из браузера?')) return
  try {
   await store('delete',item.id)
   personal = personal.filter(r=>r!==item)
   reader.close()
   render()
   if(item.image) URL.revokeObjectURL(item.image)
   if(item.src) URL.revokeObjectURL(item.src)
  } catch { alert('Не удалось удалить комнату.') }
 }
 reader.showModal()
 reader.scrollTop=0
}
reader.onclose = () => $('#voice').pause()
$('#door').onclick = () => show({...door,src:'stairs.mp3'})
$('#info').onclick = () => show({title:'Общий доступ',type:'О проекте',body:'В нашем клубе мы собираем истории об обычных местах. Иногда от целого лета остаётся один снимок. Иногда достаточно услышать шаги на лестнице, чтобы вспомнить дом.\n\nВ каталоге у каждой истории есть своя комната. Откройте фотографию, прочитайте рассказ или послушайте запись. В студии можно собрать личную комнату на этом устройстве.'})
const bars = peaks.map(h=>{
 const bar=document.createElement('span')
 bar.style.height=h+'px'
 $('#wave').append(bar)
 return bar
})
function update() {
 range.value=stairs.currentTime
 const left=Math.ceil(range.max-range.value)
 $('#time').textContent='0:'+String(left).padStart(2,'0')
 bars.forEach((bar,i)=>bar.classList.toggle('past',i/bars.length<range.value/range.max))
}
stairs.ontimeupdate=update
range.oninput=()=>{stairs.currentTime=+range.value;update()}
stairs.onplay=stairs.onpause=()=>{
 play.classList.toggle('active',!stairs.paused)
 play.textContent=stairs.paused?'Слушать':'Пауза'
}
play.onclick=()=>stairs.paused?stairs.play().catch(()=>play.textContent='Повторить'):stairs.pause()
$('.listen').onclick=()=>{
 reset()
 $('#sound').scrollIntoView({block:'center'})
 if(stairs.paused)play.click()
}
let category='Все', personal=[]
const filters=document.querySelectorAll('#filters button')
function render(){
 const query=search.value.trim().toLowerCase().replaceAll('ё','е')
 const matches=r=>r.title.toLowerCase().replaceAll('ё','е').includes(query)
 const sound=$('#sound')
 sound.hidden=!matches(door)||!['Все','Звук'].includes(category)
 if(sound.hidden)stairs.pause()
 const rooms=$('#rooms')
 rooms.replaceChildren()
 for(const r of [...personal,...originals]){
  if(!matches(r)||!(category==='Все'||r.type===category||category==='Звук'&&r.src||category==='Рассказы'&&r.id&&r.body||category==='Фото'&&r.image&&r.id)) continue
  const tile=document.createElement('button')
  tile.className='tile'
  tile.innerHTML='<span><img alt=""></span><span class="details"><small></small><strong></strong><em></em><b>Открыть комнату ↗</b></span>'
  tile.querySelector('img').src=r.image||'light.webp'
  tile.querySelector('small').textContent=r.id?'Моя комната':r.type==='Фото'?'Фотография':'Рассказ'
  tile.querySelector('strong').textContent=r.title
  tile.querySelector('em').textContent=r.body.split('\n')[0]||'Голосовая запись'
  tile.onclick=()=>show(r)
  rooms.append(tile)
 }
 $('#empty').hidden=!!rooms.childElementCount||!sound.hidden
 for(const btn of filters)btn.setAttribute('aria-pressed',btn.textContent===category)
}
function reset(){search.value='';category='Все';render()}
$('#reset').onclick=reset
$('.caption a').onclick=reset
search.oninput=render
for(const btn of filters)btn.onclick=()=>{category=btn.textContent;render()}
render()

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
store('getAll').then(list=>{personal=list.reverse().map(localRoom);render()}).catch(()=>{})
let recorder,clip,timer
const notice=t=>$('#notice').textContent=t
function stop(){
 clearTimeout(timer)
 if(recorder?.state==='recording')recorder.stop()
 recorder?.stream.getTracks().forEach(t=>t.stop())
}
editor.onclose=()=>{
 stop()
 $('#preview').pause()
 URL.revokeObjectURL($('#preview').src)
 $('#preview').hidden=true
 clip=null
 form.reset()
 notice('')
}
for(const btn of document.querySelectorAll('.studio'))btn.onclick=()=>{
 stairs.pause()
 editor.showModal()
 editor.scrollTop=0
}
record.onclick=async()=>{
 if(recorder?.state==='recording'){stop();return}
 record.disabled=save.disabled=true
 notice('Разрешите доступ к микрофону.')
 try{
  if(!window.MediaRecorder)throw Error()
  const stream=await navigator.mediaDevices.getUserMedia({audio:true})
  if(!editor.open){stream.getTracks().forEach(t=>t.stop());save.disabled=false;return}
  const chunks=[]
  recorder=new MediaRecorder(stream)
  recorder.ondataavailable=e=>chunks.push(e.data)
  recorder.onstop=()=>{
   save.disabled=false
   record.textContent='Записать голос'
   if(!editor.open)return
   clip=new Blob(chunks,{type:recorder.mimeType})
   const preview=$('#preview')
   URL.revokeObjectURL(preview.src)
   preview.src=URL.createObjectURL(clip)
   preview.hidden=false
   record.textContent='Записать заново'
   notice('')
  }
  $('#preview').pause()
  recorder.start()
  timer=setTimeout(stop,180000)
  record.textContent='Остановить запись'
  notice('Идёт запись. Можно говорить до трёх минут.')
 }catch{
  stop()
  save.disabled=false
  notice('Микрофон недоступен. Проверьте разрешение или добавьте текст и фото.')
 }finally{record.disabled=false}
}
form.onsubmit=async e=>{
 e.preventDefault()
 const title=$('#name').value.trim(),body=$('#text').value.trim(),photo=$('#file').files[0]
 if(!title||!(body||photo||clip))return notice('Укажите название и добавьте текст, фото или запись.')
 if(photo){
  if(photo.size>12000000)return notice('Выберите фото размером до 12 МБ.')
  try{const img=new Image();img.src=URL.createObjectURL(photo);await img.decode();URL.revokeObjectURL(img.src)}
  catch{return notice('Не удалось открыть фото. Выберите другой файл.')}
 }
 const room={title,body,photo,audio:clip,id:Date.now(),type:photo?'Фото':clip?'Звук':'Рассказы'}
 save.disabled=true
 try{
  await store('add',room)
  personal.unshift(localRoom(room))
  editor.close()
  reset()
  $('#catalog').scrollIntoView()
 }catch{notice('Не удалось сохранить комнату. Проверьте свободное место и доступ к хранилищу браузера.')}
 finally{save.disabled=false}
}
