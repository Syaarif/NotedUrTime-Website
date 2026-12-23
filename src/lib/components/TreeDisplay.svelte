<script lang="ts">
	import { renderPixelTreeSVG, type TreeType } from '#lib/store.ts';

	let { type = 'pine', stage = 1 }: { type: TreeType; stage: number } = $props();
</script>

<div class="relative flex h-56 select-none flex-col items-center justify-end">
	<div class="anim-sway flex h-44 w-44 items-end justify-center pb-2">
		{@html renderPixelTreeSVG(type, stage)}
	</div>
	<div class="relative z-10 border border-ink bg-slateDeep px-2 py-1 font-pixel text-[10px] text-parchment">
		{type.toUpperCase()} • STAGE {stage}/5
	</div>
</div>
