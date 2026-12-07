import Image from "next/image";

type BrandLogoProps = {
  width?: number;
  priority?: boolean;
};

export function BrandLogo({ width = 150, priority = false }: BrandLogoProps) {
  return (
    <span className="relative inline-block shrink-0 overflow-hidden leading-none" style={{ width, aspectRatio: "1960 / 500" }}>
      <Image
        src="/logo-transparent.png"
        alt="Teladoc"
        width={2048}
        height={768}
        priority={priority}
        style={{ position: "absolute", top: "-27%", left: "-4.1%", width: "104.5%", height: "153.6%", maxWidth: "none" }}
      />
    </span>
  );
}
