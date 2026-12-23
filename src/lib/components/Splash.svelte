<script lang="ts">
	import { onMount } from 'svelte';
	import { getPixelTreeAsset } from '#lib/store.ts';

	let { onDone }: { onDone: () => void } = $props();
	let progress = $state(0);
	let status = $state('Menyiapkan bibit hutan...');

	onMount(() => {
		const statuses = [
			'Menyiapkan bibit hutan...',
			'Mengatur jam petualangan...',
			'Memanggil teman-teman...',
			'Hutan siap dimasuki!'
		];
		const timer = setInterval(() => {
			progress = Math.min(100, progress + Math.floor(Math.random() * 14) + 10);
			status = statuses[Math.min(statuses.length - 1, Math.floor(progress / 30))];
			if (progress >= 100) {
				clearInterval(timer);
				setTimeout(onDone, 320);
			}
		}, 170);
		return () => clearInterval(timer);
	});

	function skip() {
		progress = 100;
		onDone();
	}
</script>

<section class="fixed inset-0 z-[100] flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slateNight p-6">
	<div class="bg-pixel-grid absolute inset-0 opacity-70"></div>
	<div class="absolute inset-x-0 bottom-0 h-28 border-t-4 border-ink bg-slateDeep"></div>
	<div class="anim-float px-shadow absolute bottom-20 left-1/2 h-28 w-28 -translate-x-1/2 border-4 border-ink bg-maple">
		<div class="mt-2 h-4 w-full bg-parchment opacity-40"></div>
	</div>
	<div class="relative z-10 flex flex-col items-center text-center">
		<div class="anim-sway mb-6 flex h-28 w-28 items-end justify-center overflow-hidden">
			<img src={getPixelTreeAsset('pine', 4)} alt="Pohon cemara" class="pixel-art h-full w-full translate-y-[12%] object-contain object-bottom" />
		</div>
		<div class="mb-3 flex items-center gap-3">
			<img src="/Assets/app/app_icon.webp" alt="" class="pixel-art h-8 w-8 object-contain" />
			<h1 class="font-pixel text-xl tracking-wide text-parchment drop-shadow-[4px_4px_0_#11151f] sm:text-2xl md:text-3xl">
				NOTED<span class="text-mossLight">UR</span>TIME
			</h1>
		</div>
		<p class="mb-8 font-silk text-xs uppercase tracking-widest text-parchmentDark sm:text-sm">
			Tumbuhkan Hutanmu, Kuasai Waktumu
		</p>
		<div class="px-shadow w-64 border-4 border-ink bg-slateDeep p-1.5 sm:w-80">
			<div class="flex h-5 gap-1">
				{#each Array.from({ length: 12 }) as _, index}
					<div class="h-full flex-1 transition-colors duration-150 {index < Math.round((progress / 100) * 12) ? 'bg-mossLight' : 'bg-slateMid'}"></div>
				{/each}
			</div>
		</div>
		<div class="mt-3 flex items-center gap-3 font-mono text-xs text-parchmentDark">
			<span>{status}</span>
			<span class="font-bold text-mossLight">{progress}%</span>
		</div>
		<button onclick={skip} class="mt-6 cursor-pointer font-silk text-[11px] text-parchmentDark underline underline-offset-4 hover:text-parchment">
			Lewati &rarr;
		</button>
	</div>
</section>
