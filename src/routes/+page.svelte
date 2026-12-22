<script lang="ts">
  // Nanti kita isi logika state & localStorage di sini
  let xp = $state(40);
  let level = $state(1);
  let streak = $state(3);
  let quests = $state([
    { id: 1, title: 'Belajar SvelteKit 30 menit', xp: 20, done: false },
    { id: 2, title: 'Minum air putih', xp: 10, done: true }
  ]);

  let newQuest = $state('');

  function addQuest() {
    if (!newQuest.trim()) return;
    quests.push({ id: Date.now(), title: newQuest, xp: 15, done: false });
    newQuest = '';
  }

  function toggleQuest(id: number) {
    const q = quests.find((item) => item.id === id);
    if (!q) return;
    q.done = !q.done;
    xp += q.done ? q.xp : -q.xp;
  }
</script>

<main class="min-h-screen bg-[#f4efe6] p-6 text-[#2b231d]">
  <div class="mx-auto max-w-4xl">
    <!-- Header Status Bar -->
    <header class="rpg-box mb-6 flex items-center justify-between bg-[#fffdf9] px-5 py-3">
      <div>
        <h1 class="text-xl font-bold tracking-tight">Noted Ur Time</h1>
        <p class="text-sm text-[#6b5e54]">Lv. {level} • Streak {streak} hari</p>
      </div>
      <div class="text-right">
        <span class="text-xs font-semibold uppercase">XP</span>
        <div class="h-4 w-36 overflow-hidden border-2 border-[#2b231d] bg-[#e5ddd0]">
          <div
            class="h-full bg-[#6ba368] transition-all duration-300"
            style="width: {Math.min(xp, 100)}%"
          ></div>
        </div>
      </div>
    </header>

    <!-- Layout Utama -->
    <div class="grid gap-6 md:grid-cols-2">
      <!-- Area Kiri: Pohon Virtual -->
      <section class="rpg-box flex flex-col items-center justify-center bg-[#fffdf9] p-6 text-center">
        <div class="mb-4 flex h-48 w-48 items-center justify-center border-2 border-dashed border-[#c9bfb2] bg-[#f8f5ef]">
          <!-- Ganti dengan <img src="/images/trees/..." class="pixelated h-40 w-40 object-contain" /> -->
          <span class="text-sm text-[#8a7d72]">Area Aset Pohon<br/>(Stage {Math.floor(xp / 35) + 1})</span>
        </div>
        <p class="text-sm font-medium">Selesaikan quest buat menumbuhkan pohonmu!</p>
      </section>

      <!-- Area Kanan: Quest Board -->
      <section class="rpg-box bg-[#fffdf9] p-6">
        <h2 class="mb-4 text-lg font-bold">Quest Harian</h2>

        <form onsubmit={(e) => { e.preventDefault(); addQuest(); }} class="mb-4 flex gap-2">
          <input
            type="text"
            bind:value={newQuest}
            placeholder="Tambah quest baru..."
            class="flex-1 border-2 border-[#2b231d] bg-[#f8f5ef] px-3 py-2 text-sm outline-none"
          />
          <button
            type="submit"
            class="cursor-pointer border-2 border-[#2b231d] bg-[#e8a87c] px-4 py-2 text-sm font-bold hover:bg-[#d99568]"
          >
            +
          </button>
        </form>

        <ul class="space-y-2">
          {#each quests as quest (quest.id)}
            <li class="flex items-center justify-between border-2 border-[#2b231d] bg-[#f8f5ef] px-3 py-2">
              <label class="flex flex-1 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={quest.done}
                  onchange={() => toggleQuest(quest.id)}
                  class="h-4 w-4 accent-[#6ba368]"
                />
                <span class={quest.done ? 'text-sm text-[#8a7d72] line-through' : 'text-sm font-medium'}>
                  {quest.title}
                </span>
              </label>
              <span class="text-xs font-bold text-[#6ba368]">+{quest.xp} XP</span>
            </li>
          {/each}
        </ul>
      </section>
    </div>
  </div>
</main>