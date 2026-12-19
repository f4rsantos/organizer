import { useMemo, useState } from 'react'
import { Check, Crown, Circle, CircleCheck, Link2, MoreHorizontal, Pencil, Plus, Trash2, UserMinus, Users, X } from 'lucide-react'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { Switch } from '@/components/ui/switch'
import { initialsOf } from '@/lib/initials'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { loadFirebaseConfig } from '@/lib/firebase'
import { buildInviteLink, parseInviteLink } from '@/lib/collab/link'
import { createTeamKey } from '@/lib/collab/teamCrypto'
import {
  createTeam,
  deleteTeam,
  generateInvite,
  joinWithInvite,
  leaveTeam,
  updateTeamMeta,
} from '@/lib/collab/firebase'
import { collabErrorText } from '@/lib/collab/errors'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { getMemberList } from '@/lib/collab/teamColors'
import { RulesBox } from '@/components/settings/RulesBox'
import { useCollabActions } from '@/hooks/useCollabActions'

const DAY_MS = 24 * 60 * 60 * 1000

function parseExpiresAtMs(expiresAt) {
  if (!expiresAt) return null
  if (typeof expiresAt === 'number') return Number.isFinite(expiresAt) ? expiresAt : null
  if (typeof expiresAt === 'string') {
    const n = Number(expiresAt)
    if (Number.isFinite(n)) return n
    const parsed = Date.parse(expiresAt)
    return Number.isFinite(parsed) ? parsed : null
  }
  if (typeof expiresAt === 'object' && typeof expiresAt.seconds === 'number') {
    return expiresAt.seconds * 1000
  }
  if (typeof expiresAt === 'object' && typeof expiresAt.toDate === 'function') {
    return expiresAt.toDate().getTime()
  }
  return null
}

function daysLeft(expiresAt) {
  const ms = parseExpiresAtMs(expiresAt)
  if (!ms) return 0
  return Math.max(0, Math.ceil((ms - Date.now()) / DAY_MS))
}

function formatExpiresAt(expiresAt) {
  const ms = parseExpiresAtMs(expiresAt)
  if (!ms) return null
  const d = new Date(ms)
  return isNaN(d.getTime()) ? null : d.toLocaleString()
}

function parseDays(raw, fallback = 1) {
  const n = Number(raw)
  if (!Number.isFinite(n)) return fallback
  return Math.max(1, Math.round(n))
}

function PanelCard({ icon, title, subtitle, children }) {
  const Icon = icon
  return (
    <div className="space-y-3 rounded-3xl bg-card p-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-muted-foreground" />
          <p className="text-sm font-semibold">{title}</p>
        </div>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

function RulesHelpDialog({ open, onOpenChange, isHost, t }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t.collabRulesHelpTitle}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          <p className="text-muted-foreground text-xs leading-relaxed">
            {isHost ? t.collabRulesHelpHost : t.collabRulesHelpMember}
          </p>
          <RulesBox label={t.collabGuideRulesLabel} />
        </div>
      </DialogContent>
    </Dialog>
  )
}

const FIELD_ROW = 'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5'
const SELECT_TRIGGER = 'h-9 w-auto max-w-full rounded-full'

function RoleBadge({ isHost, t }) {
  return (
    <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-muted-foreground ring-1 ring-inset ring-border">
      {isHost && <Crown className="h-3 w-3" />}
      {isHost ? t.collabRoleHost : t.collabRoleMember}
    </span>
  )
}

function TeamMenu({ t, isHost, onEdit, onDelete, onLeave }) {
  return (
    <Menu>
      <MenuTrigger aria-label={t.moreActions}
        className="-my-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground data-popup-open:bg-secondary">
        <MoreHorizontal className="h-4 w-4" />
      </MenuTrigger>
      <MenuContent>
        {isHost && <MenuItem icon={Pencil} onClick={onEdit}>{t.collabEditTeam}</MenuItem>}
        {isHost && <MenuSeparator />}
        {isHost
          ? <MenuItem icon={Trash2} danger onClick={onDelete}>{t.collabDeleteTeam}</MenuItem>
          : <MenuItem icon={UserMinus} danger onClick={onLeave}>{t.collabLeave}</MenuItem>}
      </MenuContent>
    </Menu>
  )
}

function memberLabel(member, isMe, t) {
  if (isMe) return member.alias ? `${member.alias} (${t.collabMe})` : t.collabMe
  return member.alias || t.collabRoleMember
}

function MemberChip({ member, isMe, t, onEditAlias }) {
  const label = memberLabel(member, isMe, t)
  return (
    <span className="inline-flex h-8 items-center gap-2 rounded-full pr-2 text-sm">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-semibold text-foreground"
        style={{ backgroundColor: `color-mix(in oklab, ${member.color ?? 'var(--primary)'} 22%, transparent)` }}>
        {initialsOf(member.alias || label)}
      </span>
      <span className="truncate">{label}</span>
      {member.role === 'host' && <Crown className="h-3 w-3 text-muted-foreground" />}
      {isMe && (
        <button type="button" onClick={onEditAlias} aria-label={t.collabAlias}
          className="grid h-6 w-6 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
          <Pencil className="h-3 w-3" />
        </button>
      )}
    </span>
  )
}

function AliasEditor({ value, onChange, onSave, onCancel, t }) {
  return (
    <div className="flex items-center gap-1.5">
      <Input autoFocus className="h-9 flex-1 rounded-full" value={value} onChange={e => onChange(e.target.value)}
        placeholder={t.collabAlias}
        onKeyDown={e => {
          if (e.key === 'Enter') onSave()
          if (e.key === 'Escape') onCancel()
        }} />
      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" aria-label={t.save} onClick={onSave}><Check className="h-4 w-4" /></Button>
      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" aria-label={t.cancel} onClick={onCancel}><X className="h-4 w-4" /></Button>
    </div>
  )
}

function TeamEditor({ t, draft, setDraft, onSave, onCancel }) {
  const set = patch => setDraft(d => ({ ...d, ...patch }))
  const completionItems = [{ value: 'personal', label: t.collabTaskCompletionPersonal }, { value: 'for-all', label: t.collabTaskCompletionForAll }]
  const permissionItems = [{ value: 'everyone', label: t.collabTaskPermissionsEveryone }, { value: 'host-only', label: t.collabTaskPermissionsHostOnly }]
  return (
    <div className="ml-1 grid border-l-2 border-border pl-4">
      <label className="grid gap-1.5 py-2.5">
        <span className="text-sm">{t.collabTeamName}</span>
        <Input value={draft.name} onChange={e => set({ name: e.target.value })} placeholder={t.collabTeamName} className="h-10 rounded-full" />
      </label>
      <label className={FIELD_ROW}>
        <span className="text-sm">{t.collabNeverExpires}</span>
        <Switch checked={draft.neverExpires} onCheckedChange={v => set({ neverExpires: v })} />
      </label>
      {!draft.neverExpires && (
        <label className={FIELD_ROW}>
          <span className="text-sm">{t.collabTeamDuration}</span>
          <Input type="number" min={1} className="h-9 w-24 rounded-full text-center tabular-nums" value={draft.days}
            onChange={e => set({ days: e.target.value })}
            onBlur={() => { if (draft.days === '') set({ days: '365' }) }} />
        </label>
      )}
      <div className={FIELD_ROW}>
        <span className="text-sm">{t.collabTaskCompletionMode}</span>
        <Select value={draft.completionMode} onValueChange={v => set({ completionMode: v })} items={completionItems}>
          <SelectTrigger className={SELECT_TRIGGER}><SelectValue /></SelectTrigger>
          <SelectContent align="end" alignItemWithTrigger={false}>
            {completionItems.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className={FIELD_ROW}>
        <span className="text-sm">{t.collabTaskPermissions}</span>
        <Select value={draft.membersCanEditShared ? 'everyone' : 'host-only'} onValueChange={v => set({ membersCanEditShared: v === 'everyone' })} items={permissionItems}>
          <SelectTrigger className={SELECT_TRIGGER}><SelectValue /></SelectTrigger>
          <SelectContent align="end" alignItemWithTrigger={false}>
            {permissionItems.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <label className={FIELD_ROW}>
        <span className="text-sm">{t.collabAssignedOnlyComplete}</span>
        <Switch checked={draft.assignedOnly} onCheckedChange={v => set({ assignedOnly: v })} />
      </label>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" size="sm" className="rounded-full" onClick={onCancel}>{t.cancel}</Button>
        <Button size="sm" className="rounded-full px-4" onClick={onSave}>{t.save}</Button>
      </div>
    </div>
  )
}

function draftFromTeam(team) {
  return {
    name: team.name ?? '',
    days: String(Math.max(1, daysLeft(team.expiresAt))),
    neverExpires: !Number.isFinite(parseExpiresAtMs(team.expiresAt)),
    completionMode: team.sharedTaskCompletionMode === 'personal' ? 'personal' : 'for-all',
    membersCanEditShared: team.membersCanEditShared !== false,
    assignedOnly: team.assignedOnlyComplete === true,
  }
}

function SyncHint({ team, t, onOpenRules }) {
  if (team.syncStatus === 'error') {
    return (
      <button type="button" className="text-left text-xs text-destructive underline underline-offset-2" onClick={onOpenRules}>
        {t.collabSyncErrorHint}
      </button>
    )
  }
  if (team.syncStatus === 'key-required') return <p className="text-xs text-destructive">{t.collabKeyRequiredHint}</p>
  if (team.syncStatus === 'device-unlinked') return <p className="text-xs text-destructive">{t.collabDeviceUnlinkedHint}</p>
  return null
}

function TeamRow({ team, t, isHost, userId, runtimeTeam, onGenerateInvite, onDelete, onLeave, onUpdate, onUpdateAlias }) {
  const canInvite = Boolean(team.teamKey)
  const [draft, setDraft] = useState(null)
  const [inviteDaysInput, setInviteDaysInput] = useState('1')
  const [copiedInvite, setCopiedInvite] = useState(false)
  const [aliasInput, setAliasInput] = useState('')
  const [editingAlias, setEditingAlias] = useState(false)
  const [rulesHelpOpen, setRulesHelpOpen] = useState(false)

  const members = useMemo(() => getMemberList(runtimeTeam), [runtimeTeam])
  const myMember = members.find(m => m.userId === userId)
  const expires = formatExpiresAt(team.expiresAt)

  const save = async () => {
    await onUpdate({
      name: draft.name.trim() || team.name,
      expiresAt: draft.neverExpires ? null : Date.now() + parseDays(draft.days, 365) * DAY_MS,
      sharedTaskCompletionMode: draft.completionMode,
      membersCanEditShared: draft.membersCanEditShared,
      assignedOnlyComplete: draft.assignedOnly,
    })
    setDraft(null)
  }

  const handleInvite = async () => {
    await onGenerateInvite(parseDays(inviteDaysInput, 1))
    setCopiedInvite(true)
    setTimeout(() => setCopiedInvite(false), 1600)
  }

  const saveAlias = () => {
    onUpdateAlias(aliasInput.trim())
    setEditingAlias(false)
  }

  return (
    <article className="grid gap-3 rounded-3xl bg-card p-4">
      <header className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold">{team.name ?? t.collabDefaultTeamName}</p>
          <p className="truncate text-xs text-muted-foreground">{expires ? `${t.collabEndsAt} ${expires}` : t.collabNeverExpires}</p>
        </div>
        <RoleBadge isHost={isHost} t={t} />
        <TeamMenu t={t} isHost={isHost} onEdit={() => setDraft(draftFromTeam(team))} onDelete={onDelete} onLeave={onLeave} />
      </header>

      {members.length > 0 && (
        <div className="flex flex-wrap gap-x-2 gap-y-1">
          {members.map(member => {
            const isMe = member.userId === userId
            if (isMe && editingAlias) {
              return (
                <div key={member.userId} className="w-full">
                  <AliasEditor value={aliasInput} onChange={setAliasInput} onSave={saveAlias} onCancel={() => setEditingAlias(false)} t={t} />
                </div>
              )
            }
            return (
              <MemberChip key={member.userId} member={member} isMe={isMe} t={t}
                onEditAlias={() => { setAliasInput(myMember?.alias ?? ''); setEditingAlias(true) }} />
            )
          })}
        </div>
      )}

      {draft && <TeamEditor t={t} draft={draft} setDraft={setDraft} onSave={save} onCancel={() => setDraft(null)} />}

      {canInvite && !draft && (
        <footer className="flex flex-wrap items-center justify-between gap-2 pt-3 shadow-[inset_0_1px_0_var(--border)]">
          <Button variant="outline" size="sm" className="gap-1.5 rounded-full" onClick={handleInvite}>
            {copiedInvite ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
            {copiedInvite ? t.linkCopied : t.collabInvite}
          </Button>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            {t.collabInviteTtl}
            <Input type="number" min={1} className="h-8 w-14 rounded-full text-center text-xs tabular-nums" value={inviteDaysInput}
              onChange={e => setInviteDaysInput(e.target.value)}
              onBlur={() => { if (inviteDaysInput === '') setInviteDaysInput('1') }} />
          </label>
        </footer>
      )}

      <SyncHint team={team} t={t} onOpenRules={() => setRulesHelpOpen(true)} />
      <RulesHelpDialog open={rulesHelpOpen} onOpenChange={setRulesHelpOpen} isHost={isHost} t={t} />
    </article>
  )
}

export function CollabPanel({ section = 'both' }) {
  const showSetup = section === 'both' || section === 'setup'
  const showTeams = section === 'both' || section === 'teams'
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const collab = useStore(s => s.collab ?? { userId: null, memberships: [] })
  const userId = collab.userId ?? null
  const runtimeTeams = useStore(s => s.collabRuntime?.teams ?? {})
  const addMembership = useStore(s => s.addCollabMembership)
  const updateMembership = useStore(s => s.updateCollabMembership)
  const removeMembership = useStore(s => s.removeCollabMembership)
  const clearTaskSharedRefByTeam = useStore(s => s.clearTaskSharedRefByTeam)
  const deleteLocalSharedTasksByTeam = useStore(s => s.deleteLocalSharedTasksByTeam)
  const localTasks = useStore(s => s.tasks ?? [])
  const { updateAlias } = useCollabActions()

  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [durationInput, setDurationInput] = useState('365')
  const [createNeverExpires, setCreateNeverExpires] = useState(false)
  const [joinLink, setJoinLink] = useState('')
  const [error, setError] = useState(null)
  const [leaveTeamId, setLeaveTeamId] = useState(null)
  const [deleteTeamId, setDeleteTeamId] = useState(null)

  const firebaseConfig = loadFirebaseConfig()
  const disabled = !firebaseConfig

  const teams = useMemo(() => {
    return (collab.memberships ?? []).map(m => {
      const runtime = runtimeTeams[m.teamId]
      return {
        ...m,
        name: runtime?.name ?? m.teamName ?? 'Team',
        hostPersonId: runtime?.hostPersonId ?? m.hostPersonId,
        expiresAt: runtime?.expiresAt ?? m.expiresAt,
        sharedTaskCompletionMode: runtime?.sharedTaskCompletionMode ?? 'for-all',
        membersCanEditShared: runtime?.membersCanEditShared ?? true,
        assignedOnlyComplete: runtime?.assignedOnlyComplete ?? false,
        syncStatus: runtime?.syncStatus ?? null,
      }
    })
  }, [collab.memberships, runtimeTeams])

  const leavingSharedTasks = useMemo(() => {
    if (!leaveTeamId) return []
    return localTasks.filter(task => task?.sharedRef?.teamId === leaveTeamId)
  }, [localTasks, leaveTeamId])

  const deletingSharedTasks = useMemo(() => {
    if (!deleteTeamId) return []
    return localTasks.filter(task => task?.sharedRef?.teamId === deleteTeamId)
  }, [localTasks, deleteTeamId])

  const handleCreateTeam = async () => {
    if (disabled || !collab.userId || !name.trim()) return
    setError(null)
    try {
      const expiresAt = createNeverExpires ? null : Date.now() + parseDays(durationInput, 365) * DAY_MS
      const teamKey = createTeamKey()
      const { teamId } = await createTeam({
        config: firebaseConfig,
        name: name.trim(),
        expiresAt,
        teamKey,
        personId: userId,
      })
      addMembership({
        teamId,
        apiKey: firebaseConfig.apiKey,
        projectId: firebaseConfig.projectId,
        hostPersonId: userId,
        teamName: name.trim(),
        expiresAt,
        teamKey,
      })
      setName('')
      setDurationInput('365')
      setCreateNeverExpires(false)
      setCreating(false)
    } catch (err) {
      setError(collabErrorText(err, t, t.collabErrorCreate))
    }
  }

  const handleGenerateInvite = async (team, ttlDays = 1) => {
    setError(null)
    try {
      const ttlMs = Math.max(1, ttlDays) * DAY_MS
      const { token } = await generateInvite({
        config: { apiKey: team.apiKey, projectId: team.projectId },
        teamId: team.teamId,
        ttlMs,
      })
      const link = buildInviteLink({
        projectId: team.projectId,
        apiKey: team.apiKey,
        teamId: team.teamId,
        token,
        teamKey: team.teamKey,
      })
      await navigator.clipboard.writeText(link)
    } catch (err) {
      setError(collabErrorText(err, t, t.collabErrorInvite))
    }
  }

  const handleJoin = async () => {
    if (!collab.userId) return
    const parsed = parseInviteLink(joinLink.trim())
    if (!parsed) {
      setError(t.collabErrorInvalidLink)
      return
    }

    setError(null)
    try {
      const { teamName } = await joinWithInvite({
        config: { apiKey: parsed.apiKey, projectId: parsed.projectId },
        teamId: parsed.teamId,
        token: parsed.token,
        personId: userId,
      })

      addMembership({
        teamId: parsed.teamId,
        apiKey: parsed.apiKey,
        projectId: parsed.projectId,
        teamKey: parsed.teamKey,
        ...(teamName ? { teamName } : {}),
      })
      setJoinLink('')
    } catch (err) {
      setError(collabErrorText(err, t, t.collabErrorJoin))
    }
  }

  const handleLeaveConfirmed = async deleteLocalToo => {
    const membership = teams.find(team => team.teamId === leaveTeamId)
    if (!membership || !collab.userId) {
      setLeaveTeamId(null)
      return
    }

    try {
      await leaveTeam({
        config: { apiKey: membership.apiKey, projectId: membership.projectId },
        teamId: membership.teamId,
      })
    } catch {
      // local membership is removed below so the user isn't stuck in the team
    }

    removeMembership(membership.teamId)
    if (deleteLocalToo) deleteLocalSharedTasksByTeam(membership.teamId)
    else clearTaskSharedRefByTeam(membership.teamId)
    setLeaveTeamId(null)
  }

  const handleDeleteTeamConfirmed = async deleteLocalToo => {
    const membership = teams.find(team => team.teamId === deleteTeamId)
    if (!membership) {
      setDeleteTeamId(null)
      return
    }

    try {
      await deleteTeam({
        config: { apiKey: membership.apiKey, projectId: membership.projectId },
        teamId: membership.teamId,
      })
    } catch {
      setError(t.collabErrorDeleteTeam)
      return
    }

    removeMembership(membership.teamId)
    if (deleteLocalToo) deleteLocalSharedTasksByTeam(membership.teamId)
    else clearTaskSharedRefByTeam(membership.teamId)
    setDeleteTeamId(null)
  }

  return (
    <div className="space-y-4">
      {showSetup && (
        <div className="space-y-3">
          <PanelCard icon={Users} title={t.collabCreateTeam} subtitle={t.collabPanelSubtitle}>
            {disabled && <p className="text-xs text-muted-foreground">{t.collabRequiresFirebase}</p>}

            {!creating
              ? <Button size="sm" variant="outline" disabled={disabled} className="gap-1.5 rounded-full" onClick={() => setCreating(true)}>
                  <Plus className="h-3.5 w-3.5" /> {t.collabCreateTeam}
                </Button>
              : (
                <div className="space-y-2">
                  <Input placeholder={t.collabTeamName} value={name} onChange={e => setName(e.target.value)} />
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={1}
                      className="w-28"
                      value={durationInput}
                      disabled={createNeverExpires}
                      onChange={e => setDurationInput(e.target.value)}
                      onBlur={() => { if (durationInput === '') setDurationInput('365') }}
                    />
                    <span className="text-xs text-muted-foreground">{t.collabTeamDuration}</span>
                  </div>
                  <button type="button" onClick={() => setCreateNeverExpires(v => !v)}
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {createNeverExpires
                      ? <CircleCheck className="h-4 w-4 text-primary" />
                      : <Circle className="h-4 w-4" />}
                    {t.collabNeverExpires}
                  </button>
                  <div className="flex gap-2 justify-end">
                    <Button size="sm" disabled={!name.trim()} onClick={handleCreateTeam}>{t.collabCreateTeam}</Button>
                    <Button size="sm" variant="outline" onClick={() => setCreating(false)}>{t.cancel}</Button>
                  </div>
                </div>
              )
            }
          </PanelCard>

          <PanelCard icon={Link2} title={t.collabJoinTeam}>
            <Input placeholder={t.collabInvitePlaceholder} value={joinLink} onChange={e => setJoinLink(e.target.value)} />
            <div className="flex justify-end">
              <Button size="sm" variant="outline" className="rounded-full" disabled={!joinLink.trim()} onClick={handleJoin}>{t.collabJoinTeam}</Button>
            </div>
          </PanelCard>
        </div>
      )}

      {showTeams && (
        <div className="grid gap-3">
          {teams.map(team => {
            const isHost = Boolean(userId) && team.hostPersonId === userId
            return (
              <TeamRow
                key={team.teamId}
                team={team}
                t={t}
                isHost={isHost}
                userId={userId ?? null}
                runtimeTeam={runtimeTeams[team.teamId]}
                onGenerateInvite={daysToUse => handleGenerateInvite(team, daysToUse)}
                onDelete={() => setDeleteTeamId(team.teamId)}
                onLeave={() => setLeaveTeamId(team.teamId)}
                onUpdateAlias={alias => updateAlias(team.teamId, alias)}
                onUpdate={async updates => {
                  await updateTeamMeta({
                    config: { apiKey: team.apiKey, projectId: team.projectId },
                    teamId: team.teamId,
                    updates,
                  })
                  updateMembership(team.teamId, {
                    teamName: updates.name,
                    expiresAt: updates.expiresAt,
                  })
                }}
              />
            )
          })}
          {teams.length === 0 && <p className="text-sm text-muted-foreground">{t.collabNoTeams}</p>}
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
      )}

      {showTeams && (
        <>
          <Dialog open={!!leaveTeamId} onOpenChange={open => !open && setLeaveTeamId(null)}>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>{t.confirm}</DialogTitle>
              </DialogHeader>
              {leavingSharedTasks.length > 0
                ? <p className="text-sm text-muted-foreground">{t.collabLeaveWithLocalPrompt}</p>
                : <p className="text-sm text-muted-foreground">{t.collabLeavePrompt}</p>
              }
              <DialogFooter>
                <Button variant="outline" onClick={() => setLeaveTeamId(null)}>{t.cancel}</Button>
                {leavingSharedTasks.length > 0 && (
                  <Button variant="outline" onClick={() => handleLeaveConfirmed(false)}>{t.collabKeepLocalTasks}</Button>
                )}
                <Button variant="destructive" onClick={() => handleLeaveConfirmed(leavingSharedTasks.length > 0)}>
                  {leavingSharedTasks.length > 0 ? t.collabDeleteLocalTasksToo : t.collabLeave}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={!!deleteTeamId} onOpenChange={open => !open && setDeleteTeamId(null)}>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>{t.collabDeleteTeam}</DialogTitle>
              </DialogHeader>
              {deletingSharedTasks.length > 0
                ? <p className="text-sm text-muted-foreground">{t.collabDeleteTeamWithLocalPrompt}</p>
                : <p className="text-sm text-muted-foreground">{t.collabDeleteTeamPrompt}</p>
              }
              <DialogFooter>
                <Button variant="outline" onClick={() => setDeleteTeamId(null)}>{t.cancel}</Button>
                {deletingSharedTasks.length > 0 && (
                  <Button variant="outline" onClick={() => handleDeleteTeamConfirmed(false)}>{t.collabKeepLocalTasks}</Button>
                )}
                <Button variant="destructive" onClick={() => handleDeleteTeamConfirmed(deletingSharedTasks.length > 0)}>
                  {deletingSharedTasks.length > 0 ? t.collabDeleteLocalTasksToo : t.collabDeleteTeam}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  )
}
