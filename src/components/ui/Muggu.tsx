interface MugguProps {
  className?: string;
}

const positions = [30, 65, 100, 135, 170];

export default function Muggu({ className }: MugguProps) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden="true"
    >
      <circle cx="100" cy="100" r="46" />
      <circle cx="100" cy="100" r="72" />
      {positions.flatMap((y) =>
        positions.map((x) => (
          <path
            key={`${x}-${y}`}
            d="M0-15 15 0 0 15-15 0Z"
            transform={`translate(${x} ${y})`}
          />
        )),
      )}
      {[
        [100, 100],
        [65, 100],
        [135, 100],
        [100, 65],
        [100, 135],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2" fill="currentColor" />
      ))}
    </svg>
  );
}
