import { mount } from 'svelte';
import './styles/app.css';
import App from './app/App.svelte';

window.__dpLoaded = true;
let app;
try {
  app = mount(App, { target: document.getElementById('app') });
  window.__dpStarted = true;
  const fail = document.getElementById('boot-fail');
  if (fail) fail.hidden = true;
} catch (e) {
  window.__dpFail?.(e?.stack || e);
  throw e;
}

export default app;
