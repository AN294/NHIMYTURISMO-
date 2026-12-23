import React from 'react';
import { useTranslation } from '../../i18n';
import { Compass, ShieldAlert, Heart, Building, PhoneCall } from 'lucide-react';

import { LegalTab } from '../modals/LegalModal';

interface FooterProps {
  onOpenJoin: () => void;
  onOpenSos: () => void;
  onOpenLegal: (tab: LegalTab) => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenJoin, onOpenSos, onOpenLegal }) => {
  const { t } = useTranslation();

  return (
    <>
      <footer className="bg-[#0B2545] text-white pt-16 pb-12 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Main Footer Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-white/10">
            
            {/* Column 1: Brand & Slogan */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#EA580C] to-[#F97316] flex items-center justify-center text-white shadow-md">
                  <Compass className="w-6 h-6 stroke-[2.2]" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xl font-extrabold tracking-tight text-white leading-none">
                    NHIMY <span className="text-[#EA580C]">TURISMO</span>
                  </span>
                  <span className="text-[10px] font-semibold text-slate-300 tracking-wider uppercase mt-1">
                    {t.footer.angolaProud}
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
                {t.footer.brandDesc}
              </p>

              {/* Call to action for entities */}
              <div className="pt-2">
                <button
                  onClick={onOpenJoin}
                  className="px-5 py-3 bg-gradient-to-r from-[#EA580C] to-[#F97316] hover:shadow-lg hover:shadow-orange-500/20 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Building className="w-4 h-4" />
                  <span>{t.footer.joinEntityBtn}</span>
                </button>
                <p className="text-[11px] text-slate-400 mt-2">
                  {t.footer.joinEntityDesc}
                </p>
              </div>
            </div>

            {/* Column 2: Sobre nós & Exploração */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-orange-400">
                {t.ext.footer.platformCol}
              </h4>
              <ul className="space-y-2 text-xs text-slate-300">
                <li>
                  <a href="#search-section" className="hover:text-white transition-colors">
                    {t.footer.aboutUs}
                  </a>
                </li>
                <li>
                  <a href="#verified-section" className="hover:text-white transition-colors">
                    {t.footer.howVerificationWorks}
                  </a>
                </li>
                <li>
                  <a href="#provinces-section" className="hover:text-white transition-colors">
                    {t.provinces.badge}
                  </a>
                </li>
                <li>
                  <a href="#categories-section" className="hover:text-white transition-colors">
                    {t.categories.title}
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 3: Para Operadores & Parceiros */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-orange-400">
                {t.ext.footer.operatorsCol}
              </h4>
              <ul className="space-y-2 text-xs text-slate-300">
                <li>
                  <button onClick={onOpenJoin} className="hover:text-white text-left transition-colors cursor-pointer">
                    {t.footer.forEntities}
                  </button>
                </li>
                <li>
                  <a href="#verified-section" className="hover:text-white transition-colors">
                    {t.ext.footer.badgeCriteriaLink}
                  </a>
                </li>
                <li>
                  <button onClick={onOpenJoin} className="hover:text-white text-left transition-colors cursor-pointer">
                    {t.ext.footer.doorGpsAuditLink}
                  </button>
                </li>
                <li>
                  <a href="#sponsors-section" className="hover:text-white transition-colors">
                    {t.ext.footer.institutionalPartnersLink}
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 4: Apoio & Segurança */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-orange-400">
                {t.ext.footer.supportSafetyCol}
              </h4>
              <ul className="space-y-2 text-xs text-slate-300">
                <li>
                  <button onClick={onOpenSos} className="hover:text-orange-400 text-left transition-colors cursor-pointer flex items-center gap-1.5">
                    <PhoneCall className="w-3.5 h-3.5 text-orange-400" />
                    <span>{t.ext.footer.travelerSupportLink}</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenSos}
                    className="hover:text-white text-left transition-colors cursor-pointer"
                  >
                    {t.footer.safetyTravel}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('terms')}
                    className="hover:text-white text-left transition-colors cursor-pointer"
                  >
                    {t.footer.terms}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('privacy')}
                    className="hover:text-white text-left transition-colors cursor-pointer"
                  >
                    {t.footer.privacy}
                  </button>
                </li>
              </ul>
            </div>

          </div>

          {/* Bottom Bar */}
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <p className="flex items-center gap-1">
              <span>© {new Date().getFullYear()} NHIMY TURISMO.</span>
              <span>{t.footer.rights}</span>
            </p>
            <p className="flex items-center gap-1 text-slate-300">
              <span>{t.ext.footer.madeWithPrideAngola}</span>
              <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500 inline" />
            </p>
          </div>

        </div>
      </footer>

      {/* Permanent Floating Support Button */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={onOpenSos}
          className="group relative flex items-center gap-2.5 bg-gradient-to-r from-[#EA580C] to-[#F97316] hover:from-[#C2410C] hover:to-[#EA580C] active:scale-95 text-white font-extrabold text-xs sm:text-sm px-4 py-3 rounded-full shadow-2xl shadow-orange-600/40 border-2 border-white/30 transition-all cursor-pointer"
          aria-label={t.ext.footer.sosFabAriaLabel}
        >
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-white" />
          </span>
          <PhoneCall className="w-4 h-4 text-white" />
          <span className="tracking-wide">{t.ext.footer.sosFabLabel}</span>
        </button>
      </div>
    </>
  );
};
