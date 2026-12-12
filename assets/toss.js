'use strict';
const throws = [];
const positions = ['初爻','二爻','三爻','四爻','五爻','上爻'];
const kinds = ['老阴','少阳','少阴','老阳'];
const byBits = new Map(hexagrams.map(hex => [hex.bits, hex]));
const el = id => document.getElementById(id);

function line(bit) {
  return '<span class="figure" aria-hidden="true"><i class="' + (bit ? 'yang' : 'yin') + '"></i></span>';
}
function storyLink(hex) {
  return '<a href="stories/' + hex.slug + '.html">' + hex.name + '卦 · 读故事 ↗</a>';
}
function showResult() {
  const original = byBits.get(throws.map(value => value % 2).join(''));
  const moving = throws.map(value => value === 6 || value === 9);
  const changed = byBits.get(throws.map((value,i) => (value % 2) ^ Number(moving[i])).join(''));
  let html = '<h3>本卦　' + storyLink(original) + '</h3>';
  if (!moving.includes(true)) return html + '<p>六爻皆静。</p>';
  html += '<h3>动爻</h3>';
  moving.forEach((moves,i) => {
    if (moves) html += '<p>' + original.texts[i+1] + '</p>';
  });
  if (moving.every(Boolean) && original.texts[7]) html += '<p>' + original.texts[7] + '</p>';
  return html + '<h3>之卦　' + storyLink(changed) + '</h3>';
}
function render() {
  const complete = throws.length === 6;
  el('inputs').hidden = complete;
  el('progress').textContent = complete ? '六投已成卦' : '第 ' + (throws.length+1) + ' 投 · ' + positions[throws.length];
  el('undo').disabled = !throws.length;
  el('reset').hidden = !complete;
  el('throws').innerHTML = positions.map((pos,i) => {
    const value = throws[i];
    if (value === undefined) return '<li>' + pos + '　 ···　待投</li>';
    const mark = value === 6 ? ' × 动爻' : value === 9 ? ' ○ 动爻' : '';
    return '<li>' + pos + line(value%2) + value + ' · ' + kinds[value-6] + mark + '</li>';
  }).join('');
  el('result').innerHTML = complete ? showResult() : '';
}
document.querySelectorAll('[data-count]').forEach(button => {
  button.addEventListener('click', () => {
    if (throws.length >= 6) return;
    throws.push(6 + Number(button.dataset.count));
    render();
    if (throws.length === 6) el('result').querySelector('a').focus();
  });
});
el('undo').addEventListener('click', () => {
  throws.pop();
  render();
  document.querySelector('[data-count]').focus();
});
el('reset').addEventListener('click', () => {
  throws.length = 0;
  render();
  document.querySelector('[data-count]').focus();
});
el('record').hidden = false;
render();