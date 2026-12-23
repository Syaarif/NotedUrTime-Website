export type TreeType = 'pine' | 'sakura' | 'beringin' | 'maple';
export type RankName = 'Bronze' | 'Perak' | 'Silver' | 'Gold' | 'Diamond';
export type TaskTag =
	| 'Baca'
	| 'Belajar'
	| 'Ibadah'
	| 'Istirahat'
	| 'Kerja'
	| 'Lainnya'
	| 'Makan'
	| 'Olahraga'
	| 'Pribadi'
	| 'Kreatif';
export type TaskFilter = 'all' | 'active' | 'done';

export interface Rank {
	id: Lowercase<RankName>;
	name: RankName;
	minLevel: number;
	color: string;
	text: string;
	desc: string;
}

export interface TreeStage {
	stage: number;
	name: string;
	minLevel: number;
	desc: string;
}

export interface Task {
	id: string;
	title: string;
	start: string;
	end: string;
	tag: TaskTag;
	xp: number;
	done: boolean;
	completedAt?: string;
}

export interface ChatMessage {
	from: 'me' | 'them';
	text: string;
	time: string;
}

export interface Friend {
	id: string;
	name: string;
	username: string;
	level: number;
	treeType: TreeType;
	online: boolean;
	color: string;
	recentQuests: string[];
	chats: ChatMessage[];
}

export interface UserState {
	name: string;
	username: string;
	totalXp: number;
	treeType: TreeType;
	streak: number;
	avatarColor?: string;
}

export interface ForestTree {
	id: string;
	type: TreeType;
	xp: number;
	level: number;
	stage: number;
	isActive: boolean;
	isMaxed: boolean;
	completedQuests: CompletedQuest[];
	maxedAt?: string;
}

export interface CompletedQuest {
	id: string;
	title: string;
	tag: TaskTag;
	xp: number;
	completedAt: string;
}

export interface LevelProgress {
	level: number;
	currentXp: number;
	nextXp: number;
	pct: number;
}

export const STORAGE_KEY = 'notedurtime_state_v1';

export const RANKS: Rank[] = [
	{ id: 'bronze', name: 'Bronze', minLevel: 1, color: '#b87333', text: '#11151f', desc: 'Penjaga Bibit' },
	{ id: 'perak', name: 'Perak', minLevel: 3, color: '#9ba6b8', text: '#11151f', desc: 'Perawat Tunas' },
	{ id: 'silver', name: 'Silver', minLevel: 5, color: '#d8e0eb', text: '#11151f', desc: 'Pengembara Hutan' },
	{ id: 'gold', name: 'Gold', minLevel: 8, color: '#e6b422', text: '#11151f', desc: 'Pelindung Rimba' },
	{ id: 'diamond', name: 'Diamond', minLevel: 12, color: '#4adede', text: '#11151f', desc: 'Legenda Waktu' }
];

export const TREE_STAGES: TreeStage[] = [
	{ stage: 1, name: 'Bibit', minLevel: 1, desc: 'Awal perjalanan waktu yang disiplin.' },
	{ stage: 2, name: 'Tunas', minLevel: 2, desc: 'Akar kebiasaan mulai tumbuh kuat.' },
	{ stage: 3, name: 'Pohon Muda', minLevel: 4, desc: 'Batang kokoh, daun mulai rindang.' },
	{ stage: 4, name: 'Pohon Dewasa', minLevel: 7, desc: 'Rindang dan memberi ketenangan.' },
	{ stage: 5, name: 'Pohon Legendaris', minLevel: 10, desc: 'Bercahaya & mekar sempurna!' }
];

export const DEFAULT_FRIENDS: Friend[] = [
	{
		id: 'f-alfarizi',
		name: 'Alfarizi',
		username: 'alfarizi',
		level: 6,
		treeType: 'pine',
		online: true,
		color: '#4a7c59',
		recentQuests: ['Review materi kuliah pagi', 'Jogging 30 menit', 'Latihan soal CTF'],
		chats: [
			{ from: 'them', text: 'Halo! Udah beresin jadwal pagi belum?', time: '08:15' },
			{ from: 'me', text: 'Baru mulai nih, semangat!', time: '08:17' }
		]
	},
	{
		id: 'f-ibanisa',
		name: 'Ibanisa',
		username: 'ibanisa',
		level: 9,
		treeType: 'sakura',
		online: true,
		color: '#e899a8',
		recentQuests: ['Membaca buku desain 20 halaman', 'Merapikan catatan Notion', 'Sketsa UI'],
		chats: [{ from: 'them', text: 'Pohon Sakura aku baru mekar di level 9!', time: '09:02' }]
	},
	{
		id: 'f-leon',
		name: 'Leon',
		username: 'leon',
		level: 4,
		treeType: 'maple',
		online: false,
		color: '#d97736',
		recentQuests: ['Coding proyek web', 'Minum air 2L'],
		chats: [{ from: 'them', text: 'Nanti malam kita kejar XP bareng yuk.', time: 'Kemarin' }]
	},
	{
		id: 'f-reizo',
		name: 'Reizo',
		username: 'reizo',
		level: 12,
		treeType: 'pine',
		online: true,
		color: '#4adede',
		recentQuests: ['Boss Quest: Selesaikan modul akhir', 'Meditasi 15 menit', 'Review mingguan'],
		chats: [{ from: 'them', text: 'Akhirnya tembus Diamond juga!', time: '10:22' }]
	},
	{
		id: 'f-yanamarta',
		name: 'Yanamarta',
		username: 'yanamarta',
		level: 2,
		treeType: 'sakura',
		online: true,
		color: '#c96f81',
		recentQuests: ['Merencanakan jadwal besok'],
		chats: [{ from: 'them', text: 'Salam kenal! Seru banget aplikasi ini.', time: '07:40' }]
	}
];

export const DEFAULT_TASKS: Task[] = [
	{ id: 't-1', title: 'Sarapan & Persiapan Pagi', start: '07:00', end: '07:30', tag: 'Pribadi', xp: 20, done: true },
	{ id: 't-2', title: 'Fokus Belajar / Kerjakan Proyek', start: '08:00', end: '10:00', tag: 'Belajar', xp: 50, done: false },
	{ id: 't-3', title: 'Olahraga Ringan / Stretching', start: '16:30', end: '17:00', tag: 'Olahraga', xp: 35, done: false },
	{ id: 't-4', title: 'Evaluasi Jurnal & Jadwal Besok', start: '20:30', end: '21:00', tag: 'Kreatif', xp: 35, done: false }
];

export const SMART_REPLIES = [
	'Keren banget! Lanjutkan konsistensimu!',
	'Wah semangat terus ya, pohonmu pasti makin rimbun.',
	'Setuju! Aku juga lagi nyelesain quest hari ini nih.',
	'Nice! Jangan lupa istirahat sebentar kalau capek.',
	'Gas kejar rank berikutnya bareng-bareng!'
];

export function xpNeededForLevel(level: number): number {
	return 100 + (level - 1) * 40;
}

export function getLevelProgress(totalXp: number): LevelProgress {
	let level = 1;
	let remaining = Math.max(0, totalXp);
	while (remaining >= xpNeededForLevel(level)) {
		remaining -= xpNeededForLevel(level);
		level++;
	}
	const nextXp = xpNeededForLevel(level);
	return { level, currentXp: remaining, nextXp, pct: Math.min(100, Math.round((remaining / nextXp) * 100)) };
}

export function getXpRequiredForLevel(level: number): number {
	let totalXp = 0;
	for (let currentLevel = 1; currentLevel < level; currentLevel++) {
		totalXp += xpNeededForLevel(currentLevel);
	}
	return totalXp;
}

export function getRankForLevel(level: number): Rank {
	let current = RANKS[0];
	for (const rank of RANKS) {
		if (level >= rank.minLevel) current = rank;
	}
	return current;
}

export function getTreeStageForLevel(level: number): TreeStage {
	let current = TREE_STAGES[0];
	for (const stage of TREE_STAGES) {
		if (level >= stage.minLevel) current = stage;
	}
	return current;
}

export function getPixelTreeAsset(type: TreeType, stage: number, withered = false): string {
	const safeStage = Math.min(5, Math.max(1, Math.floor(stage)));
	if (type === 'maple') return '/Assets/trees/tree_maple.webp';
	const species = type === 'pine' ? 'cemara' : type === 'beringin' ? 'beringin' : 'sakura';
	if (withered && safeStage === 5) {
		if (type === 'pine') return '/Assets/trees/tree_cemara_s5_layu.webp';
		if (type === 'sakura') return '/Assets/trees/tree_sakura_s5_layu.webp';
		if (type === 'beringin') return '/Assets/trees/tree_beringin_layu.webp';
	}
	return `/Assets/trees/tree_${species}_s${safeStage}.webp`;
}

export function getCategoryIcon(tag: TaskTag): string {
	const icons: Record<TaskTag, string> = {
		Baca: 'cat_baca',
		Belajar: 'cat_belajar',
		Ibadah: 'cat_ibadah',
		Istirahat: 'cat_istirahat',
		Kerja: 'cat_kerja',
		Lainnya: 'cat_lainnya',
		Makan: 'cat_makan',
		Olahraga: 'cat_olahraga',
		Pribadi: 'cat_lainnya',
		Kreatif: 'cat_lainnya'
	};
	return `/Assets/icons/category/${icons[tag]}.webp`;
}

export function renderRankBadgeSVG(rank: Rank, sizeClass = 'w-6 h-6'): string {
	return `<svg viewBox="0 0 16 16" class="${sizeClass} pixel-art shrink-0"><rect x="2" y="2" width="12" height="8" fill="${rank.color}" stroke="#11151f" stroke-width="1.5"/><polygon points="2,10 14,10 8,15" fill="${rank.color}" stroke="#11151f" stroke-width="1.2"/><rect x="5" y="4" width="6" height="2" fill="#ffffff" opacity="0.55"/></svg>`;
}

export function renderPixelAvatarSVG(color = '#4a7c59'): string {
	const safeColor = color.replace(/[&<>"']/g, (character) => {
		const entities: Record<string, string> = {
			'&': '&amp;',
			'<': '&lt;',
			'>': '&gt;',
			'"': '&quot;',
			"'": '&#39;'
		};
		return entities[character];
	});
	return `<svg viewBox="0 0 16 16" class="w-full h-full pixel-art"><rect x="0" y="0" width="16" height="16" fill="#1a1f2c"/><rect x="4" y="3" width="8" height="7" fill="#f4ecd8"/><rect x="4" y="2" width="8" height="3" fill="${safeColor}"/><rect x="5" y="6" width="2" height="2" fill="#11151f"/><rect x="9" y="6" width="2" height="2" fill="#11151f"/><rect x="3" y="11" width="10" height="5" fill="${safeColor}"/></svg>`;
}
