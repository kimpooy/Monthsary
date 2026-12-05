<script setup>
defineProps({
  siteTitle: {
    type: String,
    required: true
  },
  isAdmin: {
    type: Boolean,
    required: true
  }
});

const emit = defineEmits(['open-studio', 'logout']);
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-zinc-200/80 bg-[#FAFAFA]/92 backdrop-blur-md">
    <div class="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6">
      <a
        href="#overview"
        class="font-serif text-xl font-semibold tracking-tight text-[#141416] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9F1239]"
      >
        {{ siteTitle }}
      </a>

      <nav
        aria-label="Primary"
        class="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600"
      >
        <a
          href="#overview"
          class="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#141416] hover:underline underline-offset-4 decoration-zinc-300"
        >
          Overview
        </a>
        <a
          href="#countdown"
          class="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#141416] hover:underline underline-offset-4 decoration-zinc-300"
        >
          Countdown
        </a>
        <a
          href="#open-letter"
          class="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#141416] hover:underline underline-offset-4 decoration-zinc-300"
        >
          Open Letter
        </a>
        <a
          href="#gallery"
          class="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#141416] hover:underline underline-offset-4 decoration-zinc-300"
        >
          Gallery
        </a>
      </nav>

      <div class="flex items-center shrink-0">
        <button
          v-if="isAdmin"
          type="button"
          @click="emit('open-studio')"
          class="min-h-[40px] px-4 py-2 text-xs font-medium text-white bg-[#141416] rounded-lg transition-colors duration-150 hover:bg-[#9F1239] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
        >
          Customize
        </button>
        <button
          v-else
          type="button"
          @click="emit('logout')"
          class="min-h-[40px] px-4 py-2 text-xs font-medium text-zinc-700 border border-zinc-300 bg-white rounded-lg transition-colors duration-150 hover:border-zinc-500 hover:text-[#141416] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
        >
          Sign Out
        </button>
      </div>
    </div>
  </header>
</template>
