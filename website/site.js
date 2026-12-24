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
  options.forEach((button, index) => button.setAttribute('aria-pressed', index === i));
  ['#pad', '#clock', '#calc'].forEach((id, index) => $(id).hidden = index !== i);
  $('#title').textContent = messages()[i][0];
  $('#status').textContent = messages()[i][1];
  $('.wave').classList.add('busy');
  settle = setTimeout(() => $('.wave').classList.remove('busy'), 950);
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
}
$('.lang').onclick = () => {
  language(!arabic);
  try { localStorage.setItem('nida-language',document.documentElement.lang); } catch {}
};
let saved;
try { saved = localStorage.getItem('nida-language'); } catch {}
language(saved === 'ar');
