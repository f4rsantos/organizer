import { DATA_SLICES, META_KEYS } from '@/lib/crypto/sliceCodec'
import { fingerprintNode, fingerprintState, stableStringify } from './fingerprint'
import { readAppToggles } from './appToggles'

const SYNCED_KEYS = [...META_KEYS, ...DATA_SLICES]
export const APP_TOGGLES_KEY = 'appToggles'
export const APP_TOGGLES_DEPTH = 2

export function toSyncedView(state) {
  const notes = (state?.notes ?? []).filter(note => !note?.offlineOnly)
  return { ...state, notes }
}

function fingerprintSynced(state) {
  const view = toSyncedView(state)
  const fingerprints = fingerprintState(view)
  if (view.settings === undefined) return fingerprints
  return { ...fingerprints, [APP_TOGGLES_KEY]: fingerprintNode(readAppToggles(view.settings), APP_TOGGLES_DEPTH) }
}

export function createSyncBase(scope, state) {
  return { scope, slices: fingerprintSynced(state) }
}

export function syncBaseFor(syncBase, scope) {
  if (!scope || syncBase?.scope !== scope) return null
  return syncBase.slices ?? null
}

export function hasUnsyncedChanges(syncBase, scope, state) {
  const base = syncBaseFor(syncBase, scope)
  if (!base) return true
  return stableStringify(fingerprintSynced(state)) !== stableStringify(base)
}

export function syncedContentChanged(state, previous) {
  return SYNCED_KEYS.some(key => state?.[key] !== previous?.[key])
}
