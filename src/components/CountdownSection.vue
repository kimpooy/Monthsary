<script setup>
import { computed } from 'vue';
import { Calendar, Sparkles } from 'lucide-vue-next';
import { formatReadableDate, padTwo } from '../utils/timeCalc.js';
import { useReveal } from '../utils/useReveal.js';

const props = defineProps({
  startDate: {
    type: String,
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

const emit = defineEmits(['update-start-date', 'celebrate']);

const { target: sectionRef, isVisible } = useReveal();

const elapsedUnits = computed(() => [
  { label: 'Years', value: padTwo(props.stats.years), tick: false },
  { label: 'Months', value: padTwo(props.stats.months), tick: false },
  { label: 'Days', value: padTwo(props.stats.days), tick: false },
  { label: 'Hours', value: padTwo(props.stats.hours), tick: false },
  { label: 'Minutes', value: padTwo(props.stats.minutes), tick: false },
  { label: 'Seconds', value: padTwo(props.stats.seconds), tick: true }
]);

function handleDateInput(event) {
  const value = event.target.value;
  if (value) {
    emit('update-start-date', value);
  }
}
</script>

<template>
  <section id="countdown" class="border-b border-zinc-200 bg-[#FAFAFA] py-16 lg:py-20">
    <div
      ref="sectionRef"
      class="reveal-block mx-auto max-w-[1200px] px-6"
      :class="{ 'is-visible': isVisible }"
    >
      <!-- Section Heading & Role-Aware Controls -->
      <div class="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p class="text-xs font-medium text-zinc-500">Time Together &amp; Next Monthsary</p>
          <h2 class="mt-2 font-serif text-3xl font-medium tracking-tight text-[#141416] lg:text-4xl [text-wrap:balance]">
            Every second we have counted so far
          </h2>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <label
            v-if="isAdmin"
            for="inline-start-date"
            class="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-600"
          >
            <Calendar class="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            <span class="whitespace-nowrap">Anniversary Start</span>
            <input
              id="inline-start-date"
              type="date"
              :value="startDate"
              @change="handleDateInput"
              class="bg-transparent font-mono text-xs font-medium text-[#141416] focus:outline-none"
            />
          </label>

          <button
            type="button"
            @click="emit('celebrate')"
            class="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-[#141416] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#9F1239] hover:text-[#9F1239] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles class="h-3.5 w-3.5 text-[#9F1239]" aria-hidden="true" />
            <span>Celebrate Today</span>
          </button>
        </div>
      </div>

      <!-- Main Live Counters Grid -->
      <div class="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <!-- Elapsed Time Together (7 cols) -->
        <div class="rounded-xl border border-zinc-200 bg-white p-6 lg:col-span-7 lg:p-8">
          <div class="flex items-center justify-between border-b border-zinc-100 pb-4">
            <div>
              <h3 class="text-sm font-semibold text-[#141416]">Elapsed Time Together</h3>
              <p class="mt-0.5 text-xs text-zinc-500">
                Counting live since {{ formatReadableDate(startDate) }}
              </p>
            </div>
            <span class="font-mono text-xs text-zinc-500 tabular-nums">
              {{ stats.totalHours.toLocaleString() }} hrs total
            </span>
          </div>

          <div class="mt-6 grid grid-cols-3 gap-4 sm:grid-cols-6">
            <div
              v-for="unit in elapsedUnits"
              :key="unit.label"
              class="overflow-hidden rounded-lg border border-zinc-200/70 bg-[#FAFAFA] px-3 py-4 text-center"
            >
              <Transition v-if="unit.tick" name="tick" mode="out-in">
                <div
                  :key="unit.value"
                  class="font-mono text-2xl font-medium tracking-tight text-[#9F1239] sm:text-3xl tabular-nums"
                >
                  {{ unit.value }}
                </div>
              </Transition>
              <div
                v-else
                class="font-mono text-2xl font-medium tracking-tight text-[#141416] sm:text-3xl tabular-nums"
              >
                {{ unit.value }}
              </div>
              <div class="mt-1 text-xs text-zinc-500">
                {{ unit.label }}
              </div>
            </div>
          </div>

          <p class="mt-6 text-xs leading-relaxed text-zinc-500">
            Currently in month <span class="font-mono font-medium text-[#141416] tabular-nums">{{ stats.totalMonths }}</span>
            with <span class="font-mono font-medium text-[#141416] tabular-nums">{{ stats.totalDays.toLocaleString() }}</span>
            calendar days shared together.
          </p>
        </div>

        <!-- Countdown to Next Monthsary (5 cols) -->
        <div class="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-6 lg:col-span-5 lg:p-8">
          <div>
            <div class="flex items-center justify-between border-b border-zinc-100 pb-4">
              <div>
                <h3 class="text-sm font-semibold text-[#141416]">
                  Countdown to Month {{ stats.nextMonthsaryNumber }}
                </h3>
                <p class="mt-0.5 text-xs text-zinc-500">
                  {{ formatReadableDate(stats.nextMonthsaryDate) }}
                </p>
              </div>
              <span class="font-mono text-xs font-medium text-[#9F1239] tabular-nums">
                {{ Math.round(stats.cycleProgress) }}% of month
              </span>
            </div>

            <div class="mt-6 grid grid-cols-4 gap-3">
              <div class="rounded-lg border border-zinc-200/70 bg-[#FAFAFA] px-2 py-3.5 text-center">
                <div class="font-mono text-2xl font-medium text-[#9F1239] tabular-nums">
                  {{ padTwo(stats.countdown.days) }}
                </div>
                <div class="mt-1 text-xs text-zinc-500">Days</div>
              </div>
              <div class="rounded-lg border border-zinc-200/70 bg-[#FAFAFA] px-2 py-3.5 text-center">
                <div class="font-mono text-2xl font-medium text-[#141416] tabular-nums">
                  {{ padTwo(stats.countdown.hours) }}
                </div>
                <div class="mt-1 text-xs text-zinc-500">Hours</div>
              </div>
              <div class="rounded-lg border border-zinc-200/70 bg-[#FAFAFA] px-2 py-3.5 text-center">
                <div class="font-mono text-2xl font-medium text-[#141416] tabular-nums">
                  {{ padTwo(stats.countdown.minutes) }}
                </div>
                <div class="mt-1 text-xs text-zinc-500">Mins</div>
              </div>
              <div class="overflow-hidden rounded-lg border border-zinc-200/70 bg-[#FAFAFA] px-2 py-3.5 text-center">
                <Transition name="tick" mode="out-in">
                  <div
                    :key="stats.countdown.seconds"
                    class="font-mono text-2xl font-medium text-[#141416] tabular-nums"
                  >
                    {{ padTwo(stats.countdown.seconds) }}
                  </div>
                </Transition>
                <div class="mt-1 text-xs text-zinc-500">Secs</div>
              </div>
            </div>
          </div>

          <div class="mt-6">
            <div class="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
              <div
                class="h-full rounded-full bg-[#9F1239] transition-[width] duration-500"
                :style="{ width: `${stats.cycleProgress}%` }"
              ></div>
            </div>
            <p class="mt-3 text-xs text-zinc-500">
              <template v-if="stats.isMonthsaryToday">
                Today is your monthly milestone day. Tap Celebrate Today above!
              </template>
              <template v-else>
                {{ stats.countdown.days }} days and {{ stats.countdown.hours }} hours until Month {{ stats.nextMonthsaryNumber }}.
              </template>
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
