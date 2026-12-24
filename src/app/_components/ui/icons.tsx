import type { ReactNode, SVGProps } from "react";

function icon(paths: ReactNode) {
  return function Icon({ className = "size-5", ...props }: SVGProps<SVGSVGElement>) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        className={`shrink-0 ${className}`}
        {...props}
      >
        {paths}
      </svg>
    );
  };
}

export const HangerIcon = icon(<path d="M9.5 7a2.5 2.5 0 1 1 3.6 2.24c-.7.35-1.1.9-1.1 1.76v.5l8.2 5.3c1.4.9.8 3.2-.9 3.2H4.7c-1.7 0-2.3-2.3-.9-3.2L12 11.5" />);
export const CalendarIcon = icon(<><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 2.75V7M16 2.75V7" /></>);
export const OutfitIcon = icon(<path d="m8.5 3.5-5 3 1.8 4L7.5 9.7V20.5h9V9.7l2.2.8 1.8-4-5-3a3.5 3.5 0 0 1-7 0Z" />);
export const ChatIcon = icon(<path d="M20.5 11.5a8 8 0 0 1-8.5 7.9 9.4 9.4 0 0 1-3.4-.6L4 20.5l1.3-3.9a7.6 7.6 0 0 1-1.8-5.1A8 8 0 0 1 12 3.6a8 8 0 0 1 8.5 7.9Z" />);
export const GearIcon = icon(<><circle cx="12" cy="12" r="3" /><path d="M12 3.5v2.25M12 18.25v2.25M3.5 12h2.25M18.25 12h2.25M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18" /><circle cx="12" cy="12" r="6.25" /></>);
export const MoreIcon = icon(<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" strokeWidth={3} />);
export const PlusIcon = icon(<path d="M12 5v14M5 12h14" />);
export const SearchIcon = icon(<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.4-4.4" /></>);
export const CloseIcon = icon(<path d="m6 6 12 12M18 6 6 18" />);
export const CheckIcon = icon(<path d="m5 12.5 4.5 4.5L19 7.5" />);
export const ChevronLeftIcon = icon(<path d="m14.5 6-6 6 6 6" />);
export const ChevronRightIcon = icon(<path d="m9.5 6 6 6-6 6" />);
export const ChevronDownIcon = icon(<path d="m6 9.5 6 6 6-6" />);
export const EditIcon = icon(<path d="m4 20 .9-4L16.2 4.7a1.8 1.8 0 0 1 2.5 0l.6.6a1.8 1.8 0 0 1 0 2.5L8 19.1 4 20Z" />);
export const TrashIcon = icon(<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10.25 11v4.5M13.75 11v4.5" />);
export const SwapIcon = icon(<path d="M4 8.5h14.5M15 5l3.5 3.5L15 12M20 15.5H5.5M9 12l-3.5 3.5L9 19" />);
export const LinkIcon = icon(<path d="M8 16 17 7M9.5 7H17v7.5" />);
export const CameraIcon = icon(<><path d="M4 8h3.5l1.6-2.5h5.8L16.5 8H20v11H4V8Z" /><circle cx="12" cy="13" r="3.25" /></>);
export const RepeatOffIcon = icon(<><circle cx="12" cy="12" r="8.25" /><path d="m6.2 6.2 11.6 11.6" /></>);
export const WashIcon = icon(<><rect x="4.5" y="3.5" width="15" height="17" rx="2.5" /><circle cx="12" cy="13" r="4.25" /><path d="M7.75 6.75h1.5M9.2 13.4c1-.9 1.9-.9 2.8 0s1.8.9 2.8 0" /></>);
export const BoxIcon = icon(<path d="M4 8.5h16v11H4v-11ZM5.5 4.5h13L20 8.5H4l1.5-4ZM10 12.5h4" />);
export const ChartIcon = icon(<path d="M5 20v-7M12 20V4M19 20v-10" />);
export const SunIcon = icon(<><circle cx="12" cy="12" r="4" /><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M18.4 5.6l-1.1 1.1M6.7 17.3l-1.1 1.1" /></>);
export const CloudIcon = icon(<path d="M7 18.5a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 9.7a4.4 4.4 0 0 1 0 8.8H7Z" />);
export const RainIcon = icon(<path d="M7 14.5a3.7 3.7 0 0 1-.4-7.37A5.2 5.2 0 0 1 16.5 6.5a4 4 0 0 1 .5 8M8.5 17.5 7.5 20M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5" />);
export const SnowIcon = icon(<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 6.5l2.5-2M9.5 19.5l2.5-2 2.5 2" />);
export const ShareIcon = icon(<path d="M12 15V4M8 7.5 12 3.5l4 4M6 11.5H5v9h14v-9h-1" />);
/** A needle and thread: anything the AI stylist does. */
export const StylistIcon = icon(<><path d="M4 20 15.6 8.4" /><circle cx="17.4" cy="6.6" r="2.6" /><path d="M19.4 8.3c2 3.4-3.6 3.6-3.4 6.4.2 2.6 3.5 1.6 3 4-.4 1.8-3 1.7-4.5.8" /></>);

export function StarIcon({ filled = false, className = "size-5" }: { filled?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinejoin="round"
      aria-hidden
      className={`shrink-0 ${className}`}
    >
      <path d="m12 3.8 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8L12 3.8Z" />
    </svg>
  );
}
