import { useState } from "react";

/**
 * Universal avatar.
 * - If `src` is provided → renders the image.
 * - Otherwise → renders `initials`.
 * - Handles broken image URLs gracefully (falls back to initials).
 * - Sizes: xs (28), sm (40), md (52), lg (72), xl (92)
 * - Shape: "square" | "round"
 */
function Avatar({
  src,
  initials = "?",
  alt = "",
  size = "md",
  shape = "square",
  className = "",
}) {
  const [imgError, setImgError] = useState(false);

  const showImage = src && !imgError;

  const classes = [
    "avatar",
    `avatar-${size}`,
    `avatar-${shape}`,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes} aria-hidden={!alt}>
      {showImage ? (
        <img
          src={src}
          alt={alt}
          onError={() => setImgError(true)}
          loading="lazy"
          draggable={false}
        />
      ) : (
        <span className="avatar-initials">{initials}</span>
      )}
    </div>
  );
}

export default Avatar;