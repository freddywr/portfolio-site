/** The player's icons: square ends and 2px lines, like the menu icon and the cross. Drawn on a 20px square, starting at its left edge. */
const paths = {
  play: <path d="M0 1l17 9-17 9z" fill="currentColor" stroke="none" />,
  pause: <path d="M0 1h5v18H0zM11 1h5v18h-5z" fill="currentColor" stroke="none" />,
  sound: <path d="M1 7h4l5-4.5v15L5 13H1zM13 7a4.2 4.2 0 0 1 0 6M15.5 3.8a8.8 8.8 0 0 1 0 12.4" />,
  muted: <path d="M1 7h4l5-4.5v15L5 13H1zM13 7l6 6M19 7l-6 6" />,
  full: <path d="M1 7V1h6M13 1h6v6M19 13v6h-6M7 19H1v-6" />,
  back: <path d="M14 1.5L5.5 10l8.5 8.5" />,
  on: <path d="M6 1.5l8.5 8.5L6 18.5" />,
  small: <path d="M7 1v6H1M13 1v6h6M13 19v-6h6M7 19v-6H1" />,
};

export function PlayerIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeMiterlimit="10" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}
