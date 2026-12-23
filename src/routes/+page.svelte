<script lang="ts">
	import { onMount } from 'svelte';
	import Splash from '#lib/components/Splash.svelte';
	import Landing from '#lib/components/Landing.svelte';
	import Auth from '#lib/components/Auth.svelte';
	import Navbar from '#lib/components/Navbar.svelte';
	import FriendList from '#lib/components/FriendList.svelte';
	import ProfileModal from '#lib/components/ProfileModal.svelte';
	import {
		DEFAULT_FRIENDS,
		DEFAULT_TASKS,
		SMART_REPLIES,
		STORAGE_KEY,
		TREE_STAGES,
		getLevelProgress,
		getRankForLevel,
		getTreeStageForLevel,
		renderPixelAvatarSVG,
		renderPixelTreeSVG,
		type Friend,
		type Task,
		type TaskFilter,
		type TaskTag,
		type TreeType,
		type UserState
	} from '#lib/store.ts';

	type Screen = 'splash' | 'landing' | 'auth' | 'home';
	type Tab = 'quests' | 'tree' | 'friends';
	type AppState = {
		isLoggedIn: boolean;
		user: UserState;
		tasks: Task[];
		friends: Friend[];
		activeFriendId: string | null;
		taskFilter: TaskFilter;
		starterTreeChoice: TreeType;
	};
	type FloatText = { id: number; text: string; x: number; y: number; color: string };
	type Toast = { id: number; message: string; classes: string };

	function makeInitialState(): AppState {
		return {
			isLoggedIn: false,
			user: { name: 'Petualang', username: 'petualang', totalXp: 65, treeType: 'pine', streak: 3 },
			tasks: DEFAULT_TASKS.map((task) => ({ ...task })),
			friends: DEFAULT_FRIENDS.map((friend) => ({
				...friend,
				recentQuests: [...friend.recentQuests],
				chats: friend.chats.map((chat) => ({ ...chat }))
			})),
			activeFriendId: 'f-alfarizi',
			taskFilter: 'all',
			starterTreeChoice: 'pine'
		};
	}

	let screen = $state<Screen>('splash');
	let authMode = $state<'signin' | 'signup'>('signup');
	let appState = $state<AppState>(makeInitialState());
	let activeTab = $state<Tab>('quests');
	let taskModalOpen = $state(false);
	let editingTaskId = $state<string | null>(null);
	let profileModalOpen = $state(false);
	let levelUpModalOpen = $state(false);
	let friendProfile = $state<Friend | null>(null);
	let newLevel = $state(1);
	let toasts = $state<Toast[]>([]);
	let floatTexts = $state<FloatText[]>([]);
	let taskForm = $state({
		title: '',
		start: '09:00',
		end: '10:00',
		tag: 'Belajar' as TaskTag,
		xp: 35
	});
	let nextEffectId = 0;
	let activeFriend = $derived(appState.friends.find((friend) => friend.id === appState.activeFriendId) ?? appState.friends[0] ?? null);
	let progress = $derived(getLevelProgress(appState.user.totalXp));
	let rank = $derived(getRankForLevel(progress.level));
	let treeStage = $derived(getTreeStageForLevel(progress.level));
	let visibleTasks = $derived(
		appState.tasks.filter((task) => appState.taskFilter === 'all' || (appState.taskFilter === 'active' ? !task.done : task.done))
	);
	let doneCount = $derived(appState.tasks.filter((task) => task.done).length);
	let dateLabel = $derived(new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
	let selectedFriendStage = $derived(friendProfile ? getTreeStageForLevel(friendProfile.level) : null);

	onMount(() => {
		try {
			const saved = localStorage.getItem(STORAGE_KEY);
			if (saved) {
				const parsed = JSON.parse(saved) as Partial<AppState>;
				if (parsed.user && typeof parsed.user.totalXp === 'number') {
					appState = {
						...appState,
						...parsed,
						user: { ...appState.user, ...parsed.user },
						tasks: Array.isArray(parsed.tasks) ? parsed.tasks : appState.tasks,
						friends: Array.isArray(parsed.friends) ? parsed.friends : appState.friends
					};
				}
			}
		} catch (error) {
			console.warn('Gagal memuat localStorage:', error);
		}
	});

	function saveState() {
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
		} catch (error) {
			console.warn('Gagal menyimpan localStorage:', error);
		}
	}

	function finishSplash() {
		screen = appState.isLoggedIn ? 'home' : 'landing';
	}

	function goToAuth(mode: 'signin' | 'signup') {
		authMode = mode;
		screen = 'auth';
		window.scrollTo({ top: 0, behavior: 'instant' });
	}

	function handleLogin(name: string, username: string, tree: TreeType, mode: 'signin' | 'signup') {
		if (mode === 'signup') {
			appState.user = { name, username, totalXp: 0, treeType: tree, streak: 1 };
			appState.starterTreeChoice = tree;
		} else {
			appState.user.username = username;
			if (appState.user.name === 'Petualang') appState.user.name = username.charAt(0).toUpperCase() + username.slice(1);
		}
		appState.isLoggedIn = true;
		saveState();
		screen = 'home';
		showToast(mode === 'signup' ? `Akun dibuat! Rawat pohon ${appState.user.treeType.toUpperCase()} pertamamu.` : `Selamat datang kembali, ${appState.user.name}!`);
	}

	function enterDemo() {
		appState.isLoggedIn = true;
		if (appState.user.name === 'Petualang') {
			appState.user.name = 'Budi Santoso';
			appState.user.username = 'budi_demo';
			appState.user.totalXp = 140;
		}
		saveState();
		screen = 'home';
		showToast('Masuk dalam mode Demo!');
	}

	function showToast(message: string, classes = 'bg-moss text-parchment') {
		const id = ++nextEffectId;
		toasts = [...toasts, { id, message, classes }];
		setTimeout(() => {
			toasts = toasts.filter((toast) => toast.id !== id);
		}, 2860);
	}

	function spawnFloatingText(text: string, x: number, y: number, color: string) {
		const id = ++nextEffectId;
		floatTexts = [...floatTexts, { id, text, x, y, color }];
		setTimeout(() => {
			floatTexts = floatTexts.filter((item) => item.id !== id);
		}, 1150);
	}

	function awardXp(amount: number, x = window.innerWidth / 2, y = window.innerHeight / 2) {
		const before = getLevelProgress(appState.user.totalXp);
		appState.user.totalXp = Math.max(0, appState.user.totalXp + amount);
		const after = getLevelProgress(appState.user.totalXp);
		saveState();
		if (amount > 0) spawnFloatingText(`+${amount} XP`, x, y, '#68a378');
		if (after.level > before.level) {
			newLevel = after.level;
			levelUpModalOpen = true;
		}
	}

	function pokeTree(event: MouseEvent) {
		spawnFloatingText('♥ +Semangat!', event.clientX, event.clientY, '#e899a8');
	}

	function changeTreeType(type: TreeType) {
		appState.user.treeType = type;
		saveState();
		showToast(`Jenis pohon diubah ke ${type.toUpperCase()}!`);
	}

	function openAddTask() {
		editingTaskId = null;
		taskForm = { title: '', start: '09:00', end: '10:00', tag: 'Belajar', xp: 35 };
		taskModalOpen = true;
	}

	function openEditTask(task: Task) {
		editingTaskId = task.id;
		taskForm = { title: task.title, start: task.start, end: task.end, tag: task.tag, xp: task.xp };
		taskModalOpen = true;
	}

	function saveTask(event: SubmitEvent) {
		event.preventDefault();
		const title = taskForm.title.trim();
		if (!title) return;
		if (editingTaskId) {
			const target = appState.tasks.find((task) => task.id === editingTaskId);
			if (target) Object.assign(target, { ...taskForm, title });
			showToast('Jadwal berhasil diperbarui.');
		} else {
			appState.tasks.unshift({ ...taskForm, title, id: crypto.randomUUID(), done: false });
			showToast('Jadwal baru ditambahkan!');
		}
		saveState();
		taskModalOpen = false;
	}

	function toggleTask(task: Task, event: MouseEvent) {
		task.done = !task.done;
		const button = event.currentTarget as HTMLElement;
		const rect = button.getBoundingClientRect();
		if (task.done) {
			awardXp(task.xp, rect.left + 10, rect.top);
			showToast(`Quest selesai! +${task.xp} XP untuk pohonmu.`);
		} else {
			awardXp(-task.xp, rect.left, rect.top);
		}
		saveState();
	}

	function deleteTask(task: Task) {
		appState.tasks = appState.tasks.filter((item) => item.id !== task.id);
		saveState();
		showToast('Jadwal dihapus.', 'bg-slateMid text-parchment');
	}

	function handleSendChat(friendId: string, text: string) {
		const friend = appState.friends.find((item) => item.id === friendId);
		if (!friend) return;
		friend.chats.push({ from: 'me', text, time: new Date().toTimeString().slice(0, 5) });
		saveState();
		setTimeout(() => {
			const current = appState.friends.find((item) => item.id === friendId);
			if (!current) return;
			const reply = SMART_REPLIES[Math.floor(Math.random() * SMART_REPLIES.length)];
			current.chats.push({ from: 'them', text: reply, time: new Date().toTimeString().slice(0, 5) });
			saveState();
		}, 900);
	}

	function addFriend(username: string) {
		const cleanUsername = username.toLowerCase();
		if (appState.friends.some((friend) => friend.username === cleanUsername)) {
			showToast('Teman dengan username itu sudah ada.', 'bg-maple text-ink');
			return;
		}
		const name = cleanUsername.charAt(0).toUpperCase() + cleanUsername.slice(1);
		const colors = ['#4a7c59', '#e899a8', '#d97736', '#4adede'];
		const types: TreeType[] = ['pine', 'sakura', 'maple'];
		const friend: Friend = {
			id: `f-${crypto.randomUUID()}`,
			name,
			username: cleanUsername,
			level: Math.floor(Math.random() * 8) + 1,
			treeType: types[Math.floor(Math.random() * types.length)],
			online: true,
			color: colors[Math.floor(Math.random() * colors.length)],
			recentQuests: ['Baru bergabung di NotedUrTime!'],
			chats: [{ from: 'them', text: `Halo! Salam kenal, aku ${name}.`, time: new Date().toTimeString().slice(0, 5) }]
		};
		appState.friends.unshift(friend);
		appState.activeFriendId = friend.id;
		saveState();
		showToast(`${name} ditambahkan ke daftar teman!`);
	}

	function logout() {
		profileModalOpen = false;
		appState.isLoggedIn = false;
		saveState();
		screen = 'landing';
		showToast('Berhasil keluar akun.', 'bg-slateMid text-parchment');
	}

	function resetDemoData() {
		appState = makeInitialState();
		appState.isLoggedIn = true;
		appState.user = { name: 'Budi Santoso', username: 'budi_demo', totalXp: 65, treeType: 'pine', streak: 1 };
		saveState();
		profileModalOpen = false;
		showToast('Data demo di-reset ke awal.', 'bg-maple text-ink');
	}
</script>

<svelte:head>
	<title>NotedUrTime — Grow Your Forest, Master Your Time</title>
	<meta name="description" content="Ubah jadwal harian menjadi quest, kumpulkan XP, tumbuhkan pohon virtual, dan capai rank bersama teman." />
</svelte:head>

{#if screen === 'splash'}
	<Splash onDone={finishSplash} />
{:else if screen === 'landing'}
	<Landing onStart={goToAuth} onDemo={enterDemo} />
{:else if screen === 'auth'}
	<Auth initialMode={authMode} onLogin={handleLogin} onDemo={enterDemo} onBack={() => (screen = 'landing')} />
{:else}
	<div class="min-h-screen bg-slateNight bg-pixel-grid text-parchment">
		<Navbar user={appState.user} {rank} level={progress.level} {activeTab} onTabChange={(tab) => (activeTab = tab)} onOpenProfile={() => (profileModalOpen = true)} />
		<main class="mx-auto w-full max-w-7xl flex-1 px-3 py-6 sm:px-6">
			{#if activeTab === 'quests'}
				<div class="anim-screen grid grid-cols-1 gap-6 lg:grid-cols-12">
					<section class="flex flex-col gap-5 lg:col-span-8">
						<div class="px-card flex flex-col justify-between gap-4 bg-slateMid p-4 sm:flex-row sm:items-center sm:p-5">
							<div>
								<h1 class="font-pixel text-sm text-parchment sm:text-base">JADWAL HARI INI</h1>
								<p class="mt-1 font-mono text-xs text-parchmentDark">{dateLabel}</p>
							</div>
							<div class="flex items-center gap-3">
								<div class="border-2 border-ink bg-slateDeep px-3 py-1.5 font-mono text-xs">
									<span class="text-parchmentDark">Selesai:</span><span class="ml-1 font-bold text-mossLight">{doneCount}/{appState.tasks.length}</span>
								</div>
								<button onclick={openAddTask} class="px-btn bg-maple px-3.5 py-2 font-silk text-xs font-bold text-ink">+ Tambah Jadwal</button>
							</div>
						</div>
						<div class="flex flex-wrap items-center gap-2">
							{#each [{ id: 'all', label: 'Semua' }, { id: 'active', label: 'Aktif' }, { id: 'done', label: 'Selesai' }] as filter}
								<button onclick={() => (appState.taskFilter = filter.id as TaskFilter)} class="px-btn px-3 py-1.5 font-silk text-xs {appState.taskFilter === filter.id ? 'bg-parchment font-bold text-ink' : 'bg-slateMid text-parchment'}">{filter.label}</button>
							{/each}
						</div>
						<div class="flex flex-col gap-3">
							{#each visibleTasks as task (task.id)}
								<article class="px-card flex items-center justify-between gap-3 p-4 {task.done ? 'bg-slateDeep/80 opacity-80' : 'bg-slateMid'}">
									<div class="flex min-w-0 flex-1 items-start gap-3">
										<button onclick={(event) => toggleTask(task, event)} aria-label={task.done ? 'Tandai belum selesai' : 'Tandai selesai'} class="mt-0.5 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center border-[3px] border-ink font-pixel text-xs transition-colors {task.done ? 'bg-mossLight text-ink' : 'bg-slateNight text-transparent'}">✓</button>
										<div class="min-w-0 flex-1">
											<h2 class="truncate font-silk text-sm {task.done ? 'text-parchmentDark line-through' : 'text-parchment'}">{task.title}</h2>
											<div class="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[11px]">
												<span class="text-parchmentDark">{task.start} - {task.end}</span>
												<span class="border border-ink px-1.5 py-0.5 text-[10px] font-bold {task.tag === 'Belajar' ? 'bg-moss text-parchment' : task.tag === 'Kerja' ? 'bg-maple text-ink' : task.tag === 'Olahraga' ? 'bg-diamond text-ink' : task.tag === 'Pribadi' ? 'bg-sakura text-ink' : 'bg-gold text-ink'}">{task.tag}</span>
												<span class="font-bold text-mossLight">+{task.xp} XP</span>
											</div>
										</div>
									</div>
									<div class="flex shrink-0 items-center gap-1.5">
										<button onclick={() => openEditTask(task)} title="Edit" class="px-btn bg-parchment px-2 py-1.5 font-silk text-[10px] text-ink">Edit</button>
										<button onclick={() => deleteTask(task)} title="Hapus" class="px-btn bg-mapleDark px-2 py-1.5 font-silk text-[10px] text-parchment">×</button>
									</div>
								</article>
							{:else}
								<div class="px-card bg-slateDeep p-8 text-center">
									<p class="font-silk text-sm text-parchmentDark">Belum ada jadwal di kategori ini.</p>
									<button onclick={openAddTask} class="px-btn mt-4 bg-moss px-4 py-2 font-silk text-xs text-parchment">+ Buat Jadwal Pertama</button>
								</div>
							{/each}
						</div>
					</section>
					<aside class="flex flex-col gap-5 lg:col-span-4">
						<div class="px-card relative flex flex-col items-center bg-slateDeep p-5 text-center">
							{#if floatTexts.length > 0}
								{#each floatTexts as floating (floating.id)}
									<div class="anim-xp-float fixed z-[120] font-pixel text-sm drop-shadow-[2px_2px_0_#11151f] sm:text-base" style:left="{floating.x}px" style:top="{floating.y}px" style:color={floating.color}>{floating.text}</div>
								{/each}
							{/if}
							<div class="mb-3 flex w-full items-center justify-between">
								<span class="font-silk text-xs uppercase text-mossLight">// Pohonmu</span>
								<span class="border-2 border-ink bg-moss px-2 py-0.5 font-silk text-[10px] text-parchment">{treeStage.name}</span>
							</div>
							<button onclick={pokeTree} title="Klik pohon untuk menyapa!" class="relative flex h-56 w-full cursor-pointer items-end justify-center overflow-hidden border-[3px] border-ink bg-slateNight transition-colors hover:bg-slateMid/50">
								<div class="anim-sway relative z-10 flex h-44 w-44 items-end justify-center pb-2">{@html renderPixelTreeSVG(appState.user.treeType, treeStage.stage)}</div>
								<div class="absolute inset-x-0 bottom-0 h-5 border-t-[3px] border-ink bg-mossDark"></div>
							</button>
							<div class="mt-4 w-full text-left">
								<div class="mb-1.5 flex items-center justify-between font-mono text-xs">
									<span class="font-bold text-parchment">Level {progress.level}</span><span class="text-parchmentDark">{progress.currentXp} / {progress.nextXp} XP</span>
								</div>
								<div class="h-5 w-full border-[3px] border-ink bg-slateNight p-0.5"><div class="h-full bg-mossLight transition-all duration-500" style:width="{progress.pct}%"></div></div>
								<p class="mt-2 font-mono text-[11px] text-parchmentDark">Selesaikan jadwal untuk memberi nutrisi XP pada pohonmu.</p>
							</div>
							<div class="mt-4 flex w-full items-center justify-between gap-2 border-t-2 border-slateLight pt-4">
								<span class="font-silk text-[10px] text-parchmentDark">Jenis:</span>
								<div class="flex gap-1.5">
									{#each ['pine', 'sakura', 'maple'] as option}
										<button onclick={() => changeTreeType(option as TreeType)} class="cursor-pointer border-2 border-ink px-2 py-1 font-silk text-[10px] {appState.user.treeType === option ? 'bg-moss text-parchment' : 'bg-slateNight text-parchmentDark'}">{option}</button>
									{/each}
								</div>
							</div>
						</div>
					</aside>
				</div>
			{:else if activeTab === 'tree'}
				<div class="anim-screen flex flex-col gap-6">
					<section class="px-card flex flex-col items-center gap-8 bg-slateDeep p-5 sm:p-8 lg:flex-row">
						<button onclick={pokeTree} class="px-shadow relative flex h-80 w-full cursor-pointer items-end justify-center overflow-hidden border-4 border-ink bg-slateNight sm:h-96 lg:w-1/2">
							<div class="absolute right-8 top-6 h-10 w-10 border-[3px] border-ink bg-parchment"></div>
							<div class="absolute left-10 top-10 h-2 w-2 bg-parchment"></div><div class="absolute left-28 top-20 h-1.5 w-1.5 bg-sakura"></div>
							<div class="absolute right-32 top-14 h-2 w-2 bg-mossLight"></div>
							<div class="anim-sway relative z-10 flex h-64 w-64 items-end justify-center pb-6 sm:h-72 sm:w-72">{@html renderPixelTreeSVG(appState.user.treeType, treeStage.stage)}</div>
							<div class="absolute inset-x-0 bottom-0 flex h-10 items-center justify-around border-t-4 border-ink bg-mossDark px-4">
								<div class="h-2 w-3 bg-mossLight"></div><div class="h-2 w-2 bg-parchment/40"></div><div class="h-2 w-4 bg-mossLight"></div>
							</div>
						</button>
						<div class="flex w-full flex-col gap-4 lg:w-1/2">
							<div>
								<span class="font-silk text-xs uppercase text-mossLight">// SANCTUARY HUTAN</span>
								<h1 class="mt-1 font-pixel text-lg text-parchment sm:text-xl">Pohon {appState.user.treeType[0].toUpperCase() + appState.user.treeType.slice(1)}</h1>
								<p class="mt-2 text-sm text-parchmentDark">Tahap saat ini: <strong class="text-parchment">{treeStage.name}</strong> — {treeStage.desc}</p>
							</div>
							<div class="border-[3px] border-ink bg-slateMid p-4">
								<div class="mb-2 flex justify-between font-mono text-xs"><span>Total XP Terkumpul</span><span class="font-bold text-gold">{appState.user.totalXp} XP</span></div>
								<div class="h-5 w-full border-[3px] border-ink bg-slateNight p-0.5"><div class="h-full bg-maple transition-all duration-500" style:width="{progress.pct}%"></div></div>
								<div class="mt-2 flex justify-between font-mono text-[11px] text-parchmentDark"><span>Level {progress.level}</span><span>{progress.nextXp - progress.currentXp} XP lagi menuju Level {progress.level + 1}</span></div>
							</div>
							<div>
								<span class="mb-2 block font-silk text-xs text-parchmentDark">Ganti Spesies Pohon:</span>
								<div class="grid grid-cols-3 gap-3">
									{#each ['pine', 'sakura', 'maple'] as option}
										<button onclick={() => changeTreeType(option as TreeType)} class="px-btn bg-slateMid py-2.5 font-silk text-xs {appState.user.treeType === option ? 'bg-moss text-parchment' : 'text-parchment'}">{option}</button>
									{/each}
								</div>
							</div>
						</div>
					</section>
					<section class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
						{#each TREE_STAGES as stage}
							<article class="px-card flex flex-col items-center gap-2 p-4 text-center {progress.level >= stage.minLevel ? 'bg-slateMid' : 'bg-slateDeep opacity-60'}">
								<div class="flex h-20 w-20 items-end justify-center">{@html renderPixelTreeSVG(appState.user.treeType, stage.stage)}</div>
								<div class="font-silk text-xs font-bold text-parchment">{stage.name}</div>
								<div class="font-mono text-[10px] {progress.level >= stage.minLevel ? 'text-mossLight' : 'text-parchmentDark'}">{progress.level >= stage.minLevel ? 'TERBUKA' : `Lv.${stage.minLevel}`}</div>
							</article>
						{/each}
					</section>
				</div>
			{:else}
				<FriendList friends={appState.friends} activeFriendId={appState.activeFriendId} onSelect={(id) => (appState.activeFriendId = id)} onViewProfile={(friend) => (friendProfile = friend)} onSendChat={handleSendChat} onAddFriend={addFriend} />
			{/if}
		</main>

		{#if toasts.length}
			<div class="pointer-events-none fixed bottom-5 right-5 z-[130] flex w-full max-w-xs flex-col gap-3">
				{#each toasts as toast (toast.id)}
					<div class="anim-pop px-card pointer-events-auto flex items-center justify-between gap-2 p-3 font-silk text-xs {toast.classes}">{toast.message}</div>
				{/each}
			</div>
		{/if}
		{#if profileModalOpen}
			<ProfileModal user={appState.user} tasks={appState.tasks} onClose={() => (profileModalOpen = false)} onReset={resetDemoData} onLogout={logout} />
		{/if}
		{#if taskModalOpen}
			<div class="fixed inset-0 z-[90] flex items-center justify-center bg-ink/80 p-4">
				<div class="anim-pop px-shadow-lg w-full max-w-md border-4 border-ink bg-parchment p-5 text-ink sm:p-6" role="dialog" aria-modal="true" aria-labelledby="task-modal-title">
					<div class="mb-4 flex items-center justify-between border-b-[3px] border-ink pb-3">
						<h2 id="task-modal-title" class="font-pixel text-xs sm:text-sm">{editingTaskId ? 'EDIT JADWAL' : 'TAMBAH JADWAL'}</h2>
						<button onclick={() => (taskModalOpen = false)} aria-label="Tutup" class="px-btn flex h-7 w-7 items-center justify-center bg-maple font-pixel text-[10px] text-ink">X</button>
					</div>
					<form onsubmit={saveTask} class="flex flex-col gap-3.5">
						<div>
							<label for="task-title" class="mb-1 block font-silk text-xs">Judul Tugas / Quest</label>
							<input id="task-title" bind:value={taskForm.title} required placeholder="cth: Belajar Algoritma 1 jam" class="w-full border-[3px] border-ink bg-white px-3 py-2 font-mono text-sm focus:outline-none" />
						</div>
						<div class="grid grid-cols-2 gap-3">
							<div><label for="task-start" class="mb-1 block font-silk text-xs">Jam Mulai</label><input id="task-start" type="time" bind:value={taskForm.start} required class="w-full border-[3px] border-ink bg-white px-2 py-2 font-mono text-sm" /></div>
							<div><label for="task-end" class="mb-1 block font-silk text-xs">Jam Selesai</label><input id="task-end" type="time" bind:value={taskForm.end} required class="w-full border-[3px] border-ink bg-white px-2 py-2 font-mono text-sm" /></div>
						</div>
						<div class="grid grid-cols-2 gap-3">
							<div>
								<label for="task-tag" class="mb-1 block font-silk text-xs">Kategori</label>
								<select id="task-tag" bind:value={taskForm.tag} class="w-full border-[3px] border-ink bg-white px-2 py-2 font-mono text-sm">
									<option>Belajar</option><option>Kerja</option><option>Olahraga</option><option>Pribadi</option><option>Kreatif</option>
								</select>
							</div>
							<div>
								<label for="task-xp" class="mb-1 block font-silk text-xs">Reward XP</label>
								<select id="task-xp" bind:value={taskForm.xp} class="w-full border-[3px] border-ink bg-white px-2 py-2 font-mono text-sm">
									<option value={20}>+20 XP (Ringan)</option><option value={35}>+35 XP (Sedang)</option><option value={50}>+50 XP (Berat)</option><option value={80}>+80 XP (Boss Quest)</option>
								</select>
							</div>
						</div>
						<button type="submit" class="px-btn mt-2 bg-moss py-3 font-pixel text-xs text-parchment">SIMPAN JADWAL</button>
					</form>
				</div>
			</div>
		{/if}
		{#if friendProfile && selectedFriendStage}
			<div class="fixed inset-0 z-[95] flex items-center justify-center bg-ink/80 p-4">
				<div class="anim-pop px-shadow-lg max-h-[90vh] w-full max-w-md overflow-y-auto border-4 border-ink bg-parchment p-5 text-ink sm:p-6" role="dialog" aria-modal="true" aria-labelledby="friend-profile-title">
					<div class="mb-4 flex items-center justify-between border-b-[3px] border-ink pb-3">
						<h2 id="friend-profile-title" class="font-pixel text-xs sm:text-sm">PROFIL TEMAN</h2>
						<button onclick={() => (friendProfile = null)} aria-label="Tutup profil teman" class="px-btn flex h-7 w-7 items-center justify-center bg-maple font-pixel text-[10px] text-ink">X</button>
					</div>
					<div class="mb-4 flex items-center gap-4 border-[3px] border-ink bg-white p-4">
						<div class="flex h-14 w-14 shrink-0 items-center justify-center border-[3px] border-ink">{@html renderPixelAvatarSVG(friendProfile.color)}</div>
						<div>
							<h3 class="font-pixel text-sm text-ink">{friendProfile.name}</h3>
							<p class="font-mono text-xs text-slateMid">@{friendProfile.username}</p>
							<div class="mt-2 flex items-center gap-2">
								<span class="inline-flex items-center gap-1 border-2 border-ink px-2 py-0.5 font-silk text-[10px] font-bold" style:background-color={getRankForLevel(friendProfile.level).color}>{getRankForLevel(friendProfile.level).name}</span>
								<span class="border-2 border-ink bg-slateNight px-2 py-0.5 font-mono text-[10px] font-bold text-parchment">Lv.{friendProfile.level}</span>
							</div>
						</div>
					</div>
					<div class="mb-4 flex items-center justify-between gap-4 border-[3px] border-ink bg-slateNight p-4">
						<div>
							<span class="font-silk text-[10px] text-mossLight">POHON {friendProfile.treeType.toUpperCase()}</span>
							<div class="mt-1 font-pixel text-xs text-parchment">{selectedFriendStage.name}</div>
							<p class="mt-1 font-mono text-[10px] text-parchmentDark">{selectedFriendStage.desc}</p>
						</div>
						<div class="anim-sway flex h-20 w-20 shrink-0 items-end justify-center">{@html renderPixelTreeSVG(friendProfile.treeType, selectedFriendStage.stage)}</div>
					</div>
					<div>
						<h3 class="mb-2 font-silk text-xs font-bold">Quest Terakhir Diselesaikan:</h3>
						<ul class="flex flex-col gap-1.5">
							{#each friendProfile.recentQuests as quest}
								<li class="flex items-center gap-2 border-2 border-ink bg-white px-3 py-1.5 font-mono text-xs"><span class="font-bold text-moss">✓</span>{quest}</li>
							{/each}
						</ul>
					</div>
				</div>
			</div>
		{/if}
		{#if levelUpModalOpen}
			<div class="fixed inset-0 z-[110] flex items-center justify-center bg-ink/85 p-4">
				<div class="anim-pop px-shadow-lg w-full max-w-sm border-4 border-ink bg-gold p-6 text-center text-ink" role="dialog" aria-modal="true" aria-labelledby="levelup-title">
					<div class="mb-2 font-pixel text-xs">SELAMAT!</div>
					<h2 id="levelup-title" class="mb-3 font-pixel text-2xl">LEVEL UP!</h2>
					<div class="mb-4 border-[3px] border-ink bg-parchment p-4">
						<p class="font-silk text-sm font-bold">Sekarang Level {newLevel}</p>
						<p class="mt-1 font-mono text-xs text-slateMid">Rank: <span class="font-bold text-ink">{getRankForLevel(newLevel).name}</span></p>
					</div>
					<button onclick={() => (levelUpModalOpen = false)} class="px-btn w-full bg-slateNight py-3 font-pixel text-xs text-parchment">LANJUTKAN</button>
				</div>
			</div>
		{/if}
	</div>
{/if}
