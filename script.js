// The "Data" view prints the same JSON-LD that search engines read from this page.
const person = JSON.parse(document.getElementById('person').textContent).mainEntity;
const shown = ['name', 'jobTitle', 'address', 'worksFor', 'knowsAbout', 'sameAs'];
const text = document.getElementById('as-text');
const data = document.getElementById('as-data');
data.textContent = JSON.stringify(person, shown.concat('addressLocality', 'addressCountry'), 2);

const group = document.querySelector('.switch');
group.hidden = false;
group.addEventListener('click', ({ target }) => {
  const view = target.dataset.show;
  if (!view) return;
  data.hidden = view !== 'as-data';
  text.classList.toggle('away', view === 'as-data');
  for (const b of group.querySelectorAll('button')) b.setAttribute('aria-pressed', b === target);
});
