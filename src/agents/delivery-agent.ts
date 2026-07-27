import {
  Coordinates,
  haversineDistanceKm,
  interpolateCoordinates
} from '../utils/geo';

import { logger } from '../utils/logger';

import {
  broadcast
} from '../services/socket-service';

export interface DeliveryTrackingInput {
  orderId: string;
  userId: string;
  restaurantName?: string;

  /**
   * Names used by newer code.
   */
  restaurantCoordinates?: Coordinates;
  customerCoordinates?: Coordinates;

  /**
   * Names currently used by your automation-agent.ts.
   */
  from?: Coordinates;
  to?: Coordinates;

  updateIntervalMs?: number;
  totalSteps?: number;
}

export interface DeliveryProgress {
  orderId: string;
  userId: string;
  restaurantName?: string;

  latitude: number;
  longitude: number;

  progressPercentage: number;
  remainingKm: number;
  delivered: boolean;
}

export class DeliveryAgent {
  private readonly activeDeliveries =
    new Map<string, NodeJS.Timeout>();

  /**
   * Starts simulated delivery movement.
   */
  async startDelivery(
    input: DeliveryTrackingInput
  ): Promise<void> {
    const start =
      input.restaurantCoordinates ||
      input.from;

    const destination =
      input.customerCoordinates ||
      input.to;

    this.validateInput(
      input,
      start,
      destination
    );

    this.stopDelivery(input.orderId);

    const totalSteps = Math.max(
      5,
      input.totalSteps ?? 20
    );

    const updateIntervalMs = Math.max(
      500,
      input.updateIntervalMs ?? 2000
    );

    let currentStep = 0;

    logger.info(
      `Delivery Agent started tracking order ${input.orderId}`
    );

    this.emitProgress(
      input,
      start as Coordinates,
      destination as Coordinates,
      currentStep,
      totalSteps
    );

    const timer = setInterval(() => {
      currentStep += 1;

      this.emitProgress(
        input,
        start as Coordinates,
        destination as Coordinates,
        currentStep,
        totalSteps
      );

      if (currentStep >= totalSteps) {
        this.stopDelivery(
          input.orderId
        );

        logger.info(
          `Delivery Agent completed order ${input.orderId}`
        );
      }
    }, updateIntervalMs);

    this.activeDeliveries.set(
      input.orderId,
      timer
    );
  }

  /**
   * Method currently called by automation-agent.ts.
   */
  async simulateDelivery(
    input: DeliveryTrackingInput
  ): Promise<void> {
    return this.startDelivery(input);
  }

  async startTracking(
    input: DeliveryTrackingInput
  ): Promise<void> {
    return this.startDelivery(input);
  }

  async trackDelivery(
    input: DeliveryTrackingInput
  ): Promise<void> {
    return this.startDelivery(input);
  }

  stopDelivery(
    orderId: string
  ): void {
    const timer =
      this.activeDeliveries.get(orderId);

    if (!timer) {
      return;
    }

    clearInterval(timer);

    this.activeDeliveries.delete(
      orderId
    );
  }

  stopTracking(
    orderId: string
  ): void {
    this.stopDelivery(orderId);
  }

  isTracking(
    orderId: string
  ): boolean {
    return this.activeDeliveries.has(
      orderId
    );
  }

  private emitProgress(
    input: DeliveryTrackingInput,
    start: Coordinates,
    destination: Coordinates,
    currentStep: number,
    totalSteps: number
  ): void {
    const progress = Math.min(
      1,
      currentStep / totalSteps
    );

    const coordinates =
      interpolateCoordinates(
        start,
        destination,
        progress
      );

    const remainingKm =
      haversineDistanceKm(
        coordinates,
        destination
      );

    const payload: DeliveryProgress = {
      orderId: input.orderId,
      userId: input.userId,

      restaurantName:
        input.restaurantName,

      latitude: Number(
        coordinates.latitude.toFixed(6)
      ),

      longitude: Number(
        coordinates.longitude.toFixed(6)
      ),

      progressPercentage:
        Math.round(progress * 100),

      remainingKm,

      delivered:
        progress >= 1
    };

    broadcast(
      'delivery_progress',
      payload
    );
  }

  private validateInput(
    input: DeliveryTrackingInput,
    start?: Coordinates,
    destination?: Coordinates
  ): void {
    if (!input?.orderId?.trim()) {
      throw new Error(
        'Order ID is required for delivery tracking.'
      );
    }

    if (!input.userId?.trim()) {
      throw new Error(
        'User ID is required for delivery tracking.'
      );
    }

    if (!start) {
      throw new Error(
        'Restaurant coordinates are required.'
      );
    }

    if (!destination) {
      throw new Error(
        'Customer coordinates are required.'
      );
    }
  }
}