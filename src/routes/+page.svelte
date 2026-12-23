<script lang="ts">
	import { onMount } from 'svelte';
	import type { RealtimeChannel } from '@supabase/supabase-js';
	import Splash from '#lib/components/Splash.svelte';
	import Landing from '#lib/components/Landing.svelte';
	import Auth from '#lib/components/Auth.svelte';
	import Navbar from '#lib/components/Navbar.svelte';
	import FriendList from '#lib/components/FriendList.svelte';
	import ProfileModal from '#lib/components/ProfileModal.svelte';
	import { supabase } from '#lib/supabase.ts';
	import {
		DEFAULT_FRIENDS,
		DEFAULT_TASKS,
		SMART_REPLIES,
		STORAGE_KEY,
		TREE_STAGES,
		getCategoryIcon,
		getLevelProgress,
		getPixelTreeAsset,
		getRankForLevel,
		getTreeStageForLevel,
		getXpRequiredForLevel,
		renderPixelAvatarSVG,
		type Friend,
		type ForestTree,
		type CompletedQuest,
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
		authMode: 'none' | 'demo' | 'supabase';
		user: UserState;
		tasks: Task[];
		friends: Friend[];
		forest: ForestTree[];
		activeFriendId: string | null;
		taskFilter: TaskFilter;
		starterTreeChoice: TreeType;
	};
	type FloatText = { id: number; text: string; x: number; y: number; color: string };
	type Toast = { id: number; message: string; classes: string };
	type CompletionBurst = { id: number; x: number; y: number };
	const taskTags: TaskTag[] = ['Baca', 'Belajar', 'Ibadah', 'Istirahat', 'Kerja', 'Makan', 'Olahraga', 'Lainnya', 'Pribadi', 'Kreatif'];
	const forestTreeTypes: TreeType[] = ['pine', 'sakura', 'beringin', 'maple'];
	const statusLegend = [
		{ id: 'status_belum', label: 'Belum' },
		{ id: 'status_sebagian', label: 'Sebagian' },
		{ id: 'status_selesai', label: 'Selesai' },
		{ id: 'status_dilewati', label: 'Dilewati' }
	];
	const maxTreeXp = getXpRequiredForLevel(TREE_STAGES[TREE_STAGES.length - 1].minLevel);
	const categoryClasses: Record<TaskTag, string> = {
		Baca: 'bg-parchment text-ink',
		Belajar: 'bg-moss text-parchment',
		Ibadah: 'bg-gold text-ink',
		Istirahat: 'bg-diamond text-ink',
		Kerja: 'bg-maple text-ink',
		Lainnya: 'bg-slateLight text-parchment',
		Makan: 'bg-sakura text-ink',
		Olahraga: 'bg-diamond text-ink',
		Pribadi: 'bg-sakura text-ink',
		Kreatif: 'bg-gold text-ink'
	};

	function createForestTree(
		type: TreeType,
		xp: number,
		id: string = crypto.randomUUID(),
		completedQuests: CompletedQuest[] = [],
		maxedAt?: string
	): ForestTree {
		const safeXp = Math.max(0, xp);
		const level = getLevelProgress(safeXp).level;
		const stage = getTreeStageForLevel(level).stage;
		return { id, type, xp: safeXp, level, stage, isActive: true, isMaxed: stage === 5, completedQuests, maxedAt };
	}

	function isTreeType(value: unknown): value is TreeType {
		return value === 'pine' || value === 'sakura' || value === 'beringin' || value === 'maple';
	}

	function isTaskTag(value: unknown): value is TaskTag {
		return taskTags.some((tag) => tag === value);
	}

	function normalizeForest(value: unknown, user: UserState): ForestTree[] {
		const forest: ForestTree[] = [];
		if (Array.isArray(value)) {
			for (const item of value) {
				if (!item || typeof item !== 'object') continue;
				const tree = item as Partial<ForestTree>;
				if (typeof tree.id !== 'string' || !isTreeType(tree.type) || typeof tree.xp !== 'number' || !Number.isFinite(tree.xp)) continue;
				const completedQuests = Array.isArray(tree.completedQuests)
					? tree.completedQuests.filter((quest): quest is CompletedQuest => {
							if (!quest || typeof quest !== 'object') return false;
							const candidate = quest as Partial<CompletedQuest>;
							return (
								typeof candidate.id === 'string' &&
								typeof candidate.title === 'string' &&
								isTaskTag(candidate.tag) &&
								typeof candidate.xp === 'number' &&
								Number.isFinite(candidate.xp) &&
								typeof candidate.completedAt === 'string'
							);
						})
					: [];
				forest.push(
					createForestTree(
						tree.type,
						tree.xp,
						tree.id,
						completedQuests,
						typeof tree.maxedAt === 'string' ? tree.maxedAt : undefined
					)
				);
			}
		}
		if (forest.length === 0) return [createForestTree(user.treeType, user.totalXp, 'migrated-starter-tree')];

		const savedActive = Array.isArray(value)
			? value.find((tree) => tree && typeof tree === 'object' && (tree as Partial<ForestTree>).isActive === true) as Partial<ForestTree> | undefined
			: undefined;
		const activeId = savedActive?.id;
		const activeIndex = Math.max(0, forest.findIndex((tree) => tree.id === activeId));
		return forest.map((tree, index) => ({ ...tree, isActive: index === activeIndex }));
	}

	function makeInitialState(): AppState {
		return {
			isLoggedIn: false,
			authMode: 'none',
			user: { name: 'Petualang', username: 'petualang', totalXp: 65, treeType: 'pine', streak: 3, avatarColor: '#4a7c59' },
			tasks: DEFAULT_TASKS.map((task) => ({ ...task })),
			friends: DEFAULT_FRIENDS.map((friend) => ({
				...friend,
				recentQuests: [...friend.recentQuests],
				chats: friend.chats.map((chat) => ({ ...chat }))
			})),
			forest: [createForestTree('pine', 65, 'starter-tree')],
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
	let plantTreeModalOpen = $state(false);
	let selectedTreeHistory = $state<ForestTree | null>(null);
	let friendProfile = $state<Friend | null>(null);
	let mobileChatOpen = $state(false);
	let newLevel = $state(1);
	let toasts = $state<Toast[]>([]);
	let floatTexts = $state<FloatText[]>([]);
	let completionBursts = $state<CompletionBurst[]>([]);
	let taskForm = $state({
		title: '',
		start: '09:00',
		end: '10:00',
		tag: 'Belajar' as TaskTag,
		xp: 35
	});
	let nextEffectId = 0;
	let authUserId = $state<string | null>(null);
	let realtimeChannel: RealtimeChannel | null = null;
	let loadedSupabaseUserId: string | null = null;
	let supabaseLoadPromises = new Map<string, Promise<void>>();
	let authBootstrapInProgress = false;
	let activeFriend = $derived(appState.friends.find((friend) => friend.id === appState.activeFriendId) ?? appState.friends[0] ?? null);
	let progress = $derived(getLevelProgress(appState.user.totalXp));
	let rank = $derived(getRankForLevel(progress.level));
	let activeTree = $derived(appState.forest.find((tree) => tree.isActive) ?? appState.forest[0] ?? null);
	let archivedTrees = $derived(appState.forest.filter((tree) => tree.isMaxed && !tree.isActive));
	let treeProgress = $derived(getLevelProgress(activeTree?.xp ?? 0));
	let treeStage = $derived(getTreeStageForLevel(treeProgress.level));
	let canPlantNewTree = $derived(activeTree?.isMaxed ?? false);
	let visibleTasks = $derived(
		appState.tasks.filter((task) => appState.taskFilter === 'all' || (appState.taskFilter === 'active' ? !task.done : task.done))
	);
	let doneCount = $derived(appState.tasks.filter((task) => task.done).length);
	let statusSummary = $derived(
		appState.tasks.length === 0 || doneCount === 0
			? 'status_belum'
			: doneCount === appState.tasks.length
				? 'status_selesai'
				: 'status_sebagian'
	);
	let dateLabel = $derived(new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
	let selectedFriendStage = $derived(friendProfile ? getTreeStageForLevel(friendProfile.level) : null);

	onMount(() => {
		let disposed = false;
		try {
			const saved = localStorage.getItem(STORAGE_KEY);
			if (saved) {
				const parsed = JSON.parse(saved) as Partial<AppState>;
				if (parsed.user && typeof parsed.user.totalXp === 'number') {
					const user = { ...appState.user, ...parsed.user };
					const forest = normalizeForest(parsed.forest, user);
					user.treeType = forest.find((tree) => tree.isActive)?.type ?? forest[0].type;
					appState = {
						...appState,
						...parsed,
						authMode:
							parsed.authMode === 'supabase'
								? 'supabase'
								: parsed.authMode === 'demo' || parsed.isLoggedIn
									? 'demo'
									: 'none',
						user,
						forest,
						tasks: Array.isArray(parsed.tasks) ? parsed.tasks : appState.tasks,
						friends: Array.isArray(parsed.friends) ? parsed.friends : appState.friends
					};
					saveState();
				}
			}
		} catch (error) {
			console.warn('Gagal memuat localStorage:', error);
		}

		const { data } = supabase.auth.onAuthStateChange((_event, session) => {
			queueMicrotask(() => {
				if (disposed) return;
				if (!session) {
					if (authUserId || appState.authMode === 'supabase') {
						authUserId = null;
						loadedSupabaseUserId = null;
						appState.authMode = 'none';
						appState.isLoggedIn = false;
						saveState();
						screen = 'landing';
						if (realtimeChannel) {
							void supabase.removeChannel(realtimeChannel);
							realtimeChannel = null;
						}
					}
					return;
				}
				authUserId = session.user.id;
				if (authBootstrapInProgress) return;
				void loadSupabaseData(session.user.id).catch((error: unknown) => {
					console.error('Gagal memuat data akun Supabase:', error);
					showToast(`Gagal memuat akun: ${getErrorMessage(error)}`, 'bg-maple text-ink');
				});
			});
		});

		void supabase.auth
			.getSession()
			.then(({ data: sessionData, error }) => {
				if (error) throw error;
				if (disposed) return;
				if (!sessionData.session) {
					if (appState.authMode === 'supabase') {
						appState.authMode = 'none';
						appState.isLoggedIn = false;
						saveState();
					}
					return;
				}
				authUserId = sessionData.session.user.id;
				if (!authBootstrapInProgress) return loadSupabaseData(sessionData.session.user.id);
			})
			.catch((error: unknown) => {
				console.error('Gagal memulihkan sesi Supabase:', error);
				showToast(`Gagal memulihkan sesi: ${getErrorMessage(error)}`, 'bg-maple text-ink');
			});

		return () => {
			disposed = true;
			data.subscription.unsubscribe();
			if (realtimeChannel) void supabase.removeChannel(realtimeChannel);
		};
	});

	function saveState() {
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
		} catch (error) {
			console.warn('Gagal menyimpan localStorage:', error);
		}
	}

	function getErrorMessage(error: unknown) {
		if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
			return error.message;
		}
		return 'Terjadi kesalahan yang tidak diketahui.';
	}

	function toTaskTag(value: string): TaskTag {
		return isTaskTag(value) ? value : 'Lainnya';
	}

	function treeAvatarColor(type: TreeType) {
		if (type === 'sakura') return '#e899a8';
		if (type === 'maple') return '#d97736';
		if (type === 'beringin') return '#68a378';
		return '#4a7c59';
	}

	function loadSupabaseData(userId: string): Promise<void> {
		if (loadedSupabaseUserId === userId) return Promise.resolve();
		const pendingLoad = supabaseLoadPromises.get(userId);
		if (pendingLoad) return pendingLoad;
		const load = loadSupabaseDataForUser(userId).finally(() => {
			supabaseLoadPromises.delete(userId);
		});
		supabaseLoadPromises.set(userId, load);
		return load;
	}

	async function loadSupabaseDataForUser(userId: string) {
		const [profileResult, treesResult, questsResult] = await Promise.all([
			supabase
				.from('profiles')
				.select('id,username,display_name,total_xp,streak,active_tree_id,avatar_color')
				.eq('id', userId)
				.maybeSingle(),
			supabase
				.from('trees')
				.select('id,user_id,type,xp,stage,is_active,is_maxed,maxed_at')
				.eq('user_id', userId),
			supabase
				.from('quests')
				.select('id,user_id,tree_id,title,start_time,end_time,tag,xp,done,completed_at')
				.eq('user_id', userId)
		]);
		if (profileResult.error) throw profileResult.error;
		if (treesResult.error) throw treesResult.error;
		if (questsResult.error) throw questsResult.error;
		if (!profileResult.data) throw new Error('Profil tidak ditemukan di tabel profiles.');
		if (authUserId !== userId) return;

		const profile = profileResult.data;
		const treeRows = treesResult.data;
		if (treeRows.length === 0) throw new Error('Akun ini belum memiliki pohon di tabel trees.');
		const questRows = questsResult.data;
		const activeTreeId =
			treeRows.find((tree) => tree.id === profile.active_tree_id)?.id ??
			treeRows.find((tree) => tree.is_active)?.id ??
			treeRows[0].id;
		const forest: ForestTree[] = treeRows.map((row) => {
			const xp = Math.max(0, row.xp);
			const level = getLevelProgress(xp).level;
			const stage = Math.max(1, Math.min(5, row.stage || getTreeStageForLevel(level).stage));
			const completedQuests: CompletedQuest[] = questRows
				.filter((quest) => quest.tree_id === row.id && quest.completed_at !== null)
				.map((quest) => ({
					id: quest.id,
					title: quest.title,
					tag: toTaskTag(quest.tag),
					xp: quest.xp,
					completedAt: quest.completed_at ?? ''
				}));
			return {
				id: row.id,
				type: isTreeType(row.type) ? row.type : 'pine',
				xp,
				level,
				stage,
				isActive: row.id === activeTreeId,
				isMaxed: row.is_maxed || stage === 5,
				completedQuests,
				maxedAt: row.maxed_at ?? undefined
			};
		});
		const currentTree = forest.find((tree) => tree.isActive) ?? forest[0];
		const user: UserState = {
			name: profile.display_name || profile.username,
			username: profile.username,
			totalXp: profile.total_xp,
			treeType: currentTree.type,
			streak: profile.streak,
			avatarColor: profile.avatar_color || treeAvatarColor(currentTree.type)
		};
		const tasks: Task[] = questRows.map((quest) => ({
			id: quest.id,
			title: quest.title,
			start: quest.start_time.slice(0, 5),
			end: quest.end_time.slice(0, 5),
			tag: toTaskTag(quest.tag),
			xp: quest.xp,
			done: quest.done,
			completedAt: quest.completed_at ?? undefined
		}));
		const friends = await loadSupabaseFriends(userId);
		if (authUserId !== userId) return;

		appState = {
			...appState,
			isLoggedIn: true,
			authMode: 'supabase',
			user,
			forest,
			tasks,
			friends,
			activeFriendId: friends[0]?.id ?? null
		};
		loadedSupabaseUserId = userId;
		saveState();
		screen = 'home';
		subscribeToMessages(userId);
	}

	async function loadSupabaseFriends(userId: string): Promise<Friend[]> {
		const [sentResult, receivedResult, messagesResult] = await Promise.all([
			supabase.from('friendships').select('friend_id').eq('user_id', userId).eq('status', 'accepted'),
			supabase.from('friendships').select('user_id').eq('friend_id', userId).eq('status', 'accepted'),
			supabase
				.from('messages')
				.select('id,sender_id,receiver_id,content,created_at')
				.or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
				.order('created_at', { ascending: true })
		]);
		if (sentResult.error) throw sentResult.error;
		if (receivedResult.error) throw receivedResult.error;
		if (messagesResult.error) throw messagesResult.error;
		const friendIds = [
			...new Set([
				...sentResult.data.map((friendship) => friendship.friend_id),
				...receivedResult.data.map((friendship) => friendship.user_id)
			])
		].filter((id) => id !== userId);
		if (friendIds.length === 0) return [];

		const [profilesResult, treesResult] = await Promise.all([
			supabase
				.from('profiles')
				.select('id,username,display_name,total_xp,streak,active_tree_id,avatar_color')
				.in('id', friendIds),
			supabase.from('trees').select('user_id,type,is_active').in('user_id', friendIds).eq('is_active', true)
		]);
		if (profilesResult.error) throw profilesResult.error;
		if (treesResult.error) throw treesResult.error;

		return profilesResult.data.map((profile) => {
			const tree = treesResult.data.find((candidate) => candidate.user_id === profile.id);
			const friendMessages = messagesResult.data
				.filter((message) => message.sender_id === profile.id || message.receiver_id === profile.id)
				.map((message) => ({
					from: message.sender_id === userId ? ('me' as const) : ('them' as const),
					text: message.content,
					time: new Date(message.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
				}));
			return {
				id: profile.id,
				name: profile.display_name || profile.username,
				username: profile.username,
				level: getLevelProgress(profile.total_xp).level,
				treeType: tree && isTreeType(tree.type) ? tree.type : 'pine',
				online: false,
				color: profile.avatar_color || '#4a7c59',
				recentQuests: [],
				chats: friendMessages
			};
		});
	}

	function subscribeToMessages(userId: string) {
		if (realtimeChannel) void supabase.removeChannel(realtimeChannel);
		realtimeChannel = supabase
			.channel(`messages:${userId}`)
			.on(
				'postgres_changes',
				{ event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver_id=eq.${userId}` },
				(payload) => {
					const message = payload.new;
					const friend = appState.friends.find((item) => item.id === message.sender_id);
					if (!friend) return;
					friend.chats.push({
						from: 'them',
						text: message.content,
						time: new Date(message.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
					});
					saveState();
				}
			)
			.subscribe((status, error) => {
				if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
					console.error('Realtime pesan Supabase gagal:', error);
					showToast(`Realtime chat gagal: ${error?.message ?? status}`, 'bg-maple text-ink');
				}
			});
	}

	function finishSplash() {
		screen = appState.isLoggedIn ? 'home' : 'landing';
	}

	function goToAuth(mode: 'signin' | 'signup') {
		authMode = mode;
		screen = 'auth';
		window.scrollTo({ top: 0, behavior: 'instant' });
	}

	async function handleLogin(email: string, name: string, username: string, password: string, tree: TreeType, mode: 'signin' | 'signup') {
		const cleanEmail = email.trim();
		let userId: string;

		if (mode === 'signup') {
			const cleanUsername = username.trim().toLowerCase();
			if (!/^[a-z0-9._-]+$/.test(cleanUsername)) {
				throw new Error('Username hanya boleh berisi huruf, angka, titik, garis bawah, dan tanda hubung.');
			}
			authBootstrapInProgress = true;
			try {
				const { data, error } = await supabase.auth.signUp({
					email: cleanEmail,
					password,
					options: { data: { username: cleanUsername, display_name: name.trim() } }
				});
				if (error) throw error;
				if (!data.user) throw new Error('Supabase tidak mengembalikan akun pengguna.');
				if (!data.session) {
					throw new Error('Signup belum membuat sesi. Konfirmasi email mungkin diperlukan sebelum masuk.');
				}
				userId = data.user.id;
				authUserId = userId;
				const treeId = crypto.randomUUID();
				const { error: profileError } = await supabase.from('profiles').insert({
					id: userId,
					username: cleanUsername,
					display_name: name.trim(),
					total_xp: 0,
					streak: 1,
					active_tree_id: null,
					avatar_color: treeAvatarColor(tree)
				});
				if (profileError) throw profileError;

				const { error: treeError } = await supabase.from('trees').insert({
					id: treeId,
					user_id: userId,
					type: tree,
					xp: 0,
					stage: 1,
					is_active: true,
					is_maxed: false,
					maxed_at: null
				});
				if (treeError) throw treeError;

				const { error: activeTreeError } = await supabase
					.from('profiles')
					.update({ active_tree_id: treeId })
					.eq('id', userId);
				if (activeTreeError) throw activeTreeError;
			} catch (error) {
				const { error: signOutError } = await supabase.auth.signOut();
				authUserId = null;
				if (signOutError) {
					console.error('Gagal membersihkan sesi signup yang tidak lengkap:', signOutError);
				}
				throw error;
			} finally {
				authBootstrapInProgress = false;
			}
		} else {
			const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
			if (error) throw error;
			if (!data.user) throw new Error('Supabase tidak mengembalikan akun pengguna.');
			userId = data.user.id;
			authUserId = userId;
		}

		await loadSupabaseData(userId);
		showToast(mode === 'signup' ? `Akun dibuat! Rawat pohon ${tree.toUpperCase()} pertamamu.` : `Selamat datang kembali, ${appState.user.name}!`);
	}

	function enterDemo() {
		appState.isLoggedIn = true;
		appState.authMode = 'demo';
		if (appState.user.name === 'Petualang') {
			appState.user.name = 'Budi Santoso';
			appState.user.username = 'budi_demo';
			appState.user.totalXp = 140;
			appState.forest = [createForestTree('pine', 140, 'demo-tree')];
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

	function spawnCompletionBurst(x: number, y: number) {
		const id = ++nextEffectId;
		completionBursts = [...completionBursts, { id, x, y }];
		setTimeout(() => {
			completionBursts = completionBursts.filter((burst) => burst.id !== id);
		}, 800);
	}

	async function awardXp(amount: number, x = window.innerWidth / 2, y = window.innerHeight / 2) {
		const before = getLevelProgress(appState.user.totalXp);
		const nextTotalXp = Math.max(0, appState.user.totalXp + amount);
		const after = getLevelProgress(nextTotalXp);
		const tree = appState.forest.find((item) => item.isActive);
		let nextTreeXp = tree?.xp ?? 0;
		let nextTreeLevel = tree?.level ?? 1;
		let nextTreeStage = tree?.stage ?? 1;
		let nextTreeIsMaxed = tree?.isMaxed ?? false;
		let nextTreeMaxedAt = tree?.maxedAt;
		if (tree && !tree.isMaxed) {
			nextTreeXp = Math.min(maxTreeXp, Math.max(0, tree.xp + amount));
			nextTreeLevel = getLevelProgress(nextTreeXp).level;
			nextTreeStage = getTreeStageForLevel(nextTreeLevel).stage;
			nextTreeIsMaxed = nextTreeStage === 5;
			if (!tree.isMaxed && nextTreeIsMaxed) nextTreeMaxedAt = new Date().toISOString();
		}

		if (authUserId) {
			let cloudTreeUpdated = false;
			if (tree && !tree.isMaxed) {
				const { error: treeError } = await supabase
					.from('trees')
					.update({
						xp: nextTreeXp,
						stage: nextTreeStage,
						is_maxed: nextTreeIsMaxed,
						maxed_at: nextTreeMaxedAt ?? null
					})
					.eq('id', tree.id)
					.eq('user_id', authUserId);
				if (treeError) throw treeError;
				cloudTreeUpdated = true;
			}
			const { error: profileError } = await supabase
				.from('profiles')
				.update({ total_xp: nextTotalXp })
				.eq('id', authUserId);
			if (profileError) {
				if (tree && cloudTreeUpdated) {
					const { error: rollbackError } = await supabase
						.from('trees')
						.update({
							xp: tree.xp,
							stage: tree.stage,
							is_maxed: tree.isMaxed,
							maxed_at: tree.maxedAt ?? null
						})
						.eq('id', tree.id)
						.eq('user_id', authUserId);
					if (rollbackError) console.error('Gagal mengembalikan progres pohon:', rollbackError);
				}
				throw profileError;
			}
		}

		appState.user.totalXp = nextTotalXp;
		if (tree && !tree.isMaxed) {
			tree.xp = nextTreeXp;
			tree.level = nextTreeLevel;
			tree.stage = nextTreeStage;
			tree.isMaxed = nextTreeIsMaxed;
			tree.maxedAt = nextTreeMaxedAt;
		}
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

	async function plantNewTree(type: TreeType) {
		if (!activeTree?.isMaxed) {
			showToast('Pohon baru hanya bisa ditanam setelah pohon aktif mencapai Stage 5.', 'bg-maple text-ink');
			return;
		}
		const tree = createForestTree(type, 0);
		if (authUserId) {
			let inserted = false;
			try {
				const { error: insertError } = await supabase.from('trees').insert({
					id: tree.id,
					user_id: authUserId,
					type,
					xp: 0,
					stage: 1,
					is_active: false,
					is_maxed: false,
					maxed_at: null
				});
				if (insertError) throw insertError;
				inserted = true;

				const { error: oldTreeError } = await supabase
					.from('trees')
					.update({ is_active: false })
					.eq('id', activeTree.id)
					.eq('user_id', authUserId);
				if (oldTreeError) throw oldTreeError;

				const { error: activateError } = await supabase
					.from('trees')
					.update({ is_active: true })
					.eq('id', tree.id)
					.eq('user_id', authUserId);
				if (activateError) throw activateError;

				const { error: profileError } = await supabase
					.from('profiles')
					.update({ active_tree_id: tree.id })
					.eq('id', authUserId);
				if (profileError) throw profileError;
			} catch (error) {
				console.error('Gagal menanam pohon Supabase:', error);
				if (inserted) await rollbackTreePlant(authUserId, activeTree.id, tree.id);
				showToast(`Gagal menanam pohon: ${getErrorMessage(error)}`, 'bg-maple text-ink');
				return;
			}
		}
		activeTree.isActive = false;
		appState.forest.push(tree);
		appState.user.treeType = type;
		plantTreeModalOpen = false;
		saveState();
		showToast(`Pohon ${type.toUpperCase()} baru ditanam!`);
	}

	async function rollbackTreePlant(userId: string, oldTreeId: string, newTreeId: string) {
		try {
			const { error: deactivateError } = await supabase
				.from('trees')
				.update({ is_active: false })
				.eq('id', newTreeId)
				.eq('user_id', userId);
			if (deactivateError) console.error('Gagal menonaktifkan pohon baru saat rollback:', deactivateError);

			const { error: restoreError } = await supabase
				.from('trees')
				.update({ is_active: true })
				.eq('id', oldTreeId)
				.eq('user_id', userId);
			if (restoreError) console.error('Gagal memulihkan pohon aktif saat rollback:', restoreError);

			const { error: deleteError } = await supabase
				.from('trees')
				.delete()
				.eq('id', newTreeId)
				.eq('user_id', userId);
			if (deleteError) console.error('Gagal menghapus pohon baru saat rollback:', deleteError);

			const { error: profileError } = await supabase
				.from('profiles')
				.update({ active_tree_id: oldTreeId })
				.eq('id', userId);
			if (profileError) console.error('Gagal memulihkan active_tree_id saat rollback:', profileError);
		} catch (error) {
			console.error('Rollback penanaman pohon gagal:', error);
		}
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

	async function saveTask(event: SubmitEvent) {
		event.preventDefault();
		const title = taskForm.title.trim();
		if (!title) return;
		try {
			if (editingTaskId) {
				const target = appState.tasks.find((task) => task.id === editingTaskId);
				if (!target) throw new Error('Jadwal yang akan diedit tidak ditemukan.');
				if (authUserId) {
					const { data, error } = await supabase
						.from('quests')
						.update({
							title,
							start_time: taskForm.start,
							end_time: taskForm.end,
							tag: taskForm.tag,
							xp: taskForm.xp
						})
						.eq('id', editingTaskId)
						.eq('user_id', authUserId)
						.select('id')
						.maybeSingle();
					if (error) throw error;
					if (!data) throw new Error('Jadwal tidak ditemukan atau akses ditolak.');
				}
				Object.assign(target, { ...taskForm, title });
				showToast('Jadwal berhasil diperbarui.');
			} else {
				const task: Task = { ...taskForm, title, id: crypto.randomUUID(), done: false };
				if (authUserId) {
					const { data, error } = await supabase
						.from('quests')
						.insert({
							id: task.id,
							user_id: authUserId,
							tree_id: activeTree?.id ?? null,
							title,
							start_time: taskForm.start,
							end_time: taskForm.end,
							tag: taskForm.tag,
							xp: taskForm.xp,
							done: false,
							completed_at: null
						})
						.select('id')
						.single();
					if (error) throw error;
					task.id = data.id;
				}
				appState.tasks.unshift(task);
				showToast('Jadwal baru ditambahkan!');
			}
			saveState();
			taskModalOpen = false;
		} catch (error) {
			console.error('Gagal menyimpan jadwal:', error);
			showToast(`Gagal menyimpan jadwal: ${getErrorMessage(error)}`, 'bg-maple text-ink');
		}
	}

	async function toggleTask(task: Task, event: MouseEvent) {
		const button = event.currentTarget as HTMLElement;
		const rect = button.getBoundingClientRect();
		const wasDone = task.done;
		const isDone = !wasDone;
		const completedAt = isDone ? new Date().toISOString() : null;
		const previousCompletedAt = task.completedAt ?? null;
		const tree = appState.forest.find((item) => item.isActive);
		const previousQuestHistory = tree ? [...tree.completedQuests] : [];
		let remoteQuestUpdated = false;
		try {
			if (authUserId) {
				const { data, error } = await supabase
					.from('quests')
					.update({ done: isDone, completed_at: isDone ? completedAt : previousCompletedAt })
					.eq('id', task.id)
					.eq('user_id', authUserId)
					.select('id')
					.maybeSingle();
				if (error) throw error;
				if (!data) throw new Error('Jadwal tidak ditemukan atau akses ditolak.');
				remoteQuestUpdated = true;
			}
			task.done = isDone;
			task.completedAt = isDone ? completedAt ?? undefined : task.completedAt;
			if (isDone && tree) {
				tree.completedQuests = [
					...tree.completedQuests.filter((quest) => quest.id !== task.id),
					{ id: task.id, title: task.title, tag: task.tag, xp: task.xp, completedAt: completedAt ?? new Date().toISOString() }
				];
			}
			await awardXp(isDone ? task.xp : -task.xp, isDone ? rect.left + 10 : rect.left, rect.top);
			if (isDone) {
				spawnCompletionBurst(rect.left, rect.top - 12);
				showToast(`Quest selesai! +${task.xp} XP untuk pohonmu.`);
			}
			saveState();
		} catch (error) {
			task.done = wasDone;
			task.completedAt = previousCompletedAt ?? undefined;
			if (tree) tree.completedQuests = previousQuestHistory;
			if (remoteQuestUpdated && authUserId) {
				try {
					const { error: rollbackError } = await supabase
						.from('quests')
						.update({ done: wasDone, completed_at: previousCompletedAt })
						.eq('id', task.id)
						.eq('user_id', authUserId);
					if (rollbackError) console.error('Gagal mengembalikan status jadwal setelah error:', rollbackError);
				} catch (rollbackError) {
					console.error('Gagal mengembalikan status jadwal setelah error:', rollbackError);
				}
			}
			console.error('Gagal memperbarui status jadwal:', error);
			showToast(`Gagal memperbarui jadwal: ${getErrorMessage(error)}`, 'bg-maple text-ink');
		}
	}

	async function deleteTask(task: Task) {
		if (authUserId) {
			try {
				const { data, error } = await supabase
					.from('quests')
					.delete()
					.eq('id', task.id)
					.eq('user_id', authUserId)
					.select('id')
					.maybeSingle();
				if (error) throw error;
				if (!data) throw new Error('Jadwal tidak ditemukan atau akses ditolak.');
			} catch (error) {
				console.error('Gagal menghapus jadwal:', error);
				showToast(`Gagal menghapus jadwal: ${getErrorMessage(error)}`, 'bg-maple text-ink');
				return;
			}
		}
		appState.tasks = appState.tasks.filter((item) => item.id !== task.id);
		saveState();
		showToast('Jadwal dihapus.', 'bg-slateMid text-parchment');
	}

	async function handleSendChat(friendId: string, text: string) {
		const friend = appState.friends.find((item) => item.id === friendId);
		if (!friend) return;
		if (authUserId) {
			try {
				const { data, error } = await supabase
					.from('messages')
					.insert({ sender_id: authUserId, receiver_id: friendId, content: text, created_at: new Date().toISOString() })
					.select('created_at')
					.single();
				if (error) throw error;
				friend.chats.push({
					from: 'me',
					text,
					time: new Date(data.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
				});
				saveState();
			} catch (error) {
				console.error('Gagal mengirim pesan Supabase:', error);
				showToast(`Gagal mengirim pesan: ${getErrorMessage(error)}`, 'bg-maple text-ink');
			}
			return;
		}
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

	async function addFriend(username: string) {
		const cleanUsername = username.toLowerCase();
		if (appState.friends.some((friend) => friend.username === cleanUsername)) {
			showToast('Teman dengan username itu sudah ada.', 'bg-maple text-ink');
			return;
		}
		if (authUserId) {
			try {
				const { data: profile, error: profileError } = await supabase
					.from('profiles')
					.select('id,username')
					.eq('username', cleanUsername)
					.maybeSingle();
				if (profileError) throw profileError;
				if (!profile || profile.id === authUserId) {
					showToast(profile ? 'Kamu tidak bisa menambahkan akun sendiri.' : 'Username tidak ditemukan.', 'bg-maple text-ink');
					return;
				}
				const { error: friendshipError } = await supabase
					.from('friendships')
					.insert({ user_id: authUserId, friend_id: profile.id, status: 'accepted' });
				if (friendshipError) throw friendshipError;
				appState.friends = await loadSupabaseFriends(authUserId);
				appState.activeFriendId = profile.id;
				saveState();
				showToast(`${profile.username} ditambahkan ke daftar teman!`);
			} catch (error) {
				console.error('Gagal menambahkan teman Supabase:', error);
				showToast(`Gagal menambahkan teman: ${getErrorMessage(error)}`, 'bg-maple text-ink');
			}
			return;
		}
		const name = cleanUsername.charAt(0).toUpperCase() + cleanUsername.slice(1);
		const colors = ['#4a7c59', '#e899a8', '#d97736', '#4adede'];
		const types: TreeType[] = forestTreeTypes;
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

	async function updateProfile(profile: { displayName: string; username: string; avatarColor: string }) {
		const displayName = profile.displayName.trim();
		const username = profile.username.trim().toLowerCase();
		if (!displayName) throw new Error('Nama lengkap tidak boleh kosong.');
		if (!username || /\s/.test(username) || !/^[a-z0-9._-]+$/.test(username)) {
			throw new Error('Username wajib diisi, huruf kecil, tanpa spasi, dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.');
		}

		if (appState.authMode === 'supabase') {
			const userId = authUserId;
			if (!userId) throw new Error('Sesi Supabase tidak ditemukan. Silakan masuk kembali.');
			const { data, error } = await supabase
				.from('profiles')
				.update({ display_name: displayName, username, avatar_color: profile.avatarColor })
				.eq('id', userId)
				.select('id')
				.maybeSingle();
			if (error) {
				if (error.code === '23505') throw new Error('Username tersebut sudah digunakan. Pilih username lain.');
				throw error;
			}
			if (!data) throw new Error('Profil tidak ditemukan atau tidak memiliki izin untuk diubah.');
		} else if (appState.authMode !== 'demo') {
			throw new Error('Perubahan profil hanya tersedia setelah masuk atau memulai Demo.');
		}

		appState.user = {
			...appState.user,
			name: displayName,
			username,
			avatarColor: profile.avatarColor
		};
		saveState();
	}

	async function logout() {
		if (authUserId) {
			try {
				const { error } = await supabase.auth.signOut();
				if (error) throw error;
			} catch (error) {
				console.error('Gagal keluar dari Supabase:', error);
				showToast(`Gagal logout: ${getErrorMessage(error)}`, 'bg-maple text-ink');
				return;
			}
		}
		profileModalOpen = false;
		authUserId = null;
		loadedSupabaseUserId = null;
		appState.isLoggedIn = false;
		appState.authMode = 'none';
		saveState();
		screen = 'landing';
		showToast('Berhasil keluar akun.', 'bg-slateMid text-parchment');
	}

	function resetDemoData() {
		if (authUserId) {
			showToast('Reset Data hanya tersedia untuk mode Demo.', 'bg-maple text-ink');
			return;
		}
		appState = makeInitialState();
		appState.isLoggedIn = true;
		appState.authMode = 'demo';
		appState.user = { name: 'Budi Santoso', username: 'budi_demo', totalXp: 65, treeType: 'pine', streak: 1, avatarColor: '#4a7c59' };
		saveState();
		profileModalOpen = false;
		showToast('Data demo di-reset ke awal.', 'bg-maple text-ink');
	}

	function formatCompletionDate(value?: string) {
		if (!value) return 'Tanggal tidak tersedia';
		const date = new Date(value);
		return Number.isNaN(date.getTime())
			? 'Tanggal tidak tersedia'
			: date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
	}

	function archivedTreeLeft(index: number, count: number) {
		const left = count <= 1 ? 38 : 5 + (index * 65) / (count - 1);
		return `${left}%`;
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
		<Navbar user={appState.user} {rank} level={progress.level} {activeTab} onTabChange={(tab) => { activeTab = tab; mobileChatOpen = false; }} onOpenProfile={() => (profileModalOpen = true)} />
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
								<div class="flex items-center gap-1.5 border-2 border-ink bg-slateDeep px-3 py-1.5 font-mono text-xs">
									<img src="/Assets/icons/status/{statusSummary}.webp" alt="" class="pixel-art h-5 w-5 object-contain" />
									<span class="text-parchmentDark">Selesai:</span><span class="font-bold text-mossLight">{doneCount}/{appState.tasks.length}</span>
								</div>
								<button onclick={openAddTask} class="px-btn flex items-center gap-2 bg-maple px-3.5 py-2 font-silk text-xs font-bold text-ink">
									<img src="/Assets/icons/ui/ui_tambah.webp" alt="" class="pixel-art h-5 w-5 object-contain" />Tambah Jadwal
								</button>
							</div>
						</div>
						<div class="flex flex-wrap items-center gap-2">
							{#each [{ id: 'all', label: 'Semua' }, { id: 'active', label: 'Aktif' }, { id: 'done', label: 'Selesai' }] as filter}
								<button onclick={() => (appState.taskFilter = filter.id as TaskFilter)} class="px-btn px-3 py-1.5 font-silk text-xs {appState.taskFilter === filter.id ? 'bg-parchment font-bold text-ink' : 'bg-slateMid text-parchment'}">{filter.label}</button>
							{/each}
							<div class="flex flex-wrap items-center gap-2 border-l-2 border-slateLight pl-2" aria-label="Legenda status quest">
								{#each statusLegend as status}
									<span class="flex items-center gap-1 font-mono text-[9px] text-parchmentDark" title={status.label}>
										<img src="/Assets/icons/status/{status.id}.webp" alt="" class="pixel-art h-4 w-4 object-contain" />
										{status.label}
									</span>
								{/each}
							</div>
						</div>
						<div class="flex flex-col gap-3">
							{#each visibleTasks as task (task.id)}
								<article class="px-card flex items-center justify-between gap-3 p-4 {task.done ? 'bg-slateDeep/80 opacity-80' : 'bg-slateMid'}">
									<div class="flex min-w-0 flex-1 items-start gap-3">
										<button onclick={(event) => toggleTask(task, event)} aria-label={task.done ? 'Tandai belum selesai' : 'Tandai selesai'} class="mt-0.5 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border-[3px] border-ink bg-slateNight transition-colors">
											<img src="/Assets/icons/status/{task.done ? 'status_selesai' : 'status_belum'}.webp" alt="" class="pixel-art h-full w-full object-contain" />
										</button>
										<div class="min-w-0 flex-1">
											<h2 class="truncate font-silk text-sm {task.done ? 'text-parchmentDark line-through' : 'text-parchment'}">{task.title}</h2>
											<div class="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[11px]">
												<span class="text-parchmentDark">{task.start} - {task.end}</span>
												<span class="flex items-center gap-1 border border-ink px-1.5 py-0.5 text-[10px] font-bold {categoryClasses[task.tag] ?? categoryClasses.Lainnya}">
													<img src={getCategoryIcon(task.tag)} alt="" class="pixel-art h-4 w-4 object-contain" />{task.tag === 'Pribadi' || task.tag === 'Kreatif' ? 'Lainnya' : task.tag}
												</span>
												<span class="flex items-center gap-1 font-bold text-mossLight"><img src="/Assets/icons/ui/ui_xp.webp" alt="" class="pixel-art h-4 w-4 object-contain" />+{task.xp} XP</span>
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
						{#each completionBursts as burst (burst.id)}
							<img src="/Assets/icons/ui/ui_selesai_burst.webp" alt="" class="anim-status-burst pixel-art pointer-events-none fixed z-[120] h-16 w-16 object-contain" style:left="{burst.x}px" style:top="{burst.y}px" />
						{/each}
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
							{#if canPlantNewTree}
								<button onclick={() => (plantTreeModalOpen = true)} class="px-btn mb-3 w-full bg-maple px-3 py-2 font-silk text-xs font-bold text-ink">+ Tanam Pohon Baru</button>
							{:else}
								<button onclick={() => plantNewTree(appState.user.treeType)} class="mb-3 w-full cursor-pointer border-2 border-slateLight bg-slateMid px-3 py-2 font-silk text-[10px] text-parchmentDark hover:border-maple">Pohon baru terkunci — capai Stage 5</button>
							{/if}
							<button onclick={pokeTree} title="Klik pohon untuk menyapa!" class="relative flex h-56 w-full cursor-pointer items-end justify-center overflow-hidden border-[3px] border-ink bg-slateNight transition-colors hover:bg-slateMid/50">
								<div class="anim-sway absolute bottom-4 z-10 flex h-44 w-44 items-end justify-center">
									<img src={getPixelTreeAsset(activeTree?.type ?? appState.user.treeType, treeStage.stage)} alt={`Pohon ${activeTree?.type ?? appState.user.treeType} tahap ${treeStage.stage}`} class="pixel-art h-full w-full translate-y-[12%] object-contain object-bottom" />
								</div>
								<div class="absolute inset-x-0 bottom-0 z-20 h-5 border-t-[3px] border-ink bg-mossDark"></div>
							</button>
							<div class="mt-4 w-full text-left">
								<div class="mb-1.5 flex items-center justify-between font-mono text-xs">
									<span class="flex items-center gap-1 font-bold text-parchment"><img src="/Assets/icons/ui/ui_level.webp" alt="" class="pixel-art h-5 w-5 object-contain" />Level {treeProgress.level}</span>
									<span class="flex items-center gap-1 text-parchmentDark"><img src="/Assets/icons/ui/ui_xp.webp" alt="" class="pixel-art h-4 w-4 object-contain" />{treeProgress.currentXp} / {treeProgress.nextXp} XP</span>
								</div>
								<div class="h-5 w-full border-[3px] border-ink bg-slateNight p-0.5"><div class="h-full bg-mossLight transition-all duration-500" style:width="{treeProgress.pct}%"></div></div>
								<p class="mt-2 font-mono text-[11px] text-parchmentDark">Selesaikan jadwal untuk memberi nutrisi XP pada pohonmu.</p>
							</div>
						</div>
					</aside>
				</div>
			{:else if activeTab === 'tree'}
				<div class="anim-screen flex flex-col gap-6">
					<section class="px-card flex flex-col items-center gap-8 bg-slateDeep bg-cover bg-center p-5 sm:p-8 lg:flex-row" style="background-image: linear-gradient(90deg, rgba(17, 21, 31, 0.88), rgba(17, 21, 31, 0.72)), url('/Assets/forest/bg_hutan_malam.webp')">
						<button onclick={pokeTree} class="px-shadow relative flex h-80 w-full cursor-pointer items-end justify-center overflow-hidden border-4 border-ink bg-slateNight/35 sm:h-96 lg:w-1/2">
							<div class="absolute right-8 top-6 h-10 w-10 border-[3px] border-ink bg-parchment"></div>
							<div class="absolute left-10 top-10 h-2 w-2 bg-parchment"></div><div class="absolute left-28 top-20 h-1.5 w-1.5 bg-sakura"></div>
							<div class="absolute right-32 top-14 h-2 w-2 bg-mossLight"></div>
							<img src="/Assets/forest/batu.webp" alt="" class="pixel-art absolute bottom-8 left-3 z-10 h-12 w-16 object-contain sm:left-8" />
							<img src="/Assets/forest/bunga_liar.webp" alt="" class="pixel-art absolute bottom-8 left-16 z-10 h-10 w-10 object-contain sm:left-24" />
							<img src="/Assets/forest/semak.webp" alt="" class="pixel-art absolute bottom-8 right-3 z-10 h-14 w-20 object-contain sm:right-8" />
							<img src="/Assets/forest/papan_penunjuk.webp" alt="" class="pixel-art absolute bottom-8 right-4 z-10 h-24 w-16 object-contain sm:right-12" />
							<img src="/Assets/forest/kunang_kunang.webp" alt="" class="anim-firefly pixel-art absolute left-[22%] top-[36%] z-20 h-7 w-7 object-contain" />
							<img src="/Assets/forest/kunang_kunang.webp" alt="" class="anim-firefly pixel-art absolute right-[24%] top-[27%] z-20 h-6 w-6 object-contain [animation-delay:0.8s]" />
							{#each archivedTrees as tree, index (tree.id)}
								<div class="absolute bottom-10 z-[1] flex h-28 w-20 items-end justify-center blur-[2px] opacity-45 brightness-75" style:left="{archivedTreeLeft(index, archivedTrees.length)}">
									<img src={getPixelTreeAsset(tree.type, tree.stage)} alt={`Pohon ${tree.type} lama`} class="pixel-art h-full w-full translate-y-[12%] object-contain object-bottom" />
								</div>
							{/each}
							{#if archivedTrees.length > 0}
								<div class="pointer-events-none absolute inset-x-0 bottom-10 z-10 h-52 bg-gradient-to-t from-[#1a1f2c]/80 via-[#242b3d]/40 to-transparent"></div>
							{/if}
							<div class="anim-sway absolute bottom-9 z-20 flex h-64 w-64 items-end justify-center sm:h-72 sm:w-72">
								<img src={getPixelTreeAsset(activeTree?.type ?? appState.user.treeType, treeStage.stage)} alt={`Pohon ${activeTree?.type ?? appState.user.treeType} tahap ${treeStage.stage}`} class="pixel-art h-full w-full translate-y-[12%] object-contain object-bottom" />
							</div>
							<div class="absolute inset-x-0 bottom-0 z-30 flex h-10 items-center justify-around border-t-4 border-ink bg-mossDark px-4">
								<div class="h-2 w-3 bg-mossLight"></div><div class="h-2 w-2 bg-parchment/40"></div><div class="h-2 w-4 bg-mossLight"></div>
							</div>
						</button>
						<div class="flex w-full flex-col gap-4 lg:w-1/2">
							<div>
								<span class="font-silk text-xs uppercase text-mossLight">// SANCTUARY HUTAN</span>
								<h1 class="mt-1 font-pixel text-lg text-parchment sm:text-xl">Pohon {(activeTree?.type ?? appState.user.treeType)[0].toUpperCase() + (activeTree?.type ?? appState.user.treeType).slice(1)}</h1>
								<p class="mt-2 text-sm text-parchmentDark">Tahap saat ini: <strong class="text-parchment">{treeStage.name}</strong> — {treeStage.desc}</p>
							</div>
							<div class="border-[3px] border-ink bg-slateMid p-4">
								<div class="mb-2 flex justify-between font-mono text-xs"><span class="flex items-center gap-1"><img src="/Assets/icons/ui/ui_xp.webp" alt="" class="pixel-art h-5 w-5 object-contain" />XP Pohon Aktif</span><span class="font-bold text-gold">{activeTree?.xp ?? 0} XP</span></div>
								<div class="h-5 w-full border-[3px] border-ink bg-slateNight p-0.5"><div class="h-full bg-maple transition-all duration-500" style:width="{treeProgress.pct}%"></div></div>
								<div class="mt-2 flex justify-between font-mono text-[11px] text-parchmentDark"><span>Level {treeProgress.level}</span><span>{treeProgress.nextXp - treeProgress.currentXp} XP lagi menuju Level {treeProgress.level + 1}</span></div>
							</div>
							<div>
								{#if canPlantNewTree}
									<button onclick={() => (plantTreeModalOpen = true)} class="px-btn w-full bg-maple px-3 py-2.5 font-silk text-xs font-bold text-ink">+ Tanam Pohon Baru</button>
								{:else}
									<button onclick={() => plantNewTree(appState.user.treeType)} class="w-full cursor-pointer border-2 border-slateLight bg-slateMid px-3 py-2.5 font-silk text-[10px] text-parchmentDark hover:border-maple">Pohon baru terkunci — capai Stage 5</button>
								{/if}
							</div>
						</div>
					</section>
					<section class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
						{#each TREE_STAGES as stage}
							<article class="px-card flex flex-col items-center gap-2 p-4 text-center {treeProgress.level >= stage.minLevel ? 'bg-slateMid' : 'bg-slateDeep opacity-60'}">
								<div class="relative flex h-20 w-20 items-end justify-center overflow-hidden">
									<img src={getPixelTreeAsset(activeTree?.type ?? appState.user.treeType, stage.stage)} alt={`Pohon ${activeTree?.type ?? appState.user.treeType} tahap ${stage.stage}`} class="pixel-art relative z-10 h-full w-full translate-y-[12%] object-contain object-bottom" />
									<div class="absolute inset-x-0 bottom-0 z-20 h-2 bg-mossDark"></div>
								</div>
								<div class="font-silk text-xs font-bold text-parchment">{stage.name}</div>
								<div class="font-mono text-[10px] {treeProgress.level >= stage.minLevel ? 'text-mossLight' : 'text-parchmentDark'}">{treeProgress.level >= stage.minLevel ? 'TERBUKA' : `Lv.${stage.minLevel}`}</div>
							</article>
						{/each}
					</section>
					<section class="px-card bg-slateDeep p-5 sm:p-6">
						<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
							<div>
								<h2 class="font-pixel text-xs text-parchment sm:text-sm">GALERI HUTAN</h2>
								<p class="mt-2 font-mono text-xs text-parchmentDark">Riwayat pohon yang telah mencapai Stage 5 beserta misi yang menumbuhkannya.</p>
							</div>
							<span class="border-2 border-ink bg-slateMid px-2 py-1 font-silk text-[10px] text-mossLight">{appState.forest.filter((tree) => tree.isMaxed).length} pohon maksimal</span>
						</div>
						{#if appState.forest.some((tree) => tree.isMaxed)}
							<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
								{#each appState.forest.filter((tree) => tree.isMaxed) as tree (tree.id)}
									<article class="px-card flex flex-col gap-3 bg-slateMid p-4 sm:flex-row sm:items-center">
										<div class="relative flex h-24 w-24 shrink-0 items-end justify-center overflow-hidden self-center sm:self-auto">
											<img src={getPixelTreeAsset(tree.type, tree.stage)} alt={`Pohon ${tree.type} maksimal`} class="pixel-art relative z-10 h-full w-full translate-y-[12%] object-contain object-bottom" />
											<div class="absolute inset-x-0 bottom-0 z-20 h-2 bg-mossDark"></div>
										</div>
										<div class="min-w-0 flex-1">
											<div class="flex flex-wrap items-center justify-between gap-2">
												<h3 class="font-silk text-sm font-bold capitalize text-parchment">{tree.type}</h3>
												<span class="border border-ink bg-gold px-2 py-0.5 font-silk text-[10px] font-bold text-ink">{getTreeStageForLevel(tree.level).name}</span>
											</div>
											<div class="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[10px] text-parchmentDark">
												<span>Total XP</span><span class="text-right text-gold">{tree.xp} XP</span>
												<span>Misi selesai</span><span class="text-right">{tree.completedQuests.length} misi</span>
												<span>Selesai</span><span class="text-right">{formatCompletionDate(tree.maxedAt)}</span>
											</div>
											<button onclick={() => (selectedTreeHistory = tree)} class="px-btn mt-3 w-full bg-parchment px-3 py-1.5 font-silk text-[10px] font-bold text-ink sm:w-auto">Lihat Misi</button>
										</div>
									</article>
								{/each}
							</div>
						{:else}
							<p class="border-2 border-dashed border-slateLight p-5 text-center font-silk text-xs text-parchmentDark">Galeri akan terisi setelah pohon mencapai Stage 5.</p>
						{/if}
					</section>
				</div>
			{:else}
				<FriendList
					user={appState.user}
					friends={appState.friends}
					activeFriendId={appState.activeFriendId}
					{mobileChatOpen}
					onSelect={(id) => { appState.activeFriendId = id; mobileChatOpen = true; }}
					onViewProfile={(friend) => (friendProfile = friend)}
					onSendChat={handleSendChat}
					onAddFriend={addFriend}
					onMobileBack={() => (mobileChatOpen = false)}
				/>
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
			<ProfileModal user={appState.user} tasks={appState.tasks} onClose={() => (profileModalOpen = false)} onReset={resetDemoData} onLogout={logout} onUpdateProfile={updateProfile} />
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
									{#each taskTags as tag}
										<option value={tag}>{tag === 'Pribadi' || tag === 'Kreatif' ? `${tag} (tersimpan)` : tag}</option>
									{/each}
								</select>
							</div>
							<div>
								<label for="task-xp" class="mb-1 block font-silk text-xs">Reward XP</label>
								<select id="task-xp" bind:value={taskForm.xp} class="w-full border-[3px] border-ink bg-white px-2 py-2 font-mono text-sm">
									<option value={20}>+20 XP (Ringan)</option><option value={35}>+35 XP (Sedang)</option><option value={50}>+50 XP (Berat)</option><option value={10000}>+80 XP (Boss Quest)</option>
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
						<div class="relative flex h-20 w-20 shrink-0 items-end justify-center overflow-hidden">
							<div class="anim-sway relative z-10 flex h-full w-full items-end justify-center">
								<img src={getPixelTreeAsset(friendProfile.treeType, selectedFriendStage.stage)} alt={`Pohon ${friendProfile.treeType} tahap ${selectedFriendStage.stage}`} class="pixel-art h-full w-full translate-y-[12%] object-contain object-bottom" />
							</div>
							<div class="absolute inset-x-0 bottom-0 z-20 h-2 bg-mossDark"></div>
						</div>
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
		{#if plantTreeModalOpen}
			<div class="fixed inset-0 z-[105] flex items-center justify-center bg-ink/85 p-4">
				<div class="anim-pop px-shadow-lg w-full max-w-md border-4 border-ink bg-parchment p-5 text-ink sm:p-6" role="dialog" aria-modal="true" aria-labelledby="plant-tree-title">
					<div class="mb-4 flex items-center justify-between border-b-[3px] border-ink pb-3">
						<div>
							<h2 id="plant-tree-title" class="font-pixel text-xs sm:text-sm">TANAM POHON BARU</h2>
							<p class="mt-2 font-mono text-xs text-slateMid">Pohon Stage 5 tetap tersimpan di Koleksi Hutan.</p>
						</div>
						<button onclick={() => (plantTreeModalOpen = false)} aria-label="Tutup" class="px-btn flex h-7 w-7 items-center justify-center bg-maple font-pixel text-[10px] text-ink">X</button>
					</div>
					<div class="grid grid-cols-3 gap-3">
						{#each forestTreeTypes as option}
							<button onclick={() => plantNewTree(option as TreeType)} class="px-btn flex flex-col items-center gap-2 bg-white p-3 font-silk text-xs capitalize text-ink">
								<div class="relative flex h-16 w-16 items-end justify-center overflow-hidden">
									<img src={getPixelTreeAsset(option as TreeType, 1)} alt="" class="pixel-art relative z-10 h-full w-full translate-y-[12%] object-contain object-bottom" />
									<div class="absolute inset-x-0 bottom-0 z-20 h-1.5 bg-mossDark"></div>
								</div>
								{option}
							</button>
						{/each}
					</div>
				</div>
			</div>
		{/if}
		{#if selectedTreeHistory}
			<div class="fixed inset-0 z-[115] flex items-center justify-center bg-ink/85 p-4">
				<div class="anim-pop px-shadow-lg max-h-[85vh] w-full max-w-lg overflow-hidden border-4 border-ink bg-parchment text-ink" role="dialog" aria-modal="true" aria-labelledby="tree-history-title">
					<div class="flex items-start justify-between gap-3 border-b-[3px] border-ink p-4 sm:p-5">
						<div>
							<h2 id="tree-history-title" class="font-pixel text-xs sm:text-sm">MISI POHON {selectedTreeHistory.type.toUpperCase()}</h2>
							<p class="mt-2 font-mono text-xs text-slateMid">{selectedTreeHistory.completedQuests.length} misi tercatat · {selectedTreeHistory.xp} XP</p>
						</div>
						<button onclick={() => (selectedTreeHistory = null)} aria-label="Tutup riwayat misi" class="px-btn flex h-7 w-7 shrink-0 items-center justify-center bg-maple font-pixel text-[10px] text-ink">X</button>
					</div>
					<div class="max-h-[65vh] space-y-2 overflow-y-auto p-4 sm:p-5">
						{#each selectedTreeHistory.completedQuests as quest (quest.id)}
							<article class="flex items-start gap-3 border-2 border-ink bg-white p-3">
								<img src={getCategoryIcon(quest.tag)} alt="" class="pixel-art h-8 w-8 shrink-0 object-contain" />
								<div class="min-w-0 flex-1">
									<h3 class="font-silk text-xs font-bold">{quest.title}</h3>
									<p class="mt-1 font-mono text-[10px] text-slateMid">{quest.tag} · {formatCompletionDate(quest.completedAt)}</p>
								</div>
								<span class="shrink-0 font-mono text-[10px] font-bold text-mossDark">+{quest.xp} XP</span>
							</article>
						{:else}
							<p class="border-2 border-dashed border-slateLight p-5 text-center font-silk text-xs text-slateMid">Belum ada riwayat misi yang tersimpan untuk pohon ini.</p>
						{/each}
					</div>
				</div>
			</div>
		{/if}
	</div>
{/if}
