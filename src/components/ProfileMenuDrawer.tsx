import { Activity, Calendar, Scale, Settings, Users, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { PROFILES_LIST } from '../data/routine';
import { useDialogFocus } from '../hooks/useDialogFocus';
import type {
  BodyMeasurementEntry,
  BodyWeightEntry,
  DayKey,
  DayProgressState,
  DayRoutine,
  PartnerCheerNote,
  ProfileId,
  UserProfileSettings,
  WeightUnit,
  WorkoutSessionLog,
} from '../types/routine';
import type { WeeklyCalorieSummary } from '../utils/calories';
import { extractGistId, type GistSyncConfig } from '../utils/gistSync';
import type { OfflineCacheStatus } from '../utils/offlineCache';
import { BodyMuscleMap } from './BodyMuscleMap';
import {
  CoupleComparisonPanel,
  type ComparisonUserDataset,
} from './CoupleComparisonPanel';
import { SettingsTab } from './SettingsTab';
import { WeightGoalsTab } from './WeightGoalsTab';
import { WorkoutCalendar } from './WorkoutCalendar';

export type ProfileTab ='weight'|'calendar'|'body'|'compare'|'settings';

interface ProfileMenuDrawerProps {
  isOpen: boolean;
  initialTab?: ProfileTab;
  activeProfileId: ProfileId;
  todayKey: DayKey;
  weeklyRoutine: DayRoutine[];
  profile: UserProfileSettings;
  weekNumber: number;
  weeklySessionsDone: number;
  weeklyCalories: WeeklyCalorieSummary;
  bodyWeightEntries: BodyWeightEntry[];
  bodyMeasurements: BodyMeasurementEntry[];
  workoutHistory: WorkoutSessionLog[];
  manualRestDays: string[];
  todayRoutine: DayRoutine;
  todayProgress: DayProgressState;
  setsCount: number;
  storageBytesUsed: number;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  offlineStatus: OfflineCacheStatus;
  gistConfig: GistSyncConfig;
  isOnline: boolean;
  hasPendingGistSync: boolean;
  isGistSyncing: boolean;
  gistFeedback: { ok: boolean; message: string } | null;
  hendrickComparison: ComparisonUserDataset;
  arianaComparison: ComparisonUserDataset;
  incomingCheer: PartnerCheerNote | null;
  outgoingCheer: PartnerCheerNote | null;
  isRefreshingPartner: boolean;
  partnerSyncError: string | null;
  profileLabels?: Record<ProfileId, string>;
  onClose: () => void;
  onChangeUnit: (nextUnit: WeightUnit) => void;
  onUpdateProfile: (next: UserProfileSettings) => void;
  onAddBodyWeight: (entry: Omit<BodyWeightEntry,'id'>) => void;
  onDeleteBodyWeight: (id: string) => void;
  onAddBodyMeasurement: (entry: Omit<BodyMeasurementEntry,'id'>) => void;
  onDeleteBodyMeasurement: (id: string) => void;
  onDeleteHistorySession: (id: string) => void;
  onToggleManualRestDay: (dateIso: string) => void;
  onChangeWeekNumber: (week: number) => void;
  onSwitchDeviceProfile: (nextProfileId: ProfileId) => void;
  onSendCheer: (emoji: string, message: string) => void;
  onDismissIncomingCheer: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => { ok: boolean; message: string };
  onUpdateGistConfig: (next: GistSyncConfig) => void;
  onCreateGist: () => Promise<void>;
  onPushActiveProfile: () => Promise<void>;
  onPullGist: () => Promise<void>;
  onRefreshPartner: () => Promise<void>;
  onRetryOfflineCache: () => void;
}

export function ProfileMenuDrawer({
  isOpen,
  initialTab ='weight',
  activeProfileId,
  todayKey,
  weeklyRoutine,
  profile,
  weekNumber,
  weeklySessionsDone,
  weeklyCalories,
  bodyWeightEntries,
  bodyMeasurements,
  workoutHistory,
  manualRestDays,
  todayRoutine,
  todayProgress,
  setsCount,
  storageBytesUsed,
  wakeLockSupported,
  wakeLockActive,
  offlineStatus,
  gistConfig,
  isOnline,
  hasPendingGistSync,
  isGistSyncing,
  gistFeedback,
  hendrickComparison,
  arianaComparison,
  incomingCheer,
  outgoingCheer,
  isRefreshingPartner,
  partnerSyncError,
  profileLabels,
  onClose,
  onChangeUnit,
  onUpdateProfile,
  onAddBodyWeight,
  onDeleteBodyWeight,
  onAddBodyMeasurement,
  onDeleteBodyMeasurement,
  onDeleteHistorySession,
  onToggleManualRestDay,
  onChangeWeekNumber,
  onSwitchDeviceProfile,
  onSendCheer,
  onDismissIncomingCheer,
  onExportBackup,
  onImportBackup,
  onUpdateGistConfig,
  onCreateGist,
  onPushActiveProfile,
  onPullGist,
  onRefreshPartner,
  onRetryOfflineCache,
}: ProfileMenuDrawerProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const [prevOpenTabKey, setPrevOpenTabKey] = useState<string>('');
  const panelRef = useRef<HTMLDivElement | null>(null);

  const baseMeta =
    PROFILES_LIST.find((p) => p.id === activeProfileId) ?? PROFILES_LIST[0];
  const activeProfileMeta = {
    ...baseMeta,
    label: profileLabels?.[activeProfileId] ?? baseMeta.label,
  };

  const openTabKey = isOpen ? `open:${initialTab}` : 'closed';
  if (openTabKey !== prevOpenTabKey) {
    setPrevOpenTabKey(openTabKey);
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }

  useDialogFocus(isOpen, onClose, panelRef);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-menu-title"
      className="fixed inset-0 z-50 flex justify-end bg-[#111315]/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="flex h-full w-full max-w-lg flex-col bg-[#F8F8F6] shadow-[var(--shadow-floating)] focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div>
            <h2
              id="profile-menu-title"
              className="text-[19px] font-semibold text-[var(--ink-primary)]"
            >
              Hola, {activeProfileMeta.label}
            </h2>
            <p className="text-[13px] text-[var(--ink-secondary)]">
              Semana {weekNumber} · {setsCount} series en {weekNumber >= 3 ? 'fase completa' : 'readaptación'} · {weeklySessionsDone}/{profile.weeklyWorkoutTarget} sesiones
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="tactile-btn btn-ghost h-11 w-11 shrink-0 text-[var(--ink-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Tabs: borderless editorial icons directly on mineral paper */}
        <div
          role="tablist"
          aria-label="Secciones del menú"
          className="grid grid-cols-5 gap-1.5 px-2 py-1.5 sm:px-4"
        >
          {(
            [
              { id: 'weight', label: 'Peso', icon: Scale },
              { id: 'calendar', label: 'Calendario', icon: Calendar },
              { id: 'body', label: 'Cuerpo', icon: Activity },
              { id: 'compare', label: 'Comparar', icon: Users },
              { id: 'settings', label: 'Ajustes', icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === 'compare' && gistConfig.gistId.trim() && isOnline) {
                    void onRefreshPartner();
                  }
                }}
                className={[
                  'tactile-btn inline-flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-[11px] transition-colors',
                  selected
                    ? 'font-bold text-[var(--ink-primary)]'
                    : 'font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]',
                ].join(' ')}
              >
                <Icon
                  className={[
                    'h-4 w-4 shrink-0',
                    selected ? 'text-[#C25E00]' : '',
                  ].join(' ')}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                <span
                  className={[
                    'h-1 w-1 rounded-full transition-colors',
                    selected ? 'bg-[#C25E00]' : 'bg-transparent',
                  ].join(' ')}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
          {activeTab === 'weight' && (
            <WeightGoalsTab
              profile={profile}
              bodyWeightEntries={bodyWeightEntries}
              bodyMeasurements={bodyMeasurements}
              onUpdateProfile={onUpdateProfile}
              onAddBodyWeight={onAddBodyWeight}
              onDeleteBodyWeight={onDeleteBodyWeight}
              onAddBodyMeasurement={onAddBodyMeasurement}
              onDeleteBodyMeasurement={onDeleteBodyMeasurement}
            />
          )}

          {activeTab === 'calendar' && (
            <WorkoutCalendar
              history={workoutHistory}
              manualRestDays={manualRestDays}
              weeklyRoutine={weeklyRoutine}
              weeklySessionsDone={weeklySessionsDone}
              weeklyTarget={profile.weeklyWorkoutTarget}
              weeklyCalories={weeklyCalories}
              unit={profile.unit}
              onToggleManualRestDay={onToggleManualRestDay}
              onDeleteSession={onDeleteHistorySession}
            />
          )}

          {activeTab === 'body' && (
            <BodyMuscleMap
              history={workoutHistory}
              currentDayRoutine={todayRoutine}
              currentDayProgress={todayProgress}
              setsCount={setsCount}
              unit={profile.unit}
            />
          )}

          {activeTab === 'compare' && (
            <CoupleComparisonPanel
              activeProfileId={activeProfileId}
              todayKey={todayKey}
              gistIdConfigured={Boolean(extractGistId(gistConfig.gistId))}
              isOnline={isOnline}
              isRefreshingPartner={isRefreshingPartner}
              partnerSyncError={partnerSyncError}
              hendrick={hendrickComparison}
              ariana={arianaComparison}
              incomingCheer={incomingCheer}
              outgoingCheer={outgoingCheer}
              onSendCheer={onSendCheer}
              onDismissIncomingCheer={onDismissIncomingCheer}
              onRefreshFromGist={() => void onRefreshPartner()}
              onGoToSettings={() => setActiveTab('settings')}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              activeProfileId={activeProfileId}
              profileLabels={profileLabels}
              profile={profile}
              weekNumber={weekNumber}
              storageBytesUsed={storageBytesUsed}
              wakeLockSupported={wakeLockSupported}
              wakeLockActive={wakeLockActive}
              offlineStatus={offlineStatus}
              gistConfig={gistConfig}
              isOnline={isOnline}
              hasPendingGistSync={hasPendingGistSync}
              isGistSyncing={isGistSyncing}
              gistFeedback={gistFeedback}
              onChangeUnit={onChangeUnit}
              onUpdateProfile={onUpdateProfile}
              onChangeWeekNumber={onChangeWeekNumber}
              onSwitchDeviceProfile={onSwitchDeviceProfile}
              onExportBackup={onExportBackup}
              onImportBackup={onImportBackup}
              onUpdateGistConfig={onUpdateGistConfig}
              onCreateGist={onCreateGist}
              onPushActiveProfile={onPushActiveProfile}
              onPullGist={onPullGist}
              onRetryOfflineCache={onRetryOfflineCache}
            />
          )}
        </div>
      </div>
    </div>
  );
}
