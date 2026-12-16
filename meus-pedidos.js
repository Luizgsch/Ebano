const accountLink = document.querySelector('[data-account-link]');
const accountStatus = document.querySelector('[data-account-status]');

if (carrinhoConfig.hostCheckout && carrinhoConfig.caminhoConta) {
  const store = new URL(`https://${carrinhoConfig.hostCheckout}/`);
  const account = new URL(carrinhoConfig.caminhoConta, store);
  if (account.origin === store.origin) {
    accountLink.href = account.href;
    accountLink.hidden = false;
    accountStatus.hidden = true;
  }
}
