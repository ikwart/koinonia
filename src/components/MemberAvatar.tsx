import React, { useState, useEffect } from 'react';
import {
  getAvatarToneClass,
  getMemberInitials,
  resolveMemberAvatarSrc,
} from '../lib/imageUpload';

export type MemberAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

interface MemberAvatarProps {
  fullName: string;
  avatarSeed?: string | null;
  churchId?: string | null;
  memberId?: string | null;
  size?: MemberAvatarSize;
  isActive?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<MemberAvatarSize, string> = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-[11px]',
  md: 'w-10 h-10 text-xs',
  lg: 'w-12 h-12 text-sm',
  xl: 'w-16 h-16 text-lg',
  '2xl': 'w-20 h-20 text-xl',
};

export const MemberAvatar: React.FC<MemberAvatarProps> = ({
  fullName,
  avatarSeed,
  churchId,
  memberId,
  size = 'md',
  isActive = true,
  className = '',
}) => {
  const resolvedSrc = resolveMemberAvatarSrc(avatarSeed, churchId, memberId);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    setFailedSrc(null);
  }, [resolvedSrc]);

  const showImage = Boolean(resolvedSrc && failedSrc !== resolvedSrc);
  const tone = getAvatarToneClass(fullName || memberId || 'kt', isActive);
  const initials = getMemberInitials(fullName);

  return (
    <div
      className={`${SIZE_CLASSES[size]} relative rounded-full overflow-hidden shrink-0 flex items-center justify-center font-semibold tracking-tight select-none ring-1 ring-black/[0.06] dark:ring-white/[0.08] ${
        showImage ? 'bg-slate-100 dark:bg-slate-800' : tone
      } ${!isActive ? 'grayscale-[0.35]' : ''} ${className}`}
    >
      {showImage ? (
        <img
          src={resolvedSrc!}
          alt={`${fullName} portrait`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailedSrc(resolvedSrc)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </div>
  );
};
