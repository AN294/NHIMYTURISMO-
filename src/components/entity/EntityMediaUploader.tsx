import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Film, Loader2, Upload, X } from 'lucide-react';
import { useTranslateError, useTranslation } from '../../i18n';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_VIDEO_MIME_TYPES,
  EntityMediaKind,
  EntityMediaSlot,
  formatMediaBytes,
  MediaUploadController,
  MediaUploadProgress,
  startEntityMediaUpload,
  validateEntityMediaFile,
} from '../../lib/entityMediaStorage';

interface EntityMediaUploaderProps {
  kind: EntityMediaKind;
  entityId: string;
  ownerUid: string;
  slot: EntityMediaSlot;
  onUploaded: (downloadUrl: string) => void | Promise<void>;
  disabled?: boolean;
  compact?: boolean;
  label?: string;
}

export const EntityMediaUploader: React.FC<EntityMediaUploaderProps> = ({
  kind,
  entityId,
  ownerUid,
  slot,
  onUploaded,
  disabled = false,
  compact = false,
  label,
}) => {
  const { t } = useTranslation();
  const translateError = useTranslateError();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const controllerRef = useRef<MediaUploadController | null>(null);
  const mountedRef = useRef(true);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<MediaUploadProgress | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      controllerRef.current?.cancel();
      controllerRef.current = null;
    };
  }, []);

  const acceptTypes =
    kind === 'image'
      ? ALLOWED_IMAGE_MIME_TYPES.join(',')
      : ALLOWED_VIDEO_MIME_TYPES.join(',');

  const buttonLabel =
    label ||
    (kind === 'image'
      ? t.ext.entityPanel.uploadImageBtn
      : t.ext.entityPanel.uploadVideoBtn);

  const hintText =
    kind === 'image'
      ? t.ext.entityPanel.uploadImageHint
      : t.ext.entityPanel.uploadVideoHint;

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Clear input so selecting the same file again triggers onChange
    e.target.value = '';
    if (!file || disabled || uploading) return;

    setErrorMsg(null);
    const localValidationErr = validateEntityMediaFile(file, kind);
    if (localValidationErr) {
      setErrorMsg(translateError(new Error(localValidationErr)));
      return;
    }

    setUploading(true);
    setProgress({ bytesTransferred: 0, totalBytes: file.size, percent: 0 });

    const controller = startEntityMediaUpload({
      file,
      kind,
      entityId,
      ownerUid,
      slot,
      onProgress: (p) => {
        if (mountedRef.current) {
          setProgress(p);
        }
      },
    });
    controllerRef.current = controller;

    try {
      const { url } = await controller.promise;
      if (!mountedRef.current) return;
      await onUploaded(url);
    } catch (error) {
      if (!mountedRef.current) return;
      setErrorMsg(translateError(error));
    } finally {
      controllerRef.current = null;
      if (mountedRef.current) {
        setUploading(false);
        setProgress(null);
      }
    }
  };

  const handleCancel = () => {
    controllerRef.current?.cancel();
  };

  return (
    <div className="space-y-1.5">
      <input
        ref={inputRef}
        type="file"
        accept={acceptTypes}
        onChange={(e) => void handleFileSelected(e)}
        className="hidden"
        disabled={disabled || uploading}
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={disabled || uploading}
          onClick={() => {
            setErrorMsg(null);
            inputRef.current?.click();
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl font-bold transition-colors shrink-0 ${
            compact ? 'px-3 py-2 text-[11px]' : 'px-3.5 py-2.5 text-xs'
          } ${
            disabled || uploading
              ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
              : 'bg-[#0B2545] hover:bg-[#133E87] text-white cursor-pointer'
          }`}
        >
          {uploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          ) : kind === 'video' ? (
            <Film className="w-3.5 h-3.5 text-orange-300 shrink-0" />
          ) : (
            <Upload className="w-3.5 h-3.5 text-orange-300 shrink-0" />
          )}
          <span>{uploading ? t.ext.entityPanel.uploadingLabel : buttonLabel}</span>
        </button>

        {!uploading && !compact && (
          <span className="text-[11px] text-slate-500">{hintText}</span>
        )}
      </div>

      {uploading && progress && (
        <div
          className="p-2.5 rounded-xl bg-blue-50/80 border border-blue-200 space-y-1.5"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#0B2545]">
            <span className="tabular-nums">
              {progress.percent}% · {formatMediaBytes(progress.bytesTransferred)} /{' '}
              {formatMediaBytes(progress.totalBytes)}
            </span>
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 text-red-700 font-bold text-[10px] cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>{t.ext.entityPanel.cancelUploadBtn}</span>
            </button>
          </div>
          <div className="w-full h-2 rounded-full bg-blue-100 overflow-hidden">
            <div
              className="h-full bg-[#EA580C] transition-[width] duration-150 ease-out"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          className="p-2 rounded-xl bg-red-50 border border-red-200 text-[11px] font-semibold text-red-800 flex items-start gap-1.5"
          role="alert"
        >
          <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
          <span className="break-words">{errorMsg}</span>
        </div>
      )}
    </div>
  );
};
