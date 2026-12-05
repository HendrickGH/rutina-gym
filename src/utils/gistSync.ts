import type { ProfileId } from '../types/routine';
import {
  type FullBackupPayload,
  buildStoredBackupPayloadForProfile,
  parseAndValidateBackup,
} from './storage';

const GIST_CONFIG_STORAGE_KEY = 'rutina_gym_gist_sync_v1';
const GIST_PENDING_STORAGE_KEY = 'rutina_gym_gist_pending_v1';
const GITHUB_API_BASE = 'https://api.github.com/gists';

const ENV_GIST_TOKEN =
  typeof import.meta.env.VITE_GIST_TOKEN === 'string'
    ? import.meta.env.VITE_GIST_TOKEN.trim()
    : '';

export interface GistSyncConfig {
  gistId: string;
  token: string;
  autoSync: boolean;
  lastSyncedAt: string | null;
  lastEtag?: string | null;
}

export type PendingGistSyncMap = Record<ProfileId, boolean>;

export function createDefaultGistSyncConfig(): GistSyncConfig {
  return {
    gistId: '',
    token: ENV_GIST_TOKEN,
    autoSync: true,
    lastSyncedAt: null,
    lastEtag: null,
  };
}

export function buildGistWebUrl(gistId: string): string {
  const clean = extractGistId(gistId);
  return clean ? `https://gist.github.com/${clean}` : '';
}

export function loadPendingGistSync(): PendingGistSyncMap {
  try {
    const raw = window.localStorage.getItem(GIST_PENDING_STORAGE_KEY);
    if (!raw) return { 'perfil-1' : false, 'perfil-2' : false };
    const parsed = JSON.parse(raw) as Partial<Record<ProfileId, unknown>>;
    return {
      'perfil-1' : Boolean(parsed?.['perfil-1']),
      'perfil-2' : Boolean(parsed?.['perfil-2']),
    };
  } catch {
    return { 'perfil-1' : false, 'perfil-2' : false };
  }
}

export function savePendingGistSync(pending: PendingGistSyncMap): void {
  try {
    window.localStorage.setItem(GIST_PENDING_STORAGE_KEY, JSON.stringify(pending));
  } catch {
    // Ignore storage errors
  }
}

export function extractGistId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const url = new URL(trimmed);
      const segments = url.pathname.split('/').filter(Boolean);
      return segments[segments.length - 1] ?? '';
    }
  } catch {
    // Fall back to string splitting below
  }
  const clean = trimmed.split(/[?#]/)[0];
  const parts = clean.split('/').filter(Boolean);
  return parts[parts.length - 1] ?? '';
}

export function loadGistSyncConfig(): GistSyncConfig {
  const defaults = createDefaultGistSyncConfig();
  try {
    const raw = window.localStorage.getItem(GIST_CONFIG_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GistSyncConfig>;
    if (!parsed || typeof parsed !== 'object') return defaults;
    const savedId =
      typeof parsed.gistId === 'string' ? extractGistId(parsed.gistId) : '';
    const savedToken =
      typeof parsed.token === 'string' ? parsed.token.trim() : '';
    return {
      gistId: savedId,
      token: savedToken || ENV_GIST_TOKEN,
      autoSync:
        typeof parsed.autoSync === 'boolean' ? parsed.autoSync : true,
      lastSyncedAt:
        typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
      lastEtag: typeof parsed.lastEtag === 'string' ? parsed.lastEtag : null,
    };
  } catch {
    return defaults;
  }
}

export function saveGistSyncConfig(config: GistSyncConfig): void {
  try {
    const resolvedId = extractGistId(config.gistId);
    const trimmedToken = config.token.trim();
    const tokenToStore =
      trimmedToken && trimmedToken === ENV_GIST_TOKEN ? '' : trimmedToken;
    window.localStorage.setItem(
      GIST_CONFIG_STORAGE_KEY,
      JSON.stringify({
        ...config,
        gistId: resolvedId,
        token: tokenToStore,
      })
    );
  } catch {
    // Ignore storage quota/security errors
  }
}

export function getProfileGistFilename(profileId: ProfileId): string {
  return profileId === 'perfil-2' ? 'ariana.json' : 'hendrick.json';
}

function buildGithubHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'Content-Type' : 'application/json',
  };
  const cleanToken = token?.trim();
  if (cleanToken) {
    headers.Authorization = `Bearer ${cleanToken}`;
  }
  return headers;
}

function formatGithubError(status: number, fallback: string): string {
  if (status === 401) {
    return 'Token de GitHub inválido o expirado, error 401. Verifica tu Personal Access Token con permiso gist.';
  }
  if (status === 403) {
    return 'Acceso denegado o límite de GitHub API alcanzado, error 403. Verifica el permiso gist del token.';
  }
  if (status === 404) {
    return 'No se encontró el Gist, error 404. Revisa el ID o asegúrate de incluir el token si el Gist es secreto.';
  }
  return `${fallback}, código HTTP ${status}.`;
}

export async function createDatabaseGist(
  token: string,
  activeOverrides?: {
    profileId: ProfileId;
    payload: FullBackupPayload;
  }
): Promise<
  | { ok: true; gistId: string; syncedAt: string }
  | { ok: false; message: string }
> {
  const cleanToken = token.trim();
  if (!cleanToken) {
    return {
      ok: false,
      message: 'Ingresa un Personal Access Token de GitHub con permiso gist.',
    };
  }

  const p1 =
    activeOverrides?.profileId === 'perfil-1'
      ? activeOverrides.payload
      : buildStoredBackupPayloadForProfile('perfil-1');
  const p2 =
    activeOverrides?.profileId === 'perfil-2'
      ? activeOverrides.payload
      : buildStoredBackupPayloadForProfile('perfil-2');

  try {
    const res = await fetch(GITHUB_API_BASE, {
      method: 'POST',
      headers: buildGithubHeaders(cleanToken),
      body: JSON.stringify({
        description: 'Rutina Gym — Entrenamientos de Hendrick y Ariana',
        public: false,
        files: {
          [getProfileGistFilename('perfil-1')]: {
            content: JSON.stringify(p1, null, 2),
          },
          [getProfileGistFilename('perfil-2')]: {
            content: JSON.stringify(p2, null, 2),
          },
        },
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        message: formatGithubError(res.status, 'No se pudo crear el Gist'),
      };
    }

    const data = (await res.json()) as { id?: string; updated_at?: string };
    if (!data.id) {
      return { ok: false, message: 'GitHub no devolvió un ID de Gist válido.' };
    }

    return {
      ok: true,
      gistId: data.id,
      syncedAt: data.updated_at ?? new Date().toISOString(),
    };
  } catch {
    return {
      ok: false,
      message: 'Error de red al conectar con GitHub Gist.',
    };
  }
}

export async function pushProfilesToGist(params: {
  gistId: string;
  token: string;
  profileIds: ProfileId[];
  activeOverride?: {
    profileId: ProfileId;
    payload: FullBackupPayload;
  };
}): Promise<
  | { ok: true; syncedAt: string }
  | { ok: false; message: string; isNetworkError: boolean }
> {
  const gistId = extractGistId(params.gistId);
  const cleanToken = params.token.trim();

  if (!gistId) {
    return {
      ok: false,
      isNetworkError: false,
      message: 'Ingresa el ID o URL del Gist en Ajustes antes de subir.',
    };
  }

  if (!cleanToken) {
    return {
      ok: false,
      isNetworkError: false,
      message:
        'Ingresa tu token de GitHub con permiso gist para subir cambios al Gist.',
    };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      ok: false,
      isNetworkError: true,
      message:
        'Sin conexión a internet. Se reintentará automáticamente al reconectar.',
    };
  }

  const files: Record<string, { content: string }> = {};
  for (const pid of params.profileIds) {
    const payload =
      params.activeOverride?.profileId === pid
        ? params.activeOverride.payload
        : buildStoredBackupPayloadForProfile(pid);
    files[getProfileGistFilename(pid)] = {
      content: JSON.stringify(payload, null, 2),
    };
  }

  try {
    const res = await fetch(`${GITHUB_API_BASE}/${encodeURIComponent(gistId)}`, {
      method: 'PATCH',
      headers: buildGithubHeaders(cleanToken),
      body: JSON.stringify({ files }),
    });

    if (!res.ok) {
      return {
        ok: false,
        isNetworkError: false,
        message: formatGithubError(res.status, 'No se pudo guardar en el Gist'),
      };
    }

    const data = (await res.json()) as { updated_at?: string };
    return {
      ok: true,
      syncedAt: data.updated_at ?? new Date().toISOString(),
    };
  } catch {
    return {
      ok: false,
      isNetworkError: true,
      message:
        'Sin conexión o error de red al subir al Gist. Se reintentará automáticamente al haber conexión.',
    };
  }
}

interface GithubGistFile {
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}

function isEmptyJsonPlaceholder(rawContent: string): boolean {
  try {
    const parsed = JSON.parse(rawContent) as unknown;
    return (
      Boolean(parsed) &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      Object.keys(parsed as Record<string, unknown>).length === 0
    );
  } catch {
    return false;
  }
}

export async function pullProfilesFromGist(params: {
  gistId: string;
  token?: string;
  ifNoneMatch?: string | null;
}): Promise<
  | {
      ok: true;
      notModified?: boolean;
      etag?: string | null;
      payloads: Partial<Record<ProfileId, FullBackupPayload>>;
      updatedProfiles: ProfileId[];
      emptyProfiles: ProfileId[];
      syncedAt: string;
    }
  | { ok: false; message: string }
> {
  const gistId = extractGistId(params.gistId);
  if (!gistId) {
    return {
      ok: false,
      message: 'Ingresa el ID o URL del Gist en Ajustes para descargar.',
    };
  }

  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
    };
    const cleanToken = params.token?.trim();
    if (cleanToken) {
      headers.Authorization = `Bearer ${cleanToken}`;
    }
    if (params.ifNoneMatch) {
      headers['If-None-Match'] = params.ifNoneMatch;
    }

    const res = await fetch(`${GITHUB_API_BASE}/${encodeURIComponent(gistId)}`, {
      method: 'GET',
      headers,
      cache: 'no-store',
    });

    if (res.status === 304) {
      return {
        ok: true,
        notModified: true,
        etag: params.ifNoneMatch ?? null,
        payloads: {},
        updatedProfiles: [],
        emptyProfiles: [],
        syncedAt: new Date().toISOString(),
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        message: formatGithubError(res.status, 'No se pudo leer el Gist'),
      };
    }

    const etag = res.headers.get('ETag');
    const data = (await res.json()) as {
      updated_at?: string;
      files?: Record<string, GithubGistFile>;
    };

    const files = data.files ?? {};
    const payloads: Partial<Record<ProfileId, FullBackupPayload>> = {};
    const updatedProfiles: ProfileId[] = [];
    const emptyProfiles: ProfileId[] = [];
    let foundAnyExpectedFile = false;

    for (const pid of ['perfil-1', 'perfil-2'] as const) {
      const file = files[getProfileGistFilename(pid)];
      if (!file) continue;
      foundAnyExpectedFile = true;

      let rawContent = file.content ?? '';
      if (file.truncated && file.raw_url) {
        const rawRes = await fetch(file.raw_url, { cache: 'no-store' });
        if (rawRes.ok) {
          rawContent = await rawRes.text();
        }
      }

      if (!rawContent.trim() || isEmptyJsonPlaceholder(rawContent)) {
        emptyProfiles.push(pid);
        continue;
      }

      const parsed = parseAndValidateBackup(rawContent, pid);
      if (parsed) {
        payloads[pid] = parsed;
        updatedProfiles.push(pid);
      }
    }

    if (!foundAnyExpectedFile) {
      return {
        ok: false,
        message:
          'El Gist no contiene los archivos esperados hendrick.json ni ariana.json.',
      };
    }

    return {
      ok: true,
      notModified: false,
      etag,
      payloads,
      updatedProfiles,
      emptyProfiles,
      syncedAt: data.updated_at ?? new Date().toISOString(),
    };
  } catch {
    return {
      ok: false,
      message: 'Error de red al descargar desde GitHub Gist.',
    };
  }
}
