import { useEffect, useState, type FC } from 'react';
import { Eye, FileText, Lock, Save, ShieldAlert, X } from 'lucide-react';
import { EntityProfileDoc } from '../../types';
import { useTranslation, useTranslateError } from '../../i18n';
import {
  evaluateAlvaraExpiry,
  getCapacityLabel,
  isValidAngolaNif,
  normalizeAngolaNif,
} from '../../lib/entityCompliance';
import { fetchRestrictedComplianceDocumentBlobUrl } from '../../lib/entityDocumentStorage';

interface AdminComplianceModalProps {
  entity: EntityProfileDoc | null;
  onClose: () => void;
  onSave: (
    entityId: string,
    payload: {
      nif?: string;
      alvaraNumber?: string;
      alvaraExpiresAt?: string;
      alvaraNotApplicable?: boolean;
      alvaraNotApplicableReason?: string;
      staffCount?: number;
      capacityValue?: number;
    }
  ) => Promise<void>;
}

export const AdminComplianceModal: FC<AdminComplianceModalProps> = ({
  entity,
  onClose,
  onSave,
}) => {
  const { language } = useTranslation();
  const translateError = useTranslateError();

  const [nif, setNif] = useState('');
  const [alvaraNumber, setAlvaraNumber] = useState('');
  const [alvaraExpiresAt, setAlvaraExpiresAt] = useState('');
  const [alvaraNotApplicable, setAlvaraNotApplicable] = useState(false);
  const [exemptionReason, setExemptionReason] = useState('');
  const [staffCount, setStaffCount] = useState('');
  const [capacityValue, setCapacityValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [openingDoc, setOpeningDoc] = useState(false);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [previewMime, setPreviewMime] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    if (!entity) return;
    setNif(entity.nif || '');
    setAlvaraNumber(entity.alvaraNumber || '');
    setAlvaraExpiresAt(entity.alvaraExpiresAt || '');
    setAlvaraNotApplicable(Boolean(entity.alvaraNotApplicable));
    setExemptionReason(entity.alvaraNotApplicableReason || '');
    setStaffCount(entity.staffCount !== undefined ? String(entity.staffCount) : '');
    setCapacityValue(entity.capacityValue !== undefined ? String(entity.capacityValue) : '');
    setFeedback(null);
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      setPreviewObjectUrl(null);
    }
  }, [entity]);

  useEffect(() => {
    return () => {
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    };
  }, [previewObjectUrl]);

  if (!entity) return null;

  const capacityLabel = getCapacityLabel(
    entity.category,
    language,
    entity.healthSubcategory,
    entity.transportServiceType
  );
  const expiryInfo = evaluateAlvaraExpiry(entity);

  const handleOpenRestrictedDoc = async () => {
    if (!entity.alvaraStoragePath || openingDoc) return;
    setFeedback(null);
    setOpeningDoc(true);
    try {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
        setPreviewObjectUrl(null);
      }
      const { objectUrl, mimeType } = await fetchRestrictedComplianceDocumentBlobUrl(
        entity.alvaraStoragePath
      );
      setPreviewObjectUrl(objectUrl);
      setPreviewMime(mimeType);
    } catch (err) {
      setFeedback({ ok: false, msg: translateError(err) });
    } finally {
      setOpeningDoc(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setFeedback(null);

    const normalized = normalizeAngolaNif(nif);
    if (normalized && !isValidAngolaNif(normalized)) {
      setFeedback({ ok: false, msg: translateError('INVALID_ANGOLA_NIF') });
      return;
    }
    if (alvaraNotApplicable && exemptionReason.trim().length < 3) {
      setFeedback({ ok: false, msg: translateError('ALVARA_EXEMPTION_REASON_REQUIRED') });
      return;
    }

    setSaving(true);
    try {
      await onSave(entity.id, {
        nif: normalized,
        alvaraNumber: alvaraNumber.trim(),
        alvaraExpiresAt: alvaraExpiresAt.trim(),
        alvaraNotApplicable,
        alvaraNotApplicableReason: exemptionReason.trim(),
        staffCount: staffCount.trim() !== '' ? Number(staffCount) : undefined,
        capacityValue: capacityValue.trim() !== '' ? Number(capacityValue) : undefined,
      });
      onClose();
    } catch (err) {
      setFeedback({ ok: false, msg: translateError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 shadow-2xl p-6 space-y-4 text-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0B2545]">
              <Lock className="w-3.5 h-3.5" />
              <span>
                {language === 'en'
                  ? 'Private Admin L1/L2 Verification'
                  : language === 'fr'
                    ? 'Vérification privée Admin N1/N2'
                    : 'Verificação privada Admin Nível 1/2'}
              </span>
            </span>
            <h3 className="text-base font-extrabold text-[#0B2545] mt-1">{entity.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {expiryInfo && (
          <div
            className={`p-3 rounded-xl border font-bold ${
              expiryInfo.tier === 'expired' || expiryInfo.tier === 'd7'
                ? 'bg-rose-50 border-rose-300 text-rose-900'
                : 'bg-orange-50 border-orange-200 text-orange-900'
            }`}
          >
            {expiryInfo.tier === 'expired'
              ? `Alvará expirado em ${expiryInfo.expiresAt} (há ${Math.abs(expiryInfo.daysUntilExpiry)}d)`
              : `Alvará expira em ${expiryInfo.daysUntilExpiry}d (${expiryInfo.expiresAt})`}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">NIF (Angola)</label>
              <input
                type="text"
                value={nif}
                onChange={(e) => setNif(e.target.value)}
                placeholder="5417123456 ou 001234567LA042"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {language === 'en' ? 'Employees' : 'N.º de funcionários'}
              </label>
              <input
                type="number"
                min={0}
                value={staffCount}
                onChange={(e) => setStaffCount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 tabular-nums"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">{capacityLabel}</label>
              <input
                type="number"
                min={0}
                value={capacityValue}
                onChange={(e) => setCapacityValue(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 tabular-nums"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5">
            <label className="flex items-start gap-2 font-bold text-[#0B2545] cursor-pointer">
              <input
                type="checkbox"
                checked={alvaraNotApplicable}
                onChange={(e) => setAlvaraNotApplicable(e.target.checked)}
                className="mt-0.5 rounded border-slate-300"
              />
              <span>
                {language === 'en'
                  ? 'Mark License/SIGTUR as "Not applicable" (requires audit justification)'
                  : language === 'fr'
                    ? 'Marquer la licence comme « Non applicable » (justification requise)'
                    : 'Marcar Alvará/SIGTUR como «Não aplicável» para esta entidade (exige justificação em auditoria)'}
              </span>
            </label>

            {alvaraNotApplicable ? (
              <textarea
                rows={2}
                required
                value={exemptionReason}
                onChange={(e) => setExemptionReason(e.target.value)}
                placeholder={
                  language === 'en'
                    ? 'Mandatory justification recorded in adminAuditLogs...'
                    : 'Justificação obrigatória registada em auditoria (ex: guia comunitário em fase de credenciação)...'
                }
                className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white"
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">N.º Alvará / SIGTUR</label>
                  <input
                    type="text"
                    value={alvaraNumber}
                    onChange={(e) => setAlvaraNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Validade do alvará</label>
                  <input
                    type="date"
                    value={alvaraExpiresAt}
                    onChange={(e) => setAlvaraExpiresAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white tabular-nums"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-[#0B2545] shrink-0" />
                <span className="font-bold text-[#0B2545] truncate">
                  {entity.alvaraStoragePath
                    ? entity.alvaraFileName || 'documento_alvara'
                    : language === 'en'
                      ? 'No license document uploaded'
                      : 'Sem documento enviado'}
                </span>
              </div>
              {entity.alvaraStoragePath && (
                <button
                  type="button"
                  onClick={() => void handleOpenRestrictedDoc()}
                  disabled={openingDoc}
                  className="px-3 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#133E87] text-white font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{openingDoc ? 'A abrir...' : 'Ver documento restrito'}</span>
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-600 flex items-start gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
              <span>
                {language === 'en'
                  ? 'Note: Secondary Level 2 admins need Auth custom claims to open Storage files on named Firestore DBs. Level 3 never has access.'
                  : 'Nota técnica: Admins de Nível 2 adicionais precisam de custom claims no Auth para abrir o ficheiro no Storage. O Nível 3 nunca tem acesso.'}
              </span>
            </p>
            {previewObjectUrl && (
              <div className="pt-2">
                {previewMime.startsWith('image/') ? (
                  <img
                    src={previewObjectUrl}
                    alt={entity.alvaraFileName || 'Alvará'}
                    className="max-h-72 rounded-lg border border-slate-200 mx-auto"
                  />
                ) : (
                  <iframe
                    src={previewObjectUrl}
                    title={entity.alvaraFileName || 'Alvará'}
                    className="w-full h-80 rounded-lg border border-slate-200"
                  />
                )}
              </div>
            )}
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-xl border font-semibold ${
                feedback.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {feedback.msg}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'A guardar...' : 'Guardar verificação'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
