import { useState, type FC } from 'react';
import { FileWarning, ShieldAlert, X } from 'lucide-react';
import { ExpiredDocumentCandidate } from '../../lib/entityCompliance';
import { useTranslation } from '../../i18n';

interface ExpiredDocumentsPreviewModalProps {
  isOpen: boolean;
  candidates: ExpiredDocumentCandidate[];
  onClose: () => void;
  onConfirm: (entityIds: string[]) => Promise<void>;
}

export const ExpiredDocumentsPreviewModal: FC<ExpiredDocumentsPreviewModalProps> = ({
  isOpen,
  candidates,
  onClose,
  onConfirm,
}) => {
  const { language } = useTranslation();
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    if (submitting || candidates.length === 0) return;
    setSubmitting(true);
    try {
      await onConfirm(candidates.map((c) => c.id));
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full max-h-[85vh] overflow-y-auto border border-rose-200 shadow-2xl p-6 space-y-4 text-xs">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <FileWarning className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-extrabold text-[#0B2545]">
                {language === 'en'
                  ? `Confirm move to EXPIRED_DOCUMENTS (${candidates.length})`
                  : language === 'fr'
                    ? `Confirmer le passage à EXPIRED_DOCUMENTS (${candidates.length})`
                    : `Prévia: mover para EXPIRED_DOCUMENTS (${candidates.length})`}
              </h3>
              <p className="text-slate-600 mt-0.5">
                {language === 'en'
                  ? 'Manual confirmation only. Moves expired entities to EXPIRED_DOCUMENTS and disables their verified badge, without silently unpublishing (isActive preserved).'
                  : language === 'fr'
                    ? 'Confirmation manuelle requise. Désactive le label sans dépublication silencieuse (isActive conservé).'
                    : 'Ação manual explícita. Move as entidades abaixo para EXPIRED_DOCUMENTS e desativa o selo ativo, mantendo isActive intacto (sem despublicar silenciosamente). Regista em auditoria.'}
              </p>
            </div>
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

        {candidates.length === 0 ? (
          <p className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold">
            {language === 'en'
              ? 'No expired entities awaiting transition.'
              : 'Nenhuma entidade com alvará expirado a aguardar transição.'}
          </p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {candidates.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <strong className="text-[#0B2545] block">{item.name}</strong>
                  <span className="text-slate-600 text-[11px]">
                    Alvará: {item.alvaraNumber} · Expirou em {item.alvaraExpiresAt} (há {item.daysOverdue}d)
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded bg-rose-700 text-white text-[10px] font-bold shrink-0">
                  {item.currentEntityStatus} → EXPIRED_DOCUMENTS
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-2 text-[11px]">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            {language === 'en'
              ? 'Nothing is modified automatically when opening Admin HQ.'
              : 'Nada é alterado automaticamente ao abrir o Admin HQ — só após confirmares aqui.'}
          </span>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={submitting || candidates.length === 0}
            onClick={() => void handleConfirm()}
            className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'A aplicar...'
              : `Confirmar transição (${candidates.length})`}
          </button>
        </div>
      </div>
    </div>
  );
};
