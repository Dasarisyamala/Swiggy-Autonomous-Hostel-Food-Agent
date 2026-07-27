export interface Coordinates {
  latitude: number;
  longitude: number;
}

/**
 * Checks whether latitude and longitude values are valid.
 */
export function isValidCoordinates(
  coordinates: Coordinates
): boolean {
  return (
    Number.isFinite(coordinates.latitude) &&
    Number.isFinite(coordinates.longitude) &&
    coordinates.latitude >= -90 &&
    coordinates.latitude <= 90 &&
    coordinates.longitude >= -180 &&
    coordinates.longitude <= 180
  );
}

/**
 * Calculates the distance between two locations using
 * the Haversine formula.
 *
 * Result is returned in kilometres.
 */
export function haversineDistanceKm(
  first: Coordinates,
  second: Coordinates
): number {
  if (!isValidCoordinates(first)) {
    throw new Error('Invalid first coordinates.');
  }

  if (!isValidCoordinates(second)) {
    throw new Error('Invalid second coordinates.');
  }

  const earthRadiusKm = 6371;

  const latitudeDifference = toRadians(
    second.latitude - first.latitude
  );

  const longitudeDifference = toRadians(
    second.longitude - first.longitude
  );

  const firstLatitude = toRadians(first.latitude);
  const secondLatitude = toRadians(second.latitude);

  const haversineValue =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(firstLatitude) *
      Math.cos(secondLatitude) *
      Math.sin(longitudeDifference / 2) ** 2;

  const angularDistance =
    2 *
    Math.atan2(
      Math.sqrt(haversineValue),
      Math.sqrt(1 - haversineValue)
    );

  return Number(
    (earthRadiusKm * angularDistance).toFixed(2)
  );
}

/**
 * Produces a simple delivery-time estimate.
 *
 * Includes preparation time and travelling time.
 */
export function estimateDeliveryMinutes(
  distanceKm: number,
  preparationMinutes = 10,
  averageSpeedKmPerHour = 22
): number {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    return preparationMinutes;
  }

  const travelMinutes =
    (distanceKm / averageSpeedKmPerHour) * 60;

  return Math.max(
    preparationMinutes,
    Math.ceil(preparationMinutes + travelMinutes)
  );
}

/**
 * Produces an intermediate point between the restaurant
 * and the customer's location.
 *
 * progress:
 * 0   = restaurant
 * 0.5 = halfway
 * 1   = customer
 */
export function interpolateCoordinates(
  start: Coordinates,
  end: Coordinates,
  progress: number
): Coordinates {
  const safeProgress = Math.min(
    1,
    Math.max(0, progress)
  );

  return {
    latitude:
      start.latitude +
      (end.latitude - start.latitude) * safeProgress,

    longitude:
      start.longitude +
      (end.longitude - start.longitude) * safeProgress
  };
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}