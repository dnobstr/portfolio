import {
  FileText,
  FolderKanban,
  NotebookText,
  ShieldCheck,
  SlidersHorizontal,
  User,
  type LucideIcon,
} from 'lucide-react';
import type { AppId } from '../../types/window';

interface AppIconStyle {
  icon: LucideIcon;
  gradient: string;
  accentColor: string;
}

const APP_ICON_MAP: Record<AppId, AppIconStyle> = {
  projects: {
    icon: FolderKanban,
    gradient: 'linear-gradient(145deg, #3584e4 0%, #1c5db6 100%)',
    accentColor: '#62a0ea',
  },
  about: {
    icon: User,
    gradient: 'linear-gradient(145deg, #2190a4 0%, #146372 100%)',
    accentColor: '#5bc8af',
  },
  documents: {
    icon: FileText,
    gradient: 'linear-gradient(145deg, #ed5b00 0%, #b54200 100%)',
    accentColor: '#ff944d',
  },
  'text-editor': {
    icon: NotebookText,
    gradient: 'linear-gradient(145deg, #3a944a 0%, #246830 100%)',
    accentColor: '#57e389',
  },
  settings: {
    icon: SlidersHorizontal,
    gradient: 'linear-gradient(145deg, #6f8396 0%, #4b5a69 100%)',
    accentColor: '#94a9bd',
  },
  admin: {
    icon: ShieldCheck,
    gradient: 'linear-gradient(145deg, #9141ac 0%, #612676 100%)',
    accentColor: '#c061cb',
  },
};

interface AppIconProps {
  appId: AppId;
  variant?: 'tile' | 'glyph';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const TILE_SIZE_CLASSES: Record<NonNullable<AppIconProps['size']>, string> = {
  xs: 'h-5 w-5 rounded-md',
  sm: 'h-7 w-7 rounded-lg',
  md: 'h-11 w-11 rounded-xl',
  lg: 'h-14 w-14 rounded-2xl',
};

const GLYPH_IN_TILE_CLASSES: Record<
  NonNullable<AppIconProps['size']>,
  string
> = {
  xs: 'h-3 w-3',
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-7 w-7',
};

const GLYPH_ONLY_CLASSES: Record<NonNullable<AppIconProps['size']>, string> = {
  xs: 'h-3.5 w-3.5',
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
};

export function AppIcon({
  appId,
  variant = 'tile',
  size = 'md',
  className = '',
}: AppIconProps) {
  const { icon: Icon, gradient, accentColor } = APP_ICON_MAP[appId];

  if (variant === 'glyph') {
    return (
      <Icon
        className={`${GLYPH_ONLY_CLASSES[size]} shrink-0 ${className}`.trim()}
        style={{ color: accentColor }}
        aria-hidden="true"
      />
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_12px_rgba(0,0,0,0.28)] ${TILE_SIZE_CLASSES[size]} ${className}`.trim()}
      style={{ backgroundImage: gradient }}
      aria-hidden="true"
    >
      <Icon className={GLYPH_IN_TILE_CLASSES[size]} strokeWidth={2} />
    </span>
  );
}
