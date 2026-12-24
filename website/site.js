const $ = selector => document.querySelector(selector);
const options = [...document.querySelectorAll('.options button')];
let arabic = false, selected = 0, end, tick, hide, settle;
const words = (english, iraqi) => arabic ? iraqi : english;
const messages = () => [
  ['Notepad', words('Notepad is open', 'فتحت المفكرة')],
  ['Timer', words('Timer started', 'بديت المؤقّت')],
  ['Calculator', words('Calculator is open', 'فتحت الحاسبة')]
];

function updateTimer() {
  const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
  $('#time').textContent = '00:' + String(left).padStart(2, '0');
  if (!left) {
    clearInterval(tick);
    $('#status').textContent = words("Time’s up!", 'خلص الوقت!');
  }
}

function run(i) {
  clearInterval(tick);
  clearTimeout(settle);
  selected = i;
  pop($('#window'));
  options.forEach((button, index) => button.setAttribute('aria-pressed', index === i));
  ['#pad', '#clock', '#calc'].forEach((id, index) => $(id).hidden = index !== i);
  $('#title').textContent = messages()[i][0];
  $('#status').textContent = messages()[i][1];
  $('.island .wave').classList.add('busy');
  settle = setTimeout(() => $('.island .wave').classList.remove('busy'), 950);
  if (i === 1) {
    end = Date.now() + 10000;
    updateTimer();
    tick = setInterval(updateTimer, 100);
  }
}
options.forEach((button,i) => button.onclick = () => run(i));
$('#restart').onclick = () => run(1);
$('#pet').onclick = () => {
  clearTimeout(hide);
  $('#reply').textContent = words('Hey, you! ♡','هلا بيك ♡');
  $('#reply').hidden = false;
  hide = setTimeout(() => $('#reply').hidden = true, 2200);
};

function language(ar) {
  arabic = ar;
  document.documentElement.lang = ar ? 'ar' : 'en';
  document.documentElement.dir = ar ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-ar]').forEach(el => {
    el.dataset.en ??= el.innerHTML;
    el.innerHTML = words(el.dataset.en, el.dataset.ar);
  });
  $('.lang').textContent = words('العربية','English');
  $('.lang').lang = words('ar','en');
  $('#pet').setAttribute('aria-label',words('Say hello to Nida','سلّم على نداء'));
  $('#pad').placeholder = words('A little note for later…','ملاحظة صغيرة لبعدين…');
  $('#pad').setAttribute('aria-label',words('Demo notepad','مفكرة تجريبية'));
  $('#reply').hidden = true;
  $('#status').textContent = messages()[selected][1];
  if (selected === 1) updateTimer();
  updateScenes();
}
$('.lang').onclick = () => {
  language(!arabic);
  try { localStorage.setItem('nida-language',document.documentElement.lang); } catch {}
};
let saved;
try { saved = localStorage.getItem('nida-language'); } catch {}
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const theme = $('#theme');
const track = $('.track');
const scenes = [...document.querySelectorAll('.scene')];

function themeState() {
  const gray = root.dataset.theme === 'gray';
  theme.setAttribute('aria-pressed', gray);
  theme.setAttribute('aria-label', words('Gray background', 'خلفية رصاصية'));
  theme.title = gray ? words('Use sky background', 'رجّع خلفية السما') : words('Use gray background', 'بدّل للرصاصي');
  $('meta[name="theme-color"]').content = gray ? '#d8d9df' : '#d5ecff';
}
theme.onclick = () => {
  root.dataset.theme = root.dataset.theme === 'gray' ? 'sky' : 'gray';
  themeState();
  try { localStorage.setItem('nida-theme',root.dataset.theme); } catch {}
};

function scrollState() {
  $('.topbar').classList.toggle('scrolled', window.scrollY > 8);
}
window.addEventListener('scroll', scrollState, {passive:true});
scrollState();
const mini = $('.mini');
window.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || reduced.matches) return;
  const rect = mini.getBoundingClientRect();
  const x = event.clientX - rect.left - rect.width/2;
  const y = event.clientY - rect.top - rect.height/2;
  const distance = Math.max(60,Math.hypot(x,y));
  mini.style.setProperty('--look-x', 3*x/distance + 'px');
  mini.style.setProperty('--look-y', 2*y/distance + 'px');
}, {passive:true});

for (let i = 0; i < 2; i++) {
  const copy = track.firstElementChild.cloneNode(true);
  copy.setAttribute('aria-hidden','true');
  track.append(copy);
}
function ribbonState() {
  const paused = track.classList.contains('paused');
  $('#motion').setAttribute('aria-pressed',paused);
  $('#motion').setAttribute('aria-label',words('Pause scrolling','إيقاف حركة الشريط'));
  $('#motion').title = paused ? words('Resume','شغّل الشريط') : words('Pause','وقّف الشريط');
}
$('#motion').onclick = () => {
  track.classList.toggle('paused');
  ribbonState();
};

function pop(el, delay = 0) {
  if (reduced.matches || !el.animate) return;
  el.animate([
    {transform:'translateY(14px) scale(.86)',opacity:0},
    {transform:'translateY(-3px) scale(1.03)',opacity:1,offset:.7},
    {transform:'none',opacity:1}
  ], {duration:420,delay,fill:'backwards',easing:'ease-out'});
}
function localClock() {
  const now = new Date();
  const minutes = now.getMinutes();
  const hands = document.querySelectorAll('.face i');
  hands[0].style.setProperty('--angle',(now.getHours()*30+minutes/2)+'deg');
  hands[1].style.setProperty('--angle',minutes*6+'deg');
  $('.dial time').textContent = now.toLocaleTimeString(arabic ? 'ar-IQ' : 'en-US',{hour:'numeric',minute:'2-digit'});
}
function countdown(left) {
  $('.ring b').textContent = '00:' + String(left).padStart(2,'0');
  $('.ring').classList.toggle('finished',left === 0);
  $('.ring circle+circle').style.strokeDashoffset = (10-left)*10;
}
const commands = () => ({
  files: words('Hey Nida, open files','نداء، افتحي الملفات'),
  local: words('What time is it?','شكد الساعة؟'),
  countdown: words('Start a ten second timer','مؤقت عشر ثواني')
});

// Each scene owns one scheduled step. Replaying or leaving it cancels the previous run.
const timers = new Map();
function renderScene(scene, play = false) {
  clearTimeout(timers.get(scene));
  const next = (fn,delay) => timers.set(scene,setTimeout(fn, delay));
  const prompt = commands()[scene.id];
  const text = scene.querySelector('.command span');
  const result = scene.querySelector('.result');
  scene.getAnimations?.({subtree:true}).forEach(a => a.cancel());
  scene.classList.remove('typing');
  result.style.visibility = '';
  text.textContent = prompt;
  if (scene.id === 'local') localClock();
  if (scene.id === 'countdown') countdown(10);
  if (!play || reduced.matches) return;

  scene.classList.add('typing');
  result.style.visibility = 'hidden';
  pop(scene.querySelector('.command'));
  const start = performance.now();
  function type() {
    const chars = 1 + Math.floor((performance.now()-start)/65);
    text.textContent = prompt.slice(0,chars);
    if (chars < prompt.length) return next(type,65);
    next(reveal,300);
  }
  function reveal() {
    scene.classList.remove('typing');
    result.style.visibility = '';
    pop(result);
    pop(scene.querySelector('.command svg'));
    scene.querySelectorAll('.items > span').forEach((item,i) => pop(item,150+i*160));
    if (scene.id === 'local') {
      localClock();
      scene.querySelectorAll('.face i').forEach(hand =>
        hand.animate?.([{transform:'rotate(0deg)'},{transform:'rotate(var(--angle))'}],{duration:900,easing:'ease-out'}));
    }
    if (scene.id === 'countdown') {
      const finish = Date.now()+10000;
      function step() {
        const left = Math.max(0,Math.ceil((finish-Date.now())/1000));
        countdown(left);
        if (left) next(step,1000);
        else pop(result);
      }
      next(step,1000);
    }
  }
  type();
}
const visible = new Set();
const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
  for (const {target,intersectionRatio} of entries) {
    if (intersectionRatio >= .45 && !visible.has(target)) {
      visible.add(target);
      renderScene(target,true);
    } else if (!intersectionRatio && visible.delete(target)) {
      renderScene(target);
    }
  }
},{threshold:[0,.45]});
for (const scene of scenes) {
  scene.querySelector('.stage').prepend($('#command').content.cloneNode(true));
  const replay = scene.querySelector('.replay');
  scene.append(replay);
  replay.onclick = () => renderScene(scene,true);
  if (observer) observer.observe(scene);
}
function updateScenes() {
  themeState();
  ribbonState();
  $('.showcase').setAttribute('aria-label',words('Nida in action','أمثلة على أوامر نداء'));
  for (const scene of scenes) {
    const label = words('Replay','أعد العرض')+' · '+scene.querySelector('h2').textContent;
    scene.querySelector('.replay').setAttribute('aria-label',label);
    scene.querySelector('.replay').title = label;
    scene.querySelector('.stage').setAttribute('aria-label',commands()[scene.id]);
    renderScene(scene,visible.has(scene));
  }
}
reduced.addEventListener('change',updateScenes);
setInterval(() => { if (!document.hidden && visible.has($('#local'))) localClock(); },10000);
language(saved === 'ar');
