import Image from "next/image";
import { Box } from "@mui/material";

type BrandLogoProps = {
  width?: number;
  priority?: boolean;
};

export function BrandLogo({ width = 150, priority = false }: BrandLogoProps) {
  return (
    <Box
      component="span"
      sx={{
        position: "relative",
        display: "inline-block",
        width,
        aspectRatio: "1960 / 500",
        overflow: "hidden",
        flexShrink: 0,
        lineHeight: 0,
      }}
    >
      <Image
        src="/logo-transparent.png"
        alt="Teladoc"
        width={2048}
        height={768}
        priority={priority}
        style={{
          position: "absolute",
          top: "-27%",
          left: "-4.1%",
          width: "104.5%",
          height: "153.6%",
          maxWidth: "none",
        }}
      />
    </Box>
  );
}
