import { DEFAULT_ACCOUNTS, DEFAULT_KEEPSAKE, normalizeKeepsake } from '../data/keepsake.js';

const TOKEN_KEY = 'monthsary_session_v2';
const LOCAL_DRAFT_KEY = 'monthsary_local_draft_v2';
const FAVORITES_KEY = 'monthsary_viewer_favorites_v2';

function readJsonStorage(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key, value) {
  try {
    if (value === null || value === undefined) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
    return true;
  } catch {
    return false;
  }
}

export function getStoredToken() {
  const session = readJsonStorage(TOKEN_KEY);
  return session?.role ? JSON.stringify(session) : '';
}

export function setStoredToken(token) {
  if (!token) {
    writeJsonStorage(TOKEN_KEY, null);
    return;
  }
  if (typeof token === 'string') {
    try {
      writeJsonStorage(TOKEN_KEY, JSON.parse(token));
    } catch {
      writeJsonStorage(TOKEN_KEY, null);
    }
  } else {
    writeJsonStorage(TOKEN_KEY, token);
  }
}

async function fetchPublishedBundle() {
  try {
    const response = await fetch(`./keepsake.json?t=${Date.now()}`, {
      cache: 'no-store'
    });
    if (response.ok) {
      const data = await response.json();
      if (data && typeof data === 'object') {
        const keepsakeSource = data.keepsake ? data.keepsake : data;
        return {
          keepsake: normalizeKeepsake(keepsakeSource),
          accounts: mergeAccounts(DEFAULT_ACCOUNTS, data.accounts),
          updatedAt: data.updatedAt || ''
        };
      }
    }
  } catch {
    // Fallback to bundled defaults if keepsake.json is not available
  }
  return {
    keepsake: normalizeKeepsake(DEFAULT_KEEPSAKE),
    accounts: structuredClone(DEFAULT_ACCOUNTS),
    updatedAt: ''
  };
}

function mergeAccounts(base, override) {
  return {
    admin: { ...base.admin, ...(override?.admin || {}) },
    viewer: { ...base.viewer, ...(override?.viewer || {}) }
  };
}

function resolveCurrentBundle(published) {
  const localDraft = readJsonStorage(LOCAL_DRAFT_KEY);
  const publishedTime = published.updatedAt ? Date.parse(published.updatedAt) || 0 : 0;
  const localTime = localDraft?.updatedAt ? Date.parse(localDraft.updatedAt) || 0 : 0;

  // Use local draft if it was edited more recently on this browser than the published file
  if (localDraft && localTime >= publishedTime) {
    return {
      keepsake: normalizeKeepsake(localDraft.keepsake || published.keepsake),
      accounts: mergeAccounts(published.accounts, localDraft.accounts),
      updatedAt: localDraft.updatedAt || ''
    };
  }

  return published;
}

function applyViewerFavorites(keepsake) {
  const overrides = readJsonStorage(FAVORITES_KEY);
  if (!overrides || typeof overrides !== 'object') {
    return keepsake;
  }
  return {
    ...keepsake,
    photos: (keepsake.photos || []).map((photo) =>
      Object.prototype.hasOwnProperty.call(overrides, photo.id)
        ? { ...photo, favorite: Boolean(overrides[photo.id]) }
        : photo
    )
  };
}

export async function getExportBundle() {
  const published = await fetchPublishedBundle();
  const current = resolveCurrentBundle(published);
  return {
    keepsake: current.keepsake,
    accounts: current.accounts,
    updatedAt: new Date().toISOString()
  };
}

export async function loginAccount(username, password) {
  const normalizedUser = String(username || '').trim().toLowerCase();
  const submittedPass = String(password || '');

  const published = await fetchPublishedBundle();
  const bundle = resolveCurrentBundle(published);
  const { admin, viewer } = bundle.accounts;

  let matchedRole = null;
  let displayName = '';

  if (normalizedUser === admin.username.toLowerCase() && submittedPass === admin.password) {
    matchedRole = 'admin';
    displayName = bundle.keepsake.partnerB || admin.displayName;
  } else if (normalizedUser === viewer.username.toLowerCase() && submittedPass === viewer.password) {
    matchedRole = 'viewer';
    displayName = bundle.keepsake.partnerA || viewer.displayName;
  }

  if (!matchedRole) {
    throw new Error('Incorrect username or passcode.');
  }

  const session = {
    role: matchedRole,
    username: normalizedUser,
    displayName
  };
  writeJsonStorage(TOKEN_KEY, session);
  return {
    token: JSON.stringify(session),
    role: matchedRole,
    displayName
  };
}

export async function fetchSession() {
  const session = readJsonStorage(TOKEN_KEY);
  if (!session?.role) {
    throw new Error('Not signed in');
  }
  return session;
}

export async function logoutAccount() {
  writeJsonStorage(TOKEN_KEY, null);
}

export async function fetchKeepsake() {
  const session = readJsonStorage(TOKEN_KEY);
  if (!session?.role) {
    throw new Error('Please sign in first');
  }

  const published = await fetchPublishedBundle();
  const bundle = resolveCurrentBundle(published);
  const keepsake = applyViewerFavorites(bundle.keepsake);

  const payload = {
    keepsake,
    role: session.role
  };

  if (session.role === 'admin') {
    payload.accountHints = {
      adminUsername: bundle.accounts.admin.username,
      viewerUsername: bundle.accounts.viewer.username
    };
  }

  return payload;
}

export async function saveKeepsakeToServer(keepsake) {
  const session = readJsonStorage(TOKEN_KEY);
  if (!session || session.role !== 'admin') {
    throw new Error('Only the Admin account can edit or upload content.');
  }

  const published = await fetchPublishedBundle();
  const current = resolveCurrentBundle(published);
  const normalized = normalizeKeepsake(keepsake);

  const saved = writeJsonStorage(LOCAL_DRAFT_KEY, {
    keepsake: normalized,
    accounts: current.accounts,
    updatedAt: new Date().toISOString()
  });

  if (!saved) {
    throw new Error('Browser storage is full. Try uploading a smaller photo or fewer large photos.');
  }

  return { ok: true, keepsake: normalized };
}

export async function togglePhotoFavoriteOnServer(photoId) {
  const session = readJsonStorage(TOKEN_KEY);
  if (!session?.role) {
    throw new Error('Please sign in first');
  }

  const published = await fetchPublishedBundle();
  const current = resolveCurrentBundle(published);
  const withFavs = applyViewerFavorites(current.keepsake);

  let nextFavValue = false;
  const updatedPhotos = (withFavs.photos || []).map((photo) => {
    if (photo.id === photoId) {
      nextFavValue = !photo.favorite;
      return { ...photo, favorite: nextFavValue };
    }
    return photo;
  });

  const overrides = readJsonStorage(FAVORITES_KEY, {});
  overrides[photoId] = nextFavValue;
  writeJsonStorage(FAVORITES_KEY, overrides);

  if (session.role === 'admin') {
    writeJsonStorage(LOCAL_DRAFT_KEY, {
      keepsake: { ...current.keepsake, photos: updatedPhotos },
      accounts: current.accounts,
      updatedAt: new Date().toISOString()
    });
  }

  return { ok: true, photos: updatedPhotos };
}

export async function updateAccountsOnServer(accountsPayload) {
  const session = readJsonStorage(TOKEN_KEY);
  if (!session || session.role !== 'admin') {
    throw new Error('Admin access required.');
  }

  const published = await fetchPublishedBundle();
  const current = resolveCurrentBundle(published);
  const nextAccounts = structuredClone(current.accounts);

  const { adminUsername, adminPassword, viewerUsername, viewerPassword } = accountsPayload || {};
  if (adminUsername && String(adminUsername).trim()) {
    nextAccounts.admin.username = String(adminUsername).trim();
  }
  if (adminPassword && String(adminPassword).trim()) {
    nextAccounts.admin.password = String(adminPassword).trim();
  }
  if (viewerUsername && String(viewerUsername).trim()) {
    nextAccounts.viewer.username = String(viewerUsername).trim();
  }
  if (viewerPassword && String(viewerPassword).trim()) {
    nextAccounts.viewer.password = String(viewerPassword).trim();
  }

  writeJsonStorage(LOCAL_DRAFT_KEY, {
    keepsake: current.keepsake,
    accounts: nextAccounts,
    updatedAt: new Date().toISOString()
  });

  return {
    ok: true,
    accountHints: {
      adminUsername: nextAccounts.admin.username,
      viewerUsername: nextAccounts.viewer.username
    }
  };
}

export async function resetKeepsakeOnServer() {
  const session = readJsonStorage(TOKEN_KEY);
  if (!session || session.role !== 'admin') {
    throw new Error('Admin access required.');
  }

  writeJsonStorage(LOCAL_DRAFT_KEY, null);
  writeJsonStorage(FAVORITES_KEY, null);
  const published = await fetchPublishedBundle();
  return { ok: true, keepsake: published.keepsake };
}
