/**
 * Default Keepsake Data, Account Defaults, & Browser Persistence Helpers
 * Works 100% statically on GitHub Pages, Vercel, or any static web host.
 */

const STORAGE_KEY = 'monthsary_keepsake_v1';

export const DEFAULT_ACCOUNTS = {
  admin: {
    username: 'admin',
    password: '010301',
    displayName: 'Khim'
  },
  viewer: {
    username: 'DhanisaBantang',
    password: '060525',
    displayName: 'Dhanisa'
  }
};

export function normalizeAssetPath(src) {
  if (typeof src !== 'string') return '';
  if (src.startsWith('/src/assets/')) {
    return `.${src}`;
  }
  return src;
}

export function normalizeKeepsake(raw) {
  const base = structuredClone(DEFAULT_KEEPSAKE);
  const parsed = raw && typeof raw === 'object' ? raw : {};

  const photos = Array.isArray(parsed.photos)
    ? parsed.photos.map((photo) => ({
        ...photo,
        src: normalizeAssetPath(photo?.src || '')
      }))
    : base.photos;

  return {
    ...base,
    ...parsed,
    heroImage: normalizeAssetPath(parsed.heroImage ?? base.heroImage),
    letter: {
      ...base.letter,
      ...(parsed.letter || {})
    },
    marginNotes: Array.isArray(parsed.marginNotes) ? parsed.marginNotes : base.marginNotes,
    milestones: Array.isArray(parsed.milestones) ? parsed.milestones : base.milestones,
    photos
  };
}

export const DEFAULT_KEEPSAKE = {
  siteTitle: 'Always & Still',
  partnerA: 'Dhanisa',
  partnerB: 'Khim',
  startDate: '2025-06-05',
  heroHeadline: 'Every Month, Still Choosing You',
  heroSubtitle:
    'A quiet corner of the internet holding the days we have counted, the moments we keep coming back to, and the letter I wanted you to open today.',
  heroImage: './src/assets/images/hero_couple_golden_hour_1796448177528.jpg',
  heroCaption: 'Walking slow down the stone promenade, late afternoon light.',
  letter: {
    dateLabel: 'Written for our Monthsary',
    salutation: 'My dearest Dhanisa,',
    headline: 'Thank you for making ordinary days feel worth keeping.',
    body: [
      'Another month has quietly folded into the next, and when I look back at how much life we have fit between June 5, 2025 and today, the best parts are never the loudest ones. They are the slow mornings over coffee, the inside jokes nobody else would understand, and the easy calm of knowing you are at the end of my day.',
      'Even when schedules get busy or weeks blur together, choosing you remains the simplest decision I make. You have a way of turning hurried errands into little adventures and making every room feel warmer just by walking into it.',
      'This little page is still growing—just like us. Know that every single second ticking on that clock is one I am grateful we got to share.'
    ],
    closing: 'Always yours,',
    signature: 'Khim',
    postscript: 'P.S. Happy monthsary, Dhanisa — every month with you is my favorite chapter.'
  },
  marginNotes: [
    {
      id: 'note-1',
      prompt: 'Open when you need a reminder',
      answer: 'You are my favorite person to do absolutely nothing with on a quiet Sunday afternoon.'
    },
    {
      id: 'note-2',
      prompt: 'Favorite ritual together',
      answer: 'Splitting a pastry in the morning and talking through our plans before the day gets noisy.'
    },
    {
      id: 'note-3',
      prompt: 'One thing I never get tired of',
      answer: 'The way you look back and smile right when something unexpectedly makes you laugh.'
    }
  ],
  milestones: [
    {
      id: 'm-1',
      monthLabel: 'Month 01',
      title: 'The First Month Together',
      date: 'July 5, 2025',
      note: 'Two hours turned into an entire afternoon, and neither of us checked the clock once.'
    },
    {
      id: 'm-2',
      monthLabel: 'Month 06',
      title: 'Half a Year of Shared Routines',
      date: 'December 5, 2025',
      note: 'Our first winter evening under courtyard lights, realizing how natural everything felt.'
    },
    {
      id: 'm-3',
      monthLabel: 'Month 12',
      title: 'One Full Year Around the Sun',
      date: 'June 5, 2026',
      note: 'Coastal wind, a quiet overlook, and a promise to keep collecting little chapters.'
    },
    {
      id: 'm-4',
      monthLabel: 'Month 18',
      title: 'Still Counting, Still Grateful',
      date: 'December 5, 2026',
      note: 'Every month adds a new layer—more patience, more laughter, and more memories to frame.'
    }
  ],
  photos: [
    {
      id: 'photo-1',
      src: './src/assets/images/hero_couple_golden_hour_1796448177528.jpg',
      title: 'Golden Hour Promenade',
      caption: 'Walking home the long way just to stretch the afternoon a little further.',
      date: 'June 2025',
      location: 'Botanical Walk',
      category: 'Dates',
      favorite: true
    },
    {
      id: 'photo-2',
      src: './src/assets/images/memory_coffee_morning_1796448179514.jpg',
      title: 'Slow Sunday Espresso',
      caption: 'Our favorite corner table by the window with warm croissants and morning notes.',
      date: 'September 2025',
      location: 'Corner Café',
      category: 'Everyday',
      favorite: true
    },
    {
      id: 'photo-3',
      src: './src/assets/images/memory_coastal_sunset_1796448180902.jpg',
      title: 'Twilight Over the Cove',
      caption: 'Watching the sky turn rose and slate after a long drive up the coast.',
      date: 'January 2026',
      location: 'North Overlook',
      category: 'Trips',
      favorite: false
    },
    {
      id: 'photo-4',
      src: './src/assets/images/memory_cinema_night_1796448181081.jpg',
      title: 'Courtyard String Lights',
      caption: 'Celebrating another month over candlelight and stories that lasted past closing.',
      date: 'April 2026',
      location: 'Old Quarter Bistro',
      category: 'Dates',
      favorite: true
    },
    {
      id: 'photo-5',
      src: './src/assets/images/memory_wildflower_bouquet_1796448180086.jpg',
      title: 'Garden Roses by the Window',
      caption: 'A quiet surprise bouquet resting on the stone sill before dinner.',
      date: 'August 2026',
      location: 'Home',
      category: 'Everyday',
      favorite: false
    }
  ]
};

export function loadKeepsake() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return structuredClone(DEFAULT_KEEPSAKE);
    }
    return normalizeKeepsake(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_KEEPSAKE);
  }
}

export function saveKeepsake(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function resetKeepsake() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  return structuredClone(DEFAULT_KEEPSAKE);
}

/**
 * Compresses uploaded images to a crisp web resolution so multiple photos
 * fit comfortably inside keepsake.json and localStorage without exceeding limits.
 */
export function fileToResizedDataUrl(file, maxDimension = 1200, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
