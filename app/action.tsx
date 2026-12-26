import { ButtonHTMLAttributes } from "react";

const icons = {
  share: "M12 15V4M8 8l4-4 4 4M5 12v7h14v-7",
  translate: "M4 5h8M8 3v2M10.5 5c-1 4-3.5 7-6.5 8.5M6 9c1.5 2.2 3.2 3.6 5.5 4.5M12.5 21l4-10 4 10M14 17.5h5",
  listen: "M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12",
  delete: "M4 7h16M10 4h4M6 7l1 13h10l1-13M10 11v5M14 11v5",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { icon: keyof typeof icons; label: string };

// An icon with its name under it, used on line cards.
export default function Action({ icon, label, className = "", ...rest }: Props) {
  return (
    <button type="button" className={`action ${className}`} {...rest}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={icons[icon]} />
      </svg>
      {label}
    </button>
  );
}
