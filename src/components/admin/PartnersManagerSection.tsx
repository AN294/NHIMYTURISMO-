import React, { useMemo, useRef, useState } from 'react';
import { useAdminAuth } from '../../contexts/AdminAuthContext';
import { useTranslation } from '../../i18n';
import {
  compressPartnerLogoImage,
  DEFAULT_PARTNER_GROUPS,
  getLocalizedGroupName,
  getLocalizedPartnerDescription,
  hasValidPartnerLogo,
  isValidPartnerWebsiteUrl,
} from '../../lib/partnerHelpers';
import { PartnerDoc, PartnerGroupDoc } from '../../types';
import { sanitizeExternalHttpUrl } from '../../lib/urlSafety';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  FolderPlus,
  GripVertical,
  Handshake,
  Image as ImageIcon,
  Layers,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

interface PartnersManagerSectionProps {
  onToast: (msg: string) => void;
  onError: (err: unknown) => void;
}

export const PartnersManagerSection: React.FC<PartnersManagerSectionProps> = ({
  onToast,
  onError,
}) => {
  const { t, language } = useTranslation();
  const {
    partnerGroups,
    partners,
    seedDefaultPartnerGroups,
    createPartnerGroup,
    updatePartnerGroup,
    deletePartnerGroup,
    createPartner,
    updatePartner,
    deletePartner,
    togglePartnerActive,
    reorderPartnersInGroup,
  } = useAdminAuth();

  // Group creation state
  const [newGrpPt, setNewGrpPt] = useState('');
  const [newGrpEn, setNewGrpEn] = useState('');
  const [newGrpFr, setNewGrpFr] = useState('');
  const [savingGroup, setSavingGroup] = useState(false);

  // Group rename state
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editGrpPt, setEditGrpPt] = useState('');
  const [editGrpEn, setEditGrpEn] = useState('');
  const [editGrpFr, setEditGrpFr] = useState('');

  // Group safe delete confirmation state
  const [pendingDeleteGroupId, setPendingDeleteGroupId] = useState<string | null>(null);
  const [reassignTargetGroupId, setReassignTargetGroupId] = useState<string>('');
  const [deletingGroup, setDeletingGroup] = useState(false);

  // Partner form (create & edit)
  const formRef = useRef<HTMLFormElement | null>(null);
  const logoFileInputRef = useRef<HTMLInputElement | null>(null);
  const [editingPartnerId, setEditingPartnerId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pGroupId, setPGroupId] = useState('');
  const [pLogoUrl, setPLogoUrl] = useState('');
  const [pWebsiteUrl, setPWebsiteUrl] = useState('');
  const [pDescPt, setPDescPt] = useState('');
  const [pDescEn, setPDescEn] = useState('');
  const [pDescFr, setPDescFr] = useState('');
  const [pIsActive, setPIsActive] = useState(true);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savingPartner, setSavingPartner] = useState(false);

  // Partner delete confirm & drag state
  const [confirmDeletePartnerId, setConfirmDeletePartnerId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{ groupId: string; partnerId: string } | null>(null);
  const [dragOverPartnerId, setDragOverPartnerId] = useState<string | null>(null);
  const [brokenLogos, setBrokenLogos] = useState<Record<string, boolean>>({});

  const effectiveGroupId = useMemo(() => {
    if (pGroupId && partnerGroups.some((g) => g.id === pGroupId)) return pGroupId;
    return partnerGroups[0]?.id || '';
  }, [pGroupId, partnerGroups]);

  const missingSuggestedDefaults = useMemo(() => {
    const existingIds = new Set(partnerGroups.map((g) => g.id));
    return DEFAULT_PARTNER_GROUPS.some((g) => !existingIds.has(g.id));
  }, [partnerGroups]);

  const partnersByGroup = useMemo(() => {
    const map = new Map<string, PartnerDoc[]>();
    partnerGroups.forEach((g) => map.set(g.id, []));
    partners.forEach((p) => {
      const bucket = map.get(p.groupId);
      if (bucket) {
        bucket.push(p);
      } else {
        const orphanKey = p.groupId;
        map.set(orphanKey, [...(map.get(orphanKey) || []), p]);
      }
    });
    map.forEach((list) => {
      list.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name));
    });
    return map;
  }, [partnerGroups, partners]);

  const resetPartnerForm = () => {
    setEditingPartnerId(null);
    setPName('');
    setPLogoUrl('');
    setPWebsiteUrl('');
    setPDescPt('');
    setPDescEn('');
    setPDescFr('');
    setPIsActive(true);
  };

  const startEditPartner = (partner: PartnerDoc) => {
    setEditingPartnerId(partner.id);
    setPName(partner.name);
    setPGroupId(partner.groupId);
    setPLogoUrl(partner.logoUrl);
    setPWebsiteUrl(partner.websiteUrl || '');
    setPDescPt(partner.descriptionPt);
    setPDescEn(partner.descriptionEn);
    setPDescFr(partner.descriptionFr);
    setPIsActive(partner.isActive);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const startRenameGroup = (grp: PartnerGroupDoc) => {
    setEditingGroupId(grp.id);
    setEditGrpPt(grp.namePt);
    setEditGrpEn(grp.nameEn);
    setEditGrpFr(grp.nameFr);
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGrpPt.trim()) {
      onError('PARTNER_GROUP_NAME_REQUIRED');
      return;
    }
    setSavingGroup(true);
    try {
      const newId = await createPartnerGroup({
        namePt: newGrpPt,
        nameEn: newGrpEn,
        nameFr: newGrpFr,
      });
      setNewGrpPt('');
      setNewGrpEn('');
      setNewGrpFr('');
      if (!pGroupId) setPGroupId(newId);
      onToast(t.ext.partnersAdmin.groupCreatedToast);
    } catch (err) {
      onError(err);
    } finally {
      setSavingGroup(false);
    }
  };

  const handleSaveRenameGroup = async (groupId: string) => {
    if (!editGrpPt.trim()) {
      onError('PARTNER_GROUP_NAME_REQUIRED');
      return;
    }
    try {
      await updatePartnerGroup(groupId, {
        namePt: editGrpPt,
        nameEn: editGrpEn,
        nameFr: editGrpFr,
      });
      setEditingGroupId(null);
      onToast(t.ext.partnersAdmin.groupRenamedToast);
    } catch (err) {
      onError(err);
    }
  };

  const handleOpenDeleteGroup = (groupId: string) => {
    setPendingDeleteGroupId(groupId);
    const otherGroup = partnerGroups.find((g) => g.id !== groupId);
    setReassignTargetGroupId(otherGroup?.id || '');
  };

  const handleConfirmDeleteGroup = async (
    groupId: string,
    mode: 'only_if_empty' | 'reassign' | 'cascade_delete'
  ) => {
    setDeletingGroup(true);
    try {
      await deletePartnerGroup(groupId, {
        mode,
        targetGroupId: mode === 'reassign' ? reassignTargetGroupId : undefined,
      });
      setPendingDeleteGroupId(null);
      if (pGroupId === groupId) setPGroupId('');
      onToast(t.ext.partnersAdmin.groupDeletedToast);
    } catch (err) {
      onError(err);
    } finally {
      setDeletingGroup(false);
    }
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingLogo(true);
    try {
      const compressed = await compressPartnerLogoImage(file);
      setPLogoUrl(compressed);
      setBrokenLogos((prev) => ({ ...prev, preview: false }));
    } catch (err) {
      onError(err);
    } finally {
      setUploadingLogo(false);
    }
  };

  const handlePartnerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveGroupId) {
      onError('TARGET_PARTNER_GROUP_REQUIRED');
      return;
    }
    if (!pName.trim()) {
      onError('PARTNER_NAME_REQUIRED');
      return;
    }
    if (!hasValidPartnerLogo(pLogoUrl)) {
      onError('PARTNER_LOGO_REQUIRED');
      return;
    }
    if (!pDescPt.trim()) {
      onError('PARTNER_DESC_REQUIRED');
      return;
    }
    if (pWebsiteUrl.trim() && !isValidPartnerWebsiteUrl(
      /^https?:\/\//i.test(pWebsiteUrl.trim()) ? pWebsiteUrl.trim() : `https://${pWebsiteUrl.trim()}`
    )) {
      onError('PARTNER_WEBSITE_INVALID');
      return;
    }

    setSavingPartner(true);
    try {
      const payload = {
        groupId: effectiveGroupId,
        name: pName,
        logoUrl: pLogoUrl,
        descriptionPt: pDescPt,
        descriptionEn: pDescEn,
        descriptionFr: pDescFr,
        websiteUrl: pWebsiteUrl,
        isActive: pIsActive,
      };
      if (editingPartnerId) {
        await updatePartner(editingPartnerId, payload);
        onToast(t.ext.partnersAdmin.partnerUpdatedToast);
      } else {
        await createPartner(payload);
        onToast(t.ext.partnersAdmin.partnerCreatedToast);
      }
      resetPartnerForm();
    } catch (err) {
      onError(err);
    } finally {
      setSavingPartner(false);
    }
  };

  const movePartnerWithinGroup = async (
    groupId: string,
    groupPartners: PartnerDoc[],
    fromIndex: number,
    toIndex: number
  ) => {
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= groupPartners.length ||
      toIndex >= groupPartners.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const reordered = [...groupPartners];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    try {
      await reorderPartnersInGroup(
        groupId,
        reordered.map((p) => p.id)
      );
      onToast(t.ext.partnersAdmin.partnerReorderedToast);
    } catch (err) {
      onError(err);
    }
  };

  const activePartnersCount = partners.filter((p) => p.isActive && hasValidPartnerLogo(p.logoUrl)).length;

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6">
      {/* Section Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C]">
            <Handshake className="w-3.5 h-3.5" />
            <span>{t.sponsors.badge}</span>
          </span>
          <h2 className="text-lg font-extrabold text-[#0B2545] mt-0.5">
            {t.ext.partnersAdmin.sectionTitle}
          </h2>
          <p className="text-xs text-slate-600 mt-1">{t.ext.partnersAdmin.sectionSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-[#0B2545] font-bold tabular-nums">
            {partnerGroups.length} {t.ext.partnersAdmin.groupsManagerTitle}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold tabular-nums">
            {activePartnersCount} {t.ext.partnersAdmin.activeStatusBadge}
          </span>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-[#0B2545] font-semibold">
        {t.ext.partnersAdmin.nhimyOnlyNotice}
      </div>

      {/* 1. DYNAMIC GROUPS MANAGER */}
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B2545] flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-[#EA580C]" />
            <span>{t.ext.partnersAdmin.groupsManagerTitle}</span>
          </h3>
          {missingSuggestedDefaults && (
            <button
              type="button"
              onClick={async () => {
                try {
                  await seedDefaultPartnerGroups();
                  onToast(t.ext.partnersAdmin.defaultsRestoredToast);
                } catch (err) {
                  onError(err);
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-[#0B2545] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>{t.ext.partnersAdmin.restoreSuggestedGroupsBtn}</span>
            </button>
          )}
        </div>

        {/* Create New Group Form */}
        <form
          onSubmit={handleCreateGroup}
          className="p-3.5 rounded-xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end text-xs"
        >
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {t.ext.partnersAdmin.groupNamePtLabel}
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={newGrpPt}
              onChange={(e) => setNewGrpPt(e.target.value)}
              placeholder={t.ext.partnersAdmin.groupNamePtPlaceholder}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {t.ext.partnersAdmin.groupNameEnLabel}
            </label>
            <input
              type="text"
              maxLength={80}
              value={newGrpEn}
              onChange={(e) => setNewGrpEn(e.target.value)}
              placeholder="Institutional"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {t.ext.partnersAdmin.groupNameFrLabel}
            </label>
            <input
              type="text"
              maxLength={80}
              value={newGrpFr}
              onChange={(e) => setNewGrpFr(e.target.value)}
              placeholder="Institutionnel"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={savingGroup}
            className="py-2 px-4 rounded-lg bg-[#0B2545] hover:bg-[#133E87] text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <FolderPlus className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>{t.ext.partnersAdmin.createGroupBtn}</span>
          </button>
        </form>

        {/* Groups List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {partnerGroups.map((grp) => {
            const grpPartners = partnersByGroup.get(grp.id) || [];
            const activeInGrp = grpPartners.filter(
              (p) => p.isActive && hasValidPartnerLogo(p.logoUrl)
            ).length;
            const isRenaming = editingGroupId === grp.id;
            const isConfirmingDelete = pendingDeleteGroupId === grp.id;
            const otherGroups = partnerGroups.filter((g) => g.id !== grp.id);

            return (
              <div
                key={grp.id}
                className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5"
              >
                {isRenaming ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        maxLength={80}
                        value={editGrpPt}
                        onChange={(e) => setEditGrpPt(e.target.value)}
                        placeholder="PT"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 font-semibold"
                      />
                      <input
                        type="text"
                        maxLength={80}
                        value={editGrpEn}
                        onChange={(e) => setEditGrpEn(e.target.value)}
                        placeholder="EN"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300"
                      />
                      <input
                        type="text"
                        maxLength={80}
                        value={editGrpFr}
                        onChange={(e) => setEditGrpFr(e.target.value)}
                        placeholder="FR"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleSaveRenameGroup(grp.id)}
                        className="px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer"
                      >
                        {t.ext.partnersAdmin.saveGroupBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingGroupId(null)}
                        className="px-3 py-1 rounded-lg border border-slate-200 text-slate-600 font-bold cursor-pointer"
                      >
                        {t.common.cancel}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <strong className="text-sm text-[#0B2545] block truncate">
                        {getLocalizedGroupName(grp, language)}
                      </strong>
                      <span className="text-[11px] text-slate-500 block truncate">
                        PT: {grp.namePt} · EN: {grp.nameEn} · FR: {grp.nameFr}
                      </span>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px] tabular-nums">
                          {grpPartners.length} {t.ext.sponsors.partnersCountSuffix}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                            activeInGrp > 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {activeInGrp > 0
                            ? t.ext.partnersAdmin.publicVisibleTag
                            : t.ext.partnersAdmin.publicHiddenTag}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startRenameGroup(grp)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-[#0B2545] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>{t.ext.partnersAdmin.renameGroupBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenDeleteGroup(grp.id)}
                        className="px-2.5 py-1 rounded-lg border border-red-200 hover:bg-red-50 text-red-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{t.ext.partnersAdmin.deleteGroupBtn}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Safe Delete Warning Box */}
                {isConfirmingDelete && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 space-y-2.5">
                    {grpPartners.length === 0 ? (
                      <>
                        <p className="font-bold text-amber-950">
                          {t.ext.partnersAdmin.deleteGroupEmptyConfirm}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={deletingGroup}
                            onClick={() => void handleConfirmDeleteGroup(grp.id, 'only_if_empty')}
                            className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer disabled:opacity-60"
                          >
                            {t.ext.partnersAdmin.deleteGroupBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteGroupId(null)}
                            className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold cursor-pointer"
                          >
                            {t.common.cancel}
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-start gap-2 text-amber-950">
                          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                          <div>
                            <strong className="block">{t.ext.partnersAdmin.deleteGroupWarnTitle}</strong>
                            <p className="text-[11px] mt-0.5">
                              {t.ext.partnersAdmin.deleteGroupWarnBodyPrefix}{' '}
                              <strong>{grpPartners.length}</strong>{' '}
                              {t.ext.partnersAdmin.deleteGroupWarnBodySuffix}
                            </p>
                          </div>
                        </div>

                        {otherGroups.length > 0 && (
                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-bold text-amber-950">
                              {t.ext.partnersAdmin.movePartnersToLabel}
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                              <select
                                value={reassignTargetGroupId}
                                onChange={(e) => setReassignTargetGroupId(e.target.value)}
                                className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white font-semibold"
                              >
                                {otherGroups.map((og) => (
                                  <option key={og.id} value={og.id}>
                                    {getLocalizedGroupName(og, language)}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                disabled={deletingGroup || !reassignTargetGroupId}
                                onClick={() => void handleConfirmDeleteGroup(grp.id, 'reassign')}
                                className="px-3 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#133E87] text-white font-bold cursor-pointer disabled:opacity-60"
                              >
                                {t.ext.partnersAdmin.moveAndDeleteBtn}
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-amber-200">
                          <button
                            type="button"
                            disabled={deletingGroup}
                            onClick={() => void handleConfirmDeleteGroup(grp.id, 'cascade_delete')}
                            className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer disabled:opacity-60"
                          >
                            {t.ext.partnersAdmin.deleteAllInGroupBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteGroupId(null)}
                            className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold cursor-pointer"
                          >
                            {t.common.cancel}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. ADD / EDIT PARTNER FORM */}
      <form
        ref={formRef}
        onSubmit={handlePartnerSubmit}
        className={`p-5 rounded-2xl border space-y-4 text-xs ${
          editingPartnerId
            ? 'bg-amber-50/50 border-amber-300'
            : 'bg-slate-50 border-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#0B2545] flex items-center gap-2">
            {editingPartnerId ? (
              <Pencil className="w-4 h-4 text-[#EA580C]" />
            ) : (
              <Plus className="w-4 h-4 text-[#EA580C]" />
            )}
            <span>
              {editingPartnerId
                ? t.ext.partnersAdmin.editPartnerTitle
                : t.ext.partnersAdmin.addPartnerTitle}
            </span>
          </h3>
          {editingPartnerId && (
            <button
              type="button"
              onClick={resetPartnerForm}
              className="px-3 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t.ext.partnersAdmin.cancelEditPartnerBtn}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {t.ext.partnersAdmin.partnerNameLabel}
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              placeholder={t.ext.partnersAdmin.partnerNamePlaceholder}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {t.ext.partnersAdmin.partnerGroupLabel}
            </label>
            <select
              required
              value={effectiveGroupId}
              onChange={(e) => setPGroupId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              {partnerGroups.map((grp) => (
                <option key={grp.id} value={grp.id}>
                  {getLocalizedGroupName(grp, language)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {t.ext.partnersAdmin.partnerWebsiteLabel}
            </label>
            <input
              type="text"
              maxLength={400}
              value={pWebsiteUrl}
              onChange={(e) => setPWebsiteUrl(e.target.value)}
              placeholder={t.ext.partnersAdmin.partnerWebsitePlaceholder}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
          </div>
        </div>

        {/* Mandatory Logo Upload + URL Input */}
        <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="font-bold text-slate-700">
              {t.ext.partnersAdmin.partnerLogoLabel}
            </label>
            <span className="text-[11px] font-semibold text-amber-800">
              {t.ext.partnersAdmin.partnerLogoRuleHint}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
              {hasValidPartnerLogo(pLogoUrl) && !brokenLogos.preview ? (
                <img
                  src={pLogoUrl}
                  alt={pName || 'Logo'}
                  referrerPolicy="no-referrer"
                  onError={() => setBrokenLogos((prev) => ({ ...prev, preview: true }))}
                  className="w-full h-full object-contain p-1.5"
                />
              ) : (
                <ImageIcon className="w-6 h-6 text-slate-400" />
              )}
            </div>

            <div className="flex-1 min-w-[220px] flex flex-wrap items-center gap-2">
              <input
                ref={logoFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingLogo}
                onClick={() => logoFileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>
                  {uploadingLogo
                    ? t.ext.partnersAdmin.partnerLogoUploading
                    : t.ext.partnersAdmin.partnerLogoUploadBtn}
                </span>
              </button>

              <input
                type="text"
                value={pLogoUrl.startsWith('data:image/') ? '' : pLogoUrl}
                onChange={(e) => {
                  setPLogoUrl(e.target.value);
                  setBrokenLogos((prev) => ({ ...prev, preview: false }));
                }}
                placeholder={
                  pLogoUrl.startsWith('data:image/')
                    ? t.chat.photoReadyBadge
                    : t.ext.partnersAdmin.partnerLogoUrlPlaceholder
                }
                className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
              {pLogoUrl && (
                <button
                  type="button"
                  onClick={() => setPLogoUrl('')}
                  className="px-2.5 py-2 rounded-xl border border-slate-200 text-slate-500 hover:text-red-600 cursor-pointer"
                  aria-label={t.common.remove}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Trilingual Short Cooperation Descriptions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {t.ext.partnersAdmin.partnerDescPtLabel}
            </label>
            <input
              type="text"
              required
              maxLength={200}
              value={pDescPt}
              onChange={(e) => setPDescPt(e.target.value)}
              placeholder={t.ext.partnersAdmin.partnerDescPlaceholder}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {t.ext.partnersAdmin.partnerDescEnLabel}
            </label>
            <input
              type="text"
              maxLength={200}
              value={pDescEn}
              onChange={(e) => setPDescEn(e.target.value)}
              placeholder="Institutional Support"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {t.ext.partnersAdmin.partnerDescFrLabel}
            </label>
            <input
              type="text"
              maxLength={200}
              value={pDescFr}
              onChange={(e) => setPDescFr(e.target.value)}
              placeholder="Soutien Institutionnel"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 font-bold text-[#0B2545] cursor-pointer">
            <input
              type="checkbox"
              checked={pIsActive}
              onChange={(e) => setPIsActive(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>{t.ext.partnersAdmin.partnerActiveCheckbox}</span>
          </label>

          <button
            type="submit"
            disabled={savingPartner || partnerGroups.length === 0}
            className="px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#D94A05] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {editingPartnerId
                ? t.ext.partnersAdmin.savePartnerBtn
                : t.ext.partnersAdmin.createPartnerBtn}
            </span>
          </button>
        </div>
      </form>

      {/* 3. GROUPED PARTNERS LIST WITH DRAG & DROP + ARROWS REORDERING */}
      <div className="space-y-4">
        {partnerGroups.map((grp) => {
          const grpPartners = partnersByGroup.get(grp.id) || [];
          const activeCount = grpPartners.filter(
            (p) => p.isActive && hasValidPartnerLogo(p.logoUrl)
          ).length;

          return (
            <div
              key={grp.id}
              className="rounded-2xl border border-slate-200 bg-slate-50/60 overflow-hidden"
            >
              <div className="px-4 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm font-extrabold text-[#0B2545]">
                    {getLocalizedGroupName(grp, language)}
                  </strong>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold tabular-nums">
                    {activeCount}/{grpPartners.length} {t.ext.partnersAdmin.activeStatusBadge}
                  </span>
                </div>
                {grpPartners.length > 1 && (
                  <span className="text-[11px] text-slate-500">{t.ext.partnersAdmin.dragHint}</span>
                )}
              </div>

              {grpPartners.length === 0 ? (
                <div className="p-4 text-xs text-slate-500">{t.ext.partnersAdmin.noPartnersInGroup}</div>
              ) : (
                <div className="p-3 space-y-2.5">
                  {grpPartners.map((partner, idx) => {
                    const hasLogo = hasValidPartnerLogo(partner.logoUrl) && !brokenLogos[partner.id];
                    const isDraggedOver = dragOverPartnerId === partner.id && dragState?.partnerId !== partner.id;

                    return (
                      <div
                        key={partner.id}
                        draggable={grpPartners.length > 1}
                        onDragStart={() =>
                          setDragState({ groupId: grp.id, partnerId: partner.id })
                        }
                        onDragOver={(e) => {
                          if (dragState && dragState.groupId === grp.id) {
                            e.preventDefault();
                            setDragOverPartnerId(partner.id);
                          }
                        }}
                        onDragLeave={() => {
                          if (dragOverPartnerId === partner.id) setDragOverPartnerId(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragOverPartnerId(null);
                          if (!dragState || dragState.groupId !== grp.id) {
                            setDragState(null);
                            return;
                          }
                          const fromIdx = grpPartners.findIndex(
                            (p) => p.id === dragState.partnerId
                          );
                          setDragState(null);
                          if (fromIdx >= 0 && fromIdx !== idx) {
                            void movePartnerWithinGroup(grp.id, grpPartners, fromIdx, idx);
                          }
                        }}
                        onDragEnd={() => {
                          setDragState(null);
                          setDragOverPartnerId(null);
                        }}
                        className={`p-3.5 rounded-xl border bg-white flex flex-wrap items-center justify-between gap-3 text-xs transition-all ${
                          isDraggedOver
                            ? 'border-[#EA580C] ring-2 ring-orange-200'
                            : partner.isActive
                              ? 'border-slate-200'
                              : 'border-slate-200 bg-slate-100/70 opacity-80'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {grpPartners.length > 1 && (
                            <span
                              className="text-slate-400 hover:text-[#0B2545] cursor-grab active:cursor-grabbing shrink-0"
                              title={t.ext.partnersAdmin.dragHint}
                            >
                              <GripVertical className="w-4 h-4" />
                            </span>
                          )}

                          <div className="w-14 h-14 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                            {hasLogo ? (
                              <img
                                src={partner.logoUrl}
                                alt={partner.name}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setBrokenLogos((prev) => ({ ...prev, [partner.id]: true }))
                                }
                                className="w-full h-full object-contain p-1"
                              />
                            ) : (
                              <ImageIcon className="w-5 h-5 text-slate-400" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <strong className="text-sm text-[#0B2545] truncate">
                                {partner.name}
                              </strong>
                              <span
                                className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                                  partner.isActive
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {partner.isActive
                                  ? t.ext.partnersAdmin.activeStatusBadge
                                  : t.ext.partnersAdmin.pausedStatusBadge}
                              </span>
                            </div>
                            <p className="text-slate-700 font-medium mt-0.5 break-words">
                              {getLocalizedPartnerDescription(partner, language)}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                              PT: {partner.descriptionPt} · EN: {partner.descriptionEn} · FR:{' '}
                              {partner.descriptionFr}
                            </p>
                            {(() => {
                              const safeSiteUrl = sanitizeExternalHttpUrl(partner.websiteUrl);
                              return safeSiteUrl ? (
                                <a
                                  href={safeSiteUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline mt-0.5"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span className="truncate max-w-[260px]">{safeSiteUrl}</span>
                                </a>
                              ) : null;
                            })()}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {grpPartners.length > 1 && (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                title={t.ext.partnersAdmin.moveUpTitle}
                                onClick={() =>
                                  void movePartnerWithinGroup(grp.id, grpPartners, idx, idx - 1)
                                }
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === grpPartners.length - 1}
                                title={t.ext.partnersAdmin.moveDownTitle}
                                onClick={() =>
                                  void movePartnerWithinGroup(grp.id, grpPartners, idx, idx + 1)
                                }
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await togglePartnerActive(partner.id, !partner.isActive);
                                onToast(
                                  !partner.isActive
                                    ? t.ext.partnersAdmin.partnerActivatedToast
                                    : t.ext.partnersAdmin.partnerPausedToast
                                );
                              } catch (err) {
                                onError(err);
                              }
                            }}
                            className={`px-2.5 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${
                              partner.isActive
                                ? 'bg-amber-100 hover:bg-amber-200 text-amber-900'
                                : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                            }`}
                          >
                            {partner.isActive ? (
                              <>
                                <PauseCircle className="w-3.5 h-3.5" />
                                <span>{t.ext.partnersAdmin.pauseBtn}</span>
                              </>
                            ) : (
                              <>
                                <PlayCircle className="w-3.5 h-3.5" />
                                <span>{t.ext.partnersAdmin.activateBtn}</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => startEditPartner(partner)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[#0B2545] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>{t.common.edit}</span>
                          </button>

                          {confirmDeletePartnerId === partner.id ? (
                            <div className="flex items-center gap-1 bg-red-50 border border-red-200 rounded-lg px-2 py-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await deletePartner(partner.id);
                                    setConfirmDeletePartnerId(null);
                                    if (editingPartnerId === partner.id) resetPartnerForm();
                                    onToast(t.ext.partnersAdmin.partnerDeletedToast);
                                  } catch (err) {
                                    onError(err);
                                  }
                                }}
                                className="px-2 py-0.5 rounded bg-red-600 text-white font-bold cursor-pointer"
                              >
                                {t.common.remove}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePartnerId(null)}
                                className="px-2 py-0.5 rounded bg-white border border-slate-300 text-slate-700 font-bold cursor-pointer"
                              >
                                {t.common.cancel}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePartnerId(partner.id)}
                              className="px-2.5 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{t.common.remove}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
