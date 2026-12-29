import { ButtonHTMLAttributes } from "react";

export const icons = {
  camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01",
  mic: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4",
  send: "M5 12h14M13 6l6 6-6 6",
  shuffle: "M4 7h4l8 10h4M4 17h4l2.5-3M13.5 10L16 7h4M18 5l2 2-2 2M18 15l2 2-2 2",
  flame: "M12 3c1 4 6 5 6 11a6 6 0 0 1-12 0c0-2 1-4 3-5 0 2 1 3 2 3 1-3-1-5 1-9z",
  book: "M5 4h9a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4zM5 16a4 4 0 0 1 4-4h9",
  star: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6-4.5-4.1 6-.7z",
  quote: "M7 7h4v6a4 4 0 0 1-4 4M15 7h4v6a4 4 0 0 1-4 4",
  moon: "M20 14a8 8 0 1 1-9-11 6 6 0 0 0 9 11z",
  lock: "M7 11h10v9H7zM9 11V8a3 3 0 0 1 6 0v3",
  chevron: "M9 6l6 6-6 6",
  suggest: "M11 4l1.8 5.2L18 11l-5.2 1.8L11 18l-1.8-5.2L4 11l5.2-1.8zM19 3v4M17 5h4",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  copied: "M5 12l5 5 9-10",
  download: "M12 4v11M8 11l4 4 4-4M5 19h14",
  close: "M6 6l12 12M18 6L6 18",
  share: "M12 15V4M8 8l4-4 4 4M5 12v7h14v-7",
  translate: "M4 5h8M8 3v2M10.5 5c-1 4-3.5 7-6.5 8.5M6 9c1.5 2.2 3.2 3.6 5.5 4.5M12.5 21l4-10 4 10M14 17.5h5",
  listen: "M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12",
  stop: "M7 7h10v10H7z",
  later: "M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8v4l3 2",
  more: "M12 5h.01M12 12h.01M12 19h.01",
  edit: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4",
  delete: "M4 7h16M10 4h4M6 7l1 13h10l1-13M10 11v5M14 11v5",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { icon: keyof typeof icons; label: string };

export function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}

// An icon with its name, used in line card menus and the share dialog.
export default function Action({ icon, label, className = "", ...rest }: Props) {
  return (
    <button type="button" className={`action ${className}`} {...rest}>
      <Icon name={icon} />
      {label}
    </button>
  );
}
