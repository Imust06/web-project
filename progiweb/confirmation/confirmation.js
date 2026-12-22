// ===== سكربت صفحة تأكيد الحجز =====

document.addEventListener('DOMContentLoaded', async function () {
  await App.ready;
  if (!App.requireAuth()) return;

  App.renderStepper(document.getElementById('stepper'), 4);
  const ref = App.params().get('ref');
  const booking = ref ? App.getBooking(ref) : null;
  const content = document.getElementById('confirmContent');

  if (!booking) {
    content.innerHTML = '<div class="card empty-state">' +
      '<span class="empty-state__icon">' + App.icon('info', 30) + '</span>' +
      '<h2>لم نعثر على هذا الحجز</h2>' +
      '<p>يمكنك مراجعة كل حجوزاتك من صفحة «حجوزاتي».</p>' +
      '<a class="btn btn--primary" href="' + App.url('bookings/bookings.html') + '">حجوزاتي</a></div>';
    return;
  }

  content.innerHTML =
    '<div class="success-head">' +
      '<span class="success-head__icon">' + App.icon('check', 34) + '</span>' +
      '<h1>تم تأكيد حجزك</h1>' +
      '<p>رقم الحجز <strong dir="ltr">' + App.esc(booking.ref) + '</strong>. احتفظ بالتذكرة وأبرزها عند الصعود.</p>' +
    '</div>' +
    App.ticketHtml(booking) +
    '<div class="notice" style="margin-top:18px">' + App.icon('info', 18) +
      '<span>' + (booking.payment === 'cash' ? 'الدفع عند الصعود: جهّز مبلغ ' + App.price(booking.total) + ' نقداً. ' : '') +
      'هذه نسخة تجريبية ولا يُنشأ حجز فعلي لدى أي ناقل.</span></div>' +
    '<div class="actions-row">' +
      '<button type="button" class="btn btn--outline" id="printBtn">' + App.icon('print', 18) + ' طباعة التذكرة</button>' +
      '<a class="btn btn--primary" href="' + App.url('bookings/bookings.html') + '">' + App.icon('ticket', 18) + ' عرض حجوزاتي</a>' +
      '<a class="btn btn--outline" href="' + App.url('home/home.html') + '">حجز رحلة أخرى</a>' +
    '</div>';

  document.getElementById('printBtn').addEventListener('click', function () { window.print(); });
});
