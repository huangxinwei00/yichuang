'use strict';
const entries = Array.from(document.querySelectorAll('.entry')).map(link => {
  const label = link.querySelector('small').textContent;
  return {
    link,
    name: label.split('·').pop().trim(),
    text: (label + link.querySelector('strong').textContent + link.dataset.scene).replace(/\s/g, '')
  };
});
const names = new Set(entries.map(entry => entry.name));
const search = document.getElementById('search');
document.getElementById('search-panel').hidden = false;
search.addEventListener('input', () => {
  const term = search.value.trim().replace(/卦$/, '').replace(/\s/g, '');
  let visible = 0;
  for (const entry of entries) {
    const matches = names.has(term) ? entry.name === term : entry.text.includes(term);
    entry.link.hidden = !matches;
    if (matches) visible++;
  }
  document.getElementById('count').textContent = visible ? visible + ' 篇故事' : '没有找到，试试卦名或更短的词。';
});