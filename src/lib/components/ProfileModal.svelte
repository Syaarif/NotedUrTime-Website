<script lang="ts">
	import { RANKS, getLevelProgress, getRankForLevel, renderPixelAvatarSVG, renderRankBadgeSVG, type UserState, type Task } from '#lib/store.ts';

	let {
		user,
		tasks,
		onClose,
		onReset,
		onLogout,
		onUpdateProfile
	}: {
		user: UserState;
		tasks: Task[];
		onClose: () => void;
		onReset: () => void;
		onLogout: () => void;
		onUpdateProfile: (profile: { displayName: string; username: string; avatarColor: string }) => Promise<void>;
	} = $props();

	let progress = $derived(getLevelProgress(user.totalXp));
	let rank = $derived(getRankForLevel(progress.level));
	function defaultAvatarColor(type: UserState['treeType']) {
		if (type === 'sakura') return '#e899a8';
		if (type === 'maple') return '#d97736';
		if (type === 'beringin') return '#68a378';
		return '#4a7c59';
	}
	let displayName = $state('');
	let username = $state('');
	let avatarColor = $state('#4a7c59');
	let savingProfile = $state(false);
	let profileError = $state('');
	let profileSuccess = $state('');
	$effect(() => {
		displayName = user.name;
		username = user.username;
		avatarColor = user.avatarColor ?? defaultAvatarColor(user.treeType);
	});
	const avatarColors = [
		{ name: 'Moss', value: '#4a7c59' },
		{ name: 'Sakura', value: '#e899a8' },
		{ name: 'Maple', value: '#d97736' },
		{ name: 'Diamond', value: '#4adede' },
		{ name: 'Gold', value: '#e6b422' },
		{ name: 'Silver', value: '#c0c8d4' }
	];

	async function saveProfile(event: SubmitEvent) {
		event.preventDefault();
		const cleanDisplayName = displayName.trim();
		const cleanUsername = username.trim().toLowerCase();
		if (!cleanDisplayName) {
			profileError = 'Nama lengkap tidak boleh kosong.';
			profileSuccess = '';
			return;
		}
		if (!cleanUsername || /\s/.test(cleanUsername) || !/^[a-z0-9._-]+$/.test(cleanUsername)) {
			profileError = 'Username wajib diisi, huruf kecil, tanpa spasi, dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.';
			profileSuccess = '';
			return;
		}

		profileError = '';
		profileSuccess = '';
		savingProfile = true;
		try {
			await onUpdateProfile({ displayName: cleanDisplayName, username: cleanUsername, avatarColor });
			displayName = cleanDisplayName;
			username = cleanUsername;
			profileSuccess = 'Perubahan profil berhasil disimpan.';
		} catch (error) {
			profileError = error instanceof Error ? error.message : 'Profil gagal diperbarui. Silakan coba lagi.';
		} finally {
			savingProfile = false;
		}
	}
</script>

<div class="fixed inset-0 z-[90] flex items-center justify-center bg-ink/80 p-4" role="presentation" onclick={(event) => event.target === event.currentTarget && onClose()}>
	<div class="anim-pop px-shadow-lg max-h-[90vh] w-full max-w-lg overflow-y-auto border-4 border-ink bg-parchment p-5 text-ink sm:p-6" role="dialog" aria-modal="true" aria-labelledby="profile-heading">
		<div class="mb-4 flex items-center justify-between border-b-[3px] border-ink pb-3">
			<h2 id="profile-heading" class="font-pixel text-xs sm:text-sm">PROFIL PETUALANG</h2>
			<button onclick={onClose} aria-label="Tutup profil" class="px-btn flex h-7 w-7 items-center justify-center bg-maple font-pixel text-[10px] text-ink">X</button>
		</div>
		<div class="mb-4 flex items-center gap-4 border-[3px] border-ink bg-white p-4">
			<div class="flex h-16 w-16 shrink-0 items-center justify-center border-[3px] border-ink bg-slateNight">{@html renderPixelAvatarSVG(user.avatarColor ?? defaultAvatarColor(user.treeType))}</div>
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
		<form onsubmit={saveProfile} class="mb-5 space-y-3 border-[3px] border-ink bg-parchmentDark p-3">
			<h3 class="font-silk text-xs font-bold">Edit Profil</h3>
			<div>
				<label for="profile-display-name" class="mb-1 block font-silk text-[11px]">Nama Lengkap</label>
				<input id="profile-display-name" bind:value={displayName} required maxlength="80" autocomplete="name" class="w-full border-[3px] border-ink bg-white px-2.5 py-2 font-mono text-xs text-ink focus:outline-none focus:ring-2 focus:ring-moss" />
			</div>
			<div>
				<label for="profile-username" class="mb-1 block font-silk text-[11px]">Username</label>
				<input
					id="profile-username"
					value={username}
					oninput={(event) => (username = event.currentTarget.value.toLowerCase().replace(/\s/g, ''))}
					required
					maxlength="30"
					autocomplete="username"
					class="w-full border-[3px] border-ink bg-white px-2.5 py-2 font-mono text-xs text-ink focus:outline-none focus:ring-2 focus:ring-moss"
				/>
			</div>
			<div>
				<span class="mb-1.5 block font-silk text-[11px]">Warna Avatar</span>
				<div class="flex flex-wrap items-center gap-2">
					<div class="flex h-10 w-10 items-center justify-center border-[3px] border-ink bg-slateNight">{@html renderPixelAvatarSVG(avatarColor)}</div>
					{#each avatarColors as color}
						<button
							type="button"
							aria-label={`Pilih warna ${color.name}`}
							aria-pressed={avatarColor === color.value}
							title={color.name}
							onclick={() => (avatarColor = color.value)}
							class="h-8 w-8 cursor-pointer border-[3px] border-ink {avatarColor === color.value ? 'ring-2 ring-ink ring-offset-2' : ''}"
							style:background-color={color.value}
						></button>
					{/each}
				</div>
			</div>
			{#if profileError}
				<p role="alert" class="border-2 border-mapleDark bg-maple/20 p-2 font-mono text-[11px] text-ink">{profileError}</p>
			{/if}
			{#if profileSuccess}
				<p role="status" class="border-2 border-mossDark bg-moss/20 p-2 font-mono text-[11px] text-ink">{profileSuccess}</p>
			{/if}
			<button type="submit" disabled={savingProfile} class="px-btn w-full bg-moss px-3 py-2.5 font-silk text-xs font-bold text-parchment disabled:cursor-wait disabled:opacity-60">
				{savingProfile ? 'MENYIMPAN...' : 'Simpan Perubahan'}
			</button>
		</form>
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
