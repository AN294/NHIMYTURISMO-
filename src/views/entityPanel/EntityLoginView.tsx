import React, { useState } from 'react';
import { useTranslation, useTranslateError } from '../../i18n';
import { useEntityAuth } from '../../contexts/EntityAuthContext';
import { UnifiedLoginView } from '../auth/UnifiedLoginView';
import { ANGOLA_PROVINCES } from '../../data/angolaData';
import { HEALTH_SUBCATEGORIES, getHealthSubcategoryLabel } from '../../lib/healthHelpers';
import {
  TRANSPORT_SERVICE_TYPES,
  getTransportServiceTypeLabel,
} from '../../lib/transportHelpers';
import { CategorySlug, HealthSubcategory, TransportServiceType } from '../../types';
import {
  CheckCircle2,
  LogOut,
  Mail,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';

interface EntityLoginViewProps {
  onBackToHome: () => void;
}

export const EntityLoginView: React.FC<EntityLoginViewProps> = ({ onBackToHome }) => {
  const { t } = useTranslation();
  const translateError = useTranslateError();
  const {
    authUser,
    authReady,
    userAccount,
    entityProfile,
    loadingData,
    roleMismatchError,
    staffAccessRevoked,
    resendVerificationEmail,
    refreshVerificationStatus,
    logout,
    createInitialEntityProfile,
  } = useEntityAuth();

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Initial Entity Onboarding Form State
  const [entityName, setEntityName] = useState('');
  const [category, setCategory] = useState<CategorySlug>('hoteis');
  const [healthSubcategory, setHealthSubcategory] = useState<HealthSubcategory>('hospital_clinica');
  const [transportServiceType, setTransportServiceType] =
    useState<TransportServiceType>('transporte_experiencia');
  const [primaryProvinceId, setPrimaryProvinceId] = useState('benguela');
  const [municipality, setMunicipality] = useState('');
  const [referencePoint, setReferencePoint] = useState('');
  const [basePriceAoa, setBasePriceAoa] = useState('45000');

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entityName.trim()) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await createInitialEntityProfile({
        name: entityName,
        category,
        healthSubcategory: category === 'saude' ? healthSubcategory : undefined,
        transportServiceType:
          category === 'transportes_experiencias' ? transportServiceType : undefined,
        primaryProvinceId,
        municipality,
        referencePoint,
        basePriceAoa: Number(basePriceAoa) || 0,
      });
    } catch (err) {
      setErrorMsg(translateError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!authReady || loadingData) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-16 flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm text-center max-w-sm w-full">
          <RefreshCw className="w-8 h-8 text-[#EA580C] animate-spin mx-auto mb-3" />
          <p className="text-sm font-bold text-[#0B2545]">NHIMY TURISMO</p>
        </div>
      </div>
    );
  }

  // Gate 1: Role mismatch (Tourist or non-entity account cannot enter Entity Dashboard)
  if (authUser && roleMismatchError) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-16 flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl p-8 border border-red-200 shadow-lg max-w-md w-full text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#0B2545]">
              {t.entityPanel.roleDeniedTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              {t.entityPanel.roleDeniedDesc} ({userAccount?.email})
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              onClick={logout}
              className="w-full py-3 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.entityPanel.logoutBtn}</span>
            </button>
            <button
              onClick={onBackToHome}
              className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              {t.nav.backToHome}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Gate 1b: Entity staff access revoked or inactive
  if (authUser && staffAccessRevoked) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-16 flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl p-8 border border-amber-200 shadow-lg max-w-md w-full text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#0B2545]">
              Acesso de equipa revogado ou pendente
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              A sua conta ({authUser.email}) não está atualmente ativa como gerente ou receção desta entidade. Contacte o proprietário da entidade para mais informações.
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              onClick={logout}
              className="w-full py-3 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.entityPanel.logoutBtn}</span>
            </button>
            <button
              onClick={onBackToHome}
              className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              {t.nav.backToHome}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Email Verification Mandatory Gate
  if (authUser && !authUser.emailVerified) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-16 flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl p-8 border border-amber-200 shadow-lg max-w-md w-full text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
            <Mail className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#0B2545]">
              {t.entityPanel.emailNotVerifiedTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              {t.entityPanel.emailNotVerifiedDesc}
            </p>
            <p className="text-xs font-bold text-[#0B2545] mt-2">{authUser.email}</p>
          </div>

          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              {infoMsg}
            </div>
          )}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              onClick={async () => {
                setErrorMsg(null);
                setInfoMsg(null);
                const ok = await refreshVerificationStatus();
                if (!ok) {
                  setErrorMsg(t.entityPanel.emailNotVerifiedDesc);
                }
              }}
              className="w-full py-3 rounded-xl bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.entityPanel.refreshVerifyBtn}</span>
            </button>
            <button
              onClick={async () => {
                setErrorMsg(null);
                try {
                  await resendVerificationEmail();
                  setInfoMsg(t.entityPanel.verifyEmailSentMsg);
                } catch (err) {
                  setErrorMsg(translateError(err));
                }
              }}
              className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
            >
              {t.entityPanel.resendVerifyBtn}
            </button>
            <button
              onClick={logout}
              className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              {t.entityPanel.logoutBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Gate 3: Verified Entity logged in, creating initial entity record if none exists yet
  if (authUser && authUser.emailVerified && userAccount?.role === 'entity' && !entityProfile) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-16 px-4">
        <div className="max-w-xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C]">
                {t.entityPanel.panelBadge}
              </span>
              <h1 className="text-2xl font-black text-[#0B2545] mt-1">
                {t.entityPanel.onboardingTitle}
              </h1>
            </div>
            <button
              onClick={logout}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              {t.entityPanel.logoutBtn}
            </button>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {t.entityPanel.onboardingSubtitle}
          </p>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleOnboardingSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.entityPanel.entityNameLabel} *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={entityName}
                onChange={(e) => setEntityName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                placeholder={t.ext.entityPanel.namePlaceholder}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.entityPanel.categoryLabel} *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CategorySlug)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                >
                  <option value="hoteis">{t.categories.hoteis}</option>
                  <option value="alojamentos">{t.categories.alojamentos}</option>
                  <option value="guias">{t.categories.guias}</option>
                  <option value="restaurantes">{t.categories.restaurantes}</option>
                  <option value="transportes_experiencias">{t.categories.transportes}</option>
                  <option value="saude">{t.categories.saude}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.entityPanel.primaryProvinceLabel} *
                </label>
                <select
                  value={primaryProvinceId}
                  onChange={(e) => setPrimaryProvinceId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                >
                  {ANGOLA_PROVINCES.map((prov) => (
                    <option key={prov.id} value={prov.id}>
                      {prov.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {category === 'saude' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.ext.health.subcategoryLabel} *
                </label>
                <select
                  value={healthSubcategory}
                  onChange={(e) => setHealthSubcategory(e.target.value as HealthSubcategory)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                >
                  {HEALTH_SUBCATEGORIES.map((sub) => (
                    <option key={sub} value={sub}>
                      {getHealthSubcategoryLabel(sub, t.ext.health)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {category === 'transportes_experiencias' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.ext.transportFuel.serviceTypeLabel} *
                </label>
                <select
                  value={transportServiceType}
                  onChange={(e) =>
                    setTransportServiceType(e.target.value as TransportServiceType)
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                >
                  {TRANSPORT_SERVICE_TYPES.map((st) => (
                    <option key={st} value={st}>
                      {getTransportServiceTypeLabel(st, t.ext.transportFuel)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.entityPanel.municipalityLabel}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={municipality}
                  onChange={(e) => setMunicipality(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.entityPanel.basePriceLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  value={basePriceAoa}
                  onChange={(e) => setBasePriceAoa(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.entityPanel.referencePointLabel}
              </label>
              <input
                type="text"
                maxLength={250}
                value={referencePoint}
                onChange={(e) => setReferencePoint(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F97316] text-white text-sm font-bold shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-60"
            >
              {t.entityPanel.createProfileBtn}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Gate 0: Single Unified Entry Point (Entities never self-register)
  return (
    <UnifiedLoginView
      onBackToHome={onBackToHome}
      onAuthenticatedRole={() => {}}
    />
  );
};
