import type { WorldId } from './config';

export type MissionFeatureDomain = 'hub' | 'meratus' | 'pasar';

export interface WorldMissionContext {
  meratusMissionAccepted: boolean;
  meratusBuild04bCompleted: boolean;
  meratusBuild04dUnlocked: boolean;
  meratusAdventureCompleted: boolean;
}

export interface WorldMissionVisibility {
  worldId: WorldId;
  showHubMusicControl: boolean;
  showMeratusMissionHud: boolean;
  showMeratus04cGroup: boolean;
  showMeratusInventoryHud: boolean;
  showMeratusEnvHud: boolean;
  showMeratusResultButton: boolean;
  showPasarEconomyHud: boolean;
  allowMeratusInteractions: boolean;
  allowPasarInteractions: boolean;
}

/**
 * Resolver tunggal (pure) untuk memetakan identitas dunia aktif ('hub' | 'meratus' | 'pasar')
 * ke visibilitas HUD misi dan izin interaksi.
 *
 * - 'hub': Tidak ada HUD misi Meratus maupun Pasar; hanya kontrol umum Hub World.
 * - 'meratus': Hanya HUD & interaksi misi Meratus (BUILD 0.4A–0.4I).
 * - 'pasar': Hanya HUD & interaksi sistem ekonomi/misi Pasar Murakata (BUILD 0.5B–0.5E).
 */
export function resolveWorldMissionVisibility(
  worldId: WorldId,
  ctx: WorldMissionContext
): WorldMissionVisibility {
  const isHub = worldId === 'hub';
  const isMeratus = worldId === 'meratus';
  const isPasar = worldId === 'pasar';

  return {
    worldId,
    showHubMusicControl: isHub,
    showMeratusMissionHud: isMeratus && ctx.meratusMissionAccepted,
    showMeratus04cGroup:
      isMeratus && ctx.meratusMissionAccepted && ctx.meratusBuild04bCompleted,
    showMeratusInventoryHud: isMeratus && ctx.meratusBuild04dUnlocked,
    showMeratusEnvHud: isMeratus,
    showMeratusResultButton: isMeratus && ctx.meratusAdventureCompleted,
    showPasarEconomyHud: isPasar,
    allowMeratusInteractions: isMeratus,
    allowPasarInteractions: isPasar
  };
}

/**
 * Memastikan aksi/panel misi domain tertentu hanya boleh aktif pada dunia pemiliknya.
 */
export function isWorldFeatureAllowed(
  activeWorldId: WorldId,
  requiredDomain: MissionFeatureDomain
): boolean {
  return activeWorldId === requiredDomain;
}
