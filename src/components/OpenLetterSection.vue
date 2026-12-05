<script setup>
import { ref, watch } from 'vue';
import { MailOpen, Lock, Pencil, Check, X, Copy, Plus, Heart } from 'lucide-vue-next';
import { useReveal } from '../utils/useReveal.js';

const props = defineProps({
  letter: {
    type: Object,
    required: true
  },
  marginNotes: {
    type: Array,
    required: true
  },
  partnerA: {
    type: String,
    required: true
  },
  partnerB: {
    type: String,
    required: true
  },
  isAdmin: {
    type: Boolean,
    required: true
  }
});

const emit = defineEmits(['save-letter', 'add-note', 'delete-note', 'toast']);

const { target: sectionRef, isVisible } = useReveal();
const isEnvelopeOpen = ref(false);
const openingPhase = ref('sealed'); // 'sealed' | 'unsealing' | 'sliding' | 'open'
const isEditing = ref(false);
const revealedNoteIds = ref([]);
const showAddNote = ref(false);
const newNote = ref({ prompt: '', answer: '' });

const draft = ref({
  dateLabel: props.letter.dateLabel,
  salutation: props.letter.salutation,
  headline: props.letter.headline,
  bodyText: props.letter.body.join('\n\n'),
  closing: props.letter.closing,
  signature: props.letter.signature,
  postscript: props.letter.postscript
});

watch(
  () => props.letter,
  (next) => {
    draft.value = {
      dateLabel: next.dateLabel,
      salutation: next.salutation,
      headline: next.headline,
      bodyText: Array.isArray(next.body) ? next.body.join('\n\n') : '',
      closing: next.closing,
      signature: next.signature,
      postscript: next.postscript
    };
  },
  { deep: true }
);

function openEnvelope() {
  if (isEnvelopeOpen.value || openingPhase.value !== 'sealed') return;
  openingPhase.value = 'unsealing';
  setTimeout(() => {
    openingPhase.value = 'sliding';
  }, 260);
  setTimeout(() => {
    isEnvelopeOpen.value = true;
    openingPhase.value = 'open';
  }, 640);
}

function sealEnvelope() {
  isEditing.value = false;
  isEnvelopeOpen.value = false;
  openingPhase.value = 'sealed';
}

function startEditing() {
  if (!props.isAdmin) return;
  isEnvelopeOpen.value = true;
  openingPhase.value = 'open';
  isEditing.value = true;
}

defineExpose({
  openEditor: startEditing
});

function saveDraft() {
  const paragraphs = draft.value.bodyText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  emit('save-letter', {
    dateLabel: draft.value.dateLabel.trim() || 'Written for our Monthsary',
    salutation: draft.value.salutation.trim() || 'My dearest,',
    headline: draft.value.headline.trim() || 'A letter for us',
    body: paragraphs.length > 0 ? paragraphs : ['Thank you for every moment we share.'],
    closing: draft.value.closing.trim() || 'Always yours,',
    signature: draft.value.signature.trim() || props.partnerB,
    postscript: draft.value.postscript.trim()
  });
  isEditing.value = false;
}

async function copyLetter() {
  const fullText = [
    props.letter.salutation,
    '',
    props.letter.headline,
    '',
    ...props.letter.body,
    '',
    props.letter.closing,
    props.letter.signature,
    props.letter.postscript || ''
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');

  try {
    await navigator.clipboard.writeText(fullText);
    emit('toast', 'Letter copied to clipboard');
  } catch {
    emit('toast', 'Unable to copy automatically — select text to copy');
  }
}

function toggleNote(id) {
  if (revealedNoteIds.value.includes(id)) {
    revealedNoteIds.value = revealedNoteIds.value.filter((item) => item !== id);
  } else {
    revealedNoteIds.value = [...revealedNoteIds.value, id];
  }
}

function submitNote() {
  if (!newNote.value.prompt.trim() || !newNote.value.answer.trim()) {
    return;
  }
  const created = {
    id: `note-${Date.now()}`,
    prompt: newNote.value.prompt.trim(),
    answer: newNote.value.answer.trim()
  };
  emit('add-note', created);
  revealedNoteIds.value = [...revealedNoteIds.value, created.id];
  newNote.value = { prompt: '', answer: '' };
  showAddNote.value = false;
}
</script>

<template>
  <section id="open-letter" class="border-b border-zinc-200 bg-white py-16 lg:py-24">
    <div
      ref="sectionRef"
      class="reveal-block mx-auto max-w-[1200px] px-6"
      :class="{ 'is-visible': isVisible }"
    >
      <div class="flex flex-col gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="text-xs font-medium text-zinc-500">Open Letter &amp; Margin Notes</p>
          <h2 class="mt-2 font-serif text-3xl font-medium tracking-tight text-[#141416] lg:text-4xl [text-wrap:balance]">
            Words kept for this month
          </h2>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            v-if="isAdmin && !isEditing"
            type="button"
            @click="startEditing"
            class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#9F1239] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#881337] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Pencil class="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit Letter</span>
          </button>

          <button
            v-if="isEnvelopeOpen && !isEditing"
            type="button"
            @click="copyLetter"
            class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Copy class="h-3.5 w-3.5" aria-hidden="true" />
            <span>Copy</span>
          </button>

          <button
            v-if="isEnvelopeOpen"
            type="button"
            @click="sealEnvelope"
            class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Lock class="h-3.5 w-3.5" aria-hidden="true" />
            <span>Fold &amp; Seal</span>
          </button>
        </div>
      </div>

      <!-- Asymmetric 70 / 30 Reading Canvas -->
      <div class="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        <!-- Left 8 cols: Multi-stage Animated Envelope & Staggered Letter -->
        <div class="lg:col-span-8">
          <Transition name="letter-unfold" mode="out-in">
            <!-- Sealed Envelope State -->
            <div
              v-if="!isEnvelopeOpen"
              key="sealed"
              class="relative overflow-hidden rounded-xl border border-zinc-200 bg-[#F4F4F5] p-6 sm:p-12"
            >
              <div class="mx-auto max-w-xl">
                <div
                  class="relative overflow-hidden rounded-xl border border-zinc-300 bg-white shadow-sm transition-transform duration-300 hover:-translate-y-1"
                >
                  <!-- Sliding Stationery Peek Inside Envelope -->
                  <div
                    class="envelope-letter-peek mx-6 mt-4 rounded-t-lg border border-b-0 border-zinc-200 bg-[#FAFAFA] px-6 py-4 text-center opacity-0"
                    :class="{ 'is-peeking': openingPhase === 'sliding' }"
                    aria-hidden="true"
                  >
                    <p class="font-serif text-lg italic text-zinc-600">{{ letter.salutation }}</p>
                    <div class="mx-auto mt-2 h-1.5 w-2/3 rounded bg-zinc-200"></div>
                  </div>

                  <!-- Top Envelope Flap -->
                  <div
                    class="envelope-flap relative z-10 border-b border-zinc-200 bg-[#FAFAFA] px-8 py-12 text-center"
                    :class="openingPhase !== 'sealed' ? 'is-open opacity-0' : ''"
                  >
                    <p class="text-xs font-medium text-zinc-500">
                      For {{ partnerA }} · From {{ partnerB }}
                    </p>
                    <p class="mt-2 font-serif text-2xl italic text-[#141416]">
                      {{ letter.dateLabel }}
                    </p>

                    <!-- Tactile Wax Seal with Subtle Pulse Ring -->
                    <div class="mt-8 flex justify-center">
                      <div class="relative flex items-center justify-center">
                        <span
                          aria-hidden="true"
                          class="animate-seal-ring pointer-events-none absolute h-20 w-20 rounded-full border border-[#9F1239]/35"
                        ></span>
                        <button
                          type="button"
                          @click="openEnvelope"
                          aria-label="Open sealed monthsary letter"
                          class="animate-float-slow group relative flex h-20 w-20 items-center justify-center rounded-full bg-[#9F1239] text-white shadow-md transition-all duration-300 hover:scale-105 hover:bg-[#881337] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9F1239]"
                          :class="openingPhase !== 'sealed' ? 'scale-75 opacity-0' : ''"
                        >
                          <span
                            class="absolute inset-1.5 rounded-full border border-white/30"
                            aria-hidden="true"
                          ></span>
                          <Heart class="h-7 w-7 fill-white/95 transition-transform duration-200 group-hover:scale-110" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <p class="mt-4 text-xs font-medium text-zinc-500">
                      {{ openingPhase === 'sealed' ? 'Click the wax seal to unseal & read' : 'Unsealing letter...' }}
                    </p>
                  </div>

                  <!-- Envelope Lower Body -->
                  <div class="flex flex-wrap items-center justify-between gap-4 bg-white px-6 py-4">
                    <span class="text-xs text-zinc-500">
                      Sealed keepsake letter
                    </span>
                    <button
                      type="button"
                      @click="openEnvelope"
                      :disabled="openingPhase !== 'sealed'"
                      class="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#141416] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#9F1239] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <MailOpen class="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Open Letter</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Opened Letter State (Staggered Line-by-Line Reveal) -->
            <article
              v-else-if="!isEditing"
              key="reading"
              class="rounded-xl border border-zinc-200 bg-[#FAFAFA] p-6 sm:p-10 lg:p-12"
            >
              <div class="mx-auto max-w-2xl">
                <div
                  class="animate-rise flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-4 text-xs text-zinc-500"
                >
                  <span>{{ letter.dateLabel }}</span>
                  <span>For {{ partnerA }}</span>
                </div>

                <h3
                  class="animate-rise mt-8 font-serif text-3xl font-medium leading-snug text-[#141416] sm:text-4xl [text-wrap:balance]"
                  style="animation-delay: 80ms"
                >
                  {{ letter.headline }}
                </h3>

                <p
                  class="animate-rise mt-8 font-serif text-xl italic text-zinc-700"
                  style="animation-delay: 160ms"
                >
                  {{ letter.salutation }}
                </p>

                <div class="mt-6 space-y-5 text-[15px] leading-[1.82] text-zinc-700">
                  <p
                    v-for="(paragraph, index) in letter.body"
                    :key="index"
                    class="animate-rise"
                    :style="{ animationDelay: `${240 + index * 110}ms` }"
                    :class="
                      index === 0
                        ? 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:leading-[0.85] first-letter:text-[#9F1239]'
                        : ''
                    "
                  >
                    {{ paragraph }}
                  </p>
                </div>

                <div
                  class="animate-rise mt-10 border-t border-zinc-200 pt-6"
                  :style="{ animationDelay: `${260 + letter.body.length * 110}ms` }"
                >
                  <p class="font-serif text-lg italic text-zinc-600">{{ letter.closing }}</p>
                  <p class="mt-1 font-serif text-2xl font-medium text-[#141416]">
                    {{ letter.signature }}
                  </p>
                  <p v-if="letter.postscript" class="mt-6 text-xs leading-relaxed text-zinc-500">
                    {{ letter.postscript }}
                  </p>
                </div>
              </div>
            </article>

            <!-- Admin Letter Composer -->
            <form
              v-else
              key="editing"
              @submit.prevent="saveDraft"
              class="rounded-xl border border-zinc-200 bg-[#FAFAFA] p-6 sm:p-8"
            >
              <div class="flex items-center justify-between border-b border-zinc-200 pb-4">
                <div>
                  <h3 class="text-sm font-semibold text-[#141416]">Write Your Open Letter</h3>
                  <p class="mt-0.5 text-xs text-zinc-500">
                    Separate paragraphs with a blank line. Saving updates what Dhanisa sees in Viewer mode.
                  </p>
                </div>
                <button
                  type="button"
                  @click="isEditing = false"
                  class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:text-[#141416] cursor-pointer"
                  aria-label="Cancel editing"
                >
                  <X class="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div class="mt-6 space-y-4">
                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label class="block text-xs font-medium text-zinc-600">Occasion Label</label>
                    <input
                      v-model="draft.dateLabel"
                      type="text"
                      class="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-[#141416] focus:border-[#9F1239] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-zinc-600">Salutation</label>
                    <input
                      v-model="draft.salutation"
                      type="text"
                      class="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-[#141416] focus:border-[#9F1239] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label class="block text-xs font-medium text-zinc-600">Letter Headline</label>
                  <input
                    v-model="draft.headline"
                    type="text"
                    class="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 font-serif text-lg text-[#141416] focus:border-[#9F1239] focus:outline-none"
                  />
                </div>

                <div>
                  <label class="block text-xs font-medium text-zinc-600">Letter Body</label>
                  <textarea
                    v-model="draft.bodyText"
                    rows="9"
                    class="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-3 text-sm leading-relaxed text-[#141416] focus:border-[#9F1239] focus:outline-none"
                  ></textarea>
                </div>

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label class="block text-xs font-medium text-zinc-600">Closing</label>
                    <input
                      v-model="draft.closing"
                      type="text"
                      class="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-[#141416] focus:border-[#9F1239] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-zinc-600">Signature</label>
                    <input
                      v-model="draft.signature"
                      type="text"
                      class="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-[#141416] focus:border-[#9F1239] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label class="block text-xs font-medium text-zinc-600">Postscript (Optional)</label>
                  <input
                    v-model="draft.postscript"
                    type="text"
                    class="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-[#141416] focus:border-[#9F1239] focus:outline-none"
                  />
                </div>

                <div class="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    @click="isEditing = false"
                    class="min-h-[40px] rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#9F1239] px-5 py-2 text-xs font-medium text-white hover:bg-[#881337] cursor-pointer"
                  >
                    <Check class="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save Letter</span>
                  </button>
                </div>
              </div>
            </form>
          </Transition>
        </div>

        <!-- Right 4 cols: Interactive Margin Notes -->
        <aside class="lg:col-span-4">
          <div class="rounded-xl border border-zinc-200 bg-[#FAFAFA] p-6">
            <div class="flex items-center justify-between border-b border-zinc-200 pb-4">
              <div>
                <h3 class="text-sm font-semibold text-[#141416]">Little Notes</h3>
                <p class="mt-0.5 text-xs text-zinc-500">Click any card to reveal</p>
              </div>
              <button
                v-if="isAdmin"
                type="button"
                @click="showAddNote = !showAddNote"
                class="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-[#141416] hover:border-zinc-300 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus class="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>

            <Transition name="fade-slide">
              <form
                v-if="isAdmin && showAddNote"
                @submit.prevent="submitNote"
                class="mt-4 space-y-2.5 rounded-lg border border-zinc-200 bg-white p-3.5"
              >
                <input
                  v-model="newNote.prompt"
                  type="text"
                  required
                  placeholder="Prompt (e.g. Open when you miss me)"
                  class="w-full rounded-md border border-zinc-200 px-3 py-2 text-xs text-[#141416] focus:border-[#9F1239] focus:outline-none"
                />
                <textarea
                  v-model="newNote.answer"
                  rows="3"
                  required
                  placeholder="Write the hidden note..."
                  class="w-full rounded-md border border-zinc-200 px-3 py-2 text-xs text-[#141416] focus:border-[#9F1239] focus:outline-none"
                ></textarea>
                <div class="flex justify-end gap-2">
                  <button
                    type="button"
                    @click="showAddNote = false"
                    class="rounded-md px-3 py-1.5 text-xs text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    class="rounded-md bg-[#141416] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#9F1239] cursor-pointer"
                  >
                    Save Note
                  </button>
                </div>
              </form>
            </Transition>

            <div class="mt-4 space-y-3">
              <div
                v-for="(note, idx) in marginNotes"
                :key="note.id"
                class="rounded-lg border bg-white transition-all duration-200 hover:-translate-y-0.5"
                :class="revealedNoteIds.includes(note.id) ? 'border-zinc-400 shadow-xs' : 'border-zinc-200'"
              >
                <button
                  type="button"
                  @click="toggleNote(note.id)"
                  class="flex w-full items-start justify-between gap-3 p-4 text-left cursor-pointer"
                >
                  <div>
                    <span class="font-mono text-[11px] text-zinc-400">
                      0{{ idx + 1 }}
                    </span>
                    <p class="mt-0.5 text-sm font-medium text-[#141416]">
                      {{ note.prompt }}
                    </p>
                  </div>
                  <span class="mt-1 text-xs font-medium text-[#9F1239] whitespace-nowrap shrink-0">
                    {{ revealedNoteIds.includes(note.id) ? 'Hide' : 'Reveal' }}
                  </span>
                </button>

                <Transition name="fade-slide">
                  <div
                    v-if="revealedNoteIds.includes(note.id)"
                    class="border-t border-zinc-100 px-4 py-3.5"
                  >
                    <p class="font-serif text-base italic leading-relaxed text-zinc-700">
                      "{{ note.answer }}"
                    </p>
                    <div v-if="isAdmin" class="mt-2 flex justify-end">
                      <button
                        type="button"
                        @click="emit('delete-note', note.id)"
                        class="text-[11px] text-zinc-400 hover:text-[#9F1239] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </Transition>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </section>
</template>
