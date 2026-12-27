// Countdown to Formal 2027 (June 3, 2027)
(function () {
  var el = document.getElementById('countdown');
  if (!el) return;
  var target = new Date('2027-06-03T00:00:00');
  function tick() {
    var diff = target - new Date();
    if (diff <= 0) { el.textContent = 'The formal is here. Sioux Yeah Yeah!'; return; }
    var days = Math.floor(diff / 86400000);
    var hours = Math.floor(diff % 86400000 / 3600000);
    var mins = Math.floor(diff % 3600000 / 60000);
    var secs = Math.floor(diff % 60000 / 1000);
    el.textContent = days + ' days · ' + hours + ' hrs · ' + mins + ' min · ' + secs + ' sec';
  }
  tick();
  setInterval(tick, 1000);
})();

// Lightbox for Past Formals photos
(function () {
  var box = document.getElementById('lightbox');
  var img = document.getElementById('lightbox-img');
  var cap = document.getElementById('lightbox-caption');
  if (!box) return;
  document.querySelectorAll('.gallery figure').forEach(function (fig) {
    fig.addEventListener('click', function () {
      var i = fig.querySelector('img');
      var c = fig.querySelector('figcaption');
      img.src = i.src; img.alt = i.alt;
      cap.textContent = c ? c.textContent : '';
      box.hidden = false;
    });
  });
  function close() { box.hidden = true; img.src = ''; }
  document.getElementById('lightbox-close').addEventListener('click', close);
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
})();

// Add Yours form -> /api/add-yours, mailto fallback
(function () {
  var form = document.getElementById('add-form');
  var status = document.getElementById('form-status');
  if (!form) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = Object.fromEntries(new FormData(form).entries());
    if (!data.name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email || '') || !data.message) {
      status.textContent = 'Please add your name, a valid email, and a message.';
      return;
    }
    status.textContent = 'Sending…';
    fetch('/api/add-yours', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (r) {
      if (!r.ok) throw new Error('backend');
      return r.json();
    }).then(function () {
      status.textContent = 'Sent — thanks! The organizer will take it from here.';
      form.reset();
    }).catch(function () {
      var subject = encodeURIComponent('Cambridge Formal — ' + data.type + ' from ' + data.name);
      var body = encodeURIComponent(
        'Name: ' + data.name + '\nEmail: ' + data.email + '\nType: ' + data.type +
        (data.photoLink ? '\nPhoto link: ' + data.photoLink : '') + '\n\n' + data.message);
      status.innerHTML = 'Opening your email app instead — <a href="mailto:LundbladProperties@gmail.com?subject=' +
        subject + '&body=' + body + '">tap here if it does not open</a>.';
      window.location.href = 'mailto:LundbladProperties@gmail.com?subject=' + subject + '&body=' + body;
    });
  });
})();

// Years of formal — started 2011, computed so it rolls forward each year
(function () {
  var years = new Date().getFullYear() - 2011;
  document.querySelectorAll('[data-years-count]').forEach(function (el) {
    el.textContent = years;
  });
})();
