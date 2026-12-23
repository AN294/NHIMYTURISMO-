import React, { useEffect, useMemo, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useTranslation, useTranslateError } from '../../i18n';
import { getLocalizedProvince } from '../../i18n/angolaTranslations';
import { useGps, type MapReadyEntity } from '../../contexts/GpsContext';
import { useTouristAuth } from '../../contexts/TouristAuthContext';
import { auth, db } from '../../lib/firebase';
import {
  calculateDistanceKm,
  estimateTravelMinutes,
  formatDistanceLabel,
  formatEtaLabel,
  isValidAngolaCoordinates,
} from '../../lib/geocoding';
import { getHealthSubcategoryLabel } from '../../lib/healthHelpers';
import { ChatTargetEntity, SosRequestType } from '../../types';
import {
  AlertTriangle,
  Ambulance,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  CreditCard,
  ExternalLink,
  HeartPulse,
  LocateFixed,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Send,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
  X,
} from 'lucide-react';
import { ANGOLA_PROVINCES } from '../../data/angolaData';

interface PendingSosPayload {
  id: string;
  senderUid: string;
  senderName: string;
  senderEmail: string;
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  locationSource: 'gps' | 'manual';
  zoneLabel: string;
  provinceId: string;
  targetEntityId: string;
  targetEntityName: string;
  targetEntityOwnerUid: string;
  requestType?: SosRequestType;
  note: string;
  queuedAt: number;
}

const SOS_QUEUE_KEY = 'nhimy_pending_sos_queue_v1';

interface SosModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenChatSupport?: () => void;
  onOpenChat?: (target: ChatTargetEntity | string) => void;
  onOpenEntity?: (entityId: string) => void;
  onOpenGps?: (details: { title: string; lat: number; lng: number; ref: string }) => void;
  defaultTargetEntity?: { id: string; name: string; ownerUid?: string } | null;
}

export const SosModal: React.FC<SosModalProps> = ({
  isOpen,
  onClose,
  onOpenChatSupport,
  onOpenChat,
  onOpenEntity,
  onOpenGps,
  defaultTargetEntity,
}) => {
  const { t, language } = useTranslation();
  const translateError = useTranslateError();
  const { touristLocation, isOnline, publicMapEntities, requestLiveGps } = useGps();
  const { touristProfile, bookings } = useTouristAuth();

  const [selectedTargetId, setSelectedTargetId] = useState<string>(
    defaultTargetEntity?.id || 'nhimy-team'
  );
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [dispatchStatus, setDispatchStatus] = useState<{
    type: 'sent' | 'queued' | 'copied' | 'err';
    msg: string;
  } | null>(null);
  const [locating, setLocating] = useState(false);

  // "Pedir Cuidados" state
  const [careClinic, setCareClinic] = useState<MapReadyEntity | null>(null);
  const [careNote, setCareNote] = useState('');
  const [careLocationConsent, setCareLocationConsent] = useState(false);
  const [alsoAlertGuideAndNhimy, setAlsoAlertGuideAndNhimy] = useState(true);
  const [careSending, setCareSending] = useState(false);
  const [careStatus, setCareStatus] = useState<{
    type: 'sent' | 'queued' | 'err';
    msg: string;
    clinic?: MapReadyEntity;
  } | null>(null);

  // Sync modal state when opened
  useEffect(() => {
    if (isOpen) {
      setSelectedTargetId(defaultTargetEntity?.id || 'nhimy-team');
      setDispatchStatus(null);
      setCareClinic(null);
      setCareNote('');
      setCareLocationConsent(false);
      setCareStatus(null);
      setAlsoAlertGuideAndNhimy(true);
    }
  }, [isOpen, defaultTargetEntity?.id]);

  // Auto-flush queued offline SOS alerts when back online & authenticated
  useEffect(() => {
    const user = auth.currentUser;
    if (!isOnline || !user || !user.emailVerified) return;

    try {
      const raw = localStorage.getItem(SOS_QUEUE_KEY);
      if (!raw) return;
      const pending = JSON.parse(raw) as PendingSosPayload[];
      if (!Array.isArray(pending) || pending.length === 0) return;

      void (async () => {
        const remaining: PendingSosPayload[] = [];
        for (const item of pending) {
          try {
            await setDoc(doc(db, 'sosAlerts', item.id), {
              id: item.id,
              senderUid: user.uid,
              senderName: touristProfile?.fullName || user.displayName || item.senderName,
              senderEmail: user.email || item.senderEmail,
              latitude: item.latitude,
              longitude: item.longitude,
              accuracyMeters: item.accuracyMeters,
              locationSource: item.locationSource,
              zoneLabel: item.zoneLabel,
              provinceId: item.provinceId,
              targetEntityId: item.targetEntityId,
              targetEntityName: item.targetEntityName,
              targetEntityOwnerUid: item.targetEntityOwnerUid,
              requestType: item.requestType || 'sos',
              note: item.note,
              status: 'open',
              responderNote: '',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch {
            remaining.push(item);
          }
        }
        if (remaining.length === 0) {
          localStorage.removeItem(SOS_QUEUE_KEY);
        } else {
          localStorage.setItem(SOS_QUEUE_KEY, JSON.stringify(remaining));
        }
      })();
    } catch {
      // ignore storage errors
    }
  }, [isOnline, touristProfile?.fullName]);

  // Nearest verified Health entities (Hospital/Clínica, Ambulância, etc.)
  const nearbyVerifiedHealthPartners = useMemo(() => {
    const candidates = publicMapEntities.filter(
      (e) =>
        e.isFirestoreBacked &&
        e.category === 'saude' &&
        e.verifiedBadge &&
        e.isActive &&
        e.hasValidGps &&
        isValidAngolaCoordinates(e.latitude, e.longitude)
    );

    const withDist = candidates.map((ent) => {
      const km = touristLocation
        ? calculateDistanceKm(
            touristLocation.latitude,
            touristLocation.longitude,
            ent.latitude,
            ent.longitude
          )
        : null;
      return {
        entity: ent,
        distanceKm: km,
        etaMinutes: km !== null ? estimateTravelMinutes(km, 'DRIVING') : null,
      };
    });

    withDist.sort((a, b) => {
      // Live Firestore entities prioritized slightly only when distance is unavailable
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      if (a.distanceKm !== null) return -1;
      if (b.distanceKm !== null) return 1;
      const aLive = a.entity.isFirestoreBacked ? 1 : 0;
      const bLive = b.entity.isFirestoreBacked ? 1 : 0;
      return bLive - aLive;
    });

    return withDist.slice(0, 4);
  }, [publicMapEntities, touristLocation]);

  if (!isOpen) return null;

  // Build candidate guide/entity contacts: defaultEntity + bookings + GPS-verified entities
  const entityOptions: { id: string; name: string; ownerUid: string }[] = [
    {
      id: 'nhimy-team',
      name: t.ext.sos.centralTeamLabel,
      ownerUid: '',
    },
  ];

  if (defaultTargetEntity && defaultTargetEntity.id !== 'nhimy-team') {
    const matchingMap = publicMapEntities.find((e) => e.id === defaultTargetEntity.id);
    entityOptions.unshift({
      id: defaultTargetEntity.id,
      name: defaultTargetEntity.name,
      ownerUid: defaultTargetEntity.ownerUid || matchingMap?.ownerUid || '',
    });
  }

  for (const bk of bookings) {
    if (!entityOptions.some((o) => o.id === bk.entityId)) {
      entityOptions.push({
        id: bk.entityId,
        name: `${bk.entityName} ${t.ext.sos.activeBookingTag}`,
        ownerUid: bk.entityOwnerUid || '',
      });
    }
  }

  for (const ent of publicMapEntities.filter((e) => e.isFirestoreBacked).slice(0, 12)) {
    if (!entityOptions.some((o) => o.id === ent.id)) {
      entityOptions.push({
        id: ent.id,
        name: `${ent.name} (${ent.municipality || ent.primaryProvinceId})`,
        ownerUid: ent.ownerUid || '',
      });
    }
  }

  const chosenTarget =
    entityOptions.find((o) => o.id === selectedTargetId) || entityOptions[0];

  const fallbackProv = ANGOLA_PROVINCES[0];
  const currentLat = touristLocation?.latitude ?? fallbackProv.centerCoordinates.latitude;
  const currentLng = touristLocation?.longitude ?? fallbackProv.centerCoordinates.longitude;
  const currentZone =
    touristLocation?.source === 'gps'
      ? `${t.gps.youAreHereGpsPrefix}${touristLocation.accuracyMeters} m)`
      : touristLocation?.label === 'MANUAL_ZONE_DEFAULT'
        ? t.gps.manualZoneLabel
        : touristLocation?.label ||
          `${fallbackProv.capital}, ${fallbackProv.name} ${t.ext.sos.centerTag}`;
  const currentProvinceId = touristLocation?.provinceId || fallbackProv.id;
  const currentAccuracy = touristLocation?.accuracyMeters ?? 0;
  const currentSource: 'gps' | 'manual' = touristLocation?.source || 'manual';

  const resolvePublicEntityId = (entId: string) =>
    entId === 'saude-namibe-1' ? 'saude-clinica-namibe' : entId;

  const openClinicProfile = (clinic: MapReadyEntity) => {
    const targetId = resolvePublicEntityId(clinic.id);
    onClose();
    if (onOpenEntity) {
      onOpenEntity(targetId);
    }
  };

  const openClinicChat = (clinic: MapReadyEntity) => {
    const rawProv =
      ANGOLA_PROVINCES.find((p) => p.id === clinic.primaryProvinceId) || ANGOLA_PROVINCES[0];
    const provName = getLocalizedProvince(rawProv, language).name;
    onClose();
    if (onOpenChat) {
      onOpenChat({
        id: resolvePublicEntityId(clinic.id),
        name: clinic.name,
        category: clinic.category,
        photoUrl: clinic.entrancePhotoUrl,
        provinceName: provName,
        ownerUid: clinic.ownerUid || undefined,
      });
    } else if (onOpenChatSupport) {
      onOpenChatSupport();
    }
  };

  const openClinicDirections = (clinic: MapReadyEntity) => {
    onClose();
    if (onOpenGps) {
      onOpenGps({
        title: clinic.name,
        lat: clinic.latitude,
        lng: clinic.longitude,
        ref: [clinic.municipality, clinic.referencePoint].filter(Boolean).join(' · '),
      });
    }
  };

  const buildCopyText = () => {
    return [
      `SOS — ${t.ext.sos.modalTitle}`,
      `${t.common.defaultTouristName}: ${
        touristProfile?.fullName || auth.currentUser?.displayName || t.common.defaultTouristName
      }`,
      `${t.ext.adminPanel.sosTargetPrefix} ${chosenTarget.name}`,
      `${currentSource === 'gps' ? t.ext.sos.gpsActiveTag : t.ext.sos.manualZoneTag}: ${currentZone}`,
      `${t.gps.exactCoordsTitle}: ${currentLat.toFixed(6)}, ${currentLng.toFixed(6)}`,
      note.trim() ? `${t.ext.adminPanel.sosNotePrefix} ${note.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  };

  const handleCopyPacket = async () => {
    try {
      await navigator.clipboard.writeText(buildCopyText());
      setDispatchStatus({
        type: 'copied',
        msg: t.ext.sos.copiedSuccess,
      });
    } catch {
      setDispatchStatus({
        type: 'err',
        msg: t.ext.sos.copyFallbackMsg,
      });
    }
  };

  const queueOfflinePayload = (payload: PendingSosPayload) => {
    const existingRaw = localStorage.getItem(SOS_QUEUE_KEY);
    const existingQueue = existingRaw ? (JSON.parse(existingRaw) as PendingSosPayload[]) : [];
    existingQueue.push(payload);
    localStorage.setItem(SOS_QUEUE_KEY, JSON.stringify(existingQueue));
  };

  const handleSendCareRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!careClinic) return;
    if (!careLocationConsent) {
      setCareStatus({
        type: 'err',
        msg: t.ext.sos.careConsentRequiredError,
        clinic: careClinic,
      });
      return;
    }
    setCareSending(true);
    setCareStatus(null);

    const user = auth.currentUser;
    const clinicAlertId = `care-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const cleanNote = (
      careNote.trim() ||
      `${t.ext.sos.requestCareBtn}: ${careClinic.name} (${t.ext.sos.careDirectPayDisclaimer})`
    ).slice(0, 500);

    const clinicPayload: PendingSosPayload = {
      id: clinicAlertId,
      senderUid: user?.uid || 'offline-visitor',
      senderName: touristProfile?.fullName || user?.displayName || t.common.defaultTouristName,
      senderEmail: user?.email || '',
      latitude: currentLat,
      longitude: currentLng,
      accuracyMeters: currentAccuracy,
      locationSource: currentSource,
      zoneLabel: currentZone.slice(0, 160),
      provinceId: currentProvinceId,
      targetEntityId: resolvePublicEntityId(careClinic.id),
      targetEntityName: careClinic.name.slice(0, 140),
      targetEntityOwnerUid: careClinic.ownerUid || '',
      requestType: 'care_request',
      note: cleanNote,
      queuedAt: Date.now(),
    };

    const shouldAlsoSendCompanion =
      alsoAlertGuideAndNhimy && chosenTarget.id !== careClinic.id;

    const companionPayload: PendingSosPayload | null = shouldAlsoSendCompanion
      ? {
          id: `sos-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          senderUid: user?.uid || 'offline-visitor',
          senderName:
            touristProfile?.fullName || user?.displayName || t.common.defaultTouristName,
          senderEmail: user?.email || '',
          latitude: currentLat,
          longitude: currentLng,
          accuracyMeters: currentAccuracy,
          locationSource: currentSource,
          zoneLabel: currentZone.slice(0, 160),
          provinceId: currentProvinceId,
          targetEntityId: chosenTarget.id,
          targetEntityName: chosenTarget.name.slice(0, 140),
          targetEntityOwnerUid: chosenTarget.ownerUid,
          requestType: 'sos',
          note: `[${t.ext.sos.requestCareBtn}: ${careClinic.name}] ${cleanNote}`.slice(0, 500),
          queuedAt: Date.now(),
        }
      : null;

    if (isOnline && user && user.emailVerified) {
      try {
        await setDoc(doc(db, 'sosAlerts', clinicPayload.id), {
          id: clinicPayload.id,
          senderUid: user.uid,
          senderName: clinicPayload.senderName,
          senderEmail: clinicPayload.senderEmail,
          latitude: clinicPayload.latitude,
          longitude: clinicPayload.longitude,
          accuracyMeters: clinicPayload.accuracyMeters,
          locationSource: clinicPayload.locationSource,
          zoneLabel: clinicPayload.zoneLabel,
          provinceId: clinicPayload.provinceId,
          targetEntityId: clinicPayload.targetEntityId,
          targetEntityName: clinicPayload.targetEntityName,
          targetEntityOwnerUid: clinicPayload.targetEntityOwnerUid,
          requestType: 'care_request',
          note: clinicPayload.note,
          status: 'open',
          responderNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (companionPayload) {
          await setDoc(doc(db, 'sosAlerts', companionPayload.id), {
            id: companionPayload.id,
            senderUid: user.uid,
            senderName: companionPayload.senderName,
            senderEmail: companionPayload.senderEmail,
            latitude: companionPayload.latitude,
            longitude: companionPayload.longitude,
            accuracyMeters: companionPayload.accuracyMeters,
            locationSource: companionPayload.locationSource,
            zoneLabel: companionPayload.zoneLabel,
            provinceId: companionPayload.provinceId,
            targetEntityId: companionPayload.targetEntityId,
            targetEntityName: companionPayload.targetEntityName,
            targetEntityOwnerUid: companionPayload.targetEntityOwnerUid,
            requestType: 'sos',
            note: companionPayload.note,
            status: 'open',
            responderNote: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const requestedClinic = careClinic;
        setCareNote('');
        setCareLocationConsent(false);
        setCareStatus({
          type: 'sent',
          msg: `${t.ext.sos.careSentSuccessPrefix}${requestedClinic.name} (${currentLat.toFixed(4)}, ${currentLng.toFixed(4)}).`,
          clinic: requestedClinic,
        });
        setCareSending(false);
        return;
      } catch (err) {
        setCareStatus({
          type: 'err',
          msg: translateError(err),
        });
        setCareSending(false);
        return;
      }
    }

    // Offline or unauthenticated fallback queue
    try {
      queueOfflinePayload(clinicPayload);
      if (companionPayload) queueOfflinePayload(companionPayload);
      const requestedClinic = careClinic;
      setCareStatus({
        type: 'queued',
        msg: t.ext.sos.careQueuedOfflineMsg,
        clinic: requestedClinic,
      });
    } catch {
      setCareStatus({
        type: 'err',
        msg: t.errors.generic,
      });
    } finally {
      setCareSending(false);
    }
  };

  const handleSendSos = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setDispatchStatus(null);

    const user = auth.currentUser;
    const alertId = `sos-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const cleanNote = note.trim() || t.ext.sos.modalSubtitle;

    if (isOnline && user && user.emailVerified) {
      try {
        await setDoc(doc(db, 'sosAlerts', alertId), {
          id: alertId,
          senderUid: user.uid,
          senderName:
            touristProfile?.fullName || user.displayName || t.common.defaultTouristName,
          senderEmail: user.email || '',
          latitude: currentLat,
          longitude: currentLng,
          accuracyMeters: currentAccuracy,
          locationSource: currentSource,
          zoneLabel: currentZone.slice(0, 160),
          provinceId: currentProvinceId,
          targetEntityId: chosenTarget.id,
          targetEntityName: chosenTarget.name.slice(0, 140),
          targetEntityOwnerUid: chosenTarget.ownerUid,
          requestType: 'sos',
          note: cleanNote.slice(0, 500),
          status: 'open',
          responderNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setNote('');
        setDispatchStatus({
          type: 'sent',
          msg:
            currentSource === 'gps'
              ? `${t.ext.sos.msgSentWithAccuracy}${currentAccuracy} m) (${currentLat.toFixed(4)}, ${currentLng.toFixed(4)}).`
              : `${t.ext.sos.msgSentManual} (${currentLat.toFixed(4)}, ${currentLng.toFixed(4)}).`,
        });
        setSending(false);
        return;
      } catch (err) {
        setDispatchStatus({
          type: 'err',
          msg: translateError(err),
        });
      }
    }

    // Offline or unauthenticated fallback queue + clipboard assistance
    try {
      queueOfflinePayload({
        id: alertId,
        senderUid: user?.uid || 'offline-visitor',
        senderName:
          touristProfile?.fullName || user?.displayName || t.common.defaultTouristName,
        senderEmail: user?.email || '',
        latitude: currentLat,
        longitude: currentLng,
        accuracyMeters: currentAccuracy,
        locationSource: currentSource,
        zoneLabel: currentZone.slice(0, 160),
        provinceId: currentProvinceId,
        targetEntityId: chosenTarget.id,
        targetEntityName: chosenTarget.name.slice(0, 140),
        targetEntityOwnerUid: chosenTarget.ownerUid,
        requestType: 'sos',
        note: cleanNote.slice(0, 500),
        queuedAt: Date.now(),
      });
      setDispatchStatus({
        type: 'queued',
        msg: `${t.ext.sos.msgQueuedOfflinePrefix}${currentLat.toFixed(4)}, ${currentLng.toFixed(4)}${t.ext.sos.msgQueuedOfflineSuffix}`,
      });
    } catch {
      setDispatchStatus({
        type: 'err',
        msg: t.errors.generic,
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-7 shadow-2xl border border-orange-100 relative overflow-hidden my-6 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-[#0B2545] via-[#EA580C] to-[#0B2545]" />

        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label={t.common.close}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3.5 mb-4 pr-8">
          <div className="w-12 h-12 rounded-2xl bg-orange-100 text-[#EA580C] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-[#0B2545]">
              {t.ext.sos.modalTitle}
            </h3>
            <p className="text-xs font-semibold text-[#EA580C]">
              {t.ext.sos.modalSubtitle}
            </p>
          </div>
        </div>

        {/* MANDATORY Life-Threatening Official Emergency Services Warning (ZERO fixed numbers) */}
        <div
          data-testid="sos-life-risk-banner"
          className="p-3.5 sm:p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-950 mb-4 space-y-1.5"
        >
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wide text-rose-800">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{t.ext.sos.lifeRiskBannerTitle}</span>
          </div>
          <p className="text-[11px] sm:text-xs font-semibold leading-relaxed">
            {t.ext.sos.lifeRiskBannerBody}
          </p>
        </div>

        {/* Current Tourist Location Snapshot */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 mb-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0B2545] flex items-center gap-1.5">
              <LocateFixed className="w-4 h-4 text-blue-600" />
              {t.ext.sos.currentPositionLabel}
            </span>
            <button
              type="button"
              onClick={async () => {
                setLocating(true);
                await requestLiveGps();
                setLocating(false);
              }}
              disabled={locating}
              className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
            >
              {locating ? t.ext.sos.gettingGpsBtn : t.ext.sos.updateMyGpsBtn}
            </button>
          </div>
          <div className="text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1 font-medium">
              <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
              {currentZone}
            </span>
            <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-slate-200">
              {currentLat.toFixed(5)}, {currentLng.toFixed(5)}
            </span>
          </div>
          {!isOnline && (
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700">
              <WifiOff className="w-3.5 h-3.5" />
              {t.ext.sos.offlineQueueNotice}
            </div>
          )}
        </div>

        {/* NEAREST VERIFIED HEALTH PARTNERS (SOS Linked to Saúde) */}
        <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 mb-5 space-y-3">
          <div className="flex items-start gap-2.5">
            <HeartPulse className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-extrabold text-[#0B2545]">
                {t.ext.sos.nearbyHealthTitle}
              </h4>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {t.ext.sos.nearbyHealthSubtitle}
              </p>
            </div>
          </div>

          {nearbyVerifiedHealthPartners.length === 0 ? (
            <div className="p-3.5 rounded-xl bg-white border border-dashed border-emerald-300 text-xs text-slate-600">
              {t.ext.sos.noHealthPartnersYet}
            </div>
          ) : (
            <div className="space-y-2.5">
              {nearbyVerifiedHealthPartners.map(({ entity: clinic, distanceKm, etaMinutes }) => {
                const isSelectedForCare = careClinic?.id === clinic.id;
                const cleanPhone = (clinic.contactPhone || '').trim();
                const dialHref = cleanPhone
                  ? `tel:${cleanPhone.replace(/[^+\d]/g, '')}`
                  : '';
                const subcatLabel = getHealthSubcategoryLabel(
                  clinic.healthSubcategory,
                  t.ext.health
                );
                const provObj = ANGOLA_PROVINCES.find(
                  (p) => p.id === clinic.primaryProvinceId
                );
                const provName = provObj
                  ? getLocalizedProvince(provObj, language).name
                  : clinic.primaryProvinceId;

                return (
                  <div
                    key={clinic.id}
                    className={`p-3.5 rounded-xl bg-white border transition-all space-y-2.5 ${
                      isSelectedForCare
                        ? 'border-[#EA580C] ring-2 ring-[#EA580C]/20'
                        : 'border-emerald-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                            {subcatLabel}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                            {clinic.isFirestoreBacked
                              ? t.ext.sos.verifiedPartnerBadge
                              : t.ext.sos.previewPartnerBadge}
                          </span>
                          {clinic.healthEmergency24h && (
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-rose-100 text-rose-800">
                              24h
                            </span>
                          )}
                        </div>
                        <h5 className="text-sm font-extrabold text-[#0B2545] break-words">
                          {clinic.name}
                        </h5>
                        <p className="text-[11px] text-slate-600 flex flex-wrap items-center gap-1.5">
                          <span>
                            {provName}
                            {clinic.municipality ? ` · ${clinic.municipality}` : ''}
                          </span>
                          {clinic.openingHours && (
                            <span className="inline-flex items-center gap-1 text-slate-500">
                              · <Clock className="w-3 h-3" /> {clinic.openingHours}
                            </span>
                          )}
                        </p>
                      </div>

                      {distanceKm !== null && etaMinutes !== null && (
                        <div className="text-right shrink-0 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200 tabular-nums">
                          <span className="block text-xs font-extrabold text-emerald-900">
                            {formatDistanceLabel(distanceKm)}
                          </span>
                          <span className="block text-[10px] font-semibold text-emerald-700">
                            {formatEtaLabel(etaMinutes)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Direct Phone Display (Real configured phone only — zero fake numbers) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-slate-100">
                      <div className="flex items-center gap-1.5 text-slate-700 font-semibold">
                        <Phone className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        {cleanPhone ? (
                          <span className="font-mono text-[#0B2545] font-bold">{cleanPhone}</span>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            {t.ext.sos.noPhoneConfigured}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {dialHref && (
                          <a
                            href={dialHref}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <Phone className="w-3 h-3" />
                            <span>{t.ext.sos.callClinicBtn}</span>
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => openClinicChat(clinic)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#133E87] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <MessageSquare className="w-3 h-3 text-orange-400" />
                          <span>{t.ext.sos.chatClinicBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openClinicProfile(clinic)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#0B2545] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3 text-[#EA580C]" />
                          <span>{t.ext.sos.viewClinicProfileBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openClinicDirections(clinic)}
                          className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-900 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Navigation className="w-3 h-3 text-blue-700" />
                          <span>{t.ext.sos.directionsGpsBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setCareClinic(isSelectedForCare ? null : clinic);
                            setCareLocationConsent(false);
                            setCareStatus(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#D94A05] text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-xs"
                        >
                          <Ambulance className="w-3.5 h-3.5" />
                          <span>{t.ext.sos.requestCareBtn}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* "PEDIR CUIDADOS" Dispatch Form (Direct Paid Care + Real-time GPS Sharing) */}
          {careClinic && (
            <form
              onSubmit={handleSendCareRequest}
              className="p-4 rounded-2xl bg-white border-2 border-[#EA580C] space-y-3 text-xs shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h5 className="text-sm font-black text-[#0B2545] flex items-center gap-1.5">
                    <Ambulance className="w-4 h-4 text-[#EA580C]" />
                    <span>
                      {t.ext.sos.careRequestPanelTitle}: {careClinic.name}
                    </span>
                  </h5>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCareClinic(null);
                    setCareLocationConsent(false);
                  }}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {t.ext.sos.cancelCareSelectionBtn}
                </button>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 font-semibold flex items-start gap-2">
                <CreditCard className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                <span>{t.ext.sos.careDirectPayDisclaimer}</span>
              </div>

              <p className="text-[11px] text-slate-600 leading-relaxed">
                {t.ext.sos.careShareGpsNote} {t.ext.sos.careTwoWayHint}
              </p>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {t.ext.sos.careNoteLabel}
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={careNote}
                  onChange={(e) => setCareNote(e.target.value)}
                  placeholder={t.ext.sos.careNotePlaceholder}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
                />
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-[#0B2545] cursor-pointer">
                <input
                  type="checkbox"
                  data-testid="sos-care-consent-checkbox"
                  checked={careLocationConsent}
                  onChange={(e) => {
                    setCareLocationConsent(e.target.checked);
                    if (e.target.checked && careStatus?.type === 'err') {
                      setCareStatus(null);
                    }
                  }}
                  required
                  className="mt-0.5 shrink-0"
                />
                <span className="leading-relaxed">{t.ext.sos.careConsentCheckboxLabel}</span>
              </label>

              <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={alsoAlertGuideAndNhimy}
                  onChange={(e) => setAlsoAlertGuideAndNhimy(e.target.checked)}
                />
                <span>{t.ext.sos.careAlsoAlertGuideLabel}</span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={careSending}
                  className="flex-1 min-w-[200px] py-2.5 px-4 rounded-xl bg-[#EA580C] hover:bg-[#D94A05] text-white font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  <span>
                    {careSending ? t.ext.sos.careSendingBtn : t.ext.sos.careSubmitBtn}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => openClinicDirections(careClinic)}
                  className="py-2.5 px-3.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{t.ext.sos.directionsGpsBtn}</span>
                </button>
              </div>
            </form>
          )}

          {careStatus && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-semibold space-y-2 ${
                careStatus.type === 'sent'
                  ? 'bg-emerald-100/80 border-emerald-300 text-emerald-950'
                  : careStatus.type === 'queued'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              <div className="flex items-start gap-2">
                {careStatus.type === 'err' ? (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{careStatus.msg}</span>
              </div>
              {careStatus.clinic && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openClinicDirections(careStatus.clinic!)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-[#0B2545] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5 text-blue-700" />
                    <span>{t.ext.sos.directionsGpsBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openClinicChat(careStatus.clinic!)}
                    className="px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-orange-400" />
                    <span>{t.ext.sos.chatClinicBtn}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* SOS Dispatch Form to Active Guide / Entity & NHIMY Team (Existing Flow Preserved) */}
        <form onSubmit={handleSendSos} className="space-y-3 mb-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {t.ext.sos.targetLabel}
            </label>
            <select
              value={selectedTargetId}
              onChange={(e) => setSelectedTargetId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-[#0B2545]"
            >
              {entityOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {t.ext.sos.noteLabel}
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.ext.sos.notePlaceholder}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
            />
          </div>

          {dispatchStatus && (
            <div
              data-testid="sos-dispatch-status"
              className={`p-3 rounded-xl border text-xs font-semibold flex items-start gap-2 ${
                dispatchStatus.type === 'sent'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : dispatchStatus.type === 'queued' || dispatchStatus.type === 'copied'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{dispatchStatus.msg}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={sending}
              data-testid="sos-submit-btn"
              className="flex-1 min-w-[190px] py-3 px-4 rounded-xl bg-[#0B2545] hover:bg-[#133E87] text-white text-xs font-bold shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>{sending ? t.ext.sos.sendingBtn : t.ext.sos.sendSosBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyPacket}
              className="py-3 px-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0B2545] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>{t.ext.sos.copySosBtn}</span>
            </button>
          </div>
        </form>

        {/* Internal NHIMY Support Channels (Email + Chat only) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5 text-xs">
          <a
            href="mailto:apoio@nhimyturismo.ao"
            className="p-3 rounded-xl border border-slate-200 bg-slate-50 hover:border-orange-300 transition flex items-center gap-2.5"
          >
            <Compass className="w-4 h-4 text-[#EA580C] shrink-0" />
            <div className="min-w-0">
              <strong className="block text-[#0B2545] truncate">apoio@nhimyturismo.ao</strong>
              <span className="text-[10px] text-slate-500">{t.ext.sos.coordEmailLabel}</span>
            </div>
          </a>

          <button
            type="button"
            onClick={() => {
              onClose();
              if (onOpenChatSupport) onOpenChatSupport();
            }}
            className="p-3 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100/70 transition flex items-center gap-2.5 text-left cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-blue-700 shrink-0" />
            <div className="min-w-0">
              <strong className="block text-[#0B2545] truncate">{t.ext.sos.supportChatLabel}</strong>
              <span className="text-[10px] text-blue-800">{t.ext.sos.supportChatChannel}</span>
            </div>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 border-t border-slate-100 pt-3">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            {t.ext.sos.footerSecurityNote}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="font-bold text-[#0B2545] hover:underline cursor-pointer"
          >
            {t.sos.close}
          </button>
        </div>
      </div>
    </div>
  );
};

