import { useEffect, useState, type FC } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileText,
  Lock,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { EntityProfileDoc } from '../../types';
import { useTranslation, useTranslateError } from '../../i18n';
import {
  evaluateAlvaraExpiry,
  evaluateEntityComplianceCompleteness,
  getCapacityLabel,
  getCapacityUnitForEntity,
  getMissingComplianceFieldLabel,
  isValidAngolaNif,
  normalizeAngolaNif,
} from '../../lib/entityCompliance';
import {
  deleteEntityComplianceDocument,
  fetchRestrictedComplianceDocumentBlobUrl,
  uploadEntityComplianceDocument,
} from '../../lib/entityDocumentStorage';

interface EntityComplianceSectionProps {
  entity: EntityProfileDoc;
  ownerUid: string;
  isStaffMember: boolean;
  onSavePatch: (patch: Partial<EntityProfileDoc>) => Promise<void>;
}

export const EntityComplianceSection: FC<EntityComplianceSectionProps> = ({
  entity,
  ownerUid,
  isStaffMember,
  onSavePatch,
}) => {
  const { language } = useTranslation();
  const translateError = useTranslateError();

  const [nif, setNif] = useState(entity.nif || '');
  const [alvaraNumber, setAlvaraNumber] = useState(entity.alvaraNumber || '');
  const [alvaraExpiresAt, setAlvaraExpiresAt] = useState(entity.alvaraExpiresAt || '');
  const [staffCount, setStaffCount] = useState(
    entity.staffCount !== undefined ? String(entity.staffCount) : ''
  );
  const [capacityValue, setCapacityValue] = useState(
    entity.capacityValue !== undefined ? String(entity.capacityValue) : ''
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [openingDoc, setOpeningDoc] = useState(false);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [previewMime, setPreviewMime] = useState<string>('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    setNif(entity.nif || '');
    setAlvaraNumber(entity.alvaraNumber || '');
    setAlvaraExpiresAt(entity.alvaraExpiresAt || '');
    setStaffCount(entity.staffCount !== undefined ? String(entity.staffCount) : '');
    setCapacityValue(entity.capacityValue !== undefined ? String(entity.capacityValue) : '');
  }, [
    entity.id,
    entity.nif,
    entity.alvaraNumber,
    entity.alvaraExpiresAt,
    entity.staffCount,
    entity.capacityValue,
  ]);

  useEffect(() => {
    return () => {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
      }
    };
  }, [previewObjectUrl]);

  const capacityLabel = getCapacityLabel(
    entity.category,
    language,
    entity.healthSubcategory,
    entity.transportServiceType
  );
  const capacityUnit = getCapacityUnitForEntity(
    entity.category,
    entity.healthSubcategory,
    entity.transportServiceType
  );
  const completeness = evaluateEntityComplianceCompleteness(entity);
  const expiryInfo = evaluateAlvaraExpiry(entity);
  const isExempt = entity.alvaraNotApplicable === true;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isStaffMember || saving) return;
    setFeedback(null);

    const normalizedNif = normalizeAngolaNif(nif);
    if (normalizedNif && !isValidAngolaNif(normalizedNif)) {
      setFeedback({ ok: false, msg: translateError('INVALID_ANGOLA_NIF') });
      return;
    }

    const patch: Partial<EntityProfileDoc> = {
      nif: normalizedNif,
      alvaraNumber: alvaraNumber.trim().slice(0, 80),
      alvaraExpiresAt: alvaraExpiresAt.trim(),
      capacityUnit,
    };
    if (staffCount.trim() !== '') {
      patch.staffCount = Math.max(0, Math.floor(Number(staffCount) || 0));
    }
    if (capacityValue.trim() !== '') {
      patch.capacityValue = Math.max(0, Math.floor(Number(capacityValue) || 0));
    }

    setSaving(true);
    try {
      await onSavePatch(patch);
      setFeedback({
        ok: true,
        msg:
          language === 'en'
            ? 'Fiscal and license data saved privately (never shown publicly).'
            : language === 'fr'
              ? 'Données fiscales et licence enregistrées en privé (jamais publiques).'
              : 'Dados fiscais e documentais guardados em privado (nunca visíveis ao público).',
      });
    } catch (err) {
      setFeedback({ ok: false, msg: translateError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleUploadDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isStaffMember || uploading) return;
    setFeedback(null);
    setUploading(true);
    setUploadPct(0);
    try {
      const uploaded = await uploadEntityComplianceDocument({
        entityId: entity.id,
        ownerUid,
        file,
        onProgress: setUploadPct,
      });
      const prevPath = entity.alvaraStoragePath;
      await onSavePatch({
        alvaraStoragePath: uploaded.storagePath,
        alvaraFileName: uploaded.fileName,
        alvaraMimeType: uploaded.mimeType,
        alvaraUploadedAtMs: uploaded.uploadedAtMs,
      });
      if (prevPath && prevPath !== uploaded.storagePath) {
        await deleteEntityComplianceDocument(prevPath).catch(() => {});
      }
      setFeedback({
        ok: true,
        msg:
          language === 'en'
            ? 'Restricted license document uploaded securely.'
            : language === 'fr'
              ? 'Document de licence téléversé en toute sécurité.'
              : 'Documento do alvará enviado com acesso restrito.',
      });
    } catch (err) {
      setFeedback({ ok: false, msg: translateError(err) });
    } finally {
      setUploading(false);
      setUploadPct(0);
    }
  };

  const handleRemoveDoc = async () => {
    if (!entity.alvaraStoragePath || isStaffMember) return;
    setFeedback(null);
    const oldPath = entity.alvaraStoragePath;
    try {
      await onSavePatch({
        alvaraStoragePath: '',
        alvaraFileName: '',
        alvaraMimeType: '',
        alvaraUploadedAtMs: 0,
      });
      await deleteEntityComplianceDocument(oldPath).catch(() => {});
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
        setPreviewObjectUrl(null);
      }
      setFeedback({
        ok: true,
        msg:
          language === 'en'
            ? 'License document removed.'
            : language === 'fr'
              ? 'Document retiré.'
              : 'Documento do alvará removido.',
      });
    } catch (err) {
      setFeedback({ ok: false, msg: translateError(err) });
    }
  };

  const handleViewDoc = async () => {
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

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 text-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-[#0B2545] flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#0B2545]" />
            <span>
              {language === 'en'
                ? 'Fiscal Data, License & Capacity (Private)'
                : language === 'fr'
                  ? 'Données Fiscales, Licence & Capacité (Privé)'
                  : 'Dados Fiscais, Alvará e Capacidade (Privado)'}
            </span>
          </h3>
          <p className="text-slate-600 mt-0.5">
            {language === 'en'
              ? 'Visible strictly to your entity and NHIMY Admin for verification. Never published on your public page.'
              : language === 'fr'
                ? 'Visible uniquement par votre entité et l’Admin NHIMY. Jamais affiché sur votre page publique.'
                : 'Visível apenas para a tua entidade e para o Admin NHIMY (verificação). Nunca aparece no portal público.'}
          </p>
        </div>

        {completeness.isComplete ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold text-[11px]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {language === 'en'
              ? 'Complete'
              : language === 'fr'
                ? 'Complet'
                : 'Regularizado'}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[11px]">
            <AlertTriangle className="w-3.5 h-3.5" />
            {language === 'en'
              ? 'Pending regularization'
              : language === 'fr'
                ? 'À régulariser'
                : 'Pendência a regularizar'}
          </span>
        )}
      </div>

      {!completeness.isComplete && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 font-medium">
          {language === 'en'
            ? 'Missing fields (your access remains active): '
            : language === 'fr'
              ? 'Champs manquants (votre accès reste actif) : '
              : 'Campos em falta (o teu acesso mantém-se ativo): '}
          <strong>
            {completeness.missingFields
              .map((f) => getMissingComplianceFieldLabel(f, language))
              .join(', ')}
          </strong>
        </div>
      )}

      {expiryInfo && (
        <div
          className={`p-3 rounded-xl border font-bold ${
            expiryInfo.tier === 'expired' || expiryInfo.tier === 'd7'
              ? 'bg-rose-50 border-rose-300 text-rose-900'
              : 'bg-orange-50 border-orange-200 text-orange-900'
          }`}
        >
          {expiryInfo.tier === 'expired'
            ? language === 'en'
              ? `Your license expired on ${expiryInfo.expiresAt}. Renew and upload the updated document.`
              : language === 'fr'
                ? `Votre licence a expiré le ${expiryInfo.expiresAt}. Renouvelez et téléversez le document mis à jour.`
                : `O teu Alvará/SIGTUR expirou em ${expiryInfo.expiresAt}. Atualiza a data e envia o documento renovado.`
            : language === 'en'
              ? `License expires in ${expiryInfo.daysUntilExpiry} day(s) (${expiryInfo.expiresAt}).`
              : language === 'fr'
                ? `Votre licence expire dans ${expiryInfo.daysUntilExpiry} jour(s) (${expiryInfo.expiresAt}).`
                : `O teu Alvará/SIGTUR expira em ${expiryInfo.daysUntilExpiry} dia(s) (${expiryInfo.expiresAt}).`}
        </div>
      )}

      {isExempt && (
        <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-[#0B2545]">
          <strong>
            {language === 'en'
              ? 'License marked Not Applicable by Admin:'
              : language === 'fr'
                ? 'Licence marquée Non applicable par l’Admin :'
                : 'Alvará marcado como «Não aplicável» pelo Admin:'}
          </strong>{' '}
          {entity.alvaraNotApplicableReason || '—'}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div>
          <label className="block font-bold text-slate-700 mb-1">
            {language === 'en' ? 'Angolan Tax ID (NIF)' : 'NIF (Angola)'}
          </label>
          <input
            type="text"
            disabled={isStaffMember}
            value={nif}
            onChange={(e) => setNif(e.target.value)}
            placeholder="5417123456 ou 001234567LA042"
            maxLength={20}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono bg-white disabled:bg-slate-100"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">
            {language === 'en'
              ? 'License / SIGTUR No.'
              : language === 'fr'
                ? 'N° Licence / SIGTUR'
                : 'N.º Alvará / SIGTUR'}
          </label>
          <input
            type="text"
            disabled={isStaffMember || isExempt}
            value={alvaraNumber}
            onChange={(e) => setAlvaraNumber(e.target.value)}
            placeholder={isExempt ? 'N/A' : 'Ex: SIGTUR-2026-0042'}
            maxLength={80}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white disabled:bg-slate-100"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">
            {language === 'en'
              ? 'License expiry date'
              : language === 'fr'
                ? 'Expiration licence'
                : 'Validade do alvará'}
          </label>
          <input
            type="date"
            disabled={isStaffMember || isExempt}
            value={alvaraExpiresAt}
            onChange={(e) => setAlvaraExpiresAt(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white tabular-nums disabled:bg-slate-100"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">
            {language === 'en'
              ? 'Number of employees'
              : language === 'fr'
                ? 'Nombre d’employés'
                : 'N.º de funcionários'}
          </label>
          <input
            type="number"
            min={0}
            max={100000}
            disabled={isStaffMember}
            value={staffCount}
            onChange={(e) => setStaffCount(e.target.value)}
            placeholder="0"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white tabular-nums disabled:bg-slate-100"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block font-bold text-slate-700 mb-1">{capacityLabel}</label>
          <input
            type="number"
            min={0}
            max={100000}
            disabled={isStaffMember}
            value={capacityValue}
            onChange={(e) => setCapacityValue(e.target.value)}
            placeholder="0"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white tabular-nums disabled:bg-slate-100"
          />
        </div>
      </div>

      {/* Restricted Alvará Document Upload */}
      {!isExempt && (
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-4 h-4 text-[#0B2545] shrink-0" />
              <div className="min-w-0">
                <span className="font-bold text-[#0B2545] block">
                  {language === 'en'
                    ? 'License document (restricted access, no public URL)'
                    : language === 'fr'
                      ? 'Document de licence (accès restreint, sans lien public)'
                      : 'Documento do alvará (acesso restrito, sem URL pública)'}
                </span>
                <span className="text-[11px] text-slate-600 truncate block">
                  {entity.alvaraStoragePath
                    ? entity.alvaraFileName || 'documento_alvara'
                    : language === 'en'
                      ? 'No file uploaded yet (PDF, JPG, PNG, WebP · max 10 MB)'
                      : language === 'fr'
                        ? 'Aucun fichier (PDF, JPG, PNG, WebP · max 10 Mo)'
                        : 'Nenhum ficheiro enviado ainda (PDF, JPG, PNG, WebP · máx. 10 MB)'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {entity.alvaraStoragePath && (
                <button
                  type="button"
                  onClick={() => void handleViewDoc()}
                  disabled={openingDoc}
                  className="px-3 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#133E87] text-white font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>
                    {openingDoc
                      ? language === 'en'
                        ? 'Opening...'
                        : 'A abrir...'
                      : language === 'en'
                        ? 'View'
                        : language === 'fr'
                          ? 'Voir'
                          : 'Ver'}
                  </span>
                </button>
              )}
              {!isStaffMember && (
                <label className="px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#D94A05] text-white font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {uploading
                      ? `${uploadPct}%`
                      : entity.alvaraStoragePath
                        ? language === 'en'
                          ? 'Replace'
                          : language === 'fr'
                            ? 'Remplacer'
                            : 'Substituir'
                        : language === 'en'
                          ? 'Upload PDF/Image'
                          : language === 'fr'
                            ? 'Téléverser'
                            : 'Enviar PDF/Imagem'}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleUploadDoc(e)}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              )}
              {!isStaffMember && entity.alvaraStoragePath && (
                <button
                  type="button"
                  onClick={() => void handleRemoveDoc()}
                  className="p-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                  aria-label="Remover"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {previewObjectUrl && (
            <div className="p-2 rounded-xl bg-white border border-slate-300 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#0B2545]">
                  {language === 'en'
                    ? 'Temporary authenticated preview'
                    : language === 'fr'
                      ? 'Aperçu temporaire authentifié'
                      : 'Pré-visualização autenticada temporária'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(previewObjectUrl);
                    setPreviewObjectUrl(null);
                  }}
                  className="text-slate-500 hover:text-slate-900 font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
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
      )}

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

      {!isStaffMember && (
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {saving
                ? language === 'en'
                  ? 'Saving...'
                  : 'A guardar...'
                : language === 'en'
                  ? 'Save private fiscal data'
                  : language === 'fr'
                    ? 'Enregistrer les données privées'
                    : 'Guardar dados fiscais privados'}
            </span>
          </button>
        </div>
      )}
    </form>
  );
};
