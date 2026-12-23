<script lang="ts">
	import { getPixelTreeAsset, type TreeType } from '#lib/store.ts';

	let { type = 'pine', stage = 1 }: { type: TreeType; stage: number } = $props();
</script>

<div class="relative flex h-56 select-none flex-col items-center justify-end">
	<div class="relative flex h-44 w-44 items-end justify-center overflow-hidden">
		<div class="anim-sway relative z-10 flex h-full w-full items-end justify-center">
			<img src={getPixelTreeAsset(type, stage)} alt={`Pohon ${type} tahap ${stage}`} class="pixel-art h-full w-full translate-y-[12%] object-contain object-bottom" />
		</div>
		<div class="absolute inset-x-0 bottom-0 z-20 h-2 bg-mossDark"></div>
	</div>
	<div class="relative z-10 border border-ink bg-slateDeep px-2 py-1 font-pixel text-[10px] text-parchment">
		{type.toUpperCase()} • STAGE {stage}/5
	</div>
</div>
