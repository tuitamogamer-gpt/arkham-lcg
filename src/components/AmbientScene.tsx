import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Pause, Play } from "@phosphor-icons/react";
import type { MotionPreference } from "./Motion";

const Playback = createContext<{
  enabled: boolean;
  obscured: boolean;
  paused: boolean;
  toggle: () => void;
} | null>(null);

// Pause follows the reader between the cover and both pages, including replay.
export function ScenePlayback({
  motion,
  obscured,
  children,
}: {
  motion: MotionPreference;
  obscured: boolean;
  children: ReactNode;
}) {
  const [paused, setPaused] = useState(false);
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (
      navigator as Navigator & {
        connection?: EventTarget & { saveData?: boolean };
      }
    ).connection;
    const sync = () => {
      setEnabled(!query.matches && !connection?.saveData);
    };
    sync();
    query.addEventListener("change", sync);
    connection?.addEventListener?.("change", sync);
    return () => {
      query.removeEventListener("change", sync);
      connection?.removeEventListener?.("change", sync);
    };
  }, []);
  return (
    <Playback
      value={{
        enabled: motion === "full" && enabled,
        obscured,
        paused,
        toggle: () => setPaused((value) => !value),
      }}
    >
      {children}
    </Playback>
  );
}

export function AmbientScene({
  scene,
}: {
  scene: "midnight" | "flood" | "study";
}) {
  const playback = useContext(Playback)!;
  const { paused, enabled, obscured } = playback;
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const active = enabled && !failed;
  const src = "/art/chronicle/" + scene;

  useEffect(() => {
    const node = video.current;
    if (!active || !node || paused || obscured) return;
    let visible = false;
    let disposed = false;
    const sync = () => {
      if (disposed) return;
      if (visible && !document.hidden) {
        void node.play().catch((error) => {
          if (!disposed && error.name !== "AbortError") setFailed(true);
        });
      } else node.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(node);
    document.addEventListener("visibilitychange", sync);
    return () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      node.pause();
    };
  }, [active, paused, obscured]);

  const label = paused
    ? "Play background animation"
    : "Pause background animation";
  return (
    <>
      <div className="cover-scene" aria-hidden="true">
        <img fetchPriority="high" alt="" src={src + ".webp"} />
        {active && (
          <video
            ref={video}
            src={src + ".mp4"}
            preload="none"
            poster={src + ".webp"}
            muted
            loop
            playsInline
            disablePictureInPicture
            onPlaying={() => setReady(true)}
            onError={() => setFailed(true)}
          />
        )}
      </div>
      {active && (ready || paused) && (
        <button
          className="cover-pause"
          onClick={playback.toggle}
          aria-label={label}
          title={label}
        >
          {paused ? <Play weight="fill" /> : <Pause weight="fill" />}
        </button>
      )}
    </>
  );
}
