<script>
  // One form for tasks, events, people and bills, driven by fields.js.
  import { untrack } from 'svelte';
  import { FIELDS, MONTHS, toForm, fromForm } from './fields.js';

  let { store, record = {}, submitLabel = 'Save', onsave, oncancel = null } = $props();
  // The form starts from the record and then belongs to the person typing in it.
  let values = $state(untrack(() => toForm(store, record)));
  let error = $state('');
  let saving = $state(false);
  const uid = Math.random().toString(36).slice(2, 8);
  const fid = (k) => `f-${store}-${k}-${uid}`;
  const visible = $derived(FIELDS[store].filter((f) => !f.show || f.show(values)));

  // Birthday is three small inputs: month, day and an optional year.
  const bParts = (b) => {
    if (!b) return { y: '', m: '', d: '' };
    const p = b.split('-');
    return p.length === 3 ? { y: p[0], m: p[1], d: String(Number(p[2])) } : { y: '', m: p[0], d: String(Number(p[1])) };
  };
  let bday = $state(bParts(values.birthday));
  function syncBirthday() {
    const { y, m, d } = bday;
    if (!m || !d) { values.birthday = ''; return; }
    const md = `${m}-${String(d).padStart(2, '0')}`;
    values.birthday = /^\d{4}$/.test(String(y)) ? `${y}-${md}` : md;
  }

  async function submit(e) {
    e.preventDefault();
    error = '';
    if (store === 'people') {
      syncBirthday();
      if ((bday.m && !bday.d) || (!bday.m && bday.d)) { error = 'For a birthday, pick both a month and a day.'; return; }
      const max = bday.m ? new Date(2024, Number(bday.m), 0).getDate() : 31;
      if (bday.d && (Number(bday.d) < 1 || Number(bday.d) > max)) { error = `That month only has ${max} days.`; return; }
    }
    const out = fromForm(store, $state.snapshot(values));
    if (out.error) { error = out.error; return; }
    saving = true;
    try {
      await onsave(out.patch);
    } catch (err) {
      error = `Couldn't save: ${err.message}`;
    } finally {
      saving = false;
    }
  }
</script>

<form class="stack form" onsubmit={submit} novalidate>
  {#each visible as f (f.key)}
    {#if f.type === 'checkbox'}
      <label class="check"><input type="checkbox" bind:checked={values[f.key]} /> {f.label}</label>
    {:else if f.type === 'birthday'}
      <fieldset>
        <legend>{f.label} <span class="muted small">(year optional)</span></legend>
        <div class="row bday">
          <select aria-label="Birthday month" bind:value={bday.m}>
            <option value="">Month</option>
            {#each MONTHS as name, i}<option value={String(i + 1).padStart(2, '0')}>{name}</option>{/each}
          </select>
          <input aria-label="Birthday day" type="number" min="1" max="31" placeholder="Day" bind:value={bday.d} />
          <input aria-label="Birthday year" type="number" min="1900" max="2100" placeholder="Year" bind:value={bday.y} />
        </div>
      </fieldset>
    {:else}
      <div>
        <label for={fid(f.key)}>{f.label}</label>
        {#if f.type === 'select'}
          <select id={fid(f.key)} bind:value={values[f.key]}>
            {#each f.options as o}<option value={o.value}>{o.label}</option>{/each}
          </select>
        {:else if f.type === 'textarea'}
          <textarea id={fid(f.key)} rows="3" bind:value={values[f.key]}></textarea>
        {:else if f.type === 'number'}
          <input id={fid(f.key)} type="number" min={f.min} max={f.max} bind:value={values[f.key]} />
        {:else if f.type === 'date'}
          <input id={fid(f.key)} type="date" bind:value={values[f.key]} />
        {:else if f.type === 'time'}
          <input id={fid(f.key)} type="time" bind:value={values[f.key]} />
        {:else}
          <input id={fid(f.key)} type="text" bind:value={values[f.key]} />
        {/if}
        {#if f.hint}<p class="small muted hint">{f.hint}</p>{/if}
      </div>
    {/if}
  {/each}
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <div class="row">
    <button class="primary" type="submit" disabled={saving}>{submitLabel}</button>
    {#if oncancel}<button type="button" onclick={oncancel}>Cancel</button>{/if}
  </div>
</form>

<style>
  .form { margin-top: var(--space-3); }
  .check { display: flex; gap: var(--space-2); align-items: center; font-weight: 500; }
  .check input { width: 20px; height: 20px; }
  fieldset { border: 0; padding: 0; margin: 0; }
  legend { font-size: var(--text-sm); font-weight: 600; margin-bottom: var(--space-1); padding: 0; }
  .bday { flex-wrap: nowrap; }
  .bday select { flex: 2; }
  .bday input { flex: 1; min-width: 0; }
  .hint { margin: 4px 0 0; }
  .error { color: var(--danger); margin: 0; }
</style>
