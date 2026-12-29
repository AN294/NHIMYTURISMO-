import React, { useState } from 'react';
import { useTranslation } from '../../i18n';
import { useEntityAuth } from '../../contexts/EntityAuthContext';
import { useTouristAuth } from '../../contexts/TouristAuthContext';
import { useAdminAuth } from '../../contexts/AdminAuthContext';
import { useGps } from '../../contexts/GpsContext';
import { Language } from '../../types';
import { PWAInstallButton } from '../gps/PWAInstallButton';
import { Compass, Globe, Menu, X, ShieldCheck, LayoutDashboard, User, WifiOff } from 'lucide-react';

interface NavbarProps {
  onOpenAuth: () => void;
  onOpenJoin: () => void;
  onOpenEntityPanel?: () => void;
  onOpenTouristArea?: () => void;
  onOpenAdminPanel?: () => void;
  onScrollToSection: (sectionId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenAuth,
  onOpenEntityPanel,
  onOpenTouristArea,
  onOpenAdminPanel,
  onScrollToSection,
}) => {
  const { language, setLanguage, t } = useTranslation();
  const { isOnline, forceLowBandwidthMode } = useGps();
  const { authUser, userAccount, entityProfile } = useEntityAuth();
  const {
    authUser: touristAuthUser,
    userAccount: touristUserAccount,
    touristProfile,
  } = useTouristAuth();
  const {
    authUser: adminAuthUser,
    adminMember,
  } = useAdminAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdminSignedIn = Boolean(
    adminAuthUser && adminAuthUser.emailVerified && adminMember && !adminMember.isBlocked
  );
  const isEntitySignedIn = Boolean(
    authUser &&
    authUser.emailVerified &&
    (userAccount?.role === 'entity' || userAccount?.role === 'entity_staff')
  );
  const isTouristSignedIn = Boolean(
    touristAuthUser && touristAuthUser.emailVerified && touristUserAccount?.role === 'tourist'
  );

  const languages: { code: Language; label: string }[] = [
    { code: 'pt', label: 'PT' },
    { code: 'en', label: 'EN' },
    { code: 'fr', label: 'FR' },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#0B2545]/95 backdrop-blur-md border-b border-white/10 text-white transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          
          {/* Zone 1: Brand Wordmark & Official Emblem */}
          <div className="flex items-center gap-3 shrink-0">
            <a 
              href="#" 
              onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className="flex items-center gap-2 group"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#EA580C] to-[#F97316] flex items-center justify-center text-white shadow-lg shadow-orange-500/20 group-hover:scale-105 transition-transform">
                <Compass className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-extrabold tracking-tight text-white flex items-center gap-1.5 leading-none">
                  NHIMY <span className="text-[#EA580C]">TURISMO</span>
                </span>
                <span className="text-[10px] font-semibold text-slate-300 tracking-wider uppercase mt-1">
                  {t.common.angolaOfficial}
                </span>
              </div>
            </a>
          </div>

          {/* Zone 2: Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-200">
            <button 
              onClick={() => onScrollToSection('search-section')}
              className="hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.nav.explore}
            </button>
            <button 
              onClick={() => onScrollToSection('categories-section')}
              className="hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.nav.categories}
            </button>
            <button 
              onClick={() => onScrollToSection('provinces-section')}
              className="hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.nav.provinces}
            </button>
            <button 
              onClick={() => onScrollToSection('verified-section')}
              className="hover:text-orange-300 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-4 h-4 text-[#EA580C] shrink-0" />
              <span>{t.nav.verified}</span>
            </button>
          </nav>

          {/* Zone 3: Language Selector & Action Buttons */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {(!isOnline || forceLowBandwidthMode) && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[11px] font-semibold whitespace-nowrap shrink-0">
                <WifiOff className="w-3 h-3 shrink-0" />
                <span>{!isOnline ? t.common.offline : t.common.weakNetwork}</span>
              </span>
            )}

            <PWAInstallButton variant="compact" />

            {/* Language Switcher PT | EN | FR */}
            <div className="flex items-center bg-white/[0.07] rounded-lg p-1 border border-white/10 shrink-0">
              <Globe className="w-3.5 h-3.5 text-slate-300 ml-1.5 mr-1 shrink-0" />
              {languages.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLanguage(item.code)}
                  aria-pressed={language === item.code}
                  className={`w-9 py-1 text-center text-xs font-bold rounded-md transition-colors cursor-pointer shrink-0 ${
                    language === item.code
                      ? 'bg-[#EA580C] text-white shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Login or Active Portal shortcut */}
            {isAdminSignedIn && onOpenAdminPanel ? (
              <button
                onClick={onOpenAdminPanel}
                className="px-3.5 py-2 text-xs font-bold text-white bg-emerald-700/90 hover:bg-emerald-600 rounded-xl border border-emerald-400/30 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                <span className="max-w-[140px] truncate">
                  {adminMember?.displayName || t.adminPanel.panelBadge}
                </span>
              </button>
            ) : isEntitySignedIn && onOpenEntityPanel ? (
              <button
                onClick={onOpenEntityPanel}
                className="px-3.5 py-2 text-xs font-bold text-white bg-white/10 hover:bg-white/15 rounded-xl border border-white/15 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                <span className="max-w-[130px] truncate">
                  {entityProfile?.name || t.entityPanel.panelBadge}
                </span>
              </button>
            ) : isTouristSignedIn && onOpenTouristArea ? (
              <button
                onClick={onOpenTouristArea}
                className="px-3.5 py-2 text-xs font-bold text-white bg-white/10 hover:bg-white/15 rounded-xl border border-white/15 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <User className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                <span className="max-w-[130px] truncate">
                  {touristProfile?.fullName || t.touristArea.areaBadge}
                </span>
              </button>
            ) : (
              <button
                onClick={onOpenAuth}
                className="px-3.5 py-2 text-sm font-semibold text-white hover:text-orange-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {t.nav.login}
              </button>
            )}

            {/* Primary Action Button */}
            <button
              onClick={() => onScrollToSection('search-section')}
              className="px-4.5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#EA580C] to-[#F97316] rounded-xl shadow-sm hover:shadow-lg hover:shadow-orange-500/25 hover:-translate-y-0.5 active:translate-y-0 transition-[transform,box-shadow] cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.nav.startTrip}
            </button>
          </div>

          {/* Mobile hamburger button */}
          <div className="flex md:hidden items-center gap-2">
            <div className="flex items-center bg-white/10 rounded-lg p-0.5 border border-white/10 mr-1 shrink-0">
              {languages.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLanguage(item.code)}
                  aria-pressed={language === item.code}
                  className={`w-8 py-1 text-center text-[11px] font-bold rounded transition-colors shrink-0 ${
                    language === item.code ? 'bg-[#EA580C] text-white' : 'text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#0B2545] border-b border-white/10 px-4 pt-3 pb-6 space-y-3">
          <div className="flex flex-col space-y-2">
            <button
              onClick={() => { onScrollToSection('search-section'); setMobileMenuOpen(false); }}
              className="text-left px-3 py-2 text-base font-medium text-slate-200 hover:bg-white/5 rounded-lg"
            >
              {t.nav.explore}
            </button>
            <button
              onClick={() => { onScrollToSection('categories-section'); setMobileMenuOpen(false); }}
              className="text-left px-3 py-2 text-base font-medium text-slate-200 hover:bg-white/5 rounded-lg"
            >
              {t.nav.categories}
            </button>
            <button
              onClick={() => { onScrollToSection('provinces-section'); setMobileMenuOpen(false); }}
              className="text-left px-3 py-2 text-base font-medium text-slate-200 hover:bg-white/5 rounded-lg"
            >
              {t.nav.provinces}
            </button>
            <button
              onClick={() => { onScrollToSection('verified-section'); setMobileMenuOpen(false); }}
              className="text-left px-3 py-2 text-base font-medium text-[#EA580C] hover:bg-white/5 rounded-lg flex items-center gap-2"
            >
              <ShieldCheck className="w-5 h-5 text-[#EA580C]" />
              {t.nav.verified}
            </button>
          </div>

          <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
            {isAdminSignedIn && onOpenAdminPanel ? (
              <button
                onClick={() => { onOpenAdminPanel(); setMobileMenuOpen(false); }}
                className="w-full py-2.5 text-center text-sm font-bold text-white bg-emerald-700 rounded-xl flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-200" />
                <span>{adminMember?.displayName || t.adminPanel.panelBadge}</span>
              </button>
            ) : isEntitySignedIn && onOpenEntityPanel ? (
              <button
                onClick={() => { onOpenEntityPanel(); setMobileMenuOpen(false); }}
                className="w-full py-2.5 text-center text-sm font-bold text-white bg-white/10 rounded-xl flex items-center justify-center gap-2"
              >
                <LayoutDashboard className="w-4 h-4 text-[#EA580C]" />
                <span>{entityProfile?.name || t.entityPanel.panelBadge}</span>
              </button>
            ) : isTouristSignedIn && onOpenTouristArea ? (
              <button
                onClick={() => { onOpenTouristArea(); setMobileMenuOpen(false); }}
                className="w-full py-2.5 text-center text-sm font-bold text-white bg-white/10 rounded-xl flex items-center justify-center gap-2"
              >
                <User className="w-4 h-4 text-[#EA580C]" />
                <span>{touristProfile?.fullName || t.touristArea.areaBadge}</span>
              </button>
            ) : (
              <button
                onClick={() => { onOpenAuth(); setMobileMenuOpen(false); }}
                className="w-full py-2.5 text-center text-sm font-semibold text-white bg-white/10 rounded-xl"
              >
                {t.nav.login}
              </button>
            )}
            <button
              onClick={() => { onScrollToSection('search-section'); setMobileMenuOpen(false); }}
              className="w-full py-2.5 text-center text-sm font-bold text-white bg-[#EA580C] rounded-xl"
            >
              {t.nav.startTrip}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
