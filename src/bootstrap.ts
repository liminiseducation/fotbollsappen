// Set VITE_MAINTENANCE_MODE=true and rebuild to show the maintenance page again.
if (import.meta.env.VITE_MAINTENANCE_MODE !== 'true') {
  document.getElementById('maintenance-styles')?.remove();
  document.querySelector('main')?.remove();
  const root = document.createElement('div');
  root.id = 'root';
  document.body.append(root);
  document.title = 'Fotbollsappen';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#090a0b');
  import('./main').catch(() => {
    root.textContent = 'Appen kunde inte starta. Ladda om sidan eller försök igen senare.';
    root.setAttribute('role','alert');
  });
}
