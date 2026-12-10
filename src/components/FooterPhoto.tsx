/**
 * The sheep peeking over a ledge, lined up so the ledge in the picture sits on the footer's
 * divider line. Place it inside a `relative` box whose bottom edge is that line; it reaches out
 * to the right edge of the screen, and its left, top and bottom fade into the footer's background.
 */

// The ledge is 78.6% of the way down the picture (500 of its 636 pixels).
const LEDGE = 0.786;

export default function FooterPhoto() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/footer-sheep.png"
      alt=""
      aria-hidden="true"
      className="absolute pointer-events-none max-w-none w-auto h-[var(--sheep-h)] [--sheep-h:200px] sm:[--sheep-h:300px] lg:[--sheep-h:470px] right-[calc(50%-50vw)] [mask-image:linear-gradient(to_right,transparent,#000_45%),linear-gradient(to_bottom,transparent,#000_30%,#000_80%,transparent)] [mask-composite:intersect] [-webkit-mask-composite:source-in]"
      style={{ bottom: `calc(var(--sheep-h) * -${(1 - LEDGE).toFixed(3)})` }}
    />
  );
}
