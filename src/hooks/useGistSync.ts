import { useCallback, useEffect, useRef, useState } from 'react';
import { PROFILES_LIST } from '../data/routine';
import type { ProfileId } from '../types/routine';
import {
  createDatabaseGist,
  extractGistId,
  loadGistSyncConfig,
  loadPendingGistSync,
  pullProfilesFromGist,
  pushProfilesToGist,
  saveGistSyncConfig,
  savePendingGistSync,
  type GistSyncConfig,
  type PendingGistSyncMap,
} from '../utils/gistSync';
import {
  applyBackupPayloadToProfile,
  mergeBackupPayloads,
  type FullBackupPayload,
} from '../utils/storage';

const AUTO_PULL_THROTTLE_MS = 90_000;

export function useGistSync(params: {
  activeProfileId: ProfileId;
  isOnline: boolean;
  buildActivePayload: () => FullBackupPayload;
  onApplyMergedActivePayload: (merged: FullBackupPayload) => void;
}) {
  const {
    activeProfileId,
    isOnline,
    buildActivePayload,
    onApplyMergedActivePayload,
  } = params;

  const [gistConfig, setGistConfig] = useState<GistSyncConfig>(() =>
    loadGistSyncConfig()
  );
  const [pendingGistSync, setPendingGistSync] = useState<PendingGistSyncMap>(
    () => loadPendingGistSync()
  );
  const [isGistSyncing, setIsGistSyncing] = useState(false);
  const [isRefreshingPartner, setIsRefreshingPartner] = useState(false);
  const [partnerSyncError, setPartnerSyncError] = useState<string | null>(null);
  const [partnerDataVersion, setPartnerDataVersion] = useState(0);
  const [gistFeedback, setGistFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [localMutationVersion, setLocalMutationVersion] = useState(0);

  const pushInFlightRef = useRef(false);
  const pullInFlightRef = useRef(false);
  const lastAutoPullAtRef = useRef(0);

  useEffect(() => {
    saveGistSyncConfig(gistConfig);
  }, [gistConfig]);

  useEffect(() => {
    savePendingGistSync(pendingGistSync);
  }, [pendingGistSync]);

  const markLocalMutation = useCallback(
    (targetProfileId: ProfileId = activeProfileId) => {
      setPendingGistSync((prev) =>
        prev[targetProfileId] ? prev : { ...prev, [targetProfileId]: true }
      );
      setLocalMutationVersion((v) => v + 1);
    },
    [activeProfileId]
  );

  const flushPendingGistSync = useCallback(async () => {
    if (pushInFlightRef.current) return;
    if (
      !gistConfig.autoSync ||
      !extractGistId(gistConfig.gistId) ||
      !gistConfig.token.trim()
    ) {
      return;
    }

    // Only auto-push the device's active profile so we never clobber the partner's file
    if (!pendingGistSync[activeProfileId]) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    pushInFlightRef.current = true;
    setIsGistSyncing(true);

    const activePayload = buildActivePayload();

    try {
      const result = await pushProfilesToGist({
        gistId: gistConfig.gistId,
        token: gistConfig.token,
        profileIds: [activeProfileId],
        activeOverride: {
          profileId: activeProfileId,
          payload: activePayload,
        },
      });

      if (result.ok) {
        setPendingGistSync((prev) => ({ ...prev, [activeProfileId]: false }));
        setGistConfig((prev) => ({
          ...prev,
          lastSyncedAt: result.syncedAt,
          lastEtag: null,
        }));
      } else {
        setGistFeedback({ ok: false, message: result.message });
      }
    } finally {
      pushInFlightRef.current = false;
      setIsGistSyncing(false);
    }
  }, [
    gistConfig.autoSync,
    gistConfig.gistId,
    gistConfig.token,
    pendingGistSync,
    activeProfileId,
    buildActivePayload,
  ]);

  const pullAndMergeFromGist = useCallback(
    async (options?: { silent?: boolean; partnerOnly?: boolean }) => {
      const cleanId = extractGistId(gistConfig.gistId);
      if (!cleanId || !isOnline || pullInFlightRef.current) return;

      const silent = Boolean(options?.silent);
      if (silent) {
        const now = Date.now();
        if (now - lastAutoPullAtRef.current < AUTO_PULL_THROTTLE_MS) return;
        lastAutoPullAtRef.current = now;
      }

      pullInFlightRef.current = true;
      if (options?.partnerOnly) {
        setIsRefreshingPartner(true);
        setPartnerSyncError(null);
      } else if (!silent) {
        setIsGistSyncing(true);
        setGistFeedback(null);
      }

      try {
        const res = await pullProfilesFromGist({
          gistId: gistConfig.gistId,
          token: gistConfig.token,
          ifNoneMatch: silent ? gistConfig.lastEtag : undefined,
        });

        if (!res.ok) {
          if (options?.partnerOnly) {
            setPartnerSyncError(res.message);
          } else if (!silent) {
            setGistFeedback({ ok: false, message: res.message });
          }
          return;
        }

        if (res.notModified) {
          return;
        }

        const partnerId: ProfileId =
          activeProfileId === 'perfil-1' ? 'perfil-2' : 'perfil-1';

        const partnerRemote = res.payloads[partnerId];
        if (partnerRemote) {
          applyBackupPayloadToProfile(partnerRemote, partnerId);
          setPartnerDataVersion((v) => v + 1);
        }

        if (!options?.partnerOnly) {
          const activeRemote = res.payloads[activeProfileId];
          if (activeRemote) {
            const localActive = buildActivePayload();
            const mergedActive = mergeBackupPayloads(localActive, activeRemote);
            applyBackupPayloadToProfile(mergedActive, activeProfileId);
            onApplyMergedActivePayload(mergedActive);
          }
        }

        setPartnerSyncError(null);
        setGistConfig((prev) => ({
          ...prev,
          lastSyncedAt: res.syncedAt,
          lastEtag: res.etag ?? prev.lastEtag,
        }));

        if (!silent && !options?.partnerOnly) {
          if (res.updatedProfiles.length === 0) {
            setGistFeedback({
              ok: true,
              message:
                'Gist conectado, pero hendrick.json y ariana.json aún están vacíos. Sube tus datos primero.',
            });
          } else {
            const labels = res.updatedProfiles.map(
              (pid) => PROFILES_LIST.find((p) => p.id === pid)?.label ?? pid
            );
            setGistFeedback({
              ok: true,
              message: `Sincronizado y combinado desde Gist para ${labels.join(' y ')}.`,
            });
          }
        }
      } finally {
        pullInFlightRef.current = false;
        if (options?.partnerOnly) {
          setIsRefreshingPartner(false);
        } else if (!silent) {
          setIsGistSyncing(false);
        }
      }
    },
    [
      gistConfig.gistId,
      gistConfig.token,
      gistConfig.lastEtag,
      isOnline,
      activeProfileId,
      buildActivePayload,
      onApplyMergedActivePayload,
    ]
  );

  // Debounced auto-sync for pending local changes when online
  useEffect(() => {
    if (
      !pendingGistSync[activeProfileId] ||
      !gistConfig.autoSync ||
      !extractGistId(gistConfig.gistId) ||
      !gistConfig.token.trim() ||
      !isOnline
    ) {
      return;
    }

    const delayMs = localMutationVersion === 0 ? 400 : 1200;
    const timeoutId = window.setTimeout(() => {
      void flushPendingGistSync();
    }, delayMs);

    return () => window.clearTimeout(timeoutId);
  }, [
    localMutationVersion,
    pendingGistSync,
    activeProfileId,
    gistConfig.autoSync,
    gistConfig.gistId,
    gistConfig.token,
    isOnline,
    flushPendingGistSync,
  ]);

  // Silent pull on initial mount when Gist is configured and online
  useEffect(() => {
    if (!extractGistId(gistConfig.gistId) || !isOnline) return;
    const timer = window.setTimeout(() => {
      void pullAndMergeFromGist({ silent: true });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [gistConfig.gistId, isOnline, activeProfileId]);

  // Retry pending push & refresh partner on visibilitychange
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void flushPendingGistSync();
        void pullAndMergeFromGist({ silent: true });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibility);
  }, [flushPendingGistSync, pullAndMergeFromGist]);

  const handleCreateGist = useCallback(async () => {
    setIsGistSyncing(true);
    setGistFeedback(null);
    const activePayload = buildActivePayload();
    const res = await createDatabaseGist(gistConfig.token, {
      profileId: activeProfileId,
      payload: activePayload,
    });
    setIsGistSyncing(false);
    if (res.ok) {
      setGistConfig((prev) => ({
        ...prev,
        gistId: res.gistId,
        lastSyncedAt: res.syncedAt,
        lastEtag: null,
      }));
      setGistFeedback({
        ok: true,
        message: `Gist creado con ID ${res.gistId.slice(0, 8)}…. Compártelo en el otro teléfono.`,
      });
    } else {
      setGistFeedback({ ok: false, message: res.message });
    }
  }, [gistConfig.token, activeProfileId, buildActivePayload]);

  const handlePushActiveProfile = useCallback(async () => {
    setIsGistSyncing(true);
    setGistFeedback(null);
    const activePayload = buildActivePayload();
    const res = await pushProfilesToGist({
      gistId: gistConfig.gistId,
      token: gistConfig.token,
      profileIds: [activeProfileId],
      activeOverride: {
        profileId: activeProfileId,
        payload: activePayload,
      },
    });
    setIsGistSyncing(false);
    if (res.ok) {
      setPendingGistSync((prev) => ({ ...prev, [activeProfileId]: false }));
      setGistConfig((prev) => ({
        ...prev,
        lastSyncedAt: res.syncedAt,
        lastEtag: null,
      }));
      const label =
        PROFILES_LIST.find((p) => p.id === activeProfileId)?.label ??
        activeProfileId;
      setGistFeedback({
        ok: true,
        message: `${label} guardado en Gist.`,
      });
    } else {
      setGistFeedback({ ok: false, message: res.message });
    }
  }, [gistConfig.gistId, gistConfig.token, activeProfileId, buildActivePayload]);

  const handlePullGist = useCallback(async () => {
    await pullAndMergeFromGist({ silent: false, partnerOnly: false });
  }, [pullAndMergeFromGist]);

  const handleRefreshPartner = useCallback(async () => {
    await pullAndMergeFromGist({ silent: false, partnerOnly: true });
  }, [pullAndMergeFromGist]);

  return {
    gistConfig,
    setGistConfig,
    hasActivePendingGistSync: Boolean(pendingGistSync[activeProfileId]),
    isGistSyncing,
    isRefreshingPartner,
    partnerSyncError,
    partnerDataVersion,
    gistFeedback,
    markLocalMutation,
    handleCreateGist,
    handlePushActiveProfile,
    handlePullGist,
    handleRefreshPartner,
  };
}
