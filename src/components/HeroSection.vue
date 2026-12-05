<script setup>
import { ref } from 'vue';
import { ArrowDownRight, Heart, Pencil, Upload } from 'lucide-vue-next';
import { formatReadableDate } from '../utils/timeCalc.js';

defineProps({
  keepsake: {
    type: Object,
    required: true
  },
  stats: {
    type: Object,
    required: true
  },
  isAdmin: {
    type: Boolean,
    required: true
  }
});

const emit = defineEmits(['edit-letter', 'upload-photo']);

const heroImageError = ref(false);
</script>

<template>
  <section id="overview" class="border-b border-zinc-200 bg-white">
    <div class="mx-auto max-w-[1200px] px-6 py-12 lg:py-16">
      <!-- Split Hero -->
      <div class="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
        <div class="animate-rise flex flex-col justify-between lg:col-span-6 lg:py-4">
          <div class="space-y-6">
            <div class="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-500">
              <span>{{ keepsake.partnerA }} &amp; {{ keepsake.partnerB }}</span>
              <span aria-hidden="true">·</span>
              <span>Since {{ formatReadableDate(keepsake.startDate) }}</span>
              <span aria-hidden="true">·</span>
              <span>{{ isAdmin ? 'Admin Mode' : `For ${keepsake.partnerA}` }}</span>
            </div>

            <h1
              class="font-serif text-[clamp(2.5rem,4.5vw,4.1rem)] font-medium leading-[1.06] tracking-tight text-[#141416] [text-wrap:balance]"
            >
              {{ keepsake.heroHeadline }}
            </h1>

            <p class="max-w-xl text-base leading-relaxed text-zinc-600">
              {{ keepsake.heroSubtitle }}
            </p>
          </div>

          <div class="mt-8 flex flex-wrap items-center gap-3 pt-4">
            <template v-if="isAdmin">
              <button
                type="button"
                @click="emit('upload-photo')"
                class="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#9F1239] px-5 py-2.5 text-sm font-medium text-white transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#881337] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
              >
                <Upload class="h-4 w-4" aria-hidden="true" />
                <span>Upload Photo</span>
              </button>

              <button
                type="button"
                @click="emit('edit-letter')"
                class="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-[#141416] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#9F1239] hover:text-[#9F1239] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
              >
                <Pencil class="h-4 w-4" aria-hidden="true" />
                <span>Edit Letter</span>
              </button>
            </template>

            <template v-else>
              <a
                href="#open-letter"
                class="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#9F1239] px-5 py-2.5 text-sm font-medium text-white transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#881337] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
              >
                <span>Open the Letter</span>
                <ArrowDownRight class="h-4 w-4" aria-hidden="true" />
              </a>

              <a
                href="#gallery"
                class="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-[#141416] transition-all duration-150 hover:-translate-y-0.5 hover:border-zinc-400 hover:bg-zinc-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
              >
                View Photo Gallery
              </a>
            </template>
          </div>
        </div>

        <div class="animate-rise lg:col-span-6 flex flex-col" style="animation-delay: 120ms">
          <figure class="flex-1 flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-[#F6F6F7]">
            <div class="relative flex-1 min-h-[300px] lg:min-h-[380px] overflow-hidden">
              <img
                v-if="keepsake.heroImage && !heroImageError"
                :src="keepsake.heroImage"
                :alt="keepsake.heroCaption || 'Couple photograph'"
                referrerpolicy="no-referrer"
                @error="heroImageError = true"
                class="animate-ken-burns h-full w-full object-cover"
              />
              <div
                v-else
                class="flex h-full min-h-[300px] w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-200 p-8 text-center"
              >
                <Heart class="mb-3 h-8 w-8 text-zinc-400" aria-hidden="true" />
                <p class="font-serif text-xl text-zinc-700">
                  {{ keepsake.partnerA }} &amp; {{ keepsake.partnerB }}
                </p>
              </div>
            </div>
            <figcaption class="border-t border-zinc-200 bg-white px-4 py-3 text-xs font-serif italic text-zinc-500">
              Fig. 01 — {{ keepsake.heroCaption }}
            </figcaption>
          </figure>
        </div>
      </div>

      <!-- 4-Column Summary Strip -->
      <div
        class="animate-rise mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-zinc-200 bg-zinc-200 lg:grid-cols-4"
        style="animation-delay: 220ms"
      >
        <div class="bg-white px-5 py-4">
          <p class="text-xs font-medium text-zinc-500">Months Together</p>
          <p class="mt-1 font-mono text-2xl font-medium text-[#141416] tabular-nums">
            {{ stats.totalMonths }}
          </p>
        </div>
        <div class="bg-white px-5 py-4">
          <p class="text-xs font-medium text-zinc-500">Days Counting</p>
          <p class="mt-1 font-mono text-2xl font-medium text-[#141416] tabular-nums">
            {{ stats.totalDays.toLocaleString() }}
          </p>
        </div>
        <div class="bg-white px-5 py-4">
          <p class="text-xs font-medium text-zinc-500">Next Monthsary</p>
          <p class="mt-1 font-mono text-2xl font-medium text-[#9F1239] tabular-nums">
            {{ stats.isMonthsaryToday ? 'Today' : `${stats.countdown.days}d ${stats.countdown.hours}h` }}
          </p>
        </div>
        <div class="bg-white px-5 py-4">
          <p class="text-xs font-medium text-zinc-500">Memories Saved</p>
          <p class="mt-1 font-mono text-2xl font-medium text-[#141416] tabular-nums">
            {{ keepsake.photos.length }}
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
