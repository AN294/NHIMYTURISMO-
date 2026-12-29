import React, { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  Info,
  Landmark,
  LockKeyhole,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { useTouristAuth } from '../../contexts/TouristAuthContext';
import { useTranslation } from '../../i18n';
import { translateAppError } from '../../i18n/extendedTranslations';
import { getMissingTouristProfileFields } from '../../lib/chatService';
import { TouristProfileCompletionForm } from '../tourist/TouristProfileCompletionForm';
import { BookingTargetPayload, ChatTargetEntity, PaymentMethodSlug } from '../../types';

interface BookingNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  target: BookingTargetPayload | null;
  onOpenChat?: (target: ChatTargetEntity) => void;
  onOpenTouristArea?: () => void;
}

export function getPaymentMethodLabel(
  method: PaymentMethodSlug,
  paymentsT: {
    labelMulticaixa: string;
    labelTpa: string;
    labelVisa: string;
    labelMastercard: string;
    labelTransfer: string;
    labelLocal: string;
  }
): string {
  switch (method) {
    case 'multicaixa_express':
      return paymentsT.labelMulticaixa;
    case 'tpa':
      return paymentsT.labelTpa;
    case 'visa':
      return paymentsT.labelVisa;
    case 'mastercard':
      return paymentsT.labelMastercard;
    case 'transferencia':
      return paymentsT.labelTransfer;
    case 'local':
      return paymentsT.labelLocal;
    default:
      return method;
  }
}

export function renderPaymentMethodIcon(method: PaymentMethodSlug) {
  switch (method) {
    case 'multicaixa_express':
      return <Smartphone className="w-4 h-4 shrink-0" />;
    case 'tpa':
      return <Wallet className="w-4 h-4 shrink-0" />;
    case 'visa':
    case 'mastercard':
      return <CreditCard className="w-4 h-4 shrink-0" />;
    case 'transferencia':
      return <Landmark className="w-4 h-4 shrink-0" />;
    case 'local':
    default:
      return <Banknote className="w-4 h-4 shrink-0" />;
  }
}

export const BookingNoticeModal: React.FC<BookingNoticeModalProps> = ({
  isOpen,
  onClose,
  target,
  onOpenChat,
  onOpenTouristArea,
}) => {
  const { t } = useTranslation();
  const { authUser, touristProfile, createBookingRequest } = useTouristAuth();

  const isLiveEntity = Boolean(
    target?.entityId &&
      target?.entityOwnerUid &&
      target?.entityOwnerUid !== 'unclaimed_admin_created' &&
      !target?.isTestSample
  );

  const configuredMethods = useMemo<PaymentMethodSlug[]>(() => {
    if (target?.paymentMethods && target.paymentMethods.length > 0) {
      return target.paymentMethods;
    }
    return isLiveEntity ? [] : ['multicaixa_express', 'local'];
  }, [target?.paymentMethods, isLiveEntity]);

  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);
  const tomorrowIso = useMemo(
    () => new Date(Date.now() + 86400000).toISOString().split('T')[0],
    []
  );

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodSlug>(
    configuredMethods[0] || 'local'
  );
  const [checkInDate, setCheckInDate] = useState(target?.defaultCheckInDate || todayIso);
  const [checkOutDate, setCheckOutDate] = useState(tomorrowIso);
  const [serviceName, setServiceName] = useState(target?.serviceName || target?.entityName || '');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedBookingId, setSubmittedBookingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !target) return;
    setSelectedMethod(configuredMethods[0] || 'local');
    setCheckInDate(target.defaultCheckInDate || todayIso);
    setCheckOutDate(tomorrowIso);
    setServiceName(target.serviceName || target.entityName);
    setErrorMsg(null);
    setSubmittedBookingId(null);
  }, [isOpen, target, configuredMethods, todayIso, tomorrowIso]);

  if (!isOpen || !target) return null;

  const isVerifiedTourist = Boolean(authUser && authUser.emailVerified && touristProfile);
  const missingProfileFields = isVerifiedTourist
    ? getMissingTouristProfileFields(touristProfile)
    : [];
  const isProfileComplete = isVerifiedTourist && missingProfileFields.length === 0;

  const handleOpenChatWithEntity = () => {
    const entityId = target.entityId || target.entityName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    onClose();
    if (onOpenChat) {
      onOpenChat({
        id: entityId,
        name: target.entityName,
        category: target.category,
        photoUrl: target.photoUrl || '',
        provinceName: target.provinceName || 'Angola',
        ownerUid: target.entityOwnerUid,
      });
    }
  };

  const handleConfirmRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!configuredMethods.includes(selectedMethod)) {
      setErrorMsg(t.errors.bookingPaymentRequired);
      return;
    }

    if (!isVerifiedTourist || !isProfileComplete) {
      if (isVerifiedTourist && !isProfileComplete) {
        setErrorMsg(translateAppError('INCOMPLETE_TOURIST_PROFILE', t));
      }
      return;
    }

    if (!isLiveEntity || !target.entityId || !target.entityOwnerUid) {
      setSubmittedBookingId('demo-preview');
      return;
    }

    setSubmitting(true);
    try {
      const bookingId = await createBookingRequest({
        entityId: target.entityId,
        entityOwnerUid: target.entityOwnerUid,
        entityName: target.entityName,
        category: target.category,
        provinceName: target.provinceName || 'Angola',
        serviceName: serviceName.trim() || target.entityName,
        checkInDate: checkInDate || todayIso,
        checkOutDate: checkOutDate || tomorrowIso,
        totalAoa: Math.max(0, Number(target.totalAoa) || 0),
        selectedPaymentMethod: selectedMethod,
      });
      setSubmittedBookingId(bookingId);
    } catch (err) {
      setErrorMsg(translateAppError(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-slate-100 relative"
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
            <CalendarCheck className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-extrabold text-[#0B2545]">
            {target.category === 'restaurantes'
              ? t.bookingModal.titleRestaurant
              : t.bookingModal.titleBooking}
          </h3>
          <p className="text-xs font-semibold text-slate-600 mt-1">
            {target.entityName || t.bookingModal.certifiedOperator}
          </p>
        </div>

        {/* Strict non-intervention guarantee (Prompt 11 Rule 2 & 3b & 3d) */}
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl mb-5 space-y-1.5">
          <div className="flex items-start gap-2.5 text-xs text-emerald-900 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>{t.bookingModal.directNegotiationTitle}</strong>{' '}
              {t.ext.payments.directSettlementRule}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 pl-6">
            <LockKeyhole className="w-3.5 h-3.5 shrink-0" />
            <span>{t.ext.payments.zeroBankCollectionBadge}</span>
          </div>
        </div>

        {submittedBookingId ? (
          <div className="space-y-4">
            <div className="p-5 bg-slate-50 border border-emerald-200 rounded-2xl text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h4 className="text-base font-extrabold text-[#0B2545]">
                {t.ext.booking.successTitle}
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                {submittedBookingId === 'demo-preview'
                  ? t.ext.booking.demoNoticeDesc
                  : t.ext.booking.successDesc}
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#0B2545] mt-2">
                {renderPaymentMethodIcon(selectedMethod)}
                <span>
                  {t.ext.payments.paymentChosenLabel}{' '}
                  {getPaymentMethodLabel(selectedMethod, t.ext.payments)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {onOpenChat && (
                <button
                  type="button"
                  onClick={handleOpenChatWithEntity}
                  className="py-3 px-4 bg-[#EA580C] hover:bg-[#c2410c] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  {t.ext.booking.sendProofChatBtn}
                </button>
              )}
              {onOpenTouristArea && submittedBookingId !== 'demo-preview' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTouristArea();
                  }}
                  className="py-3 px-4 bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {t.ext.booking.viewBookingsBtn}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              {t.common.close}
            </button>
          </div>
        ) : isVerifiedTourist && !isProfileComplete ? (
          <div className="space-y-4">
            <TouristProfileCompletionForm
              missingFields={missingProfileFields}
              contextHint="booking"
            />
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              {t.common.close}
            </button>
          </div>
        ) : (
          <form onSubmit={handleConfirmRequest} className="space-y-4">
            {/* Service & Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  {t.ext.booking.serviceLabel}
                </label>
                <input
                  type="text"
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  maxLength={140}
                  required
                  className="w-full px-3.5 py-2.5 text-xs font-semibold text-[#0B2545] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#0B2545]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  {t.ext.booking.checkInLabel}
                </label>
                <input
                  type="date"
                  value={checkInDate}
                  onChange={(e) => setCheckInDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs font-semibold text-[#0B2545] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#0B2545]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  {t.ext.booking.checkOutLabel}
                </label>
                <input
                  type="date"
                  value={checkOutDate}
                  min={checkInDate}
                  onChange={(e) => setCheckOutDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs font-semibold text-[#0B2545] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#0B2545]"
                />
              </div>
            </div>

            {typeof target.totalAoa === 'number' && target.totalAoa > 0 && (
              <div className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600">
                  {t.ext.booking.estimatedTotalLabel}
                </span>
                <span className="font-extrabold text-[#0B2545]">
                  {target.totalAoa.toLocaleString()} AOA
                </span>
              </div>
            )}

            {/* Entity-Configured Payment Methods ONLY */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-[#0B2545]">
                  {t.ext.payments.chooseMethodPrompt}
                </label>
              </div>
              <p className="text-[11px] text-slate-500">
                {t.ext.payments.entityConfiguredOnlyHint}
              </p>

              {configuredMethods.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2">
                  <p className="font-semibold">{t.ext.payments.noMethodsConfigured}</p>
                  {onOpenChat && (
                    <button
                      type="button"
                      onClick={handleOpenChatWithEntity}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2545] text-white font-bold cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-orange-400" />
                      <span>{t.ext.booking.sendProofChatBtn}</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {configuredMethods.map((method) => {
                    const active = selectedMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setSelectedMethod(method)}
                        className={`p-3 rounded-xl border text-left text-xs font-bold flex items-center gap-2.5 transition-all cursor-pointer ${
                          active
                            ? 'bg-[#0B2545] text-white border-[#0B2545] shadow-sm'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {renderPaymentMethodIcon(method)}
                        <span className="leading-snug">
                          {getPaymentMethodLabel(method, t.ext.payments)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {target.paymentInstructions && target.paymentInstructions.trim() && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-950 flex items-start gap-2">
                  <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">{t.ext.payments.instructionsLabel}</p>
                    <p className="mt-0.5">{target.paymentInstructions}</p>
                  </div>
                </div>
              )}
            </div>

            {!isLiveEntity && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600">
                <strong className="text-[#0B2545]">{t.ext.booking.demoNoticeTitle}: </strong>
                {t.ext.booking.demoNoticeDesc}
              </div>
            )}

            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold">
                {errorMsg}
              </div>
            )}

            {!isVerifiedTourist ? (
              <div className="space-y-2.5">
                <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3">
                  {t.ext.booking.loginTouristRequired}
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  {onOpenTouristArea && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenTouristArea();
                      }}
                      className="flex-1 py-3 bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                    >
                      {t.ext.booking.openTouristAreaBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    {t.common.close}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  type="submit"
                  disabled={submitting || configuredMethods.length === 0}
                  className="w-full py-3 bg-[#EA580C] hover:bg-[#c2410c] disabled:opacity-60 text-white text-xs font-extrabold rounded-xl transition-colors cursor-pointer"
                >
                  {submitting
                    ? t.ext.booking.submittingBtn
                    : isLiveEntity
                      ? t.ext.booking.submitRequestBtn
                      : t.bookingModal.understoodBtn}
                </button>
                <p className="text-[11px] text-slate-500 text-center">
                  {t.ext.payments.selectedMethodConfirmNote}
                </p>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
