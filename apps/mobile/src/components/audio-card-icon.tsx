import PauseCustom from "../../../../public/icons/pause-custom.svg";
import PlayCustom from "../../../../public/icons/play-custom.svg";

export function AudioCardIcon({
  name,
  size,
  color,
}: {
  name: "play" | "pause";
  size: number;
  color: string;
}) {
  const Icon = name === "pause" ? PauseCustom : PlayCustom;

  return <Icon fill={color} height={size} width={size} />;
}
