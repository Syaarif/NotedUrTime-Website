<script lang="ts">
	import { getPixelTreeAsset, type TreeType } from '#lib/store.ts';

	let {
		initialMode = 'signup',
		onLogin,
		onDemo,
		onBack
	}: {
		initialMode?: 'signin' | 'signup';
		onLogin: (email: string, name: string, username: string, password: string, tree: TreeType, mode: 'signin' | 'signup') => Promise<void>;
		onDemo: () => void;
		onBack: () => void;
	} = $props();

	let mode = $state<'signin' | 'signup'>('signup');
	let email = $state('');
	let name = $state('');
	let username = $state('');
	let password = $state('');
	let tree = $state<TreeType>('pine');
	let authError = $state('');
	let submitting = $state(false);
	const treeTypes: TreeType[] = ['pine', 'sakura', 'beringin', 'maple'];

	$effect(() => {
		mode = initialMode;
	});

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		const cleanEmail = email.trim();
		const cleanUsername = username.trim();
		if (!cleanEmail || !password || (mode === 'signup' && (!cleanUsername || !name.trim()))) return;
		authError = '';
		submitting = true;
		try {
			await onLogin(cleanEmail, name.trim(), cleanUsername, password, tree, mode);
		} catch (error) {
			authError = error instanceof Error ? error.message : 'Autentikasi gagal. Silakan coba lagi.';
		} finally {
			submitting = false;
		}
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
				<button onclick={() => { mode = 'signin'; authError = ''; }} class="px-btn bg-slateNight py-2.5 font-silk text-xs font-bold {mode === 'signin' ? 'text-parchment' : 'text-parchmentDark opacity-70'}">Sign In</button>
				<button onclick={() => { mode = 'signup'; authError = ''; }} class="px-btn bg-parchmentDark py-2.5 font-silk text-xs font-bold {mode === 'signup' ? 'text-ink' : 'text-slateMid opacity-70'}">Sign Up</button>
			</div>
			<form onsubmit={submit} class="flex flex-col gap-4">
				{#if authError}
					<p role="alert" class="border-2 border-mapleDark bg-maple/20 p-2 font-mono text-xs text-ink">{authError}</p>
				{/if}
				{#if mode === 'signup'}
					<div>
						<label for="signup-name" class="mb-1.5 block font-silk text-xs">Nama Lengkap</label>
						<input id="signup-name" bind:value={name} required placeholder="cth: Budi Santoso" class="w-full border-[3px] border-ink bg-white px-3 py-2.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-moss" />
					</div>
				{/if}
				<div>
					<label for="auth-email" class="mb-1.5 block font-silk text-xs">Email</label>
					<input id="auth-email" type="email" bind:value={email} required placeholder="nama@gmail.com" autocomplete="email" class="w-full border-[3px] border-ink bg-white px-3 py-2.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-moss" />
				</div>
				{#if mode === 'signup'}
					<div>
						<label for="auth-username" class="mb-1.5 block font-silk text-xs">Username</label>
						<input id="auth-username" bind:value={username} required placeholder="cth: alfarizi" autocomplete="username" class="w-full border-[3px] border-ink bg-white px-3 py-2.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-moss" />
					</div>
				{/if}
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
					<button type="submit" disabled={submitting} class="px-btn mt-1 w-full bg-maple py-3.5 font-pixel text-xs font-bold text-ink hover:bg-mapleDark hover:text-parchment disabled:cursor-wait disabled:opacity-60">{submitting ? 'MEMBUAT AKUN...' : 'BUAT AKUN & MULAI'}</button>
					<p class="text-center font-mono text-[11px] text-slateMid">
						Sudah punya akun? <button type="button" onclick={() => (mode = 'signin')} class="cursor-pointer font-bold underline">Sign In</button> atau
						<button type="button" onclick={onDemo} class="cursor-pointer font-bold text-mapleDark underline">Demo Langsung</button>.
					</p>
				{:else}
					<button type="submit" disabled={submitting} class="px-btn mt-1 w-full bg-moss py-3.5 font-pixel text-xs text-parchment hover:bg-mossLight disabled:cursor-wait disabled:opacity-60">{submitting ? 'MEMASUKI HUTAN...' : 'MASUK HUTAN'}</button>
					<p class="text-center font-mono text-[11px] text-slateMid">
						Belum punya akun? Klik tab <button type="button" onclick={() => (mode = 'signup')} class="cursor-pointer font-bold underline">Sign Up</button> atau
						<button type="button" onclick={onDemo} class="cursor-pointer font-bold text-mapleDark underline">Demo Langsung</button>.
					</p>
				{/if}
			</form>
		</div>
	</div>
</section>
