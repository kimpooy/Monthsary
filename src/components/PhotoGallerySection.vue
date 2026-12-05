<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import {
  Plus,
  Heart,
  X,
  ChevronLeft,
  ChevronRight,
  Upload,
  Trash2,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  Image as ImageIcon
} from 'lucide-vue-next';
import { fileToResizedDataUrl } from '../data/keepsake.js';
import { useReveal } from '../utils/useReveal.js';

const props = defineProps({
  photos: {
    type: Array,
    required: true
  },
  isAdmin: {
    type: Boolean,
    required: true
  }
});

const emit = defineEmits(['add-photo', 'toggle-favorite', 'delete-photo', 'toast']);

const { target: sectionRef, isVisible } = useReveal();
const categories = ['All', 'Dates', 'Trips', 'Everyday', 'Favorites'];
const activeCategory = ref('All');
const brokenIds = ref({});
const poppedId = ref(null);

// Add photo modal state (Admin only)
const showAddModal = ref(false);
const isUploading = ref(false);
const dragOver = ref(false);
const photoForm = ref({
  src: '',
  title: '',
  caption: '',
  date: '',
  location: '',
  category: 'Dates'
});

// Lightbox & Slideshow state
const lightboxIndex = ref(null);
const slideDirection = ref('photo-next');
const isZoomed = ref(false);
const isSlideshowPlaying = ref(false);
const confirmDeleteId = ref(null);
let slideshowTimer = null;

const filteredPhotos = computed(() => {
  if (activeCategory.value === 'All') {
    return props.photos;
  }
  if (activeCategory.value === 'Favorites') {
    return props.photos.filter((p) => p.favorite);
  }
  return props.photos.filter((p) => p.category === activeCategory.value);
});

const activeLightboxPhoto = computed(() => {
  if (lightboxIndex.value === null) return null;
  return filteredPhotos.value[lightboxIndex.value] || null;
});

function markBroken(id) {
  brokenIds.value = { ...brokenIds.value, [id]: true };
}

function handleFavoriteClick(id) {
  poppedId.value = id;
  emit('toggle-favorite', id);
  window.setTimeout(() => {
    if (poppedId.value === id) poppedId.value = null;
  }, 420);
}

function stopSlideshow() {
  isSlideshowPlaying.value = false;
  if (slideshowTimer) {
    window.clearInterval(slideshowTimer);
    slideshowTimer = null;
  }
}

function startSlideshow() {
  if (props.photos.length === 0) return;
  if (filteredPhotos.value.length <= 1 && props.photos.length > 1) {
    activeCategory.value = 'All';
  }
  if (lightboxIndex.value === null) {
    lightboxIndex.value = 0;
    isZoomed.value = false;
  }
  isSlideshowPlaying.value = true;
  if (slideshowTimer) window.clearInterval(slideshowTimer);
  slideshowTimer = window.setInterval(() => {
    nextPhoto(true);
  }, 4500);
}

function toggleSlideshow() {
  if (isSlideshowPlaying.value) {
    stopSlideshow();
  } else {
    startSlideshow();
  }
}

function openLightbox(index) {
  slideDirection.value = 'photo-next';
  lightboxIndex.value = index;
  isZoomed.value = false;
  confirmDeleteId.value = null;
}

function closeLightbox() {
  stopSlideshow();
  lightboxIndex.value = null;
  isZoomed.value = false;
  confirmDeleteId.value = null;
}

function prevPhoto() {
  if (lightboxIndex.value === null || filteredPhotos.value.length === 0) return;
  slideDirection.value = 'photo-prev';
  confirmDeleteId.value = null;
  lightboxIndex.value =
    (lightboxIndex.value - 1 + filteredPhotos.value.length) % filteredPhotos.value.length;
  if (isSlideshowPlaying.value) {
    startSlideshow();
  }
}

function nextPhoto(fromTimer = false) {
  if (lightboxIndex.value === null || filteredPhotos.value.length === 0) return;
  slideDirection.value = 'photo-next';
  confirmDeleteId.value = null;
  lightboxIndex.value = (lightboxIndex.value + 1) % filteredPhotos.value.length;
  if (!fromTimer && isSlideshowPlaying.value) {
    startSlideshow();
  }
}

function handleKeydown(event) {
  if (lightboxIndex.value !== null) {
    if (event.key === 'Escape') closeLightbox();
    if (event.key === 'ArrowLeft') prevPhoto();
    if (event.key === 'ArrowRight') nextPhoto();
    if (event.key === ' ') {
      event.preventDefault();
      toggleSlideshow();
    }
  } else if (showAddModal.value && event.key === 'Escape') {
    showAddModal.value = false;
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  stopSlideshow();
  window.removeEventListener('keydown', handleKeydown);
});

async function handleFileSelect(files) {
  const file = files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    emit('toast', 'Please select an image file (JPG, PNG, or WebP)');
    return;
  }
  isUploading.value = true;
  try {
    const dataUrl = await fileToResizedDataUrl(file);
    photoForm.value.src = dataUrl;
    if (!photoForm.value.title) {
      photoForm.value.title = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
    }
  } catch (err) {
    emit('toast', err.message || 'Could not process image');
  } finally {
    isUploading.value = false;
  }
}

function onDropFile(event) {
  dragOver.value = false;
  handleFileSelect(event.dataTransfer?.files);
}

function submitPhoto() {
  if (!photoForm.value.src.trim() || !photoForm.value.title.trim()) {
    emit('toast', 'Please add an image and a title');
    return;
  }
  emit('add-photo', {
    id: `photo-${Date.now()}`,
    src: photoForm.value.src.trim(),
    title: photoForm.value.title.trim(),
    caption: photoForm.value.caption.trim() || 'A moment worth keeping.',
    date: photoForm.value.date.trim() || new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    location: photoForm.value.location.trim() || 'Together',
    category: photoForm.value.category,
    favorite: false
  });
  photoForm.value = {
    src: '',
    title: '',
    caption: '',
    date: '',
    location: '',
    category: 'Dates'
  };
  showAddModal.value = false;
}

function openUploadModal() {
  if (!props.isAdmin) return;
  showAddModal.value = true;
}

defineExpose({
  openUploadModal
});

function confirmAndDelete(id) {
  emit('delete-photo', id);
  closeLightbox();
}
</script>

<template>
  <section id="gallery" class="bg-[#FAFAFA] py-16 lg:py-24">
    <div
      ref="sectionRef"
      class="reveal-block mx-auto max-w-[1200px] px-6"
      :class="{ 'is-visible': isVisible }"
    >
      <!-- Header & Interactive Filter Controls -->
      <div class="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p class="text-xs font-medium text-zinc-500">Photo Gallery · {{ photos.length }} Memories</p>
          <h2 class="mt-2 font-serif text-3xl font-medium tracking-tight text-[#141416] lg:text-4xl [text-wrap:balance]">
            Frames from our favorite days
          </h2>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <!-- Segmented Filter Buttons -->
          <div class="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-white p-1">
            <button
              v-for="cat in categories"
              :key="cat"
              type="button"
              @click="activeCategory = cat"
              class="min-h-[34px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              :class="
                activeCategory === cat
                  ? 'bg-[#141416] text-white'
                  : 'text-zinc-600 hover:text-[#141416]'
              "
            >
              {{ cat }}
            </button>
          </div>

          <button
            v-if="filteredPhotos.length > 0"
            type="button"
            @click="startSlideshow"
            class="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-[#141416] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#9F1239] hover:text-[#9F1239] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play class="h-3.5 w-3.5" aria-hidden="true" />
            <span>Play Slideshow</span>
          </button>

          <button
            v-if="isAdmin"
            type="button"
            @click="openUploadModal"
            class="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#9F1239] px-4 py-2 text-xs font-medium text-white transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#881337] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus class="h-4 w-4" aria-hidden="true" />
            <span>Upload Photo</span>
          </button>
        </div>
      </div>

      <!-- Empty Filter State -->
      <div
        v-if="filteredPhotos.length === 0"
        class="mt-10 rounded-xl border border-zinc-200 bg-white px-6 py-16 text-center"
      >
        <ImageIcon class="mx-auto h-8 w-8 text-zinc-300" aria-hidden="true" />
        <p class="mt-3 font-serif text-2xl text-[#141416]">No photos in "{{ activeCategory }}" yet</p>
        <p class="mt-1 text-sm text-zinc-500">
          {{ isAdmin ? 'Switch filter tabs or upload a new memory to this collection.' : 'Switch filter tabs to view other saved memories.' }}
        </p>
        <button
          v-if="isAdmin"
          type="button"
          @click="showAddModal = true"
          class="mt-5 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#141416] px-4 py-2 text-xs font-medium text-white hover:bg-[#9F1239] cursor-pointer"
        >
          <Plus class="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add a Memory</span>
        </button>
      </div>

      <!-- Animated Editorial Bento Photo Grid -->
      <TransitionGroup
        v-else
        tag="div"
        name="gallery-card"
        class="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        <article
          v-for="(photo, index) in filteredPhotos"
          :key="photo.id"
          class="animate-rise group relative flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white transition-all duration-300 hover:-translate-y-1.5 hover:shadow-md"
          :style="{ animationDelay: `${Math.min(index, 6) * 75}ms` }"
          :class="
            activeCategory === 'All' && index === 0
              ? 'sm:col-span-2 lg:col-span-2'
              : ''
          "
        >
          <div
            class="relative overflow-hidden bg-zinc-100 cursor-pointer"
            :class="
              activeCategory === 'All' && index === 0
                ? 'aspect-[16/10]'
                : 'aspect-[4/3]'
            "
            @click="openLightbox(index)"
          >
            <img
              v-if="!brokenIds[photo.id]"
              :src="photo.src"
              :alt="photo.title"
              referrerpolicy="no-referrer"
              @error="markBroken(photo.id)"
              class="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
            />
            <div
              v-else
              class="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-200 p-6 text-center"
            >
              <ImageIcon class="mb-2 h-7 w-7 text-zinc-400" aria-hidden="true" />
              <p class="font-serif text-lg text-zinc-600">{{ photo.title }}</p>
            </div>

            <!-- Subtle bottom scrim & gliding prompt on hover -->
            <div
              class="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 via-black/30 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            ></div>
            <span
              class="pointer-events-none absolute bottom-3 left-4 translate-y-2 text-xs font-medium text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100"
            >
              View full memory
            </span>
          </div>

          <div class="flex flex-1 flex-col justify-between p-5">
            <div>
              <div class="flex items-start justify-between gap-3">
                <button
                  type="button"
                  @click="openLightbox(index)"
                  class="text-left font-serif text-xl font-medium text-[#141416] hover:text-[#9F1239] transition-colors cursor-pointer"
                >
                  {{ photo.title }}
                </button>
                <button
                  type="button"
                  @click="handleFavoriteClick(photo.id)"
                  :aria-label="photo.favorite ? 'Remove from favorites' : 'Mark as favorite'"
                  class="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-200 text-zinc-500 transition-colors hover:border-[#9F1239] hover:text-[#9F1239] cursor-pointer"
                >
                  <Heart
                    class="h-4 w-4 transition-transform duration-200"
                    :class="[
                      photo.favorite ? 'fill-[#9F1239] text-[#9F1239]' : '',
                      poppedId === photo.id ? 'animate-heart-pop' : ''
                    ]"
                    aria-hidden="true"
                  />
                </button>
              </div>
              <p class="mt-1.5 text-sm leading-relaxed text-zinc-600">
                {{ photo.caption }}
              </p>
            </div>

            <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3 text-xs text-zinc-500">
              <span>{{ photo.date }}</span>
              <span aria-hidden="true">·</span>
              <span>{{ photo.location }}</span>
              <span aria-hidden="true">·</span>
              <span>{{ photo.category }}</span>
            </div>
          </div>
        </article>
      </TransitionGroup>
    </div>

    <!-- Admin Add Photo Modal -->
    <Transition name="modal-fade">
      <div
        v-if="isAdmin && showAddModal"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        @click.self="showAddModal = false"
      >
        <div class="w-full max-w-lg rounded-xl border border-zinc-200 bg-white p-6 shadow-xl">
          <div class="flex items-center justify-between border-b border-zinc-100 pb-4">
            <div>
              <h3 class="font-serif text-2xl font-medium text-[#141416]">Add a Memory Photo</h3>
              <p class="text-xs text-zinc-500">Upload from your device or paste an image link</p>
            </div>
            <button
              type="button"
              @click="showAddModal = false"
              class="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:text-[#141416] cursor-pointer"
              aria-label="Close modal"
            >
              <X class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <form @submit.prevent="submitPhoto" class="mt-5 space-y-4">
            <!-- Upload Dropzone -->
            <div
              @dragover.prevent="dragOver = true"
              @dragleave="dragOver = false"
              @drop.prevent="onDropFile"
              class="rounded-lg border border-dashed p-5 text-center transition-colors"
              :class="dragOver ? 'border-[#9F1239] bg-zinc-50' : 'border-zinc-300 bg-[#FAFAFA]'"
            >
              <div v-if="photoForm.src" class="space-y-3">
                <img
                  :src="photoForm.src"
                  alt="Selected preview"
                  class="mx-auto max-h-40 rounded-lg object-cover"
                />
                <button
                  type="button"
                  @click="photoForm.src = ''"
                  class="text-xs font-medium text-[#9F1239] hover:underline cursor-pointer"
                >
                  Choose a different photo
                </button>
              </div>
              <div v-else>
                <Upload class="mx-auto h-6 w-6 text-zinc-400" aria-hidden="true" />
                <p class="mt-2 text-xs font-medium text-[#141416]">
                  {{ isUploading ? 'Optimizing image...' : 'Drop a photo here or browse from your files' }}
                </p>
                <label class="mt-3 inline-flex min-h-[36px] cursor-pointer items-center rounded-md border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-[#141416] hover:bg-zinc-50">
                  <span>Browse Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    class="sr-only"
                    @change="(e) => handleFileSelect(e.target.files)"
                  />
                </label>
              </div>
            </div>

            <div>
              <label class="block text-xs font-medium text-zinc-600">Or Paste Image URL</label>
              <input
                v-model="photoForm.src"
                type="text"
                placeholder="https://... or /src/assets/images/..."
                class="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs text-[#141416] focus:border-[#9F1239] focus:outline-none"
              />
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label class="block text-xs font-medium text-zinc-600">Title</label>
                <input
                  v-model="photoForm.title"
                  type="text"
                  required
                  placeholder="e.g. Late Night Ice Cream"
                  class="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs text-[#141416] focus:border-[#9F1239] focus:outline-none"
                />
              </div>
              <div>
                <label class="block text-xs font-medium text-zinc-600">Category</label>
                <select
                  v-model="photoForm.category"
                  class="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-[#141416] focus:border-[#9F1239] focus:outline-none"
                >
                  <option value="Dates">Dates</option>
                  <option value="Trips">Trips</option>
                  <option value="Everyday">Everyday</option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label class="block text-xs font-medium text-zinc-600">Date</label>
                <input
                  v-model="photoForm.date"
                  type="text"
                  placeholder="e.g. November 2026"
                  class="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs text-[#141416] focus:border-[#9F1239] focus:outline-none"
                />
              </div>
              <div>
                <label class="block text-xs font-medium text-zinc-600">Location</label>
                <input
                  v-model="photoForm.location"
                  type="text"
                  placeholder="e.g. Seaside Boardwalk"
                  class="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs text-[#141416] focus:border-[#9F1239] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-medium text-zinc-600">Memory Caption</label>
              <textarea
                v-model="photoForm.caption"
                rows="2"
                placeholder="Write the story behind this photo..."
                class="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs text-[#141416] focus:border-[#9F1239] focus:outline-none"
              ></textarea>
            </div>

            <div class="flex justify-end gap-3 pt-2">
              <button
                type="button"
                @click="showAddModal = false"
                class="min-h-[40px] rounded-lg border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                :disabled="isUploading"
                class="min-h-[40px] rounded-lg bg-[#9F1239] px-5 py-2 text-xs font-medium text-white hover:bg-[#881337] disabled:opacity-50 cursor-pointer"
              >
                Add to Gallery
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>

    <!-- Fullscreen Animated Lightbox & Slideshow -->
    <Transition name="modal-fade">
      <div
        v-if="activeLightboxPhoto"
        class="fixed inset-0 z-50 flex flex-col bg-[#0A0A0C]/95 text-white"
        @click.self="closeLightbox"
      >
        <!-- Slideshow Progress Indicator -->
        <div v-if="isSlideshowPlaying" class="h-0.5 w-full overflow-hidden bg-white/10">
          <div
            :key="activeLightboxPhoto.id"
            class="animate-slideshow-bar h-full w-full bg-white/75"
          ></div>
        </div>

        <div class="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div class="flex items-center gap-3 text-xs text-zinc-400">
            <span class="font-mono tabular-nums">
              {{ lightboxIndex + 1 }} / {{ filteredPhotos.length }}
            </span>
            <span aria-hidden="true">·</span>
            <span>{{ activeLightboxPhoto.date }}</span>
            <span aria-hidden="true">·</span>
            <span>{{ activeLightboxPhoto.location }}</span>
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="toggleSlideshow"
              class="flex h-9 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-xs text-zinc-200 hover:bg-white/10 cursor-pointer"
            >
              <Pause v-if="isSlideshowPlaying" class="h-3.5 w-3.5" aria-hidden="true" />
              <Play v-else class="h-3.5 w-3.5" aria-hidden="true" />
              <span>{{ isSlideshowPlaying ? 'Pause' : 'Slideshow' }}</span>
            </button>

            <button
              type="button"
              @click="isZoomed = !isZoomed"
              class="flex h-9 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-xs text-zinc-200 hover:bg-white/10 cursor-pointer"
            >
              <Minimize2 v-if="isZoomed" class="h-3.5 w-3.5" aria-hidden="true" />
              <Maximize2 v-else class="h-3.5 w-3.5" aria-hidden="true" />
              <span>{{ isZoomed ? 'Fit' : 'Fill' }}</span>
            </button>

            <button
              type="button"
              @click="handleFavoriteClick(activeLightboxPhoto.id)"
              class="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 hover:bg-white/10 cursor-pointer"
              aria-label="Toggle favorite"
            >
              <Heart
                class="h-4 w-4 transition-transform duration-200"
                :class="[
                  activeLightboxPhoto.favorite ? 'fill-[#BE123C] text-[#BE123C]' : 'text-zinc-200',
                  poppedId === activeLightboxPhoto.id ? 'animate-heart-pop' : ''
                ]"
                aria-hidden="true"
              />
            </button>

            <template v-if="isAdmin">
              <button
                v-if="confirmDeleteId !== activeLightboxPhoto.id"
                type="button"
                @click="confirmDeleteId = activeLightboxPhoto.id"
                class="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-zinc-300 hover:border-red-500/50 hover:text-red-400 cursor-pointer"
                aria-label="Delete photo"
              >
                <Trash2 class="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                v-else
                type="button"
                @click="confirmAndDelete(activeLightboxPhoto.id)"
                class="h-9 rounded-lg bg-red-600 px-3 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
              >
                Confirm Delete
              </button>
            </template>

            <button
              type="button"
              @click="closeLightbox"
              class="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-zinc-200 hover:bg-white/10 cursor-pointer"
              aria-label="Close lightbox"
            >
              <X class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div class="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-8">
          <button
            v-if="filteredPhotos.length > 1"
            type="button"
            @click="prevPhoto"
            aria-label="Previous photo"
            class="absolute left-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white hover:bg-black/80 cursor-pointer"
          >
            <ChevronLeft class="h-5 w-5" aria-hidden="true" />
          </button>

          <Transition :name="slideDirection" type="transition" mode="out-in">
            <div
              :key="activeLightboxPhoto.id"
              class="flex max-h-[70vh] w-full max-w-5xl items-center justify-center overflow-hidden rounded-lg"
            >
              <img
                :src="activeLightboxPhoto.src"
                :alt="activeLightboxPhoto.title"
                referrerpolicy="no-referrer"
                class="max-h-[70vh] rounded-lg transition-transform duration-300"
                :class="[
                  isZoomed ? 'h-full w-full object-cover' : 'max-w-full object-contain',
                  isSlideshowPlaying ? 'animate-ken-burns' : ''
                ]"
              />
            </div>
          </Transition>

          <button
            v-if="filteredPhotos.length > 1"
            type="button"
            @click="nextPhoto(false)"
            aria-label="Next photo"
            class="absolute right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white hover:bg-black/80 cursor-pointer"
          >
            <ChevronRight class="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div class="border-t border-white/10 px-6 py-4 text-center">
          <Transition name="fade-slide" type="transition" mode="out-in">
            <div :key="activeLightboxPhoto.id">
              <h4 class="font-serif text-2xl font-medium text-white">{{ activeLightboxPhoto.title }}</h4>
              <p class="mx-auto mt-1 max-w-2xl text-sm text-zinc-300">
                {{ activeLightboxPhoto.caption }}
              </p>
            </div>
          </Transition>

          <div v-if="filteredPhotos.length > 1" class="mt-3 flex items-center justify-center gap-2">
            <button
              v-for="(item, idx) in filteredPhotos"
              :key="item.id"
              type="button"
              @click="openLightbox(idx)"
              :aria-label="`Go to photo ${idx + 1}: ${item.title}`"
              class="h-2 rounded-full transition-all duration-200 cursor-pointer"
              :class="idx === lightboxIndex ? 'w-6 bg-white' : 'w-2 bg-white/30 hover:bg-white/60'"
            ></button>
          </div>
        </div>
      </div>
    </Transition>
  </section>
</template>
