<script lang="ts">
	import { RANKS, getLevelProgress, getRankForLevel, renderPixelAvatarSVG, renderRankBadgeSVG, type UserState, type Task } from '#lib/store.ts';

	let {
		user,
		tasks,
		onClose,
		onReset,
		onLogout
	}: {
		user: UserState;
		tasks: Task[];
		onClose: () => void;
		onReset: () => void;
		onLogout: () => void;
	} = $props();

	let progress = $derived(getLevelProgress(user.totalXp));
	let rank = $derived(getRankForLevel(progress.level));
</script>

<div class="fixed inset-0 z-[90] flex items-center justify-center bg-ink/80 p-4" role="presentation" onclick={(event) => event.target === event.currentTarget && onClose()}>
	<div class="anim-pop px-shadow-lg max-h-[90vh] w-full max-w-lg overflow-y-auto border-4 border-ink bg-parchment p-5 text-ink sm:p-6" role="dialog" aria-modal="true" aria-labelledby="profile-heading">
		<div class="mb-4 flex items-center justify-between border-b-[3px] border-ink pb-3">
			<h2 id="profile-heading" class="font-pixel text-xs sm:text-sm">PROFIL PETUALANG</h2>
			<button onclick={onClose} aria-label="Tutup profil" class="px-btn flex h-7 w-7 items-center justify-center bg-maple font-pixel text-[10px] text-ink">X</button>
		</div>
		<div class="mb-4 flex items-center gap-4 border-[3px] border-ink bg-white p-4">
			<div class="flex h-16 w-16 shrink-0 items-center justify-center border-[3px] border-ink bg-slateNight">{@html renderPixelAvatarSVG(user.treeType === 'sakura' ? '#e899a8' : user.treeType === 'maple' ? '#d97736' : '#4a7c59')}</div>
			<div class="min-w-0 flex-1">
				<h3 class="truncate font-pixel text-sm text-ink">{user.name}</h3>
				<p class="font-mono text-xs text-slateMid">@{user.username}</p>
				<div class="mt-2 flex flex-wrap items-center gap-2">
					<span class="inline-flex items-center gap-1.5 border-2 border-ink px-2 py-0.5 font-silk text-[11px] font-bold" style:background-color={rank.color}>
						{@html renderRankBadgeSVG(rank, 'w-4 h-4')}{rank.name}
					</span>
					<span class="border-2 border-ink bg-slateNight px-2 py-0.5 font-mono text-[11px] font-bold text-parchment">Level {progress.level}</span>
				</div>
			</div>
		</div>
		<div class="mb-4">
			<div class="mb-1 flex justify-between font-mono text-xs">
				<span class="flex items-center gap-1.5 font-bold"><img src="/Assets/icons/ui/ui_level.webp" alt="" class="pixel-art h-5 w-5 object-contain" />Progres Level</span>
				<span class="flex items-center gap-1"><img src="/Assets/icons/ui/ui_xp.webp" alt="" class="pixel-art h-4 w-4 object-contain" />{progress.currentXp} / {progress.nextXp} XP</span>
			</div>
			<div class="h-5 w-full border-[3px] border-ink bg-slateNight p-0.5">
				<div class="h-full bg-mossLight transition-all duration-300" style:width="{progress.pct}%"></div>
			</div>
		</div>
		<div class="mb-5 grid grid-cols-3 gap-2">
			<div class="border-[3px] border-ink bg-white p-2.5 text-center"><div class="flex items-center justify-center gap-1"><img src="/Assets/icons/ui/ui_xp.webp" alt="" class="pixel-art h-5 w-5 object-contain" /><span class="font-pixel text-xs text-mapleDark">{user.totalXp}</span></div><div class="mt-1 font-mono text-[10px] text-slateMid">Total XP</div></div>
			<div class="border-[3px] border-ink bg-white p-2.5 text-center"><div class="flex items-center justify-center gap-1"><img src="/Assets/icons/ui/ui_level.webp" alt="" class="pixel-art h-5 w-5 object-contain" /><span class="font-pixel text-xs text-mossDark">{tasks.filter((task) => task.done).length}</span></div><div class="mt-1 font-mono text-[10px] text-slateMid">Selesai</div></div>
			<div class="border-[3px] border-ink bg-white p-2.5 text-center"><div class="flex items-center justify-center gap-1"><img src="/Assets/icons/ui/ui_streak.webp" alt="" class="pixel-art h-5 w-5 object-contain" /><span class="font-pixel text-xs text-ink">{user.streak || 1}h</span></div><div class="mt-1 font-mono text-[10px] text-slateMid">Streak</div></div>
		</div>
		<div class="mb-5">
			<h3 class="mb-2 font-silk text-xs font-bold">Rank Roadmap:</h3>
			<div class="flex flex-wrap items-center gap-2">
				{#each RANKS as item}
					<div class="inline-flex items-center gap-1 border-2 border-ink px-2 py-1 font-silk text-[10px] {progress.level >= item.minLevel ? '' : 'opacity-40 grayscale'}" style:background={item.color}>
						{@html renderRankBadgeSVG(item, 'w-4 h-4')}{item.name}<span class="font-mono text-[9px]">Lv.{item.minLevel}</span>
					</div>
				{/each}
			</div>
		</div>
		<div class="flex items-center justify-between border-t-[3px] border-ink pt-3">
			<button onclick={onReset} class="cursor-pointer font-mono text-xs text-slateMid underline hover:text-ink">Reset Data</button>
			<button onclick={onLogout} class="px-btn bg-slateNight px-4 py-2 font-silk text-xs text-parchment">Keluar (Logout)</button>
		</div>
	</div>
</div>
