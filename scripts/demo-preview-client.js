// Client script for preview/pahiran-demo.html (built by build-demo-preview.tsx).
// Plain browser JS: hash routing, size/colour picker, bag and a pretend checkout.
{
  const D = JSON.parse(document.getElementById('demo-data').textContent);
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const rs = (paisa) => 'Rs ' + Math.round(paisa / 100).toLocaleString('en-IN');
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // Photos are embedded once and shared by every <img data-ph>.
  for (const img of $$('img[data-ph]')) img.src = D.photos[img.dataset.ph];

  // ─── Toast ────────────────────────────────────────────────────────────────
  const toast = $('#toast');
  let toastTimer;
  function say(text) {
    toast.textContent = text;
    toast.classList.remove('opacity-0');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add('opacity-0'), 3200);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-chat]');
    if (!b) return;
    const what = b.dataset.chat;
    say(
      what === 'Phone'
        ? 'Preview: in the real shop this calls the owner.'
        : `Preview: in the real shop this opens ${what} with the product, size and colour already typed.`
    );
  });

  // ─── Bag (kept in this browser only) ──────────────────────────────────────
  const KEY = 'ph_demo_bag';
  let bag = [];
  try { bag = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { bag = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch { /* private mode */ } };

  function stockFor(slug, size, color) {
    const v = D.products[slug].variants.find((x) => x[0] === size && x[1] === color);
    return v ? v[2] : 0;
  }

  function renderBag() {
    const n = bag.reduce((s, i) => s + i.qty, 0);
    const badge = $('#bag-count');
    badge.hidden = n === 0;
    badge.textContent = n;
    $('#bag-empty').hidden = n > 0;
    $('#bag-full').hidden = n === 0;
    const sub = bag.reduce((s, i) => s + i.qty * D.products[i.slug].price, 0);
    $('#bag-subtotal').textContent = rs(sub);
    $('#bag-total').textContent = rs(sub);
    $('#bag-list').innerHTML = bag
      .map((i, k) => {
        const p = D.products[i.slug];
        const label = [i.size, i.color].filter(Boolean).join(' / ');
        return `<li class="flex gap-3 py-4">
          <a href="#p-${esc(i.slug)}" class="aspect-[3/4] w-20 shrink-0 overflow-hidden bg-secondary"><img src="${D.photos[p.photo]}" alt="" class="h-full w-full object-cover"></a>
          <div class="flex-1">
            <p class="text-sm">${esc(p.name)}</p>
            <p class="text-xs text-muted-foreground">${esc(label)}</p>
            <p class="mt-1 text-sm font-medium">${rs(p.price)}</p>
            <div class="mt-2 flex items-center gap-3 text-sm">
              <button type="button" data-qty="${k}" data-d="-1" class="grid h-11 w-11 place-items-center border bg-card" aria-label="One less">−</button>
              <span>${i.qty}</span>
              <button type="button" data-qty="${k}" data-d="1" class="grid h-11 w-11 place-items-center border bg-card" aria-label="One more">+</button>
              <button type="button" data-rm="${k}" class="ml-auto text-xs text-muted-foreground underline underline-offset-4">Remove</button>
            </div>
          </div>
        </li>`;
      })
      .join('');
  }

  $('#bag-list').addEventListener('click', (e) => {
    const q = e.target.closest('[data-qty]');
    const r = e.target.closest('[data-rm]');
    if (q) {
      const item = bag[+q.dataset.qty];
      const max = stockFor(item.slug, item.size, item.color);
      const next = item.qty + +q.dataset.d;
      if (next > max) { say(`Only ${max} in stock`); return; }
      if (next <= 0) bag.splice(+q.dataset.qty, 1);
      else item.qty = next;
    } else if (r) {
      bag.splice(+r.dataset.rm, 1);
    } else return;
    save();
    renderBag();
  });

  $('#checkout').addEventListener('submit', (e) => {
    e.preventDefault();
    const err = $('#co-error');
    const phone = $('#co-phone').value.replace(/\D/g, '').replace(/^977/, '');
    if (!$('#co-name').value.trim()) return void (err.textContent = 'Please enter your name.');
    if (!/^9[678]\d{8}$/.test(phone)) return void (err.textContent = 'Please enter a 10-digit mobile number (98XXXXXXXX).');
    if (!$('#co-address').value.trim()) return void (err.textContent = 'Please enter your address or a landmark.');
    err.textContent = '';
    e.target.reset();
    $('#co-done').hidden = false;
    $('#co-done').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // ─── Buy box: colour, size, add to bag ────────────────────────────────────
  const boxes = {};
  for (const box of $$('[data-buy]')) {
    const slug = box.dataset.buy;
    const p = D.products[slug];
    if (!$('[data-add]', box)) continue; // sold out
    const colors = [...new Set(p.variants.map((v) => v[1]).filter(Boolean))];
    const sizes = [...new Set(p.variants.map((v) => v[0]).filter(Boolean))];
    const st = {
      color: colors.find((c) => p.variants.some((v) => v[1] === c && v[2] > 0)) || colors[0] || '',
      size: sizes.length === 1 ? sizes[0] : '',
      added: false,
    };

    const render = (error) => {
      for (const b of $$('[data-color]', box)) b.setAttribute('aria-pressed', b.dataset.color === st.color);
      for (const b of $$('[data-size]', box)) {
        b.disabled = stockFor(slug, b.dataset.size, st.color) <= 0;
        b.setAttribute('aria-pressed', b.dataset.size === st.size);
      }
      const cl = $('[data-color-label]', box);
      if (cl) cl.textContent = st.color;
      const sl = $('[data-size-label]', box);
      if (sl) sl.textContent = st.size ? ': ' + st.size : '';
      const stock = sizes.length && !st.size ? null : stockFor(slug, st.size, st.color);
      const msg = $('[data-msg]', box);
      msg.className = 'min-h-5 text-sm';
      if (error) {
        msg.textContent = error;
        msg.classList.add('text-destructive');
      } else if (stock > 0 && stock <= 3) {
        msg.textContent = `Only ${stock} left · केवल ${stock} बाँकी`;
        msg.classList.add('text-accent');
      } else if (stock > 0) {
        msg.textContent = '✓ In stock · ready for same-day delivery';
        msg.classList.add('text-success');
      } else msg.textContent = '';
      $('[data-add]', box).hidden = st.added;
      $('[data-added]', box).hidden = !st.added;
    };

    box.addEventListener('click', (e) => {
      const c = e.target.closest('[data-color]');
      const s = e.target.closest('[data-size]');
      if (c) {
        st.color = c.dataset.color;
        if (st.size && stockFor(slug, st.size, st.color) <= 0) st.size = '';
        st.added = false;
        render();
      } else if (s && !s.disabled) {
        st.size = s.dataset.size;
        st.added = false;
        render();
      } else if (e.target.closest('[data-chart]')) {
        const d = document.getElementById('chart-' + slug);
        d.open = true;
        d.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (e.target.closest('[data-add]')) add();
    });

    function add() {
      if (sizes.length && !st.size) {
        render('Please select a size');
        $('[data-size]', box).scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const max = stockFor(slug, st.size, st.color);
      const line = bag.find((i) => i.slug === slug && i.size === st.size && i.color === st.color);
      if (max <= 0 || (line && line.qty >= max)) return render(max <= 0 ? 'This option is sold out' : `Only ${max} in stock`);
      if (line) line.qty++;
      else bag.push({ slug, size: st.size, color: st.color, qty: 1 });
      save();
      renderBag();
      st.added = true;
      render();
      stickyLabel();
    }

    boxes[slug] = { add, st, cta: $('[data-cta]', box) };
    render();
  }

  // ─── Sticky bar on phones, once the main buttons scroll away ──────────────
  const bar = $('#sticky-bar');
  const stickyAdd = $('#sticky-add');
  let current = null;
  const showBar = (on) => bar.classList.toggle('translate-y-full', !on);
  function stickyLabel() {
    if (!current) return;
    stickyAdd.textContent = current.st.added ? 'View bag' : 'Add to bag · ' + rs(D.products[current.slug].price);
  }
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver(([e]) => showBar(!!current && !e.isIntersecting && e.boundingClientRect.top < 0))
    : null;
  stickyAdd.addEventListener('click', () => {
    if (!current) return;
    if (current.st.added) location.hash = 'bag';
    else current.add();
  });

  // ─── Routing on #hash ─────────────────────────────────────────────────────
  const views = $$('[data-view]');
  const cats = $$('[data-chip]');
  function route() {
    const h = location.hash.slice(1) || 'home';
    let name = h.startsWith('shop') ? 'shop' : h;
    if (!views.some((v) => v.dataset.view === name)) name = 'home';
    for (const v of views) v.hidden = v.dataset.view !== name;

    if (name === 'shop') {
      const cat = h.startsWith('shop-') ? h.slice(5) : '';
      const chip = cats.find((c) => c.dataset.chip === cat) || cats[0];
      for (const c of cats) {
        const on = c === chip;
        c.classList.toggle('bg-foreground', on);
        c.classList.toggle('text-background', on);
        c.classList.toggle('border-foreground', on);
        c.classList.toggle('bg-card', !on);
      }
      let n = 0;
      for (const card of $$('#shop-grid [data-cat]')) {
        const show = !chip.dataset.chip || card.dataset.cat === chip.dataset.chip;
        card.hidden = !show;
        n += show;
      }
      $('#shop-title').textContent = chip.dataset.name || 'All clothing';
      $('#shop-title-ne').textContent = chip.dataset.ne || '';
      $('#shop-count').textContent = `${n} ${n === 1 ? 'piece' : 'pieces'}`;
    }

    if (name === 'bag') $('#co-done').hidden = true;

    io?.disconnect();
    current = null;
    showBar(false);
    if (name.startsWith('p-') && boxes[name.slice(2)]) {
      current = { slug: name.slice(2), ...boxes[name.slice(2)] };
      stickyLabel();
      io?.observe(current.cta);
    }
    window.scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  renderBag();
  route();
}
