<script>
  // A time picker that looks and works the same on every phone: a plain list of times.
  // (The built-in time box behaves differently on iPhone, iPad and Android.)
  let { id, value = $bindable(), onchange, from = 0, to = 24, step = 30, ...rest } = $props();

  const label = (hm) => {
    const [h, m] = hm.split(':').map(Number);
    return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  };
  const options = $derived.by(() => {
    const out = [];
    for (let t = from * 60; t < to * 60; t += step) out.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
    if (value && !out.includes(value)) out.push(value);
    return out.sort();
  });
</script>

<select {id} bind:value {onchange} {...rest}>
  {#each options as hm (hm)}<option value={hm}>{label(hm)}</option>{/each}
</select>
