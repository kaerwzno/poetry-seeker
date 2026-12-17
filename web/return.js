// Under file:// the reader and its frame can have different opaque origins.
// Only send a static page name, and retain ordinary links when opened directly.
if (window.parent !== window) {
  document.querySelectorAll('a[href$=".html"]').forEach(
    (a) =>
      (a.onclick = (event) => {
        event.preventDefault();
        window.parent.postMessage({ poetryView: a.getAttribute('href') }, '*');
      }),
  );
}
