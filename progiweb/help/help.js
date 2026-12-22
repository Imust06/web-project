// ===== سكربت صفحة المساعدة =====

document.addEventListener('DOMContentLoaded', function () {
  // تعبئة الاسم والبريد للمستخدم المسجّل
  const user = App.getUser();
  if (user) {
    document.getElementById('ctName').value = user.name || '';
    document.getElementById('ctEmail').value = user.email || '';
  }

  const form = document.getElementById('contactForm');
  const COMPLAINTS_KEY = 'transport-user-complaints';
  function readComplaints() { try { const v = JSON.parse(localStorage.getItem(COMPLAINTS_KEY)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }

  // عرض خطأ حقل
  function showError(inputId, errorId, message) {
    document.getElementById(errorId).textContent = message;
    document.getElementById(inputId).classList.toggle('is-invalid', Boolean(message));
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    let valid = true;

    if (document.getElementById('ctName').value.trim().length < 3) { showError('ctName', 'ctNameError', 'يرجى إدخال اسمك.'); valid = false; } else showError('ctName', 'ctNameError', '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(document.getElementById('ctEmail').value.trim())) { showError('ctEmail', 'ctEmailError', 'يرجى إدخال بريد إلكتروني صحيح.'); valid = false; } else showError('ctEmail', 'ctEmailError', '');
    if (document.getElementById('ctMessage').value.trim().length < 10) { showError('ctMessage', 'ctMessageError', 'اكتب رسالة من 10 أحرف على الأقل.'); valid = false; } else showError('ctMessage', 'ctMessageError', '');
    if (!valid) return;

    try {
      const r=await fetch(App.url('api/network.php'),{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'complaint',subject:document.getElementById('ctSubject').value,text:document.getElementById('ctMessage').value.trim()})});
      const d=await r.json();if(!r.ok)throw new Error(d.message||'تعذر إرسال الرسالة.');
      document.getElementById('ctMessage').value='';App.toast('تم إرسال رسالتك إلى فريق الدعم.','success');
      await App.refreshNetwork();renderMine();
    } catch(e){App.toast(e.message,'error');}
  });

  // ملء الاسم والبريد من الحساب الحالي
  const me = App.getUser();
  if (me) {
    document.getElementById('ctName').value = me.name || '';
    document.getElementById('ctEmail').value = me.email || '';
  }
  document.getElementById('ctEmail').addEventListener('change', renderMine);
  App.ready.then(renderMine);

  // عرض رسائل هذا البريد وردود الدعم
  function renderMine() {
    const mine=((window.TransitNetwork||{}).complaints||[]).slice().reverse();
    const box=document.getElementById('myMessagesBox');box.hidden=!mine.length;
    const label={new:'جديدة',progress:'قيد المعالجة',resolved:'تم الحل'};
    document.getElementById('myMessages').innerHTML=mine.map(c=>
      '<article class="msg-item"><h3>'+App.esc(c.subject)+' <span class="badge">'+(label[c.status]||c.status)+'</span></h3>'+
      (c.messages||[]).map(m=>'<p class="msg-reply">'+(m.from==='admin'?'<strong>رد الدعم: </strong>':'')+App.esc(m.text)+'</p>').join('')+'</article>'
    ).join('');
  }
}, false);
