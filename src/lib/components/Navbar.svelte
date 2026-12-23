<script lang="ts">
	import { renderPixelAvatarSVG, renderRankBadgeSVG, type Rank, type UserState } from '#lib/store.ts';

	let {
		user,
		rank,
		level,
		activeTab,
		onTabChange,
		onOpenProfile
	}: {
		user: UserState;
		rank: Rank;
		level: number;
		activeTab: 'quests' | 'tree' | 'friends';
		onTabChange: (tab: 'quests' | 'tree' | 'friends') => void;
		onOpenProfile: () => void;
	} = $props();

	const tabs = [
		{ id: 'quests', label: 'Jadwal' },
		{ id: 'tree', label: 'Hutan' },
		{ id: 'friends', label: 'Teman' }
	] as const;
</script>

<header class="sticky top-0 z-40 border-b-4 border-ink bg-slateDeep px-3 py-2.5 sm:px-6">
	<div class="mx-auto flex max-w-7xl items-center justify-between gap-3">
		<div class="flex shrink-0 items-center gap-2.5">
			<div class="px-shadow-sm flex h-9 w-9 items-center justify-center border-[3px] border-ink bg-moss">
				<svg class="pixel-art h-6 w-6" viewBox="0 0 16 16" fill="none" aria-hidden="true">
					<rect x="7" y="10" width="2" height="5" fill="#5c3a21" /><rect x="4" y="6" width="8" height="4" fill="#68a378" />
					<rect x="5" y="3" width="6" height="3" fill="#8bc79a" /><rect x="7" y="1" width="2" height="2" fill="#f4ecd8" />
				</svg>
			</div>
			<span class="hidden font-pixel text-[11px] text-parchment sm:inline sm:text-xs">Noted<span class="text-mossLight">Ur</span>Time</span>
		</div>
		<nav class="flex items-center gap-1.5 sm:gap-2" aria-label="Navigasi utama">
			{#each tabs as tab}
				<button onclick={() => onTabChange(tab.id)} class="px-btn px-2.5 py-2 font-silk text-[11px] text-parchment sm:px-4 sm:text-xs {activeTab === tab.id ? 'bg-moss' : 'bg-slateMid'}">
					{tab.label}
				</button>
			{/each}
		</nav>
		<button onclick={onOpenProfile} class="px-btn flex shrink-0 items-center gap-2.5 bg-parchment px-2.5 py-1.5 text-ink">
			<div class="flex h-8 w-8 items-center justify-center border-2 border-ink bg-slateNight">
				{@html renderPixelAvatarSVG(user.treeType === 'sakura' ? '#e899a8' : user.treeType === 'maple' ? '#d97736' : '#4a7c59')}
			</div>
			<div class="hidden max-w-[120px] text-left leading-tight sm:block">
				<div class="flex items-center gap-1.5">
					<span class="truncate font-silk text-[11px] font-bold text-ink">{user.name}</span>
					<span class="inline-flex h-4 w-4 items-center justify-center">{@html renderRankBadgeSVG(rank, 'w-4 h-4')}</span>
				</div>
				<div class="font-mono text-[10px] text-slateMid">Lv.{level} &bull; <span class="font-bold">{rank.name}</span></div>
			</div>
		</button>
	</div>
</header>
