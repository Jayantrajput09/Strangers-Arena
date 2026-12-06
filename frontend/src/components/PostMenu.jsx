import { useEffect, useRef, useState } from "react";

function PostMenu({
  isOwner,
  onDelete,
  onCopyLink,
  onShare,
  onReport,
  onSave,
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;

    const onClick = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };

    window.addEventListener("mousedown", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const fire = (fn) => {
    setOpen(false);
    fn?.();
  };

  return (
    <div className="post-menu" ref={ref}>
      <button
        type="button"
        className="ig-post-more"
        onClick={() => setOpen((v) => !v)}
        aria-label="More options"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        ⋯
      </button>

      {open && (
        <div className="post-menu-dropdown" role="menu">
          <button
            type="button"
            className="post-menu-item danger"
            onClick={() => fire(onReport)}
          >
            🚫 Report
          </button>

          <button
            type="button"
            className="post-menu-item"
            onClick={() => fire(onCopyLink)}
          >
            🔗 Copy link
          </button>

          <button
            type="button"
            className="post-menu-item"
            onClick={() => fire(onShare)}
          >
            📤 Share to…
          </button>

          <button
            type="button"
            className="post-menu-item"
            onClick={() => fire(onSave)}
          >
            🔖 Save
          </button>

          {isOwner && (
            <>
              <div className="post-menu-sep" />
              <button
                type="button"
                className="post-menu-item danger"
                onClick={() => {
                  if (window.confirm("Delete this post?")) {
                    setOpen(false);
                    onDelete?.();
                  }
                }}
              >
                🗑 Delete
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default PostMenu;