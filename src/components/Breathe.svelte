<script>
  // A slow breathing circle: in as it grows, out as it shrinks.
  let { size = 60 } = $props();
</script>
<div class="breathe" aria-hidden="true" style:--size={`${size}px`}><span></span></div>
<p class="small muted center">Breathe in as the circle grows, out as it shrinks.</p>
<style>
  .breathe { display: grid; place-items: center; height: calc(var(--size) * 2.5); }
  .breathe span {
    width: var(--size); height: var(--size); border-radius: 50%;
    background: color-mix(in srgb, var(--primary) 35%, transparent);
    animation: breathe 10s ease-in-out infinite;
  }
  @keyframes breathe { 0%, 100% { transform: scale(1); } 40% { transform: scale(2.2); } 55% { transform: scale(2.2); } }
  @media (prefers-reduced-motion: reduce) { .breathe span { animation-duration: 20s; } }
  .center { text-align: center; }
</style>
