import {
  Check,
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  Smartphone,
  Timer,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { PROFILES_LIST } from '../data/routine';
import type {
  ProfileId,
  UserProfileSettings,
  WeightUnit,
} from '../types/routine';
import {
  buildGistWebUrl,
  extractGistId,
  getProfileGistFilename,
  type GistSyncConfig,
} from '../utils/gistSync';
import type { OfflineCacheStatus } from '../utils/offlineCache';
import { PwaInstallButton } from './PwaInstallButton';

interface SettingsTabProps {
  activeProfileId: ProfileId;
  profile: UserProfileSettings;
  weekNumber: number;
  storageBytesUsed: number;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  offlineStatus: OfflineCacheStatus;
  gistConfig: GistSyncConfig;
  isOnline: boolean;
  hasPendingGistSync: boolean;
  isGistSyncing: boolean;
  gistFeedback: { ok: boolean; message: string } | null;
  onChangeUnit: (nextUnit: WeightUnit) => void;
  onUpdateProfile: (next: UserProfileSettings) => void;
  onChangeWeekNumber: (week: number) => void;
  onSwitchDeviceProfile: (nextProfileId: ProfileId) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => { ok: boolean; message: string };
  onUpdateGistConfig: (next: GistSyncConfig) => void;
  onCreateGist: () => Promise<void>;
  onPushActiveProfile: () => Promise<void>;
  onPullGist: () => Promise<void>;
  onRetryOfflineCache: () => void;
}

export function SettingsTab({
  activeProfileId,
  profile,
  weekNumber,
  storageBytesUsed,
  wakeLockSupported,
  wakeLockActive,
  offlineStatus,
  gistConfig,
  isOnline,
  hasPendingGistSync,
  isGistSyncing,
  gistFeedback,
  onChangeUnit,
  onUpdateProfile,
  onChangeWeekNumber,
  onSwitchDeviceProfile,
  onExportBackup,
  onImportBackup,
  onUpdateGistConfig,
  onCreateGist,
  onPushActiveProfile,
  onPullGist,
  onRetryOfflineCache,
}: SettingsTabProps) {
  const [showGistToken, setShowGistToken] = useState(false);
  const [copiedGistId, setCopiedGistId] = useState(false);
  const [confirmSwitchProfile, setConfirmSwitchProfile] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeProfileMeta =
    PROFILES_LIST.find((p) => p.id === activeProfileId) ?? PROFILES_LIST[0];
  const otherProfileMeta =
    PROFILES_LIST.find((p) => p.id !== activeProfileId) ?? PROFILES_LIST[1];

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = onImportBackup(text);
    setImportFeedback(result);
    e.target.value = '';
  };

  const storageKb = (storageBytesUsed / 1024).toFixed(1);
  const storagePct = Math.min(
    100,
    Math.max(0.1, (storageBytesUsed / (5 * 1024 * 1024)) * 100)
  ).toFixed(1);

  return (
    <div className="divide-y divide-[var(--divider-hairline)]">
      {/* Unit Preference */}
      <section className="pb-5">
        <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">
          Unidad de peso
        </h3>
        <p className="mt-0.5 text-[12px] text-[var(--ink-secondary)]">
          Convierte automáticamente tu peso corporal y meta al cambiar entre kg y lb.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 border-b border-[var(--divider-hairline)]">
          {(['kg', 'lb'] as const).map((unitOpt) => (
            <button
              key={unitOpt}
              type="button"
              aria-pressed={profile.unit === unitOpt}
              onClick={() => onChangeUnit(unitOpt)}
              className={[
                'tactile-btn min-h-[46px] border-b-2 text-[14px] font-semibold transition-colors',
                profile.unit === unitOpt
                  ? 'border-[#111315] text-[var(--ink-primary)]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              ].join(' ')}
            >
              {unitOpt === 'kg' ? 'Kilogramos · kg' : 'Libras · lb'}
            </button>
          ))}
        </div>
      </section>

      {/* Workout Automation Preferences */}
      <section className="py-5">
        <h3 className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--ink-primary)]">
          <Timer className="h-4 w-4 text-[#C25E00]" aria-hidden="true" />
          Automatización en el gimnasio
        </h3>

        <div className="mt-2 divide-y divide-[var(--divider-hairline)]">
          {[
            {
              key: 'autoStartRestTimer' as const,
              title: 'Auto-descanso al marcar serie',
              desc: 'Inicia la cuenta regresiva automáticamente al completar una serie de trabajo.',
              value: profile.autoStartRestTimer !== false,
            },
            {
              key: 'autoStartRoutineTimer' as const,
              title: 'Auto-iniciar cronómetro',
              desc: 'Arranca el tiempo activo del día al marcar el primer ejercicio o calentamiento.',
              value: profile.autoStartRoutineTimer !== false,
            },
            {
              key: 'autoCollapseCompleted' as const,
              title: 'Auto-colapsar completados',
              desc: 'Contrae la tarjeta automáticamente cuando termines todas sus series.',
              value: Boolean(profile.autoCollapseCompleted),
            },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-3 py-3 first:pt-2 last:pb-0"
            >
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[var(--ink-primary)]">
                  {item.title}
                </p>
                <p className="text-[12px] text-[var(--ink-secondary)]">{item.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={item.value}
                onClick={() =>
                  onUpdateProfile({
                    ...profile,
                    [item.key]: !item.value,
                  })
                }
                className={[
                  'tactile-btn min-h-[44px] min-w-[68px] shrink-0 rounded-lg border px-3 text-[12px] font-semibold',
                  item.value
                    ? 'border-[#16A34A] bg-[#16A34A] text-white'
                    : 'border-[var(--line-field)] text-[var(--ink-secondary)] hover:border-[#111315] hover:text-[var(--ink-primary)]',
                ].join(' ')}
              >
                {item.value ? 'Activo' : 'Off'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Screen Wake Lock */}
      <section className="py-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--ink-primary)]">
              <Smartphone className="h-4 w-4 text-[var(--ink-secondary)]" aria-hidden="true" />
              Pantalla siempre activa
            </h3>
            <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)]">
              {wakeLockSupported
                ? wakeLockActive
                  ? 'Activa ahora mientras entrenas.'
                  : 'Evita que el celular se bloquee entre series.'
                : 'Tu navegador no soporta bloqueo de reposo web.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={profile.keepScreenAwake}
            disabled={!wakeLockSupported}
            onClick={() =>
              onUpdateProfile({
                ...profile,
                keepScreenAwake: !profile.keepScreenAwake,
              })
            }
            className={[
              'tactile-btn min-h-[44px] min-w-[72px] shrink-0 rounded-lg border px-3 text-[13px] font-semibold',
              profile.keepScreenAwake
                ? 'border-[#16A34A] bg-[#16A34A] text-white'
                : 'border-[var(--line-field)] text-[var(--ink-secondary)] hover:border-[#111315] hover:text-[var(--ink-primary)]',
            ].join(' ')}
          >
            {profile.keepScreenAwake ? 'Activo' : 'Off'}
          </button>
        </div>
      </section>

      {/* Manual Week Calibration */}
      <section className="py-5">
        <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">
          Calibración de semana
        </h3>
        <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)]">
          Semanas 1 y 2 usan 2 series en readaptación; desde la semana 3 usan 3 series.
        </p>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-[14px] font-medium text-[var(--ink-primary)]">
            Semana actual
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Semana anterior"
              onClick={() => onChangeWeekNumber(Math.max(1, weekNumber - 1))}
              className="tactile-btn btn-ghost h-11 w-11 text-[var(--ink-primary)]"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="w-16 text-center font-mono text-[15px] font-semibold text-[var(--ink-primary)] tabular-nums">
              Sem {weekNumber}
            </span>
            <button
              type="button"
              aria-label="Semana siguiente"
              onClick={() => onChangeWeekNumber(Math.min(52, weekNumber + 1))}
              className="tactile-btn btn-ghost h-11 w-11 text-[var(--ink-primary)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* GitHub Gist Database Sync */}
      <section className="space-y-4 py-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--ink-primary)]">
            <Cloud className="h-4 w-4 text-[#0369A1]" aria-hidden="true" />
            Base de datos en GitHub Gist
          </h3>
          <span
            className={[
              'text-[11px] font-semibold uppercase tracking-wider',
              extractGistId(gistConfig.gistId)
                ? 'text-[#15803D]'
                : 'text-[var(--ink-secondary)]',
            ].join(' ')}
          >
            {extractGistId(gistConfig.gistId) ? 'Configurado' : 'Sin Gist'}
          </span>
        </div>
        <p className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">
          Conecta tu Gist compartido con{' '}
          <code className="font-mono text-[var(--ink-primary)]">hendrick.json</code> y{' '}
          <code className="font-mono text-[var(--ink-primary)]">ariana.json</code>. Tu archivo activo:{' '}
          <strong className="font-mono text-[var(--ink-primary)]">
            {getProfileGistFilename(activeProfileId)}
          </strong>
          {gistConfig.lastSyncedAt && (
            <>
              {' · '}Sync:{' '}
              <span className="font-mono tabular-nums">
                {new Date(gistConfig.lastSyncedAt).toLocaleTimeString('es-ES', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </>
          )}
        </p>

        <div>
          <label
            htmlFor="gist-id-input"
            className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]"
          >
            ID o URL del Gist compartido
          </label>
          <div className="flex gap-2">
            <input
              id="gist-id-input"
              type="text"
              value={gistConfig.gistId}
              onChange={(e) =>
                onUpdateGistConfig({
                  ...gistConfig,
                  gistId: e.target.value,
                })
              }
              onBlur={(e) =>
                onUpdateGistConfig({
                  ...gistConfig,
                  gistId: extractGistId(e.target.value),
                })
              }
              placeholder="Pega el ID o URL de https://gist.github.com/..."
              className="field-line !min-h-[44px] min-w-0 flex-1 px-1 font-mono"
            />
            {extractGistId(gistConfig.gistId) && (
              <>
                <button
                  type="button"
                  aria-label="Copiar ID del Gist"
                  onClick={() => {
                    void navigator.clipboard
                      ?.writeText(extractGistId(gistConfig.gistId))
                      .then(() => {
                        setCopiedGistId(true);
                        window.setTimeout(() => setCopiedGistId(false), 2000);
                      });
                  }}
                  className="tactile-btn btn-ghost h-11 w-11 shrink-0 text-[var(--ink-primary)]"
                >
                  {copiedGistId ? (
                    <Check className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <a
                  href={buildGistWebUrl(gistConfig.gistId)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Abrir Gist en GitHub"
                  className="tactile-btn btn-ghost h-11 w-11 shrink-0 text-[var(--ink-primary)]"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="gist-token-input"
            className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]"
          >
            Token de GitHub necesario solo para subir cambios con alcance{' '}
            <code className="font-mono">gist</code>
          </label>
          <div className="flex gap-2">
            <input
              id="gist-token-input"
              type={showGistToken ? 'text' : 'password'}
              autoComplete="off"
              value={gistConfig.token}
              onChange={(e) => {
                const nextToken = e.target.value;
                onUpdateGistConfig({
                  ...gistConfig,
                  token: nextToken,
                  autoSync:
                    !gistConfig.token.trim() && nextToken.trim()
                      ? true
                      : gistConfig.autoSync,
                });
              }}
              placeholder="ghp_... o github_pat_..."
              className="field-line !min-h-[44px] min-w-0 flex-1 px-1 font-mono"
            />
            <button
              type="button"
              aria-label={showGistToken ? 'Ocultar token' : 'Mostrar token'}
              onClick={() => setShowGistToken((prev) => !prev)}
              className="tactile-btn btn-ghost h-11 w-11 shrink-0"
            >
              {showGistToken ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--ink-secondary)]">
            ¿No tienes token?{' '}
            <a
              href="https://github.com/settings/tokens/new?scopes=gist&description=Rutina+Gym"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#0369A1] underline underline-offset-2"
            >
              Créalo en GitHub como token clásico con alcance gist
            </a>
          </p>
        </div>

        {!isOnline && (
          <p className="border-l-2 border-[#C25E00] pl-3 text-[12px] font-medium text-[#C25E00]">
            Sin conexión a internet.{' '}
            {hasPendingGistSync
              ? 'Hay cambios pendientes que se subirán automáticamente al volver la red.'
              : 'La sincronización automática se reanudará al reconectar.'}
          </p>
        )}

        {isOnline && hasPendingGistSync && !isGistSyncing && (
          <p className="border-l-2 border-[#C25E00] pl-3 text-[12px] font-medium text-[#C25E00]">
            {gistConfig.token.trim()
              ? 'Sincronización pendiente con el Gist…'
              : 'Hay cambios locales pendientes. Pega tu token para subirlos al Gist.'}
          </p>
        )}

        <div className="flex items-center justify-between gap-3 py-1">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[var(--ink-primary)]">
              Auto-subir cambios de {activeProfileMeta.label}
            </p>
            <p className="text-[12px] text-[var(--ink-secondary)]">
              Guarda automáticamente{' '}
              <code className="font-mono">
                {getProfileGistFilename(activeProfileId)}
              </code>{' '}
              cuando hay red y token.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={gistConfig.autoSync}
            onClick={() =>
              onUpdateGistConfig({
                ...gistConfig,
                autoSync: !gistConfig.autoSync,
              })
            }
            className={[
              'tactile-btn min-h-[44px] min-w-[68px] shrink-0 rounded-lg border px-3 text-[12px] font-semibold',
              gistConfig.autoSync
                ? 'border-[#16A34A] bg-[#16A34A] text-white'
                : 'border-[var(--line-field)] text-[var(--ink-secondary)] hover:border-[#111315] hover:text-[var(--ink-primary)]',
            ].join(' ')}
          >
            {gistConfig.autoSync ? 'Activo' : 'Off'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-0.5">
          {!extractGistId(gistConfig.gistId) ? (
            <button
              type="button"
              disabled={isGistSyncing || !gistConfig.token.trim()}
              onClick={() => void onCreateGist()}
              className="tactile-btn col-span-2 inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg bg-[#111315] px-3 text-[13px] font-semibold text-white hover:bg-[#23262A] disabled:opacity-50"
            >
              {isGistSyncing ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Cloud className="h-4 w-4" aria-hidden="true" />
              )}
              Crear Gist nuevo para Hendrick y Ariana
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={isGistSyncing || !gistConfig.token.trim()}
                onClick={() => void onPushActiveProfile()}
                className="tactile-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg bg-[#111315] px-3 text-[13px] font-semibold text-white hover:bg-[#23262A] disabled:opacity-50"
              >
                {isGistSyncing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CloudUpload className="h-4 w-4" aria-hidden="true" />
                )}
                Subir {activeProfileMeta.label}
              </button>

              <button
                type="button"
                disabled={isGistSyncing}
                onClick={() => void onPullGist()}
                className="tactile-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg border border-[var(--line-field)] px-3 text-[13px] font-semibold text-[var(--ink-primary)] hover:border-[#111315] disabled:opacity-50"
              >
                {isGistSyncing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CloudDownload className="h-4 w-4" aria-hidden="true" />
                )}
                Sincronizar
              </button>
            </>
          )}
        </div>

        {gistFeedback && (
          <p
            role="status"
            className={[
              'border-l-2 pl-3 text-[13px] font-medium',
              gistFeedback.ok
                ? 'border-[#15803D] text-[#15803D]'
                : 'border-[#B91C1C] text-[#B91C1C]',
            ].join(' ')}
          >
            {gistFeedback.message}
          </p>
        )}
      </section>

      {/* PWA Install & Offline Media Cache */}
      <section className="space-y-3 py-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">
              App instalable y modo offline
            </h3>
            <p className="text-[12px] text-[var(--ink-secondary)]">
              {offlineStatus.supported
                ? `${offlineStatus.cachedCount}/${offlineStatus.totalCount} guías visuales listas sin red`
                : 'Caché del navegador no disponible'}
            </p>
          </div>
          {offlineStatus.supported &&
            offlineStatus.cachedCount < offlineStatus.totalCount &&
            isOnline && (
              <button
                type="button"
                onClick={onRetryOfflineCache}
                disabled={offlineStatus.isSyncing}
                aria-label="Descargar guías visuales faltantes"
                className="tactile-btn btn-ghost h-11 w-11 shrink-0 text-[var(--ink-primary)]"
              >
                <RefreshCw
                  className={[
                    'h-4 w-4',
                    offlineStatus.isSyncing ? 'animate-spin text-[#0369A1]' : '',
                  ].join(' ')}
                  aria-hidden="true"
                />
              </button>
            )}
        </div>

        <PwaInstallButton offlineStatus={offlineStatus} />
      </section>

      {/* Storage & Backup */}
      <section className="space-y-3 py-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--ink-primary)]">
            <Database className="h-4 w-4 text-[var(--ink-secondary)]" aria-hidden="true" />
            Almacenamiento y respaldo
          </h3>
          <span className="font-mono text-[12px] text-[var(--ink-secondary)] tabular-nums">
            {storageKb} KB de 5,120 KB · {storagePct}%
          </span>
        </div>
        <p className="text-[13px] text-[var(--ink-secondary)]">
          1 año de sesiones ocupa ~450 KB. Exporta un `.json` periódicamente para no perder tu historial si limpias el navegador.
        </p>

        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <button
            type="button"
            onClick={onExportBackup}
            className="tactile-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg border border-[var(--line-field)] px-3 text-[13px] font-semibold text-[var(--ink-primary)] hover:border-[#111315]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Exportar
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="tactile-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg bg-[#111315] px-3 text-[13px] font-semibold text-white hover:bg-[#23262A]"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Importar
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={(e) => void handleFileImport(e)}
          className="hidden"
        />

        {importFeedback && (
          <p
            role="status"
            className={[
              'border-l-2 pl-3 text-[13px] font-medium',
              importFeedback.ok
                ? 'border-[#15803D] text-[#15803D]'
                : 'border-[#B91C1C] text-[#B91C1C]',
            ].join(' ')}
          >
            {importFeedback.message}
          </p>
        )}
      </section>

      {/* Device Profile Switch */}
      <section className="pt-5">
        <div>
          <h3 className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--ink-primary)]">
            <UserCheck className="h-4 w-4 text-[var(--ink-secondary)]" aria-hidden="true" />
            Perfil de este dispositivo
          </h3>
          <p className="mt-0.5 text-[12px] text-[var(--ink-secondary)]">
            Activo actualmente: <strong>{activeProfileMeta.label}</strong>. Cámbialo solo si seleccionaste el perfil equivocado al iniciar.
          </p>
        </div>

        {!confirmSwitchProfile ? (
          <button
            type="button"
            onClick={() => setConfirmSwitchProfile(true)}
            className="tactile-btn mt-3 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[var(--line-field)] px-3 text-[13px] font-semibold text-[var(--ink-primary)] hover:border-[#111315]"
          >
            Cambiar dispositivo a {otherProfileMeta.label}
          </button>
        ) : (
          <div className="mt-3 space-y-2.5 border-l-2 border-[#B91C1C] pl-3.5 py-0.5">
            <p className="text-[12px] font-medium text-[#B91C1C]">
              Este dispositivo pasará a mostrar la rutina y progreso de{' '}
              <strong>{otherProfileMeta.label}</strong>. Los datos de{' '}
              {activeProfileMeta.label} se conservan guardados.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmSwitchProfile(false)}
                className="tactile-btn btn-ghost flex-1 px-3 text-[13px] font-semibold text-[var(--ink-primary)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onSwitchDeviceProfile(otherProfileMeta.id);
                  setConfirmSwitchProfile(false);
                }}
                className="tactile-btn min-h-[44px] flex-1 rounded-lg bg-[#B91C1C] px-3 text-[13px] font-semibold text-white hover:bg-[#991B1B]"
              >
                Sí, cambiar
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
