<script lang="ts">
	import { getPixelTreeAsset, type TreeType } from '#lib/store.ts';

	let {
		initialMode = 'signup',
		onLogin,
		onDemo,
		onBack
	}: {
		initialMode?: 'signin' | 'signup';
		onLogin: (name: string, username: string, tree: TreeType, mode: 'signin' | 'signup') => void;
		onDemo: () => void;
		onBack: () => void;
	} = $props();

	let mode = $state<'signin' | 'signup'>('signup');
	let name = $state('');
	let username = $state('');
	let password = $state('');
	let tree = $state<TreeType>('pine');
	const treeTypes: TreeType[] = ['pine', 'sakura', 'beringin', 'maple'];

	$effect(() => {
		mode = initialMode;
	});

	function submit(event: SubmitEvent) {
		event.preventDefault();
		const cleanUsername = username.trim();
		if (!cleanUsername || !password || (mode === 'signup' && !name.trim())) return;
		onLogin(name.trim(), cleanUsername, tree, mode);
	}
</script>

<section class="bg-pixel-grid flex min-h-screen flex-col items-center justify-center bg-slateNight p-4 sm:p-6">
	<div class="anim-pop w-full max-w-md">
		<button onclick={onBack} class="mb-4 flex cursor-pointer items-center gap-2 font-silk text-xs text-parchmentDark hover:text-parchment">
			&larr; Kembali ke Beranda
		</button>
		<div class="px-shadow-lg border-4 border-ink bg-parchment p-6 text-ink sm:p-7">
			<div class="mb-5 flex items-center justify-between border-b-[3px] border-ink pb-4">
				<div>
					<h2 class="font-pixel text-base text-ink sm:text-lg">GUILD HALL</h2>
					<p class="mt-1 font-mono text-xs text-slateMid">Masuk atau daftar akun NotedUrTime</p>
				</div>
				<div class="flex h-10 w-10 items-center justify-center border-[3px] border-ink bg-moss">
					<img src="/Assets/app/app_icon.webp" alt="" class="pixel-art h-8 w-8 object-contain" />
				</div>
			</div>
			<div class="mb-5 grid grid-cols-2 gap-2">
				<button onclick={() => (mode = 'signin')} class="px-btn bg-slateNight py-2.5 font-silk text-xs font-bold {mode === 'signin' ? 'text-parchment' : 'text-parchmentDark opacity-70'}">Sign In</button>
				<button onclick={() => (mode = 'signup')} class="px-btn bg-parchmentDark py-2.5 font-silk text-xs font-bold {mode === 'signup' ? 'text-ink' : 'text-slateMid opacity-70'}">Sign Up</button>
			</div>
			<form onsubmit={submit} class="flex flex-col gap-4">
				{#if mode === 'signup'}
					<div>
						<label for="signup-name" class="mb-1.5 block font-silk text-xs">Nama Lengkap</label>
						<input id="signup-name" bind:value={name} required placeholder="cth: Budi Santoso" class="w-full border-[3px] border-ink bg-white px-3 py-2.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-moss" />
					</div>
				{/if}
				<div>
					<label for="auth-username" class="mb-1.5 block font-silk text-xs">Username</label>
					<input id="auth-username" bind:value={username} required placeholder="cth: alfarizi" class="w-full border-[3px] border-ink bg-white px-3 py-2.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-moss" />
				</div>
				<div>
					<label for="auth-password" class="mb-1.5 block font-silk text-xs">Password</label>
					<input id="auth-password" type="password" bind:value={password} required minlength={mode === 'signup' ? 4 : undefined} placeholder={mode === 'signup' ? 'Min. 4 karakter' : '••••••••'} class="w-full border-[3px] border-ink bg-white px-3 py-2.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-moss" />
				</div>
				{#if mode === 'signup'}
					<div>
						<div class="mb-2 font-silk text-xs">Pilih Pohon Awalmu</div>
						<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
							{#each treeTypes as type}
								<button type="button" onclick={() => (tree = type)} class="flex cursor-pointer flex-col items-center gap-1 border-[3px] border-ink p-2 {tree === type ? 'bg-moss/30 px-shadow-sm' : 'bg-white'}">
									<div class="relative flex h-10 w-10 items-end justify-center overflow-hidden">
										<img src={getPixelTreeAsset(type, 3)} alt="" class="pixel-art relative z-10 h-full w-full translate-y-[12%] object-contain object-bottom" />
										<div class="absolute inset-x-0 bottom-0 z-20 h-1 bg-mossDark"></div>
									</div>
									<span class="font-silk text-[10px] capitalize">{type}</span>
								</button>
							{/each}
						</div>
					</div>
					<button type="submit" class="px-btn mt-1 w-full bg-maple py-3.5 font-pixel text-xs font-bold text-ink hover:bg-mapleDark hover:text-parchment">BUAT AKUN & MULAI</button>
					<p class="text-center font-mono text-[11px] text-slateMid">
						Sudah punya akun? <button type="button" onclick={() => (mode = 'signin')} class="cursor-pointer font-bold underline">Sign In</button> atau
						<button type="button" onclick={onDemo} class="cursor-pointer font-bold text-mapleDark underline">Demo Langsung</button>.
					</p>
				{:else}
					<button type="submit" class="px-btn mt-1 w-full bg-moss py-3.5 font-pixel text-xs text-parchment hover:bg-mossLight">MASUK HUTAN</button>
					<p class="text-center font-mono text-[11px] text-slateMid">
						Belum punya akun? Klik tab <button type="button" onclick={() => (mode = 'signup')} class="cursor-pointer font-bold underline">Sign Up</button> atau
						<button type="button" onclick={onDemo} class="cursor-pointer font-bold text-mapleDark underline">Demo Langsung</button>.
					</p>
				{/if}
			</form>
		</div>
	</div>
</section>
