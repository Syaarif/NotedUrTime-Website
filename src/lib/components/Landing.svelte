<script lang="ts">
	import { onMount } from 'svelte';
	import { RANKS, TREE_STAGES, getPixelTreeAsset, renderRankBadgeSVG, type TreeType } from '#lib/store.ts';

	let {
		onStart,
		onDemo
	}: {
		onStart: (mode: 'signin' | 'signup') => void;
		onDemo: () => void;
	} = $props();

	let mouseX = $state(0);
	let mouseY = $state(0);
	let scrollY = $state(0);
	let leaves = $state<{ left: number; top: number; color: string; duration: number; delay: number }[]>([]);
	const leafColors = ['#e899a8', '#d97736', '#68a378', '#f4ecd8'];
	const previewTrees: TreeType[] = ['pine', 'sakura', 'maple', 'beringin', 'pine'];

	onMount(() => {
		leaves = Array.from({ length: 14 }, (_, index) => ({
			left: Math.random() * 95,
			top: Math.random() * 60,
			color: leafColors[index % leafColors.length],
			duration: 5 + Math.random() * 5,
			delay: Math.random() * 4
		}));
	});

	function parallax(speed: number) {
		const scrollOffset = scrollY <= 800 ? scrollY * speed * 0.55 : 0;
		return `translate3d(${mouseX * speed * -55}px, ${mouseY * speed * -28 + scrollOffset}px, 0)`;
	}

	function handleMouseMove(event: MouseEvent) {
		if (!(event.target instanceof Element) || !event.target.closest('#landing-top')) return;
		const hero = document.getElementById('landing-top');
		if (!hero) return;
		const rect = hero.getBoundingClientRect();
		mouseX = (event.clientX - rect.left) / rect.width - 0.5;
		mouseY = (event.clientY - rect.top) / rect.height - 0.5;
	}
</script>

<svelte:window bind:scrollY onmousemove={handleMouseMove} />

<section class="relative min-h-screen bg-slateNight">
	<header class="sticky top-0 z-40 border-b-4 border-ink bg-slateDeep/95 px-4 py-3 sm:px-8">
		<div class="mx-auto flex max-w-6xl items-center justify-between gap-4">
			<a href="#landing-top" class="flex cursor-pointer items-center gap-3" onclick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
				<div class="px-shadow-sm flex h-9 w-9 items-center justify-center border-[3px] border-ink bg-moss">
					<img src="/Assets/app/app_icon.webp" alt="" class="pixel-art h-7 w-7 object-contain" />
				</div>
				<span class="font-pixel text-xs text-parchment sm:text-sm">Noted<span class="text-mossLight">Ur</span>Time</span>
			</a>
			<nav class="hidden items-center gap-6 font-silk text-xs text-parchmentDark md:flex">
				<a href="#fitur" class="transition-colors hover:text-parchment">Fitur</a>
				<a href="#rank-tier" class="transition-colors hover:text-parchment">Rank Tier</a>
				<a href="#hutan-preview" class="transition-colors hover:text-parchment">Tahap Pohon</a>
			</nav>
			<div class="flex items-center gap-2 sm:gap-3">
				<button onclick={() => onStart('signin')} class="px-btn bg-slateMid px-3 py-2 font-silk text-[11px] text-parchment sm:text-xs">Masuk</button>
				<button onclick={() => onStart('signup')} class="px-btn bg-maple px-3 py-2 font-silk text-[11px] font-bold text-ink sm:text-xs">Daftar</button>
			</div>
		</div>
	</header>

	<div
		id="landing-top"
		class="relative flex h-[540px] w-full items-center justify-center overflow-hidden border-b-4 border-ink bg-slateNight sm:h-[600px]"
	>
		<div class="absolute inset-0" style:transform={parallax(0.12)}>
			<div class="px-shadow absolute right-[15%] top-12 h-16 w-16 border-4 border-ink bg-parchment">
				<div class="ml-2 mt-2 h-3 w-3 bg-parchmentEdge"></div><div class="ml-8 mt-3 h-2 w-2 bg-parchmentEdge"></div>
			</div>
			<div class="absolute left-[12%] top-16 h-2 w-2 bg-parchment"></div>
			<div class="absolute left-[28%] top-28 h-1.5 w-1.5 bg-sakura"></div>
			<div class="absolute left-[48%] top-10 h-2 w-2 bg-parchment"></div>
			<div class="absolute right-[32%] top-36 h-1.5 w-1.5 bg-mossLight"></div>
			<div class="absolute right-[8%] top-24 h-2 w-2 bg-parchment"></div>
			<div class="absolute left-[18%] top-44 h-1.5 w-1.5 bg-parchmentDark"></div>
		</div>
		<div class="pointer-events-none absolute inset-0" style:transform={parallax(0.2)}>
			<div class="absolute left-[8%] top-20 opacity-80">
				<div class="h-6 w-24 border-2 border-ink bg-slateLight"></div><div class="-mt-9 ml-4 h-4 w-12 border-2 border-b-0 border-ink bg-slateLight"></div>
			</div>
			<div class="absolute right-[18%] top-32 opacity-70">
				<div class="h-7 w-32 border-2 border-ink bg-slateLight"></div><div class="-mt-11 ml-8 h-5 w-16 border-2 border-b-0 border-ink bg-slateLight"></div>
			</div>
		</div>
		<div class="pointer-events-none absolute inset-x-0 bottom-0" style:transform={parallax(0.32)}>
			<svg class="pixel-art h-56 w-full sm:h-72" viewBox="0 0 1200 280" preserveAspectRatio="none" aria-hidden="true">
				<polygon points="0,280 0,180 140,80 280,170 430,60 610,165 760,90 920,175 1080,75 1200,150 1200,280" fill="#242b3d" />
				<polygon points="0,280 0,200 180,120 340,190 520,105 700,185 880,120 1050,190 1200,130 1200,280" fill="#1d2433" />
			</svg>
		</div>
		<div class="pointer-events-none absolute inset-x-0 bottom-0" style:transform={parallax(0.48)}>
			<svg class="pixel-art h-44 w-full sm:h-56" viewBox="0 0 1200 220" preserveAspectRatio="none" aria-hidden="true">
				<rect x="0" y="185" width="1200" height="35" fill="#11151f" />
				<rect x="65" y="145" width="10" height="45" fill="#3b2618" /><rect x="40" y="115" width="60" height="32" fill="#365c41" /><rect x="50" y="88" width="40" height="28" fill="#4a7c59" /><rect x="60" y="66" width="20" height="22" fill="#68a378" />
				<rect x="195" y="145" width="12" height="45" fill="#4a2f24" /><rect x="165" y="108" width="72" height="38" fill="#c96f81" /><rect x="176" y="86" width="50" height="26" fill="#e899a8" />
				<rect x="965" y="140" width="12" height="50" fill="#4a2f24" /><rect x="935" y="102" width="72" height="40" fill="#ad5821" /><rect x="948" y="80" width="48" height="26" fill="#d97736" />
				<rect x="1115" y="145" width="10" height="45" fill="#3b2618" /><rect x="1090" y="115" width="60" height="32" fill="#365c41" /><rect x="1100" y="88" width="40" height="28" fill="#4a7c59" />
			</svg>
		</div>
		<div class="pointer-events-none absolute inset-0 overflow-hidden">
			{#each leaves as leaf}
				<div class="absolute h-2.5 w-2.5 border border-ink" style:left="{leaf.left}%" style:top="{leaf.top}%" style:background-color={leaf.color} style:animation="leafFall {leaf.duration}s linear {leaf.delay}s infinite"></div>
			{/each}
		</div>
		<div class="relative z-10 mx-auto max-w-3xl px-4 text-center">
			<div class="mb-5 inline-flex items-center gap-2 border-2 border-ink bg-slateDeep px-3 py-1.5 px-shadow-sm">
				<span class="anim-pulse-dot h-2.5 w-2.5 bg-mossLight"></span>
				<span class="font-silk text-[11px] uppercase tracking-wider text-parchmentDark">RPG Gamified Daily Scheduler</span>
			</div>
			<h1 class="mb-5 font-pixel text-2xl leading-[1.35] text-parchment drop-shadow-[4px_4px_0_#11151f] sm:text-4xl md:text-[42px]">
				Grow Your Forest,<br /><span class="text-maple">Master Your Time.</span>
			</h1>
			<p class="mx-auto mb-8 max-w-xl text-sm leading-relaxed text-parchmentDark sm:text-base">
				Ubah jadwal harianmu menjadi <span class="font-semibold text-parchment">Quest</span> seru. Setiap tugas yang selesai memberi <span class="font-semibold text-mossLight">XP</span> untuk menumbuhkan pohon virtualmu, menaikkan <span class="font-semibold text-gold">Rank</span>, dan bersaing positif bersama teman.
			</p>
			<div class="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
				<button onclick={() => onStart('signup')} class="px-btn bg-moss px-6 py-4 font-pixel text-xs text-parchment hover:bg-mossLight sm:text-sm">Mulai Sekarang</button>
				<button onclick={() => onStart('signin')} class="px-btn bg-parchment px-5 py-3.5 font-silk text-xs font-bold text-ink sm:text-sm">Masuk Akun</button>
				<button onclick={onDemo} class="px-btn bg-slateMid px-5 py-3.5 font-silk text-xs text-parchment sm:text-sm">Demo Langsung &rarr;</button>
			</div>
		</div>
	</div>

	<section id="fitur" class="mx-auto max-w-6xl px-4 py-16 sm:px-8">
		<div class="mb-12 text-center">
			<span class="font-silk text-xs uppercase tracking-widest text-mossLight">// FITUR UTAMA</span>
			<h2 class="mt-2 font-pixel text-lg text-parchment sm:text-2xl">Dirancang Untuk Fokus & Konsistensi</h2>
		</div>
		<div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
			{#each [
				{ n: '01', color: 'bg-maple', title: 'Atur Jadwal (Quest)', text: 'Susun rutinitas harian dengan jam mulai-selesai, kategori, dan reward XP. Centang untuk animasi selebrasi!' },
				{ n: '02', color: 'bg-moss', title: 'Pohon XP Virtual', text: 'Pilih pohon Pine, Sakura, atau Maple. Pohonmu tumbuh dari Bibit hingga Pohon Legendaris seiring naiknya level.' },
				{ n: '03', color: 'bg-gold', title: 'Rank Progression', text: 'Raih lencana pixel eksklusif dari Bronze, Perak, Silver, Gold, hingga Diamond.' },
				{ n: '04', color: 'bg-sakura', title: 'Friendlist & Chat', text: 'Intip profil dan pohon teman, lihat progres quest mereka, lalu kirim pesan semangat lewat chat pixel.' }
			] as feature}
				<article class="px-card px-card-hover flex flex-col gap-3 bg-slateMid p-5">
					<div class="px-shadow-sm flex h-12 w-12 items-center justify-center border-[3px] border-ink {feature.color}">
						<span class="font-pixel text-sm text-ink">{feature.n}</span>
					</div>
					<h3 class="font-silk text-base text-parchment">{feature.title}</h3>
					<p class="text-sm leading-relaxed text-parchmentDark">{feature.text}</p>
				</article>
			{/each}
		</div>
	</section>

	<section id="rank-tier" class="border-y-4 border-ink bg-slateDeep px-4 py-16 sm:px-8">
		<div class="mx-auto max-w-6xl">
			<div class="mb-12 text-center">
				<span class="font-silk text-xs uppercase tracking-widest text-gold">// TANGGA PERINGKAT</span>
				<h2 class="mt-2 font-pixel text-lg text-parchment sm:text-2xl">Lima Tier Penjaga Hutan</h2>
			</div>
			<div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
				{#each RANKS as rank}
					<article class="px-card px-card-hover flex flex-col items-center gap-2 bg-slateMid p-4 text-center">
						{@html renderRankBadgeSVG(rank, 'w-12 h-12')}
						<div class="font-silk text-sm font-bold" style:color={rank.color}>{rank.name}</div>
						<div class="font-mono text-[11px] text-parchmentDark">Min. Lv.{rank.minLevel}</div>
						<div class="font-mono text-[10px] text-parchment/70">{rank.desc}</div>
					</article>
				{/each}
			</div>
		</div>
	</section>

	<section id="hutan-preview" class="mx-auto max-w-6xl px-4 py-16 sm:px-8">
		<div class="mb-10 text-center">
			<span class="font-silk text-xs uppercase tracking-widest text-sakura">// EVOLUSI POHON</span>
			<h2 class="mt-2 font-pixel text-lg text-parchment sm:text-2xl">5 Tahap Pertumbuhan</h2>
		</div>
		<div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
			{#each TREE_STAGES as stage, index}
				<article class="px-card px-card-hover flex flex-col items-center gap-2 bg-slateDeep p-4 text-center">
					<div class="relative flex h-20 w-20 items-end justify-center overflow-hidden">
						<img src={getPixelTreeAsset(previewTrees[index], stage.stage)} alt={`${previewTrees[index]} tahap ${stage.stage}`} class="pixel-art relative z-10 h-full w-full translate-y-[12%] object-contain object-bottom" />
						<div class="absolute inset-x-0 bottom-0 z-20 h-2 bg-mossDark"></div>
					</div>
					<div class="font-silk text-xs font-bold text-parchment">{stage.name}</div>
					<div class="font-mono text-[10px] text-mossLight">Mulai Lv.{stage.minLevel}</div>
				</article>
			{/each}
		</div>
	</section>
	<footer class="border-t-4 border-ink bg-slateDeep px-4 py-8 text-center">
		<p class="mb-2 font-pixel text-xs text-parchment">NotedUrTime</p>
		<p class="font-mono text-xs text-parchmentDark">Dibuat dengan estetika pixel-art bersih & anti-slop. Data tersimpan lokal di browser Anda.</p>
	</footer>
</section>
