<script lang="ts">
	import { getRankForLevel, renderPixelAvatarSVG, renderRankBadgeSVG, type Friend, type UserState } from '#lib/store.ts';

	let {
		user,
		friends,
		activeFriendId,
		mobileChatOpen,
		onSelect,
		onViewProfile,
		onSendChat,
		onAddFriend,
		onMobileBack
	}: {
		user: UserState;
		friends: Friend[];
		activeFriendId: string | null;
		mobileChatOpen: boolean;
		onSelect: (id: string) => void;
		onViewProfile: (friend: Friend) => void;
		onSendChat: (id: string, text: string) => void | Promise<void>;
		onAddFriend: (username: string) => void | Promise<void>;
		onMobileBack: () => void;
	} = $props();

	let chatInput = $state('');
	let friendInput = $state('');
	let activeFriend = $derived(friends.find((friend) => friend.id === activeFriendId) ?? friends[0] ?? null);

	function submitChat(event: SubmitEvent) {
		event.preventDefault();
		if (!activeFriend || !chatInput.trim()) return;
		void onSendChat(activeFriend.id, chatInput.trim());
		chatInput = '';
	}

	function submitFriend(event: SubmitEvent) {
		event.preventDefault();
		if (!friendInput.trim()) return;
		void onAddFriend(friendInput.trim());
		friendInput = '';
	}
</script>

<div class="anim-screen grid grid-cols-1 gap-6 lg:grid-cols-12">
	<section class="flex flex-col gap-4 lg:col-span-5 lg:flex {mobileChatOpen ? 'hidden' : ''}">
		<div class="px-card flex flex-col gap-3 bg-slateMid p-4">
			<div class="flex items-center justify-between">
				<h2 class="font-pixel text-xs text-parchment sm:text-sm">DAFTAR TEMAN</h2>
				<span class="border-2 border-ink bg-slateDeep px-2 py-0.5 font-mono text-xs text-mossLight">{friends.filter((friend) => friend.online).length} Online</span>
			</div>
			<div class="flex items-center gap-2 border-2 border-ink bg-slateNight p-2">
				<div class="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-ink bg-slateMid">{@html renderPixelAvatarSVG(user.avatarColor ?? '#4a7c59')}</div>
				<div class="min-w-0">
					<div class="truncate font-silk text-xs font-bold text-parchment">{user.name}</div>
					<div class="truncate font-mono text-[10px] text-parchmentDark">@{user.username}</div>
				</div>
			</div>
			<form onsubmit={submitFriend} class="flex gap-2">
				<input bind:value={friendInput} type="text" placeholder="Username teman..." class="min-w-0 flex-1 border-[3px] border-ink bg-slateNight px-3 py-2 font-mono text-xs text-parchment focus:border-mossLight focus:outline-none" />
				<button type="submit" class="px-btn shrink-0 bg-moss px-3 py-2 font-silk text-xs text-parchment">+ Add</button>
			</form>
		</div>
		<div class="flex max-h-[520px] flex-col gap-3 overflow-y-auto pr-1">
			{#each friends as friend (friend.id)}
				<article class="px-card flex items-center justify-between gap-2 p-3 {friend.id === activeFriend?.id ? 'bg-slateLight' : 'bg-slateMid'}">
					<button onclick={() => onSelect(friend.id)} class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left">
						<div class="relative h-10 w-10 shrink-0 border-2 border-ink">
							{@html renderPixelAvatarSVG(friend.color)}
							<span class="absolute -bottom-1 -right-1 h-3 w-3 border-2 border-ink {friend.online ? 'bg-mossLight' : 'bg-slateLight'}"></span>
						</div>
						<div class="min-w-0">
							<div class="flex items-center gap-1.5">
								<span class="truncate font-silk text-xs font-bold text-parchment">{friend.name}</span>
								{@html renderRankBadgeSVG(getRankForLevel(friend.level), 'w-4 h-4')}
							</div>
							<div class="font-mono text-[10px] text-parchmentDark">Lv.{friend.level} &bull; {getRankForLevel(friend.level).name}</div>
						</div>
					</button>
					<div class="flex shrink-0 items-center gap-1.5">
						<button onclick={() => onViewProfile(friend)} class="px-btn bg-parchment px-2 py-1 font-silk text-[10px] font-bold text-ink">Profil</button>
						<button onclick={() => onSelect(friend.id)} class="px-btn bg-moss px-2 py-1 font-silk text-[10px] text-parchment">Chat</button>
					</div>
				</article>
			{/each}
			{#if friends.length === 0}
				<div class="px-card bg-slateDeep p-6 text-center font-silk text-xs text-parchmentDark">Belum ada teman. Tambahkan username teman di atas.</div>
			{/if}
		</div>
	</section>

	<section class="flex flex-col lg:col-span-7 lg:flex {!mobileChatOpen ? 'hidden' : ''}">
		<div class="px-card flex h-[calc(100dvh-9rem)] min-h-[420px] flex-col overflow-hidden bg-slateDeep lg:h-[520px]">
			{#if activeFriend}
				<div class="flex flex-col gap-2 border-b-[3px] border-ink bg-slateMid p-3.5">
					<button onclick={onMobileBack} class="px-btn w-fit bg-slateNight px-3 py-1.5 font-silk text-[10px] text-parchment lg:hidden">← Kembali</button>
					<div class="flex items-center justify-between gap-2">
						<div class="flex min-w-0 items-center gap-3">
							<div class="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-ink bg-slateNight">{@html renderPixelAvatarSVG(activeFriend.color)}</div>
							<div class="min-w-0">
								<div class="flex flex-wrap items-center gap-2">
									<span class="font-silk text-sm font-bold text-parchment">{activeFriend.name}</span>
									<span class="border border-ink px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink" style:background-color={getRankForLevel(activeFriend.level).color}>{getRankForLevel(activeFriend.level).name}</span>
								</div>
								<span class="font-mono text-[11px] text-mossLight">{activeFriend.online ? 'Online' : 'Terakhir aktif baru-baru ini'}</span>
							</div>
						</div>
						<button onclick={() => onViewProfile(activeFriend)} class="px-btn shrink-0 bg-parchment px-2.5 py-1.5 font-silk text-[10px] font-bold text-ink">Lihat Profil</button>
					</div>
				</div>
				<div class="flex-1 space-y-3 overflow-y-auto bg-slateNight/60 p-4">
					{#each activeFriend.chats as message}
						<div class="flex flex-col {message.from === 'me' ? 'items-end' : 'items-start'}">
							<div class="px-shadow-sm max-w-[80%] border-[3px] border-ink px-3 py-2 font-mono text-xs {message.from === 'me' ? 'bg-moss text-parchment' : 'bg-parchment text-ink'}">{message.text}</div>
							<span class="mt-1 font-mono text-[9px] text-parchmentDark">{message.time}</span>
						</div>
					{/each}
				</div>
				<form onsubmit={submitChat} class="flex gap-2 border-t-[3px] border-ink bg-slateMid p-3">
					<input bind:value={chatInput} type="text" placeholder="Tulis pesan semangat..." class="min-w-0 flex-1 border-[3px] border-ink bg-slateNight px-3 py-2.5 font-mono text-xs text-parchment focus:border-mossLight focus:outline-none" />
					<button type="submit" class="px-btn bg-maple px-4 py-2 font-silk text-xs font-bold text-ink">Kirim</button>
				</form>
			{:else}
				<div class="flex flex-1 items-center justify-center font-silk text-sm text-parchmentDark">Pilih teman untuk memulai chat.</div>
			{/if}
		</div>
	</section>
</div>
