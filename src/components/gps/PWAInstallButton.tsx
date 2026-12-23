import { useState, type FC } from 'react';
import { Check, Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useTranslation } from '../../i18n';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { t } = useTranslation();
  const { canInstallNatively, showIosInstructions, isInstalled, triggerInstall } = usePWAInstall();
  const [iosModalOpen, setIosModalOpen] = useState(false);

  if (isInstalled) {
    if (variant === 'compact') return null;
    return (
      <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700">
        <Check className="w-4 h-4" />
        {t.pwa.installedBadge}
      </div>
    );
  }

  if (!canInstallNatively && !showIosInstructions) {
    return null;
  }

  const handleClick = async () => {
    if (canInstallNatively) {
      await triggerInstall();
    } else if (showIosInstructions) {
      setIosModalOpen(true);
    }
  };

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2545] hover:bg-[#133A6A] text-white px-3 py-1.5 text-xs font-semibold transition shadow-sm cursor-pointer"
          title={t.pwa.installTitle}
        >
          <Download className="w-3.5 h-3.5 text-[#EA580C]" />
          <span className="hidden sm:inline">{t.pwa.installBtn}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B2545] hover:bg-[#133A6A] text-white px-4 py-2.5 text-xs font-bold transition shadow-sm cursor-pointer"
        >
          <Smartphone className="w-4 h-4 text-[#EA580C]" />
          {t.pwa.installMobileTitle}
        </button>
      )}

      {iosModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 border border-slate-200 shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2 text-[#0B2545] font-bold text-sm">
                <Smartphone className="w-5 h-5 text-[#EA580C]" />
                {t.pwa.iosTitle}
              </div>
              <button
                type="button"
                onClick={() => setIosModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                aria-label={t.common.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              {t.pwa.iosDesc}
            </p>
            <ol className="space-y-2.5 text-xs text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <li>{t.pwa.iosStep1}</li>
              <li>{t.pwa.iosStep2}</li>
            </ol>
            <button
              type="button"
              onClick={() => setIosModalOpen(false)}
              className="mt-4 w-full py-2.5 rounded-xl bg-[#0B2545] text-white text-xs font-bold hover:bg-[#133A6A] cursor-pointer"
            >
              {t.pwa.understoodBtn}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
