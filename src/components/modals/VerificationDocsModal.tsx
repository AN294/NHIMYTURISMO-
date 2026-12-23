import React from 'react';
import { useTranslation } from '../../i18n';
import { AutoTranslatedText } from '../common/AutoTranslatedText';
import { FileCheck, ShieldCheck, MapPin, Award, X } from 'lucide-react';

interface VerificationDocsModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityName: string;
  verifiedDate?: string;
  notes?: string;
}

export const VerificationDocsModal: React.FC<VerificationDocsModalProps> = ({
  isOpen,
  onClose,
  entityName,
  verifiedDate,
  notes,
}) => {
  const { t } = useTranslation();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div
        className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-amber-200/70 relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-400 via-[#EA580C] to-amber-500" />

        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label={t.sos.close}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3.5 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-[#0B2545]">
              {t.entityPage.docsModalTitle}
            </h3>
            <p className="text-xs text-slate-500">
              {entityName} · {t.entityPage.docsModalSubtitle}
            </p>
          </div>
        </div>

        <div className="space-y-3 mb-5">
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 font-bold text-amber-900">
              <ShieldCheck className="w-4 h-4 text-amber-600" />
              <span>{t.entityPage.goldBadgeLabel}</span>
            </div>
            {verifiedDate && (
              <span className="text-amber-800 font-semibold tabular-nums">
                {t.entityPage.verifiedSince} {verifiedDate}
              </span>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-700 min-w-0">
            <FileCheck className="w-4 h-4 text-[#0B2545] shrink-0 mt-0.5" />
            <AutoTranslatedText text={notes} showOriginalToggle />
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
            <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
            <span>{t.entityPage.docsModalPlaceholderNote}</span>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
        >
          {t.modals.joinClose}
        </button>
      </div>
    </div>
  );
};
