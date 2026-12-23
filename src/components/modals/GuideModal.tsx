import React from 'react';
import { useTranslation } from '../../i18n';
import { UserCheck, Languages, MapPin, X } from 'lucide-react';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ isOpen, onClose }) => {
  const { t } = useTranslation();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div 
        className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label={t.common.close}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-5">
          <div className="w-14 h-14 rounded-2xl bg-orange-100 text-[#EA580C] flex items-center justify-center mx-auto mb-3">
            <UserCheck className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-extrabold text-[#0B2545]">
            {t.modals.guideModalTitle}
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {t.journey.guideSubtext}
          </p>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 mb-5 leading-relaxed text-center">
          {t.modals.guideModalDesc}
        </p>

        <div className="space-y-2.5 mb-6 text-xs text-slate-700">
          <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <Languages className="w-4 h-4 text-[#EA580C] shrink-0" />
            <span>{t.ext.modals.guideFluentDesc}</span>
          </div>
          <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <MapPin className="w-4 h-4 text-[#EA580C] shrink-0" />
            <span>{t.ext.modals.guideAll21ProvincesNote}</span>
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
