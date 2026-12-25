const marqueeItems = [
  "FESTIVALS",
  "FRIENDSHIP",
  "CAMPUS LIFE",
  "TELUGU COMMUNITY",
  "KAMAND VALLEY",
];

export default function Marquee() {
  return (
    <div className="mqw bg-dark py-5 text-on-inverse" aria-hidden="true">
      <div className="mq flex w-max items-center">
        {[0, 1].map((copy) => (
          <div className="flex shrink-0 items-center" key={copy}>
            {marqueeItems.map((item) => (
              <span
                className="flex items-center whitespace-nowrap px-5 text-xs font-semibold tracking-widest sm:px-8 sm:text-sm"
                key={`${copy}-${item}`}
              >
                <span className="text-gold-text">{item}</span>
                <span className="ml-10 text-gold" aria-hidden="true">
                  ✦
                </span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
