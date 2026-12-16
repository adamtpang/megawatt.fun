/* The parts checker on /supplychain. The file is read in this browser and never uploaded.
   It opens on the example list with its answer showing, then takes the reader's own list. */
(function () {
  'use strict';
  const B = window.BomCheck;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MAX_BYTES = 5e6; // the same limit as every other file box (yourdata.js)
  let last = null;
  let demo = true;

  function setDemo(on, name) {
    demo = on;
    $('bom-badge').textContent = on ? 'Example data' : 'Your list';
    $('bom-badge').className = 'badge ' + (on ? 'badge-yellow' : 'badge-solid');
    $('bom-source').textContent = on ? B.DEMO_NOTE : (name ? name + '. ' : '') + 'Read in this browser, not uploaded.';
    $('bom-reset').hidden = on;
  }

  function render(res) {
    last = res;
    const bad = res.errors.length > 0;
    $('bom-table').hidden = bad;
    $('bom-more').hidden = bad;
    $('bom-warn').innerHTML = !bad && res.warnings.length
      ? '<ul>' + res.warnings.slice(0, 12).map((w) => '<li>' + esc(w) + '</li>').join('') + (res.warnings.length > 12 ? '<li>And ' + (res.warnings.length - 12) + ' more notes like these.</li>' : '') + '</ul>'
      : '';
    if (bad) {
      $('bom-answer').innerHTML = '<h2>That file could not be checked</h2><ul class="sp-bom-errors">' + res.errors.slice(0, 12).map((e) => '<li>' + esc(e) + '</li>').join('') +
        (res.errors.length > 12 ? '<li>And ' + (res.errors.length - 12) + ' more.</li>' : '') + '</ul><p>Fix it and upload it again, or start from the example file.</p>';
      $('bom-table').innerHTML = '';
      return;
    }
    const a = B.answer(res);
    $('bom-answer').innerHTML = '<h2>' + esc(a.head) + '</h2>' + (a.why ? '<p>' + esc(a.why) + '</p>' : '') + (a.rest ? '<p class="sp-small">' + esc(a.rest) + '</p>' : '');
    const second = { single: 'None', alt_unqualified: 'Listed, not qualified', qualified: 'Qualified' };
    const rows = res.ranked.map((r) => '<tr' + (r.rank === 1 ? ' class="is-short"' : '') + '>' +
      '<td data-label="Part"><strong>' + esc(r.description) + '</strong><br><span class="sp-small">' + esc(r.part_number) + '</span></td>' +
      '<td data-label="Days short" class="num"><strong>' + (r.gap_days == null ? 'Unknown' : (r.gap_days > 0 ? esc(B.daysText(r.gap_days)) : 'Covered')) + '</strong></td>' +
      '<td data-label="Lead time" class="num">' + (r.lead_time_days == null ? 'Not given' : esc(B.daysText(r.lead_time_days))) + '</td>' +
      '<td data-label="In stock" class="num">' + (r.on_hand_days == null ? 'Not given' : esc(B.daysText(r.on_hand_days))) + '</td>' +
      '<td data-label="Supplier">' + esc(r.supplier) + '</td>' +
      '<td data-label="Second supplier">' + second[r.sourcing] + (r.alt_suppliers ? '<br><span class="sp-small">' + esc(r.alt_suppliers) + '</span>' : '') + '</td></tr>').join('');
    $('bom-table').innerHTML = '<table class="ds-table sp-yd-table"><thead><tr><th>Part</th><th class="num">Days short</th><th class="num">Lead time</th><th class="num">In stock</th><th>Supplier</th><th>Second supplier</th></tr></thead><tbody>' + rows + '</tbody></table>';
    const flagged = res.ranked.filter((r) => r.single_source === 1).length;
    $('bom-flagged').textContent = flagged + ' of ' + res.rows.length + ' part' + (res.rows.length === 1 ? '' : 's') + (flagged === 1 ? ' has' : ' have') + ' no qualified second source.';
    $('bom-download').hidden = flagged === 0;
  }

  function run(text, isDemo, name) {
    setDemo(isDemo, name);
    render(B.check(text));
  }

  function refuse(message, name) {
    setDemo(false, name);
    render({ errors: [message], warnings: [], rows: [], ranked: [] });
  }

  function save(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = name;
    document.body.append(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  }

  function init() {
    if (!B || !$('bom-check')) return;
    $('bom-formula').textContent = B.FORMULA_NOTE;
    $('bom-file').addEventListener('change', () => {
      const file = $('bom-file').files && $('bom-file').files[0];
      if (!file) return;
      const name = file.name;
      if (file.size > MAX_BYTES) { $('bom-file').value = ''; refuse(name + ' is larger than 5 MB.', name); return; }
      const reader = new FileReader();
      // Bytes, not text: a cp1252 or UTF-16 file, or a spreadsheet renamed .csv, gets its own message.
      reader.onload = () => {
        $('bom-file').value = ''; // so the same file can be fixed and picked again
        const d = window.YourData.decodeBytes(new Uint8Array(reader.result));
        if (d.error) { refuse(d.error, name); return; }
        run(d.text, d.text.trim() === B.DEMO_CSV.trim(), name);
      };
      reader.onerror = () => { $('bom-file').value = ''; refuse('Could not read that file in the browser.', name); };
      reader.readAsArrayBuffer(file);
    });
    $('bom-example').addEventListener('click', () => save('example-parts-list.csv', B.DEMO_CSV));
    $('bom-reset').addEventListener('click', () => { run(B.DEMO_CSV, true); document.querySelector('.sp-bom-upload').scrollIntoView({ block: 'center' }); });
    $('bom-download').addEventListener('click', () => { if (last && !last.errors.length) save(demo ? 'example-no-second-source.csv' : 'no-second-source.csv', last.flagged_csv); });
    run(B.DEMO_CSV, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
