import { ref, onMounted, onUnmounted } from 'vue';

export function useReveal(threshold = 0.12) {
  const target = ref(null);
  const isVisible = ref(false);
  let observer = null;

  onMounted(() => {
    if (!target.value || typeof IntersectionObserver === 'undefined') {
      isVisible.value = true;
      return;
    }
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            isVisible.value = true;
            observer.disconnect();
            break;
          }
        }
      },
      { threshold }
    );
    observer.observe(target.value);
  });

  onUnmounted(() => {
    if (observer) observer.disconnect();
  });

  return { target, isVisible };
}
