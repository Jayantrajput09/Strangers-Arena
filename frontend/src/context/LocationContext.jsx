import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getCurrentPosition } from "../utils/geo";

const LocationContext = createContext(null);
const STORAGE_KEY = "stranger-arena-location";

const DEMO_FALLBACK = { lat: 12.9716, lng: 77.5946 }; // Bengaluru

function loadStored() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function LocationProvider({ children }) {
  const [coords, setCoords] = useState(loadStored);
  const [status, setStatus] = useState(loadStored() ? "granted" : "idle");
  const [error, setError] = useState(null);
  const [usingDemo, setUsingDemo] = useState(false);

  /* Persist coordinates */
  useEffect(() => {
    if (!coords) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(coords));
    } catch {
      /* noop */
    }
  }, [coords]);

  const request = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const next = await getCurrentPosition();
      setCoords(next);
      setUsingDemo(false);
      setStatus("granted");
      return next;
    } catch (err) {
      setError(err.message || "Location unavailable.");
      setStatus("denied");
      return null;
    }
  }, []);

  const useDemoLocation = useCallback(() => {
    setCoords(DEMO_FALLBACK);
    setUsingDemo(true);
    setStatus("granted");
    setError(null);
  }, []);

  const clearLocation = useCallback(() => {
    setCoords(null);
    setUsingDemo(false);
    setStatus("idle");
    setError(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* noop */
    }
  }, []);

  const value = useMemo(
    () => ({
      coords,
      status,
      error,
      usingDemo,
      request,
      useDemoLocation,
      clearLocation,
    }),
    [coords, status, error, usingDemo, request, useDemoLocation, clearLocation]
  );

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error("useLocation must be used inside <LocationProvider>.");
  }
  return ctx;
}