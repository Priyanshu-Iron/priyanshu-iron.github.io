// The "Data" view prints the same JSON-LD that search engines read from this page.
const person = JSON.parse(document.getElementById('person').textContent).mainEntity;
const shown = ['name', 'jobTitle', 'address', 'worksFor', 'knowsAbout', 'sameAs'];
const text = document.getElementById('as-text');
const data = document.getElementById('as-data');
data.textContent = JSON.stringify(person, shown.concat('addressLocality', 'addressCountry'), 2);

const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Pair each boxed field in the sentence with its value in the data
const values = {
  name: person.name,
  jobTitle: person.jobTitle,
  address: person.address.addressLocality,
  worksFor: person.worksFor.name,
  knowsAbout: person.knowsAbout[0],
};
const pairs = [...text.querySelectorAll('.field')].map((field) => {
  const value = document.createElement('span');
  value.className = 'value';
  for (const node of data.childNodes) {
    const quoted = JSON.stringify(values[field.dataset.field]);
    const at = node.nodeType === Node.TEXT_NODE ? node.data.indexOf(quoted) : -1;
    if (at < 0) continue;
    const range = document.createRange();
    range.setStart(node, at);
    range.setEnd(node, at + quoted.length);
    range.surroundContents(value);
    break;
  }
  return { field, value };
});
const nameParts = (side) => {
  for (const pair of pairs) {
    pair.field.style.viewTransitionName = '';
    pair.value.style.viewTransitionName = '';
    if (side) pair[side].style.viewTransitionName = `part-${pair.field.dataset.field}`;
  }
};

const group = document.querySelector('.switch');
const show = (view) => {
  data.hidden = view !== 'as-data';
  text.classList.toggle('away', view === 'as-data');
  for (const b of group.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.show === view);
};
let latest;
document.querySelector('.intro-actions').hidden = false;
group.addEventListener('click', ({ target }) => {
  const view = target.dataset.show;
  if (!view || target.getAttribute('aria-pressed') === 'true') return;
  if (!document.startViewTransition || calm.matches) return show(view);
  nameParts(data.hidden ? 'field' : 'value');
  const move = document.startViewTransition(() => {
    show(view);
    nameParts(view === 'as-data' ? 'value' : 'field');
  });
  latest = move;
  move.ready.catch(() => {}); // a second click can cut the first one short
  move.finished.finally(() => { if (latest === move) nameParts(); });
});

// A mailto link alone gives no feedback when there is no default mail app.
const emailOptions = document.getElementById('email-options');
if (typeof emailOptions.showModal === 'function') {
  const email = document.querySelector('.email');
  const contact = document.querySelector('.contact a[href^="mailto:"]');
  const address = emailOptions.querySelector('.address');
  const feedback = emailOptions.querySelector('[role="status"]');
  email.hidden = false;
  contact.setAttribute('aria-haspopup', 'dialog');
  for (const trigger of [email, contact]) {
    trigger.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      feedback.textContent = '';
      emailOptions.showModal();
    });
  }
  emailOptions.querySelector('.copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.textContent);
      feedback.textContent = 'Email address copied.';
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(address);
      feedback.textContent = 'Automatic copy is unavailable. Copy the selected address manually.';
    }
  });
}

// Watch each preview as a unit, independent of the image reveal animation.
// Keep it in color while it overlaps the middle third of the viewport.
if ('IntersectionObserver' in window) {
  const previews = document.querySelectorAll('.preview');
  let colorObserver;
  const watchPreviews = () => {
    colorObserver?.disconnect();
    const inset = Math.round(window.innerHeight / 3);
    colorObserver = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        target.classList.toggle('grayscale', !isIntersecting);
      }
    }, { rootMargin: `-${inset}px 0px` });
    for (const preview of previews) colorObserver.observe(preview);
  };
  watchPreviews();
  window.addEventListener('resize', watchPreviews);
}

// Reveal pictures once, as they scroll into view. Only those still below the
// screen are held back, so nothing already visible disappears.
if ('IntersectionObserver' in window && !calm.matches) {
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      seen.unobserve(target);
      const reveal = () => target.classList.replace('waiting', 'revealed');
      if (target.complete === false) {
        // Still downloading: reveal it when it arrives, or show its description if it fails
        target.addEventListener('load', reveal, { once: true });
        target.addEventListener('error', reveal, { once: true });
      } else reveal();
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  // Browsers skip lazy loading for a picture that is fully clipped, so ask for
  // each one a little before it is needed
  const near = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.loading = 'eager';
      near.unobserve(target);
    }
  }, { rootMargin: '800px 0px' });
  for (const picture of document.querySelectorAll('.project img, .chart svg')) {
    if (picture.getBoundingClientRect().top < innerHeight) continue;
    picture.classList.add('waiting');
    seen.observe(picture);
    if (picture.loading) near.observe(picture);
  }
}
