(() => {
  const storageKey = 'ebano-carrinho-v1';
  const { itens, idLoja, hostCheckout } = carrinhoConfig;
  const api = 'https://storefront-api.tiendanube.com/2026-11/stores/' + idLoja;
  const count = document.querySelector('[data-cart-count]');
  const list = document.querySelector('[data-cart-items]');
  const empty = document.querySelector('[data-cart-empty]');
  const subtotal = document.querySelector('[data-cart-subtotal]');
  const status = document.querySelector('[data-cart-status]');
  const checkout = document.querySelector('[data-checkout]');
  const feedback = document.querySelector('[data-checkout-feedback]');
  const checkoutLink = document.querySelector('[data-checkout-link]');
  const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  let cart = {};
  let submitting = false;

  function load() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey)) ?? {};
      cart = Object.fromEntries(Object.keys(itens)
        .filter(id => Number.isSafeInteger(stored[id]) && stored[id] > 0)
        .map(id => [id, stored[id]]));
    } catch {
      cart = {};
    }
  }

  function control(text, label, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button button-secondary';
    button.dataset.cartAction = action;
    button.textContent = text;
    button.setAttribute('aria-label', label);
    return button;
  }

  function render() {
    count.textContent = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
    if (!list) return;

    const entries = Object.entries(cart);
    let knownPrices = 0;
    let sum = 0;
    list.replaceChildren();
    for (const [id, quantity] of entries) {
      const { nome, precoCentavos } = itens[id];
      const priced = Number.isSafeInteger(precoCentavos) && precoCentavos >= 0;
      if (priced) {
        knownPrices++;
        sum += precoCentavos * quantity;
      }

      const row = document.createElement('li');
      row.dataset.cartItem = id;
      const details = document.createElement('div');
      const title = document.createElement('h2');
      title.textContent = nome;
      const price = document.createElement('p');
      price.textContent = priced ? currency.format(precoCentavos / 100) + ' por unidade' : 'Preço a confirmar';
      details.append(title, price);

      const controls = document.createElement('div');
      controls.className = 'cart-controls';
      const decrease = control('−', 'Diminuir quantidade de ' + nome, 'decrease');
      decrease.disabled = quantity === 1;
      const units = document.createElement('span');
      units.textContent = quantity;
      controls.append(decrease, units, control('+', 'Aumentar quantidade de ' + nome, 'increase'),
        control('Remover', 'Remover ' + nome, 'remove'));
      if (submitting) controls.querySelectorAll('button').forEach(button => { button.disabled = true; });
      row.append(details, controls);
      list.append(row);
    }
    empty.hidden = entries.length > 0;
    checkout.disabled = submitting || entries.length === 0;
    subtotal.hidden = knownPrices === 0;
    const label = knownPrices === entries.length ? 'Subtotal' : 'Subtotal dos itens com preço';
    subtotal.textContent = label + ': ' + currency.format(sum / 100);
  }

  async function post(path, body) {
    const options = { method: 'POST', signal: AbortSignal.timeout(15000) };
    if (body) {
      options.headers = { 'Content-Type': 'application/json' };
      options.body = JSON.stringify(body);
    }
    const response = await fetch(api + path, options);
    if (response.status === 422) {
      throw new Error('A Nuvemshop não aceitou um dos itens na quantidade solicitada. Confira a seleção e tente novamente.');
    }
    if (!response.ok) throw new Error('Não foi possível abrir o checkout. Tente novamente.');
    return response.json();
  }

  function clearCheckoutLink() {
    if (!checkoutLink || checkoutLink.hidden) return;
    checkoutLink.hidden = true;
    checkoutLink.removeAttribute('href');
    feedback.textContent = '';
  }

  checkout?.addEventListener('click', async () => {
    if (submitting || !Object.keys(cart).length) return;
    clearCheckoutLink();
    // Open during the click so popup blockers can recognize the user gesture.
    const checkoutTab = window.open('about:blank', '_blank');
    if (checkoutTab) {
      checkoutTab.opener = null;
      checkoutTab.document.title = 'Checkout · Ébano Essentials';
      checkoutTab.document.body.textContent = 'Preparando o checkout da Nuvemshop…';
    }
    const requested = Object.entries(cart).map(([id, quantity]) => ({
      product_id: itens[id].idProduto,
      variant_id: itens[id].idVariante,
      quantity,
    }));
    submitting = true;
    feedback.textContent = 'Conferindo os itens na Nuvemshop…';
    render();
    try {
      let remote = (await post('/carts')).cart;
      const path = '/carts/' + encodeURIComponent(remote.id);
      for (const item of requested) {
        remote = (await post(path + '/line-items', item)).cart;
      }
      const lines = remote.line_items.filter(line => !line.is_gift);
      const total = requested.reduce((sum, item) => sum + item.quantity, 0);
      const matches = lines.length === requested.length && remote.total_quantity === total &&
        requested.every(item => lines.some(line => line.product_id === item.product_id &&
          line.variant_id === item.variant_id && line.quantity === item.quantity));
      if (!matches) throw new Error('As quantidades na Nuvemshop diferem do seu carrinho. Confira os itens e tente novamente.');

      const result = await post(path + '/checkout');
      const url = new URL(result.checkout_url);
      if (url.origin !== 'https://' + hostCheckout || !url.pathname.startsWith('/checkout/')) {
        throw new Error('A Nuvemshop não retornou um endereço de checkout válido.');
      }
      if (checkoutTab && !checkoutTab.closed) {
        checkoutTab.location.replace(url.href);
        feedback.textContent = 'Checkout aberto em outra aba.';
      } else {
        checkoutLink.href = url.href;
        checkoutLink.hidden = false;
        feedback.textContent = 'Use o link abaixo para abrir o checkout em outra aba.';
      }
    } catch (error) {
      checkoutTab?.close();
      feedback.textContent = error instanceof TypeError || error.name === 'TimeoutError'
        ? 'Falha de conexão com a Nuvemshop. Seu carrinho foi mantido. Tente novamente.'
        : error.message;
    } finally {
      submitting = false;
      render();
    }
  });

  function change(id, quantity, message) {
    if (!Number.isSafeInteger(quantity)) return;
    clearCheckoutLink();
    if (quantity > 0) cart[id] = quantity;
    else delete cart[id];
    try {
      localStorage.setItem(storageKey, JSON.stringify(cart));
    } catch {
      message += ' O navegador não conseguiu salvar o carrinho.';
    }
    render();
    if (status) status.textContent = message;
  }

  document.querySelector('[data-add-cart]')?.addEventListener('click', event => {
    const id = event.currentTarget.dataset.addCart;
    change(id, (cart[id] ?? 0) + 1, itens[id].nome + ' adicionado ao carrinho.');
  });

  list?.addEventListener('click', event => {
    const button = event.target.closest('[data-cart-action]');
    if (!button) return;
    const { cartItem: id } = button.closest('[data-cart-item]').dataset;
    const action = button.dataset.cartAction;
    const quantity = action === 'remove' ? 0 : cart[id] + (action === 'increase' ? 1 : -1);
    change(id, quantity, itens[id].nome + (quantity ? ': ' + quantity + ' un.' : ' removido do carrinho.'));
    const row = list.querySelector('[data-cart-item="' + id + '"]');
    (row?.querySelector('[data-cart-action="' + action + '"]:not(:disabled)')
      ?? row?.querySelector('[data-cart-action="increase"]')
      ?? list.querySelector('[data-cart-action="remove"]')
      ?? document.querySelector('.page-return a')).focus();
  });

  function refresh() {
    clearCheckoutLink();
    load();
    render();
  }
  refresh();
  window.addEventListener('pageshow', event => {
    if (event.persisted) refresh();
  });
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) refresh();
  });
})();
