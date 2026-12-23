import React from 'react';
import { useTranslation } from '../../i18n';
import { ShieldCheck, FileCheck, MapPin, Award, X } from 'lucide-react';

interface JoinEntityModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const JoinEntityModal: React.FC<JoinEntityModalProps> = ({ isOpen, onClose }) => {
  const { t } = useTranslation();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div 
        className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label={t.common.close}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-orange-100 text-[#EA580C] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-[#0B2545]">
              {t.modals.joinTitle}
            </h3>
            <p className="text-xs text-slate-500">
              {t.footer.howVerificationWorks}
            </p>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 mb-6 leading-relaxed">
          {t.ext.modals.joinHeadline}
        </p>

        <div className="space-y-4 mb-8">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <FileCheck className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold text-slate-900 block">
                {t.modals.joinStep1}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <MapPin className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold text-slate-900 block">
                {t.modals.joinStep2}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <Award className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold text-slate-900 block">
                {t.modals.joinStep3}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-slate-100 rounded-xl p-3.5 text-xs text-slate-600 mb-6">
          <strong>{t.ext.modals.joinCommercialContactLabel}</strong> parceiros@nhimyturismo.ao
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
