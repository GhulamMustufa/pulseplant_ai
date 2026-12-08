import Image from "next/image";

export function BrandLogo({
  size = 32,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src="/pulseplant-logo.png"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={className}
      priority
    />
  );
}
