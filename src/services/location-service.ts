import {
  Coordinates,
  isValidCoordinates
} from '../utils/geo';

import { logger } from '../utils/logger';

export interface SavedLocation extends Coordinates {
  address?: string;
  updatedAt: string;
}

export interface UserLocationMemory {
  userId: string;
  current: SavedLocation | null;
  hostel: SavedLocation | null;
}

export class LocationService {
  private readonly store =
    new Map<string, UserLocationMemory>();

  /**
   * Saves or updates the user's current GPS location.
   */
  updateCurrentLocation(
    userId: string,
    location: Coordinates,
    address?: string
  ): UserLocationMemory {
    const validUserId =
      this.validateUserId(userId);

    this.validateLocation(location);

    const memory =
      this.store.get(validUserId) ||
      this.createEmptyMemory(validUserId);

    memory.current = {
      latitude: location.latitude,
      longitude: location.longitude,
      address,
      updatedAt: new Date().toISOString()
    };

    this.store.set(validUserId, memory);

    logger.debug(
      `Current location updated for ${validUserId}`
    );

    return this.cloneMemory(memory);
  }

  /**
   * Compatibility alias.
   */
  updateLocation(
    userId: string,
    location: Coordinates,
    address?: string
  ): UserLocationMemory {
    return this.updateCurrentLocation(
      userId,
      location,
      address
    );
  }

  /**
   * Compatibility alias.
   */
  setCurrentLocation(
    userId: string,
    location: Coordinates,
    address?: string
  ): UserLocationMemory {
    return this.updateCurrentLocation(
      userId,
      location,
      address
    );
  }

  /**
   * Saves the user's hostel location.
   */
  setHostelLocation(
    userId: string,
    location: Coordinates,
    address?: string
  ): UserLocationMemory {
    const validUserId =
      this.validateUserId(userId);

    this.validateLocation(location);

    const memory =
      this.store.get(validUserId) ||
      this.createEmptyMemory(validUserId);

    memory.hostel = {
      latitude: location.latitude,
      longitude: location.longitude,
      address,
      updatedAt: new Date().toISOString()
    };

    this.store.set(validUserId, memory);

    logger.debug(
      `Hostel location updated for ${validUserId}`
    );

    return this.cloneMemory(memory);
  }

  /**
   * Returns current and hostel locations.
   */
  getLocations(
    userId: string
  ): UserLocationMemory {
    const validUserId =
      this.validateUserId(userId);

    const memory =
      this.store.get(validUserId) ||
      this.createEmptyMemory(validUserId);

    return this.cloneMemory(memory);
  }

  /**
   * Returns current location first.
   * Hostel location is used as a fallback.
   */
  getLocation(
    userId: string
  ): SavedLocation | null {
    const locations =
      this.getLocations(userId);

    return (
      locations.current ||
      locations.hostel
    );
  }

  getUserLocation(
    userId: string
  ): SavedLocation | null {
    return this.getLocation(userId);
  }

  getCurrentLocation(
    userId: string
  ): SavedLocation | null {
    return this.getLocations(userId).current;
  }

  getHostelLocation(
    userId: string
  ): SavedLocation | null {
    return this.getLocations(userId).hostel;
  }

  clearLocation(
    userId: string
  ): boolean {
    const validUserId =
      this.validateUserId(userId);

    return this.store.delete(validUserId);
  }

  private createEmptyMemory(
    userId: string
  ): UserLocationMemory {
    return {
      userId,
      current: null,
      hostel: null
    };
  }

  private cloneMemory(
    memory: UserLocationMemory
  ): UserLocationMemory {
    return {
      userId: memory.userId,

      current: memory.current
        ? { ...memory.current }
        : null,

      hostel: memory.hostel
        ? { ...memory.hostel }
        : null
    };
  }

  private validateUserId(
    userId: string
  ): string {
    const validUserId =
      userId?.trim();

    if (!validUserId) {
      throw new Error(
        'User ID is required.'
      );
    }

    return validUserId;
  }

  private validateLocation(
    location: Coordinates
  ): void {
    if (
      !location ||
      !isValidCoordinates(location)
    ) {
      throw new Error(
        'Valid latitude and longitude are required.'
      );
    }
  }
}