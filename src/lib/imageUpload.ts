const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_RAW_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB before resize/compression
const TARGET_AVATAR_PX = 256;
const SAFE_DATA_IMAGE_REGEX = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;
const LOCAL_AVATAR_PREFIX = 'kt_member_avatar_v1:';

export const MEMBER_PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp';

export function isSafeImageSrc(value: string | null | undefined): boolean {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;

  if (SAFE_DATA_IMAGE_REGEX.test(trimmed)) {
    return trimmed.length <= 400_000;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getLocalAvatarKey(churchId: string, memberId: string): string {
  return `${LOCAL_AVATAR_PREFIX}${churchId}:${memberId}`;
}

export function getLocalMemberAvatar(
  churchId: string | null | undefined,
  memberId: string | null | undefined
): string | null {
  if (!churchId || !memberId || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getLocalAvatarKey(churchId, memberId));
    return raw && isSafeImageSrc(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function saveLocalMemberAvatar(
  churchId: string,
  memberId: string,
  dataUrl: string | null
): void {
  if (!churchId || !memberId || typeof window === 'undefined') return;
  const key = getLocalAvatarKey(churchId, memberId);
  try {
    if (!dataUrl) {
      window.localStorage.removeItem(key);
    } else if (isSafeImageSrc(dataUrl)) {
      window.localStorage.setItem(key, dataUrl);
    }
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resolveMemberAvatarSrc(
  avatarSeed: string | null | undefined,
  churchId?: string | null,
  memberId?: string | null
): string | null {
  if (isSafeImageSrc(avatarSeed)) {
    return avatarSeed!.trim();
  }
  return getLocalMemberAvatar(churchId, memberId);
}

export function getMemberInitials(fullName: string): string {
  const parts = (fullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const AVATAR_TONES = [
  'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
];

export function getAvatarToneClass(seed: string, isActive = true): string {
  if (!isActive) {
    return 'bg-slate-200/80 text-slate-500 dark:bg-slate-800 dark:text-slate-400';
  }
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('The selected file is not a valid image.'));
    img.src = src;
  });
}

/**
 * Validates, center-crops, strips metadata, and compresses a user-uploaded
 * member portrait into a compact square JPEG data URL suitable for storage.
 */
export async function processMemberPhotoFile(
  file: File
): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return {
      ok: false,
      error: 'Please upload a JPG, PNG, or WebP image file.',
    };
  }

  if (file.size > MAX_RAW_IMAGE_BYTES) {
    return {
      ok: false,
      error: 'Image must be smaller than 8 MB.',
    };
  }

  if (file.size === 0) {
    return {
      ok: false,
      error: 'The selected image file is empty.',
    };
  }

  try {
    const rawDataUrl = await readFileAsDataUrl(file);
    const img = await loadImageElement(rawDataUrl);

    const srcWidth = img.naturalWidth || img.width;
    const srcHeight = img.naturalHeight || img.height;
    if (!srcWidth || !srcHeight) {
      return {
        ok: false,
        error: 'Unable to determine image dimensions.',
      };
    }

    const canvas = document.createElement('canvas');
    canvas.width = TARGET_AVATAR_PX;
    canvas.height = TARGET_AVATAR_PX;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        ok: false,
        error: 'Your browser could not process this image.',
      };
    }

    // Subtle white backing for transparent PNGs so JPEG output stays crisp
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, TARGET_AVATAR_PX, TARGET_AVATAR_PX);

    // Center cover-crop square
    const cropSize = Math.min(srcWidth, srcHeight);
    const offsetX = Math.floor((srcWidth - cropSize) / 2);
    const offsetY = Math.floor((srcHeight - cropSize) / 2);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      img,
      offsetX,
      offsetY,
      cropSize,
      cropSize,
      0,
      0,
      TARGET_AVATAR_PX,
      TARGET_AVATAR_PX
    );

    let dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    if (dataUrl.length > 65_000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.68);
    }

    if (!isSafeImageSrc(dataUrl)) {
      return {
        ok: false,
        error: 'Processed image failed safety validation.',
      };
    }

    return { ok: true, dataUrl };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to process image.',
    };
  }
}

export function sanitizeExternalTelHref(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^0-9+]/g, '');
  return cleaned.length >= 5 ? `tel:${cleaned}` : null;
}

export function buildWhatsAppWishHref(
  rawPhone: string | null | undefined,
  memberFirstName: string,
  churchName: string
): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/[^0-9]/g, '');
  if (digits.length < 7) return null;
  const message = `Happy Birthday, ${memberFirstName}! Wishing you a blessed and joyful new year filled with grace, health, and peace. — ${churchName}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
