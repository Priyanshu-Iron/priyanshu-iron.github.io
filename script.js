const calm = matchMedia('(prefers-reduced-motion: reduce)');
const menu = document.querySelector('.menu');
const nav = document.querySelector('#sections');
menu.hidden = false;
const setOpen = (open) => menu.setAttribute('aria-expanded', String(open));
menu.addEventListener('click', () => setOpen(menu.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', () => setOpen(false));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setOpen(false);
    menu.focus();
  }
});

// Print the same profile fields that search engines read from the page.
const person = JSON.parse(document.getElementById('person').textContent).mainEntity;
const shown = ['name', 'jobTitle', 'address', 'worksFor', 'knowsAbout', 'sameAs'];
const data = document.getElementById('as-data');
const profile = JSON.stringify(person, shown.concat('addressLocality', 'addressCountry'), 2);
profile.split(/("[a-zA-Z]+"(?=:))/g).forEach((part, index) => {
  if (index % 2) {
    const key = document.createElement('span');
    key.textContent = part;
    data.append(key);
  } else {
    data.append(part);
  }
});

const visual = document.querySelector('.visual');
const canvas = visual.querySelector('canvas');
const buttons = visual.querySelectorAll('.switch button');
visual.hidden = false;
for (const button of buttons) {
  button.addEventListener('click', () => {
    const showData = button.dataset.show === 'as-data';
    data.hidden = !showData;
    canvas.hidden = showData;
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
  });
}

// Sample a tube around a trefoil. Each ring lies perpendicular to the curve.
function drawKnot() {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { cos, sin, PI, hypot } = Math;
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const points = [];
  const background = getComputedStyle(document.body).backgroundColor;
  const angle = .42;
  for (let i = 0; i < 360; i++) {
    const t = i * 2 * PI / 360;
    const x = sin(t) + 2 * sin(2*t);
    const y = cos(t) - 2 * cos(2*t);
    const z = -sin(3*t);
    const dx = cos(t) + 4 * cos(2*t);
    const dy = -sin(t) + 4 * sin(2*t);
    const dz = -3 * cos(3*t);
    const length = hypot(dx, dy);
    const tilt = Math.atan2(dz, length);
    for (let j = 0; j < 52; j++) {
      const u = j * 2 * PI / 52;
      const a = (dy*cos(u) + dx*sin(tilt)*sin(u)) / length;
      const b = (-dx*cos(u) + dy*sin(tilt)*sin(u)) / length;
      const c = -cos(tilt)*sin(u);
      const px = x + .85*a;
      const py = y + .85*b;
      const pz = z + .85*c;
      const X = 595 + 123*(px*cos(angle) - py*sin(angle));
      const Y = 461 + 113*(px*sin(angle) + py*cos(angle));
      points.push({x:X, y:Y, z:pz, light:(c-a*.4-b*.4)});
    }
  }
  points.sort((a,b) => a.z-b.z);
  for (const p of points) {
    const depth = (p.z+2)/4;
    const tone = (dark ? 57 : 38) + 14*depth + 11*p.light;
    // Mask points on the back of the surface to make each crossing readable.
    ctx.fillStyle = background;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6, 0, 2*PI);
    ctx.fill();
    ctx.fillStyle = 'hsl(228 95% ' + Math.round(tone) + '%)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.9 + depth*1.9, 0, 2*PI);
    ctx.fill();
  }
}
drawKnot();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', drawKnot);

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
