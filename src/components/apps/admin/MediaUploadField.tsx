import { useRef, useState, type DragEvent } from 'react';
import {
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  cleanupReplacedMediaUrl,
  uploadPortfolioMedia,
} from '../../../lib/adminApi';
import type { MediaFolder } from '../../../lib/adminCms';
import {
  formatFileSize,
  inferScreensaverType,
  MAX_UPLOAD_BYTES,
  sanitizeExternalUrl,
  type UploadCategory,
} from '../../../lib/format';
import type { ScreensaverType } from '../../../types/database';

export type MediaPreviewVariant =
  | 'landscape'
  | 'logo-dark'
  | 'avatar'
  | 'screensaver'
  | 'document';

interface MediaUploadFieldProps {
  label: string;
  description?: string;
  value: string;
  onChange: (nextUrl: string, uploadedFile?: File) => void;
  category: UploadCategory;
  folder: MediaFolder;
  accept: string;
  placeholder?: string;
  previewVariant?: MediaPreviewVariant;
  screensaverType?: ScreensaverType;
  defaultResetUrl?: string | null;
  resetLabel?: string;
  error?: string;
  initialsFallback?: string;
  /** Tracks URLs uploaded during this editing session so replacing an unsaved upload cleans up temporary orphans. */
  committedUrl?: string | null;
}

export function MediaUploadField({
  label,
  description,
  value,
  onChange,
  category,
  folder,
  accept,
  placeholder = 'https://... or upload a file',
  previewVariant = 'landscape',
  screensaverType,
  defaultResetUrl,
  resetLabel = 'Reset Default',
  error,
  initialsFallback = 'PO',
  committedUrl,
}: MediaUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);

  const safePreviewUrl = sanitizeExternalUrl(value);
  const resolvedScreensaverType: ScreensaverType =
    screensaverType ??
    (safePreviewUrl ? inferScreensaverType(safePreviewUrl) : 'image');

  const handleFile = async (file: File) => {
    setUploadError(null);
    setUploading(true);
    const previousDraftUrl = value;

    const result = await uploadPortfolioMedia(file, category, folder);
    setUploading(false);

    if (!result.ok) {
      setUploadError(result.error);
      return;
    }

    // If the user already uploaded another temporary file before saving, remove the temp orphan.
    if (
      previousDraftUrl &&
      previousDraftUrl !== committedUrl &&
      previousDraftUrl !== result.data.publicUrl
    ) {
      void cleanupReplacedMediaUrl(previousDraftUrl, result.data.publicUrl);
    }

    setPreviewFailed(false);
    onChange(result.data.publicUrl, file);
  };

  const handleInputChange = () => {
    const file = inputRef.current?.files?.[0];
    if (!file) return;
    void handleFile(file);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    if (uploading) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleClear = () => {
    if (value && value !== committedUrl) {
      void cleanupReplacedMediaUrl(value, null);
    }
    setUploadError(null);
    setPreviewFailed(false);
    onChange('');
  };

  const handleResetDefault = () => {
    if (defaultResetUrl === undefined) return;
    const nextUrl = defaultResetUrl ?? '';
    if (value && value !== committedUrl && value !== nextUrl) {
      void cleanupReplacedMediaUrl(value, nextUrl);
    }
    setUploadError(null);
    setPreviewFailed(false);
    onChange(nextUrl);
  };

  const renderPreview = () => {
    if (previewVariant === 'document') {
      return (
        <div
          className="flex h-20 w-full items-center gap-3 rounded-xl px-3.5"
          style={{
            backgroundColor: 'var(--adw-window-bg)',
            border: '1px solid var(--adw-border)',
          }}
        >
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: safePreviewUrl
                ? 'var(--adw-accent-soft)'
                : 'var(--adw-pill-bg)',
              color: safePreviewUrl ? 'var(--adw-accent)' : 'var(--adw-fg-muted)',
            }}
          >
            <FileText className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold">
              {safePreviewUrl ? 'PDF Linked & Ready' : 'No PDF Configured'}
            </div>
            <div
              className="truncate font-mono text-[10px]"
              style={{ color: 'var(--adw-fg-muted)' }}
            >
              {safePreviewUrl ?? 'Upload a PDF (max 25 MB) or paste a URL'}
            </div>
          </div>
        </div>
      );
    }

    if (previewVariant === 'avatar') {
      return (
        <div className="flex items-center gap-4">
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full text-base font-bold text-white shadow-sm"
            style={{
              backgroundImage:
                'linear-gradient(145deg, var(--adw-accent) 0%, var(--adw-accent-hover) 100%)',
              border: '2px solid var(--adw-border-strong)',
            }}
          >
            {safePreviewUrl && !previewFailed ? (
              <img
                src={safePreviewUrl}
                alt={label}
                onError={() => setPreviewFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{initialsFallback}</span>
            )}
          </div>
          <div className="text-[11px] leading-relaxed" style={{ color: 'var(--adw-fg-secondary)' }}>
            {safePreviewUrl && !previewFailed
              ? 'Custom avatar image active.'
              : `No avatar image set — displaying initials "${initialsFallback}".`}
          </div>
        </div>
      );
    }

    if (previewVariant === 'logo-dark') {
      return (
        <div
          className="flex h-28 w-full items-center justify-center overflow-hidden rounded-xl bg-[#0b0b0d] p-4"
          style={{ border: '1px solid var(--adw-border)' }}
        >
          {safePreviewUrl && !previewFailed ? (
            <img
              src={safePreviewUrl}
              alt={label}
              onError={() => setPreviewFailed(true)}
              className="max-h-full max-w-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-1.5 text-white/45">
              <ImageIcon className="h-6 w-6" />
              <span className="text-[11px]">No Boot Logo Preview</span>
            </div>
          )}
        </div>
      );
    }

    if (previewVariant === 'screensaver') {
      return (
        <div
          className="relative flex h-32 w-full items-center justify-center overflow-hidden rounded-xl bg-[#090a0d]"
          style={{ border: '1px solid var(--adw-border)' }}
        >
          {safePreviewUrl && !previewFailed ? (
            resolvedScreensaverType === 'video' ? (
              <video
                key={safePreviewUrl}
                src={safePreviewUrl}
                autoPlay
                loop
                muted
                playsInline
                onError={() => setPreviewFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <img
                src={safePreviewUrl}
                alt={label}
                onError={() => setPreviewFailed(true)}
                className="h-full w-full object-cover"
              />
            )
          ) : (
            <div className="flex flex-col items-center gap-1.5 text-white/50">
              <Film className="h-6 w-6" />
              <span className="text-[11px]">
                Ambient dark clock fallback active
              </span>
            </div>
          )}

          {safePreviewUrl && !previewFailed && (
            <span className="absolute right-2 bottom-2 rounded-full bg-black/70 px-2 py-0.5 font-mono text-[10px] uppercase text-white">
              {resolvedScreensaverType}
            </span>
          )}
        </div>
      );
    }

    // landscape default (wallpaper / project thumbnail)
    return (
      <div
        className="flex h-32 w-full items-center justify-center overflow-hidden rounded-xl"
        style={{
          backgroundColor: 'var(--adw-window-bg)',
          border: '1px solid var(--adw-border)',
        }}
      >
        {safePreviewUrl && !previewFailed ? (
          <img
            src={safePreviewUrl}
            alt={label}
            onError={() => setPreviewFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className="flex flex-col items-center gap-1.5"
            style={{ color: 'var(--adw-fg-muted)' }}
          >
            <ImageIcon className="h-6 w-6" />
            <span className="text-[11px]">No image selected</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
      className="adw-surface space-y-3 rounded-2xl p-4 transition-colors"
      style={{
        borderColor: dragActive ? 'var(--adw-accent)' : undefined,
        boxShadow: dragActive ? '0 0 0 2px var(--adw-accent-soft)' : undefined,
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold">{label}</div>
          {description && (
            <p
              className="mt-0.5 text-[11px] leading-relaxed"
              style={{ color: 'var(--adw-fg-muted)' }}
            >
              {description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={handleInputChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{
              backgroundColor: 'var(--adw-accent)',
              color: 'var(--adw-accent-fg)',
            }}
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            <span>{uploading ? 'Uploading…' : 'Upload'}</span>
          </button>

          {defaultResetUrl !== undefined && value !== (defaultResetUrl ?? '') && (
            <button
              type="button"
              disabled={uploading}
              onClick={handleResetDefault}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition-colors"
              style={{
                backgroundColor: 'var(--adw-pill-bg)',
                color: 'var(--adw-fg)',
              }}
            >
              <RotateCcw className="h-3 w-3" />
              <span>{resetLabel}</span>
            </button>
          )}

          {value && (
            <button
              type="button"
              disabled={uploading}
              onClick={handleClear}
              aria-label={`Clear ${label}`}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition-colors"
              style={{
                backgroundColor: 'var(--adw-pill-bg)',
                color: 'var(--adw-fg-secondary)',
              }}
            >
              <Trash2 className="h-3 w-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {renderPreview()}

      <div className="space-y-1">
        <input
          type="text"
          value={value}
          onChange={(event) => {
            setPreviewFailed(false);
            setUploadError(null);
            onChange(event.target.value);
          }}
          placeholder={placeholder}
          aria-label={`${label} URL`}
          className="adw-input w-full rounded-xl px-3 py-2 font-mono text-[11px]"
        />
        <div
          className="flex flex-wrap items-center justify-between gap-2 text-[10px]"
          style={{ color: 'var(--adw-fg-muted)' }}
        >
          <span>
            Drag & drop or click Upload · Max {formatFileSize(MAX_UPLOAD_BYTES)}
          </span>
          {dragActive && (
            <span style={{ color: 'var(--adw-accent)' }}>
              Drop file to upload
            </span>
          )}
        </div>
      </div>

      {(uploadError || error) && (
        <p
          role="alert"
          className="text-[11px] font-medium"
          style={{ color: 'var(--adw-destructive)' }}
        >
          {uploadError ?? error}
        </p>
      )}
    </div>
  );
}
