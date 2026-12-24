/* Keyboard and screen reader care for the pop-up boxes. When one opens, focus moves into it and Tab stays inside;
   when it closes, focus goes back to the button that opened it. The turn and pick screens look after themselves. */
(function () {
  'use strict';
  var OWN = /^(turnBox|pickBox)$/, from = {}, last = null;
  function open() { return [].slice.call(document.querySelectorAll('.modal')).filter(function (m) { return !m.hidden && !OWN.test(m.id); }); }
  function stops(m) {
    return [].slice.call(m.querySelectorAll('a[href],button,input,select,summary,[tabindex="0"]')).filter(function (e) { return !e.disabled && e.offsetParent; });
  }
  // what was focused before a box opened, even if that box has already taken the focus
  document.addEventListener('focusin', function (e) { if (!e.target.closest('.modal')) last = e.target; });
  function watch(m) {
    if (OWN.test(m.id)) return;
    new MutationObserver(function () {
      if (!m.hidden) {
        if (from[m.id]) return;
        from[m.id] = last || document.body;
        var panel = m.querySelector('.panel');
        if (panel && !m.contains(document.activeElement)) { panel.tabIndex = -1; panel.focus({ preventScroll: true }); }
      } else if (from[m.id]) {
        var back = from[m.id]; delete from[m.id];
        var now = document.activeElement;
        if (!open().length && (!now || now === document.body || m.contains(now)) && back.isConnected && back.offsetParent) back.focus({ preventScroll: true });
      }
    }).observe(m, { attributes: true, attributeFilter: ['hidden'] });
  }
  [].forEach.call(document.querySelectorAll('.modal'), watch);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var m = open().pop(); if (!m) return;
    var s = stops(m); if (!s.length) return;
    var at = document.activeElement, inside = m.contains(at), first = s[0], end = s[s.length - 1];
    if (e.shiftKey ? at === first || !inside || at === m.querySelector('.panel') : at === end || !inside) { e.preventDefault(); (e.shiftKey ? end : first).focus(); }
  });
})();
