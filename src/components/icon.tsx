import Close from 'lucide-react-native/icons/x';
import Check from 'lucide-react-native/icons/check';
import Undo from 'lucide-react-native/icons/undo-2';
import Star from 'lucide-react-native/icons/star';
import Pitfalls from 'lucide-react-native/icons/triangle-alert';
import Expand from 'lucide-react-native/icons/expand';
import Download from 'lucide-react-native/icons/download';
import Plus from 'lucide-react-native/icons/plus';
import Minus from 'lucide-react-native/icons/minus';
import Reset from 'lucide-react-native/icons/rotate-ccw';
import Back from 'lucide-react-native/icons/arrow-left';
import Moon from 'lucide-react-native/icons/moon';
import Sun from 'lucide-react-native/icons/sun';
import System from 'lucide-react-native/icons/monitor';
import Settings from 'lucide-react-native/icons/settings';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronRight from 'lucide-react-native/icons/chevron-right';

const icons = {
    close: Close,
    check: Check,
    undo: Undo,
    star: Star,
    pitfalls: Pitfalls,
    expand: Expand,
    download: Download,
    plus: Plus,
    minus: Minus,
    reset: Reset,
    back: Back,
    moon: Moon,
    sun: Sun,
    system: System,
    settings: Settings,
    chevronDown: ChevronDown,
    chevronRight: ChevronRight,
} as const;
export type IconName = keyof typeof icons;
export function Icon({
    name,
    color,
    size = 24,
    filled = false,
}: {
    name: IconName;
    color: string;
    size?: number;
    filled?: boolean;
}) {
    const Component = icons[name];
    return (
        <Component
            color={color}
            size={size}
            strokeWidth={1.8}
            fill={filled ? color : 'none'}
            aria-hidden
        />
    );
}
