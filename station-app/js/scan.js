/* ===== التحقق من التذكرة: إدخال المرجع (أو ماسح الباركود/الكاميرا) ثم استلام المبلغ وتأكيد الصعود ===== */
(async function () {
  await Store.load();
  if (!Layout.init('scan.html')) return;
  const root = document.getElementById('root');
  const me = Store.session();
  const METHODS = { cash: 'نقداً عند المحطة', cib: 'بطاقة CIB', edahabia: 'البطاقة الذهبية' };

  root.innerHTML =
    '<div class="page-head"><h1>التحقق من التذكرة</h1></div>' +
    '<p class="muted">محطة ' + UI.esc(Store.cityName(me.city)) + ' · اقرأ رمز QR بالكاميرا أو اكتب المرجع (ماسحات الباركود تكتب المرجع تلقائياً).</p>' +
    '<form class="scan-box" id="scanForm"><input type="text" id="ref" placeholder="مثال: TRQ-ABC123" autocomplete="off" autofocus aria-label="مرجع الحجز">' +
    '<button type="submit" class="btn">تحقق</button><button type="button" class="btn btn-outline" id="camBtn">مسح بالكاميرا</button></form>' +
    '<div class="cam-box" id="camBox"></div><div id="result"></div>';

  const result = document.getElementById('result');

  function show(ref) {
    const b = Store.find(Store.parseRef(ref));
    const v = Store.check(b);
    let html = '<div class="verdict verdict--' + v.level + '" role="status">' + (v.ok ? '✓ ' : '✗ ') + UI.esc(v.message) + '</div>';
    if (b) {
      const t = b.trip, paid = b.paymentStatus === 'paid';
      html += '<div class="card"><div class="detail-list">' +
        '<div class="detail-row"><span class="muted">المرجع</span><strong dir="ltr">' + UI.esc(b.ref) + '</strong></div>' +
        '<div class="detail-row"><span class="muted">الرحلة</span><strong>' + UI.esc(Store.cityName(t.from)) + ' ← ' + UI.esc(Store.cityName(t.to)) + ' · ' + Store.hhmm(t.depart) + '</strong></div>' +
        '<div class="detail-row"><span class="muted">الوكالة</span><strong>' + UI.esc(t.operator) + '</strong></div>' +
        '<div class="detail-row"><span class="muted">الدفع</span><strong>' + (METHODS[b.payment] || METHODS.cash) + ' · ' + (paid ? '<span class="badge badge-green">مدفوع</span>' : '<span class="badge badge-red">لم يُدفع</span>') + '</strong></div>' +
        '</div><h3 style="margin:16px 0 6px">الركاب</h3><ul class="manifest">' + (b.passengers || []).map(p => '<li><span>' + UI.esc(p.name) + '</span><span>مقعد ' + UI.esc(p.seat) + '</span></li>').join('') + '</ul>';
      if (v.ok) {
        html += '<div class="actions-row">' +
          (!paid ? '<button type="button" class="btn" id="payBtn">استلام المبلغ ' + UI.money(b.total) + '</button>' : '') +
          '<button type="button" class="btn" id="boardBtn"' + (paid ? '' : ' disabled') + '>تأكيد الصعود</button></div>' +
          (!paid ? '<p class="muted" style="margin-top:8px">استلم المبلغ أولاً ثم أكّد الصعود.</p>' : '');
      }
      html += '</div>';
    }
    result.innerHTML = html;
    const pay = document.getElementById('payBtn'), board = document.getElementById('boardBtn');
    if (pay) pay.addEventListener('click', async () => { try { await Store.update(b.ref, { paymentStatus: 'paid', paidAt: new Date().toISOString(), paidAtStation: me.name }); UI.toast('تم تسجيل استلام المبلغ.'); show(b.ref); } catch(e) { UI.toast(e.message); } });
    if (board) board.addEventListener('click', async () => { try { await Store.update(b.ref, { boardedAt: new Date().toISOString(), boardedBy: me.name }); UI.toast('تم تأكيد الصعود.'); show(b.ref); } catch(e) { UI.toast(e.message); } });
  }

  document.getElementById('scanForm').addEventListener('submit', e => { e.preventDefault(); const r = document.getElementById('ref').value; if (r.trim()) show(r); });

  /* مسح QR بالكاميرا (إن دعمه المتصفح: BarcodeDetector) */
  document.getElementById('camBtn').addEventListener('click', async () => {
    const box = document.getElementById('camBox');
    if (!('BarcodeDetector' in window) || !navigator.mediaDevices) { UI.toast('متصفحك لا يدعم مسح QR. اكتب المرجع يدوياً.', 'warn'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      box.innerHTML = '<video autoplay playsinline muted></video>';
      const video = box.querySelector('video'); video.srcObject = stream;
      const det = new BarcodeDetector({ formats: ['qr_code'] });
      const timer = setInterval(async () => {
        try {
          const codes = await det.detect(video);
          if (codes.length) { clearInterval(timer); stream.getTracks().forEach(t => t.stop()); box.innerHTML = ''; document.getElementById('ref').value = Store.parseRef(codes[0].rawValue); show(codes[0].rawValue); }
        } catch (e) {}
      }, 400);
    } catch (e) { UI.toast('تعذّر تشغيل الكاميرا. اكتب المرجع يدوياً.', 'warn'); }
  });
})();
