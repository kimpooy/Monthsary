<script setup>
import { ref } from 'vue';
import { Heart, ArrowRight, Lock, User } from 'lucide-vue-next';

const emit = defineEmits(['login']);

const username = ref('');
const password = ref('');
const errorMsg = ref('');
const isSubmitting = ref(false);

function handleSubmit() {
  if (!username.value.trim() || !password.value.trim()) {
    errorMsg.value = 'Please enter both username and passcode.';
    return;
  }
  errorMsg.value = '';
  isSubmitting.value = true;
  emit('login', {
    username: username.value.trim(),
    password: password.value,
    onError: (msg) => {
      errorMsg.value = msg;
    },
    onDone: () => {
      isSubmitting.value = false;
    }
  });
}
</script>

<template>
  <div class="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#FAFAFA] px-6 py-12">
    <!-- Subtle ambient decorative backdrop -->
    <div
      aria-hidden="true"
      class="animate-float-slow pointer-events-none absolute -top-28 right-1/4 h-96 w-96 rounded-full bg-[#BE123C]/[0.05] blur-3xl"
    ></div>
    <div
      aria-hidden="true"
      class="animate-float-slow pointer-events-none absolute -bottom-28 left-1/4 h-96 w-96 rounded-full bg-zinc-300/40 blur-3xl"
      style="animation-delay: -3.5s"
    ></div>

    <div class="animate-rise relative z-10 w-full max-w-3xl">
      <div class="grid grid-cols-1 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm lg:grid-cols-12">
        <!-- Left Editorial Cover Panel -->
        <div class="flex flex-col justify-between border-b border-zinc-200 bg-[#141416] p-8 text-white lg:col-span-5 lg:border-r lg:border-b-0 lg:p-10">
          <div>
            <div class="inline-flex items-center gap-2 text-xs text-zinc-400">
              <Heart class="h-3.5 w-3.5 fill-[#BE123C] text-[#BE123C]" aria-hidden="true" />
              <span>Private Relationship Keepsake</span>
            </div>

            <h1 class="mt-6 font-serif text-4xl font-medium leading-[1.08] tracking-tight text-white [text-wrap:balance]">
              Always &amp; Still
            </h1>

            <p class="mt-4 text-sm leading-relaxed text-zinc-300">
              A quiet corner holding the days we have counted, our favorite photographs, and a letter kept waiting for you.
            </p>
          </div>

          <p class="mt-10 border-t border-white/10 pt-5 text-xs text-zinc-400">
            Enter your personal username and passcode to continue.
          </p>
        </div>

        <!-- Right Sign-In Form -->
        <div class="p-8 lg:col-span-7 lg:p-10">
          <p class="text-xs font-medium text-zinc-500">Private Access</p>
          <h2 class="mt-1.5 font-serif text-3xl font-medium text-[#141416]">
            Sign in to enter
          </h2>

          <form @submit.prevent="handleSubmit" class="mt-7 space-y-4">
            <div>
              <label for="login-username" class="block text-xs font-medium text-zinc-600">
                Username
              </label>
              <div class="relative mt-1.5">
                <User class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
                <input
                  id="login-username"
                  v-model="username"
                  type="text"
                  autocomplete="username"
                  placeholder="Enter your username"
                  class="w-full rounded-lg border border-zinc-200 bg-white py-2.5 pr-3.5 pl-10 text-sm text-[#141416] focus:border-[#BE123C] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label for="login-passcode" class="block text-xs font-medium text-zinc-600">
                Passcode
              </label>
              <div class="relative mt-1.5">
                <Lock class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
                <input
                  id="login-passcode"
                  v-model="password"
                  type="password"
                  autocomplete="current-password"
                  placeholder="Enter your passcode"
                  class="w-full rounded-lg border border-zinc-200 bg-white py-2.5 pr-3.5 pl-10 text-sm text-[#141416] focus:border-[#BE123C] focus:outline-none"
                />
              </div>
            </div>

            <Transition name="fade-slide">
              <p
                v-if="errorMsg"
                role="alert"
                class="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {{ errorMsg }}
              </p>
            </Transition>

            <button
              type="submit"
              :disabled="isSubmitting"
              class="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#BE123C] px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#9F1239] disabled:opacity-60 cursor-pointer"
            >
              <span>{{ isSubmitting ? 'Opening keepsake...' : 'Enter Keepsake' }}</span>
              <ArrowRight class="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>
