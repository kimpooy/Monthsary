<script setup>
import { ref, watch } from 'vue';
import { X, Download, Upload, RotateCcw, Check, LogOut, Pencil } from 'lucide-vue-next';
import { fileToResizedDataUrl } from '../data/keepsake.js';
import { getExportBundle } from '../utils/api.js';

const props = defineProps({
  open: {
    type: Boolean,
    required: true
  },
  keepsake: {
    type: Object,
    required: true
  },
  accountHints: {
    type: Object,
    default: () => ({ adminUsername: 'admin', viewerUsername: 'DhanisaBantang' })
  }
});

const emit = defineEmits([
  'close',
  'save-settings',
  'save-accounts',
  'import-keepsake',
  'reset-keepsake',
  'edit-letter',
  'upload-photo',
  'logout',
  'toast'
]);

const form = ref({
  siteTitle: props.keepsake.siteTitle,
  partnerA: props.keepsake.partnerA,
  partnerB: props.keepsake.partnerB,
  startDate: props.keepsake.startDate,
  heroHeadline: props.keepsake.heroHeadline,
  heroSubtitle: props.keepsake.heroSubtitle,
  heroImage: props.keepsake.heroImage,
  heroCaption: props.keepsake.heroCaption
});

const accountsForm = ref({
  adminUsername: props.accountHints?.adminUsername || 'admin',
  adminPassword: '',
  viewerUsername: props.accountHints?.viewerUsername || 'DhanisaBantang',
  viewerPassword: ''
});

const confirmReset = ref(false);

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      confirmReset.value = false;
      form.value = {
        siteTitle: props.keepsake.siteTitle,
        partnerA: props.keepsake.partnerA,
        partnerB: props.keepsake.partnerB,
        startDate: props.keepsake.startDate,
        heroHeadline: props.keepsake.heroHeadline,
        heroSubtitle: props.keepsake.heroSubtitle,
        heroImage: props.keepsake.heroImage,
        heroCaption: props.keepsake.heroCaption
      };
      accountsForm.value = {
        adminUsername: props.accountHints?.adminUsername || 'admin',
        adminPassword: '',
        viewerUsername: props.accountHints?.viewerUsername || 'DhanisaBantang',
        viewerPassword: ''
      };
    }
  }
);

async function onHeroPhotoUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const dataUrl = await fileToResizedDataUrl(file);
    form.value.heroImage = dataUrl;
  } catch (err) {
    emit('toast', err.message || 'Could not load hero image');
  }
}

function submitSettings() {
  emit('save-settings', {
    siteTitle: form.value.siteTitle.trim() || 'Always & Still',
    partnerA: form.value.partnerA.trim() || 'You',
    partnerB: form.value.partnerB.trim() || 'Me',
    startDate: form.value.startDate || props.keepsake.startDate,
    heroHeadline: form.value.heroHeadline.trim() || 'Every Month, Still Choosing You',
    heroSubtitle: form.value.heroSubtitle.trim(),
    heroImage: form.value.heroImage.trim(),
    heroCaption: form.value.heroCaption.trim()
  });

  if (
    accountsForm.value.adminUsername.trim() !== props.accountHints?.adminUsername ||
    accountsForm.value.viewerUsername.trim() !== props.accountHints?.viewerUsername ||
    accountsForm.value.adminPassword.trim() ||
    accountsForm.value.viewerPassword.trim()
  ) {
    emit('save-accounts', {
      adminUsername: accountsForm.value.adminUsername.trim(),
      adminPassword: accountsForm.value.adminPassword.trim(),
      viewerUsername: accountsForm.value.viewerUsername.trim(),
      viewerPassword: accountsForm.value.viewerPassword.trim()
    });
  }

  emit('close');
}

async function exportBackup() {
  const bundle = await getExportBundle();
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'keepsake.json';
  a.click();
  URL.revokeObjectURL(url);
  emit('toast', 'keepsake.json downloaded — replace public/keepsake.json on GitHub to publish updates');
}

function importBackup(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      const importedKeepsake = parsed?.keepsake ? parsed.keepsake : parsed;
      if (!importedKeepsake || typeof importedKeepsake !== 'object' || !importedKeepsake.startDate) {
        emit('toast', 'Invalid keepsake.json file');
        return;
      }
      emit('import-keepsake', parsed);
      emit('close');
    } catch {
      emit('toast', 'Could not read keepsake.json file');
    }
  };
  reader.readAsText(file);
}

function handleReset() {
  emit('reset-keepsake');
  confirmReset.value = false;
  emit('close');
}
</script>

<template>
  <Transition name="modal-fade">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-end bg-black/45 backdrop-blur-xs"
      @click.self="emit('close')"
    >
      <div class="flex h-full w-full max-w-lg flex-col border-l border-zinc-200 bg-white shadow-2xl">
        <div class="flex items-center justify-between border-b border-zinc-200 px-6 py-5">
          <div>
            <h2 class="font-serif text-2xl font-medium text-[#141416]">Admin Keepsake Studio</h2>
            <p class="text-xs text-zinc-500">Edit details, manage Viewer &amp; Admin passcodes, or switch accounts</p>
          </div>
          <button
            type="button"
            @click="emit('close')"
            class="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:text-[#141416] cursor-pointer"
            aria-label="Close settings"
          >
            <X class="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form @submit.prevent="submitSettings" class="flex-1 space-y-5 overflow-y-auto px-6 py-6">
          <div class="grid grid-cols-2 gap-3 rounded-lg border border-zinc-200 bg-[#FAFAFA] p-3">
            <button
              type="button"
              @click="emit('close'); emit('upload-photo')"
              class="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#9F1239] px-3 py-2 text-xs font-medium text-white hover:bg-[#881337] cursor-pointer"
            >
              <Upload class="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload Photo</span>
            </button>
            <button
              type="button"
              @click="emit('close'); emit('edit-letter')"
              class="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-[#141416] hover:border-[#9F1239] hover:text-[#9F1239] cursor-pointer"
            >
              <Pencil class="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit Open Letter</span>
            </button>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="block text-xs font-medium text-zinc-600">Website Title</label>
              <input
                v-model="form.siteTitle"
                type="text"
                class="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-[#141416] focus:border-[#BE123C] focus:outline-none"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-zinc-600">Anniversary Start Date</label>
              <input
                v-model="form.startDate"
                type="date"
                class="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 font-mono text-sm text-[#141416] focus:border-[#BE123C] focus:outline-none"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="block text-xs font-medium text-zinc-600">Her Name (Viewer)</label>
              <input
                v-model="form.partnerA"
                type="text"
                class="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-[#141416] focus:border-[#BE123C] focus:outline-none"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-zinc-600">Your Name (Admin)</label>
              <input
                v-model="form.partnerB"
                type="text"
                class="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-[#141416] focus:border-[#BE123C] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label class="block text-xs font-medium text-zinc-600">Hero Headline</label>
            <input
              v-model="form.heroHeadline"
              type="text"
              class="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 font-serif text-lg text-[#141416] focus:border-[#BE123C] focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-zinc-600">Hero Subtitle</label>
            <textarea
              v-model="form.heroSubtitle"
              rows="3"
              class="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-[#141416] focus:border-[#BE123C] focus:outline-none"
            ></textarea>
          </div>

          <div>
            <div class="flex items-center justify-between">
              <label class="block text-xs font-medium text-zinc-600">Cover Photo</label>
              <label class="cursor-pointer text-xs font-medium text-[#BE123C] hover:underline">
                <span>Upload Cover Photo</span>
                <input type="file" accept="image/*" class="sr-only" @change="onHeroPhotoUpload" />
              </label>
            </div>
            <input
              v-model="form.heroImage"
              type="text"
              placeholder="Image URL or uploaded photo"
              class="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-xs text-[#141416] focus:border-[#BE123C] focus:outline-none"
            />
            <input
              v-model="form.heroCaption"
              type="text"
              placeholder="Photo caption"
              class="mt-2 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-xs text-[#141416] focus:border-[#BE123C] focus:outline-none"
            />
          </div>

          <!-- Account Passcode Management -->
          <div class="border-t border-zinc-200 pt-5">
            <p class="text-xs font-semibold text-[#141416]">Account Login Settings</p>
            <p class="mt-0.5 text-xs text-zinc-500">
              Leave password blank to keep the current passcode.
            </p>
            <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label class="block text-[11px] font-medium text-zinc-500">Viewer Username (Her)</label>
                <input
                  v-model="accountsForm.viewerUsername"
                  type="text"
                  class="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs text-[#141416] focus:border-[#BE123C] focus:outline-none"
                />
              </div>
              <div>
                <label class="block text-[11px] font-medium text-zinc-500">New Viewer Passcode</label>
                <input
                  v-model="accountsForm.viewerPassword"
                  type="password"
                  placeholder="Unchanged"
                  class="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs text-[#141416] focus:border-[#BE123C] focus:outline-none"
                />
              </div>
              <div>
                <label class="block text-[11px] font-medium text-zinc-500">Admin Username (You)</label>
                <input
                  v-model="accountsForm.adminUsername"
                  type="text"
                  class="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs text-[#141416] focus:border-[#BE123C] focus:outline-none"
                />
              </div>
              <div>
                <label class="block text-[11px] font-medium text-zinc-500">New Admin Passcode</label>
                <input
                  v-model="accountsForm.adminPassword"
                  type="password"
                  placeholder="Unchanged"
                  class="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs text-[#141416] focus:border-[#BE123C] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <!-- Publish to GitHub / Vercel & Account Switch -->
          <div class="border-t border-zinc-200 pt-5">
            <p class="text-xs font-semibold text-[#141416]">Publish Updates (GitHub / Vercel)</p>
            <p class="mt-0.5 text-xs text-zinc-500">
              After uploading photos or editing the letter, download keepsake.json and replace public/keepsake.json in your GitHub repo so Dhanisa sees your updates on her link.
            </p>
            <div class="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                @click="exportBackup"
                class="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-1.5 text-xs font-medium text-[#141416] hover:bg-zinc-100 cursor-pointer"
              >
                <Download class="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download keepsake.json</span>
              </button>

              <label class="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-1.5 text-xs font-medium text-[#141416] hover:bg-zinc-100">
                <Upload class="h-3.5 w-3.5" aria-hidden="true" />
                <span>Import keepsake.json</span>
                <input type="file" accept="application/json" class="sr-only" @change="importBackup" />
              </label>

              <button
                v-if="!confirmReset"
                type="button"
                @click="confirmReset = true"
                class="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 hover:border-red-300 hover:text-red-600 cursor-pointer"
              >
                <RotateCcw class="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Defaults</span>
              </button>

              <button
                v-else
                type="button"
                @click="handleReset"
                class="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
              >
                <span>Confirm Reset</span>
              </button>

              <button
                type="button"
                @click="emit('logout')"
                class="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-[#141416] hover:border-[#BE123C] hover:text-[#BE123C] cursor-pointer"
              >
                <LogOut class="h-3.5 w-3.5" aria-hidden="true" />
                <span>Switch Account</span>
              </button>
            </div>
          </div>

          <div class="sticky bottom-0 flex items-center justify-end gap-3 border-t border-zinc-200 bg-white pt-4">
            <button
              type="button"
              @click="emit('close')"
              class="min-h-[40px] rounded-lg border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#BE123C] px-5 py-2 text-xs font-medium text-white hover:bg-[#9F1239] cursor-pointer"
            >
              <Check class="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </Transition>
</template>
