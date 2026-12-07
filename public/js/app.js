// Frontend logic: all API calls use fetch(); no page reloads.
const $ = (id) => document.getElementById(id);
let lastQuery = null;

function show(el, text, cls) {
  el.textContent = text; el.hidden = !text;
  if (cls) el.className = 'msg ' + cls;
}

async function api(url, options) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({ success: false, error: 'Unexpected server response' }));
  if (!res.ok || !data.success) throw new Error(data.error || 'Request failed');
  return data;
}

async function loadPlaces() {
  try {
    const { places } = await api('/api/places');
    for (const id of ['from', 'to']) {
      $(id).innerHTML = '<option value="">Choose a place</option>' +
        places.map((p) => `<option value="${p.id}">${p.name} (${p.neighbourhood})</option>`).join('');
    }
  } catch (e) { show($('estimate-error'), 'Could not load places: ' + e.message, 'error'); }
}

function render(r) {
  $('r-route').textContent = `${r.origin} → ${r.destination} · ${r.rideType === 'place' ? 'Shared seat' : 'Private taxi'} · ${r.period}`;
  $('r-price').textContent = r.recommendedPrice.toLocaleString('en-US');
  $('r-range').textContent = r.source === 'community'
    ? `Reported range: ${r.minPrice} – ${r.maxPrice} FCFA`
    : `Estimated range (±10%, not real reports): ${r.minPrice} – ${r.maxPrice} FCFA`;
  const badge = $('r-badge');
  badge.className = 'badge ' + r.source;
  badge.textContent = r.source === 'community' ? 'COMMUNITY DATA (median of reports)' : r.notice;
  $('r-distance').textContent = r.distance + ' km';
  $('r-count').textContent = r.reportCount;
  $('result').hidden = false;
  $('report').hidden = false;
}

async function getEstimate() {
  const q = new URLSearchParams({
    from: $('from').value, to: $('to').value,
    type: document.querySelector('[name=type]:checked').value,
    period: document.querySelector('[name=period]:checked').value });
  if (!q.get('from') || !q.get('to')) return show($('estimate-error'), 'Please choose an origin and a destination.', 'error');
  if (q.get('from') === q.get('to')) return show($('estimate-error'), 'Origin and destination must be different.', 'error');
  show($('estimate-error'), '');
  $('estimate-btn').disabled = true; $('loading').hidden = false;
  try {
    render(await api('/api/estimate?' + q));
    lastQuery = q;
  } catch (e) { $('result').hidden = true; show($('estimate-error'), e.message, 'error'); }
  finally { $('estimate-btn').disabled = false; $('loading').hidden = true; }
}

$('estimate-form').addEventListener('submit', (e) => { e.preventDefault(); getEstimate(); });

$('report-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!lastQuery) return;
  const price = Number($('paid').value);
  if (!price) return show($('report-msg'), 'Enter the price you paid.', 'error');
  $('report-btn').disabled = true; show($('report-msg'), 'Sending…', '');
  try {
    await api('/api/reports', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ origin: Number(lastQuery.get('from')), destination: Number(lastQuery.get('to')),
        price, rideType: lastQuery.get('type'), period: lastQuery.get('period') }) });
    show($('report-msg'), 'Thank you! Your report was saved.', 'ok');
    $('paid').value = '';
    await getEstimate(); // refresh recommendation automatically
  } catch (err) { show($('report-msg'), err.message, 'error'); }
  finally { $('report-btn').disabled = false; }
});

loadPlaces();
