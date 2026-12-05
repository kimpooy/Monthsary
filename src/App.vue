<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import LoginGate from './components/LoginGate.vue';
import TopNav from './components/TopNav.vue';
import HeroSection from './components/HeroSection.vue';
import CountdownSection from './components/CountdownSection.vue';
import OpenLetterSection from './components/OpenLetterSection.vue';
import PhotoGallerySection from './components/PhotoGallerySection.vue';
import KeepsakeStudioModal from './components/KeepsakeStudioModal.vue';
import { DEFAULT_KEEPSAKE } from './data/keepsake.js';
import { calculateRelationshipDuration, formatReadableDate } from './utils/timeCalc.js';
import {
  getStoredToken,
  setStoredToken,
  loginAccount,
  logoutAccount,
  fetchKeepsake,
  saveKeepsakeToServer,
  togglePhotoFavoriteOnServer,
  updateAccountsOnServer,
  resetKeepsakeOnServer
} from './utils/api.js';

const authReady = ref(false);
const role = ref(null); // 'admin' | 'viewer' | null
const accountHints = ref({ adminUsername: 'admin', viewerUsername: 'DhanisaBantang' });
const keepsake = ref(structuredClone(DEFAULT_KEEPSAKE));
const now = ref(new Date());
const studioOpen = ref(false);
const toastMessage = ref('');
const petals = ref([]);
const letterSectionRef = ref(null);
const gallerySectionRef = ref(null);

const isAdmin = computed(() => role.value === 'admin');
const stats = computed(() => calculateRelationshipDuration(keepsake.value.startDate, now.value));

let timerId = null;
let toastTimer = null;
let petalTimer = null;

async function loadFromServer() {
  try {
    const data = await fetchKeepsake();
    keepsake.value = data.keepsake;
    role.value = data.role;
    if (data.accountHints) {
      accountHints.value = data.accountHints;
    }
    document.title = `${keepsake.value.siteTitle} — Our Monthsary Keepsake`;
  } catch {
    setStoredToken('');
    role.value = null;
  } finally {
    authReady.value = true;
  }
}

onMounted(() => {
  timerId = window.setInterval(() => {
    now.value = new Date();
  }, 1000);

  if (getStoredToken()) {
    loadFromServer();
  } else {
    authReady.value = true;
  }
});

onUnmounted(() => {
  if (timerId) window.clearInterval(timerId);
  if (toastTimer) window.clearTimeout(toastTimer);
  if (petalTimer) window.clearTimeout(petalTimer);
});

function showToast(message) {
  toastMessage.value = message;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastMessage.value = '';
  }, 3200);
}

async function handleLogin({ username, password, onError, onDone }) {
  try {
    const res = await loginAccount(username, password);
    role.value = res.role;
    await loadFromServer();
    if (res.role === 'viewer') {
      triggerCelebration(false);
      showToast(`Welcome, ${keepsake.value.partnerA} — happy monthsary!`);
    } else {
      showToast('Signed in as Admin — you can upload photos and edit the letter');
    }
  } catch (err) {
    onError?.(err.message || 'Sign in failed');
  } finally {
    onDone?.();
  }
}

async function handleLogout() {
  studioOpen.value = false;
  await logoutAccount();
  role.value = null;
  petals.value = [];
}

async function persistAdminChanges(message) {
  try {
    const res = await saveKeepsakeToServer(keepsake.value);
    keepsake.value = res.keepsake;
    if (message) showToast(message);
  } catch (err) {
    showToast(err.message || 'Could not save changes');
  }
}

function handleUpdateStartDate(newDate) {
  if (!isAdmin.value) return;
  keepsake.value.startDate = newDate;
  persistAdminChanges(`Anniversary start date updated to ${formatReadableDate(newDate)}`);
}

function handleSaveLetter(updatedLetter) {
  if (!isAdmin.value) return;
  keepsake.value.letter = updatedLetter;
  persistAdminChanges('Open letter saved for her to read');
}

function handleAddNote(note) {
  if (!isAdmin.value) return;
  keepsake.value.marginNotes = [...keepsake.value.marginNotes, note];
  persistAdminChanges('Margin note added');
}

function handleDeleteNote(id) {
  if (!isAdmin.value) return;
  keepsake.value.marginNotes = keepsake.value.marginNotes.filter((n) => n.id !== id);
  persistAdminChanges('Margin note removed');
}


function handleAddPhoto(photo) {
  if (!isAdmin.value) return;
  keepsake.value.photos = [photo, ...keepsake.value.photos];
  persistAdminChanges('Photo uploaded to gallery');
}

async function handleToggleFavorite(id) {
  try {
    const res = await togglePhotoFavoriteOnServer(id);
    keepsake.value.photos = res.photos;
  } catch {
    showToast('Could not update favorite');
  }
}

function handleDeletePhoto(id) {
  if (!isAdmin.value) return;
  keepsake.value.photos = keepsake.value.photos.filter((photo) => photo.id !== id);
  persistAdminChanges('Photo removed from gallery');
}

function handleSaveSettings(settings) {
  if (!isAdmin.value) return;
  keepsake.value = {
    ...keepsake.value,
    ...settings
  };
  document.title = `${keepsake.value.siteTitle} — Our Monthsary Keepsake`;
  persistAdminChanges('Keepsake details updated');
}

async function handleSaveAccounts(accountsPayload) {
  if (!isAdmin.value) return;
  try {
    const res = await updateAccountsOnServer(accountsPayload);
    if (res.accountHints) {
      accountHints.value = res.accountHints;
    }
    showToast('Account login details updated');
  } catch (err) {
    showToast(err.message || 'Could not update accounts');
  }
}

async function handleImportKeepsake(imported) {
  if (!isAdmin.value) return;
  const nextKeepsake = imported?.keepsake ? imported.keepsake : imported;
  keepsake.value = nextKeepsake;
  await persistAdminChanges('Keepsake restored from keepsake.json');
  if (imported?.accounts) {
    await handleSaveAccounts({
      adminUsername: imported.accounts.admin?.username,
      adminPassword: imported.accounts.admin?.password,
      viewerUsername: imported.accounts.viewer?.username,
      viewerPassword: imported.accounts.viewer?.password
    });
  }
}

async function handleResetKeepsake() {
  if (!isAdmin.value) return;
  try {
    const res = await resetKeepsakeOnServer();
    keepsake.value = res.keepsake;
    showToast('Restored default keepsake');
  } catch {
    showToast('Could not reset keepsake');
  }
}

function triggerCelebration(withToast = true) {
  const petalColors = [
    'bg-[#9F1239]/75',
    'bg-zinc-400/75',
    'bg-rose-300/80',
    'bg-stone-300/85'
  ];
  const batch = Array.from({ length: 32 }, (_, index) => ({
    id: `${Date.now()}-${index}`,
    left: `${Math.round(Math.random() * 96 + 2)}%`,
    delay: `${(Math.random() * 0.9).toFixed(2)}s`,
    dur: `${(3.2 + Math.random() * 1.8).toFixed(2)}s`,
    drift: `${Math.round((Math.random() - 0.5) * 140)}px`,
    spin: `${Math.round((Math.random() - 0.5) * 420)}deg`,
    size: 10 + Math.round(Math.random() * 8),
    colorClass: petalColors[index % petalColors.length]
  }));
  petals.value = batch;
  if (petalTimer) window.clearTimeout(petalTimer);
  petalTimer = window.setTimeout(() => {
    petals.value = [];
  }, 5400);
  if (withToast) {
    showToast(`Happy Month ${stats.value.totalMonths} — here is to many more`);
  }
}

function goToEditLetter() {
  document.getElementById('open-letter')?.scrollIntoView({ behavior: 'smooth' });
  letterSectionRef.value?.openEditor();
}

function goToUploadPhoto() {
  document.getElementById('gallery')?.scrollIntoView({ behavior: 'smooth' });
  gallerySectionRef.value?.openUploadModal();
}
</script>

<template>
  <div class="min-h-screen bg-[#FAFAFA] text-[#141416]">
    <Transition name="fade-slide" mode="out-in">
      <!-- Loading Check -->
      <div v-if="!authReady" key="loading" class="flex min-h-screen items-center justify-center">
        <p class="font-serif text-xl italic text-zinc-500">Opening keepsake...</p>
      </div>

      <!-- Two-Account Gate -->
      <LoginGate
        v-else-if="!role"
        key="login"
        @login="handleLogin"
      />

      <!-- Main Keepsake Website (Admin or Viewer) -->
      <div v-else key="app">
        <TopNav
          :site-title="keepsake.siteTitle"
          :is-admin="isAdmin"
          @open-studio="studioOpen = true"
          @logout="handleLogout"
        />

        <main>
          <HeroSection
            :keepsake="keepsake"
            :stats="stats"
            :is-admin="isAdmin"
            @edit-letter="goToEditLetter"
            @upload-photo="goToUploadPhoto"
          />

          <CountdownSection
            :start-date="keepsake.startDate"
            :stats="stats"
            :is-admin="isAdmin"
            @update-start-date="handleUpdateStartDate"
            @celebrate="triggerCelebration(true)"
          />

          <OpenLetterSection
            ref="letterSectionRef"
            :letter="keepsake.letter"
            :margin-notes="keepsake.marginNotes"
            :partner-a="keepsake.partnerA"
            :partner-b="keepsake.partnerB"
            :is-admin="isAdmin"
            @save-letter="handleSaveLetter"
            @add-note="handleAddNote"
            @delete-note="handleDeleteNote"
            @toast="showToast"
          />

          <PhotoGallerySection
            ref="gallerySectionRef"
            :photos="keepsake.photos"
            :is-admin="isAdmin"
            @add-photo="handleAddPhoto"
            @toggle-favorite="handleToggleFavorite"
            @delete-photo="handleDeletePhoto"
            @toast="showToast"
          />
        </main>

        <!-- Quiet Editorial Footer -->
        <footer class="border-t border-zinc-200 bg-white py-10">
          <div class="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-6 sm:flex-row sm:items-center">
            <div class="text-xs text-zinc-500">
              <span class="font-serif text-base font-medium text-[#141416]">
                {{ keepsake.siteTitle }}
              </span>
              <span aria-hidden="true" class="mx-2">·</span>
              <span>{{ keepsake.partnerA }} &amp; {{ keepsake.partnerB }}</span>
              <span aria-hidden="true" class="mx-2">·</span>
              <span>Since {{ formatReadableDate(keepsake.startDate) }}</span>
            </div>

            <div class="flex items-center gap-5 text-xs font-medium text-zinc-600">
              <button
                v-if="isAdmin"
                type="button"
                @click="studioOpen = true"
                class="hover:text-[#9F1239] transition-colors cursor-pointer"
              >
                Customize Keepsake
              </button>
              <button
                type="button"
                @click="handleLogout"
                class="hover:text-[#9F1239] transition-colors cursor-pointer"
              >
                Switch Account
              </button>
              <a
                href="#overview"
                class="hover:text-[#141416] transition-colors"
              >
                Back to Top
              </a>
            </div>
          </div>
        </footer>

        <KeepsakeStudioModal
          v-if="isAdmin"
          :open="studioOpen"
          :keepsake="keepsake"
          :account-hints="accountHints"
          @close="studioOpen = false"
          @save-settings="handleSaveSettings"
          @save-accounts="handleSaveAccounts"
          @import-keepsake="handleImportKeepsake"
          @reset-keepsake="handleResetKeepsake"
          @edit-letter="goToEditLetter"
          @upload-photo="goToUploadPhoto"
          @logout="handleLogout"
          @toast="showToast"
        />
      </div>
    </Transition>

    <!-- Celebration Petals Overlay -->
    <div
      v-if="petals.length > 0"
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      <span
        v-for="petal in petals"
        :key="petal.id"
        class="petal-piece absolute -top-6 rounded-tl-full rounded-br-full"
        :class="petal.colorClass"
        :style="{
          left: petal.left,
          width: `${petal.size}px`,
          height: `${Math.round(petal.size * 1.3)}px`,
          animationDelay: petal.delay,
          '--dur': petal.dur,
          '--drift': petal.drift,
          '--spin': petal.spin
        }"
      ></span>
    </div>

    <!-- Subtle Toast Notification -->
    <Transition name="fade-slide">
      <div
        v-if="toastMessage"
        role="status"
        aria-live="polite"
        class="fixed bottom-6 right-6 z-50 rounded-lg border border-zinc-800 bg-[#141416] px-4 py-3 text-xs font-medium text-white shadow-lg"
      >
        {{ toastMessage }}
      </div>
    </Transition>
  </div>
</template>
