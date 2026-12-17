// The secondary pages have their own global scope. Keep the current analysis mounted.
function mountReader() {
  const dialog = document.querySelector('#reader');
  const frame = dialog.querySelector('iframe');
  const allowed = ['collections.html', 'huajian.html'];
  function openPage(name) {
    if (!allowed.includes(name)) return;
    pages.time.pause();
    pages.lineage.stop();
    if (!dialog.open) dialog.showModal();
    if (globalThis.offlinePages) frame.srcdoc = offlinePages[name];
    else frame.src = name;
  }
  document.querySelectorAll('a[href$=".html"]').forEach(
    (a) =>
      (a.onclick = (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        openPage(a.getAttribute('href'));
      }),
  );
  window.addEventListener('message', (event) => {
    if (event.source !== frame.contentWindow || !dialog.open) return;
    const name = event.data?.poetryView;
    if (name === 'index.html') dialog.close();
    else openPage(name);
  });
  dialog.onclose = () => {
    frame.removeAttribute('srcdoc');
    frame.removeAttribute('src');
  };
}
mountReader();
