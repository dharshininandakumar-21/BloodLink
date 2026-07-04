// ─── Geolocation Utilities ───

/**
 * Get current GPS position using browser Geolocation API
 * Returns { lat, lng } or throws error
 */
export const getCurrentPosition = () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(new Error(err.message)),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  });
};

/**
 * Watch position continuously — useful for live donor tracking
 * Returns watchId (use to clear with clearWatch)
 */
export const watchPosition = (onUpdate, onError) => {
  if (!navigator.geolocation) {
    onError(new Error('Geolocation not supported.'));
    return null;
  }
  return navigator.geolocation.watchPosition(
    (pos) => onUpdate({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
    (err) => onError(new Error(err.message)),
    { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
  );
};

export const clearWatch = (watchId) => {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
};

/**
 * Calculate distance (km) between two coords using Haversine formula
 */
export const getDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/**
 * Estimate travel time in minutes given distance (km)
 * Assumes 30 km/h average city speed (typical Indian urban traffic)
 */
export const estimateETA = (distanceKm) => {
  if (distanceKm === null || distanceKm === undefined || isNaN(distanceKm)) return null;
  const AVG_SPEED_KMH = 30;
  const minutes = Math.ceil((distanceKm / AVG_SPEED_KMH) * 60);
  return Math.max(minutes, 1); // never show 0 min while still en route
};

/**
 * Alias kept for components that import `getETA` — this was previously
 * missing from this file's exports, which silently broke the live ETA
 * calculation on the tracking page (calling an undefined function threw
 * inside the socket location handler, so `eta` state never updated).
 */
export const getETA = estimateETA;

/**
 * Format time ago string
 */
export const timeAgo = (dateStr) => {
  const seconds = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (seconds < 60)  return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

/**
 * Format date nicely
 */
export const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
};
