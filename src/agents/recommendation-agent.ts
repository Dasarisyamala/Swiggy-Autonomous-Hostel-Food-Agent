import {
  Coordinates,
  estimateDeliveryMinutes,
  haversineDistanceKm
} from '../utils/geo';

export interface MenuItem {
  name: string;
  price: number;
  vegetarian?: boolean;
  image_url?: string;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisines: string[];
  rating: number;

  delivery_time: number;
  preparation_time: number;
  delivery_fee: number;

  average_cost: number;
  average_cost_for_two: number;
  price_for_one: number;

  latitude: number;
  longitude: number;

  recommended_items: MenuItem[];

  distance_km?: number;

  estimated_delivery_minutes?: number;

  value_score?: number;
}

export interface RecommendationRequest {
  cuisine?: string;
  budget?: number;
  origin?: Coordinates;
  radiusKm?: number;
}

export interface GenerateRecommendationRequest {
  cuisine?: string;
  budget?: number;
  userId?: string;
  location?: Coordinates;
  radiusKm?: number;
}

export interface GenerateRecommendationResponse {
  recommendations: Restaurant[];
}

export class RecommendationAgent {
  private readonly restaurants: Restaurant[] = [
    {
      id: 'restaurant-1',
      name: 'Paradise Biryani',
      cuisines: [
        'Biryani',
        'Indian',
        'Hyderabadi'
      ],
      rating: 4.5,
      delivery_time: 28,
      preparation_time: 15,
      delivery_fee: 35,
      average_cost: 220,
      average_cost_for_two: 440,
      price_for_one: 220,
      latitude: 17.4215,
      longitude: 78.4684,
      recommended_items: [
        {
  name: 'Chicken Dum Biryani',
  price: 210,
  image_url: '/images/food/chicken-biryani.jpg'
},
        {
          name: 'Veg Biryani',
          price: 160,
          vegetarian: true
        },
        {
          name: 'Double Ka Meetha',
          price: 90,
          vegetarian: true
        }
      ]
    },
    {
      id: 'restaurant-2',
      name: 'Behrouz Biryani',
      cuisines: [
        'Biryani',
        'Mughlai',
        'North Indian'
      ],
      rating: 4.4,
      delivery_time: 32,
      preparation_time: 18,
      delivery_fee: 40,
      average_cost: 260,
      average_cost_for_two: 520,
      price_for_one: 260,
      latitude: 17.4188,
      longitude: 78.4742,
      recommended_items: [
        {
          name: 'Chicken Biryani',
          price: 280
        },
        {
          name: 'Paneer Biryani',
          price: 230,
          vegetarian: true
        },
        {
          name: 'Gulab Jamun',
          price: 80,
          vegetarian: true
        }
      ]
    },
    {
      id: 'restaurant-3',
      name: "Domino's Pizza",
      cuisines: [
        'Pizza',
        'Italian',
        'Fast Food'
      ],
      rating: 4.3,
      delivery_time: 24,
      preparation_time: 12,
      delivery_fee: 30,
      average_cost: 210,
      average_cost_for_two: 420,
      price_for_one: 210,
      latitude: 17.4252,
      longitude: 78.4661,
      recommended_items: [
        {
          name: 'Farmhouse Pizza',
          price: 249,
          vegetarian: true
        },
        {
          name:
            'Pepper Barbecue Chicken Pizza',
          price: 299
        },
        {
          name: 'Garlic Bread',
          price: 109,
          vegetarian: true
        }
      ]
    },
    {
      id: 'restaurant-4',
      name: 'KFC',
      cuisines: [
        'Chicken',
        'Burgers',
        'Fast Food'
      ],
      rating: 4.2,
      delivery_time: 22,
      preparation_time: 10,
      delivery_fee: 30,
      average_cost: 240,
      average_cost_for_two: 480,
      price_for_one: 240,
      latitude: 17.4167,
      longitude: 78.4695,
      recommended_items: [
        {
          name: 'Chicken Zinger Burger',
          price: 199
        },
        {
          name: 'Hot and Crispy Chicken',
          price: 249
        },
        {
          name: 'French Fries',
          price: 99,
          vegetarian: true
        }
      ]
    },
    {
      id: 'restaurant-5',
      name: 'Chinese Wok',
      cuisines: [
        'Chinese',
        'Asian',
        'Noodles'
      ],
      rating: 4.1,
      delivery_time: 27,
      preparation_time: 14,
      delivery_fee: 25,
      average_cost: 180,
      average_cost_for_two: 360,
      price_for_one: 180,
      latitude: 17.4236,
      longitude: 78.4782,
      recommended_items: [
        {
          name:
            'Chicken Hakka Noodles',
          price: 190
        },
        {
          name: 'Veg Fried Rice',
          price: 150,
          vegetarian: true
        },
        {
          name: 'Chilli Chicken',
          price: 220
        }
      ]
    },
    {
      id: 'restaurant-6',
      name: 'Subway',
      cuisines: [
        'Healthy',
        'Sandwiches',
        'Fast Food'
      ],
      rating: 4.2,
      delivery_time: 20,
      preparation_time: 8,
      delivery_fee: 25,
      average_cost: 190,
      average_cost_for_two: 380,
      price_for_one: 190,
      latitude: 17.4139,
      longitude: 78.4726,
      recommended_items: [
        {
          name:
            'Chicken Teriyaki Sub',
          price: 219
        },
        {
          name: 'Veggie Delite Sub',
          price: 159,
          vegetarian: true
        },
        {
          name: 'Paneer Tikka Sub',
          price: 199,
          vegetarian: true
        }
      ]
    },
    {
      id: 'restaurant-7',
      name: 'Sri Udupi Grand',
      cuisines: [
        'South Indian',
        'Breakfast',
        'Vegetarian'
      ],
      rating: 4.3,
      delivery_time: 18,
      preparation_time: 8,
      delivery_fee: 20,
      average_cost: 120,
      average_cost_for_two: 240,
      price_for_one: 120,
      latitude: 17.4191,
      longitude: 78.4648,
      recommended_items: [
        {
          name: 'Masala Dosa',
          price: 90,
          vegetarian: true
        },
        {
          name: 'Idli Vada',
          price: 75,
          vegetarian: true
        },
        {
          name: 'South Indian Meals',
          price: 140,
          vegetarian: true
        }
      ]
    },
    {
      id: 'restaurant-8',
      name: 'Burger King',
      cuisines: [
        'Burgers',
        'Fast Food',
        'American'
      ],
      rating: 4.1,
      delivery_time: 23,
      preparation_time: 10,
      delivery_fee: 30,
      average_cost: 180,
      average_cost_for_two: 360,
      price_for_one: 180,
      latitude: 17.4278,
      longitude: 78.4711,
      recommended_items: [
        {
          name: 'Chicken Whopper',
          price: 199
        },
        {
          name: 'Veg Whopper',
          price: 179,
          vegetarian: true
        },
        {
          name: 'Crispy Veg Burger',
          price: 89,
          vegetarian: true
        }
      ]
    },
    {
      id: 'restaurant-9',
      name: 'Cream Stone',
      cuisines: [
        'Ice Cream',
        'Desserts',
        'Beverages'
      ],
      rating: 4.5,
      delivery_time: 19,
      preparation_time: 7,
      delivery_fee: 25,
      average_cost: 170,
      average_cost_for_two: 340,
      price_for_one: 170,
      latitude: 17.4118,
      longitude: 78.4672,
      recommended_items: [
        {
          name: 'Chocolate Overdose',
          price: 190,
          vegetarian: true
        },
        {
          name: 'Fruit Exotica',
          price: 180,
          vegetarian: true
        },
        {
          name: 'Nutty Crunch',
          price: 170,
          vegetarian: true
        }
      ]
    },
    {
      id: 'restaurant-10',
      name: 'The Protein Kitchen',
      cuisines: [
        'Healthy',
        'High Protein',
        'Salads'
      ],
      rating: 4.4,
      delivery_time: 26,
      preparation_time: 13,
      delivery_fee: 35,
      average_cost: 230,
      average_cost_for_two: 460,
      price_for_one: 230,
      latitude: 17.4292,
      longitude: 78.4768,
      recommended_items: [
        {
          name:
            'Grilled Chicken Protein Bowl',
          price: 260
        },
        {
          name: 'Paneer Protein Bowl',
          price: 230,
          vegetarian: true
        },
        {
          name: 'Sprouts Salad',
          price: 150,
          vegetarian: true
        }
      ]
    }
  ];

  /**
   * Object parameter version.
   */
  async getRecommendations(
    request: RecommendationRequest
  ): Promise<Restaurant[]>;

  /**
   * Separate parameters version.
   */
  async getRecommendations(
    cuisine: string,
    budget?: number,
    origin?: Coordinates,
    radiusKm?: number
  ): Promise<Restaurant[]>;

  async getRecommendations(
    requestOrCuisine:
      | RecommendationRequest
      | string,
    budget =
      Number.MAX_SAFE_INTEGER,
    origin?: Coordinates,
    radiusKm = 10
  ): Promise<Restaurant[]> {
    const request: RecommendationRequest =
      typeof requestOrCuisine === 'string'
        ? {
            cuisine: requestOrCuisine,
            budget,
            origin,
            radiusKm
          }
        : requestOrCuisine || {};

    return this.createRecommendations(
      request
    );
  }

  /**
   * Method required by orchestrator-agent.ts.
   */
  async generateRecommendations(
    input: GenerateRecommendationRequest
  ): Promise<GenerateRecommendationResponse> {
    const recommendations =
      await this.getRecommendations({
        cuisine:
          input.cuisine || 'any',

        budget:
          input.budget ??
          Number.MAX_SAFE_INTEGER,

        origin:
          input.location,

        radiusKm:
          input.radiusKm ?? 10
      });

    return {
      recommendations
    };
  }

  async recommend(
    cuisine = 'any',
    budget =
      Number.MAX_SAFE_INTEGER,
    origin?: Coordinates,
    radiusKm = 10
  ): Promise<Restaurant[]> {
    return this.getRecommendations(
      cuisine,
      budget,
      origin,
      radiusKm
    );
  }

  async recommendRestaurants(
    cuisine = 'any',
    budget =
      Number.MAX_SAFE_INTEGER,
    origin?: Coordinates,
    radiusKm = 10
  ): Promise<Restaurant[]> {
    return this.getRecommendations(
      cuisine,
      budget,
      origin,
      radiusKm
    );
  }

  async execute(
    request: RecommendationRequest
  ): Promise<Restaurant[]>;

  async execute(
    cuisine: string,
    budget?: number,
    origin?: Coordinates,
    radiusKm?: number
  ): Promise<Restaurant[]>;

  async execute(
    requestOrCuisine:
      | RecommendationRequest
      | string,
    budget =
      Number.MAX_SAFE_INTEGER,
    origin?: Coordinates,
    radiusKm = 10
  ): Promise<Restaurant[]> {
    if (
      typeof requestOrCuisine ===
      'string'
    ) {
      return this.getRecommendations(
        requestOrCuisine,
        budget,
        origin,
        radiusKm
      );
    }

    return this.getRecommendations(
      requestOrCuisine
    );
  }

  findByName(
    restaurantName: string
  ): Restaurant | null {
    if (!restaurantName?.trim()) {
      return null;
    }

    const normalisedName =
      restaurantName
        .trim()
        .toLowerCase();

    return (
      this.restaurants.find(
        restaurant =>
          restaurant.name
            .trim()
            .toLowerCase() ===
          normalisedName
      ) || null
    );
  }

  getNearby(
    origin: Coordinates,
    radiusKm = 5
  ): Restaurant[] {
    if (
      !this.isValidCoordinates(origin)
    ) {
      return [];
    }

    const safeRadius =
      Number.isFinite(radiusKm) &&
      radiusKm > 0
        ? radiusKm
        : 5;

    return this.restaurants
      .map(restaurant =>
        this.addLocationDetails(
          restaurant,
          origin
        )
      )
      .filter(
        restaurant =>
          (
            restaurant.distance_km ??
            Infinity
          ) <= safeRadius
      )
      .sort(
        (first, second) =>
          (
            first.distance_km ??
            Infinity
          ) -
          (
            second.distance_km ??
            Infinity
          )
      );
  }

  getAllRestaurants(): Restaurant[] {
    return this.restaurants.map(
      restaurant =>
        this.cloneRestaurant(
          restaurant
        )
    );
  }

  private async createRecommendations(
    request: RecommendationRequest
  ): Promise<Restaurant[]> {
    const cuisine =
      this.normaliseCuisine(
        request.cuisine
      );

    const budget =
      this.normaliseBudget(
        request.budget
      );

    const radiusKm =
      Number.isFinite(
        request.radiusKm
      ) &&
      Number(request.radiusKm) > 0
        ? Number(request.radiusKm)
        : 10;

    let results =
      this.restaurants.map(
        restaurant =>
          this.cloneRestaurant(
            restaurant
          )
      );

    if (cuisine !== 'any') {
      results =
        results.filter(
          restaurant =>
            this.matchesCuisine(
              restaurant,
              cuisine
            )
        );
    }

    results =
      results.filter(
        restaurant =>
          this.hasAffordableItem(
            restaurant,
            budget
          )
      );

    if (
      request.origin &&
      this.isValidCoordinates(
        request.origin
      )
    ) {
      results = results
        .map(restaurant =>
          this.addLocationDetails(
            restaurant,
            request.origin as Coordinates
          )
        )
        .filter(
          restaurant =>
            (
              restaurant.distance_km ??
              Infinity
            ) <= radiusKm
        );
    }

    return results
      .map(restaurant => {
        const recommendation: Restaurant = {
          ...restaurant,

          recommended_items:
            restaurant
              .recommended_items
              .filter(
                item =>
                  item.price <= budget
              )
        };

        recommendation.value_score =
          this.calculateValueScore(
            recommendation,
            budget
          );

        return recommendation;
      })
      .sort(
        (first, second) =>
          (
            second.value_score ??
            0
          ) -
          (
            first.value_score ??
            0
          )
      );
  }

  private addLocationDetails(
    restaurant: Restaurant,
    origin: Coordinates
  ): Restaurant {
    const distanceKm =
      haversineDistanceKm(
        origin,
        {
          latitude:
            restaurant.latitude,

          longitude:
            restaurant.longitude
        }
      );

    return {
      ...restaurant,

      distance_km:
        distanceKm,

      estimated_delivery_minutes:
        estimateDeliveryMinutes(
          distanceKm,
          restaurant.preparation_time
        ),

      delivery_fee:
        this.calculateDeliveryFee(
          distanceKm
        )
    };
  }

  private calculateValueScore(
    restaurant: Restaurant,
    budget: number
  ): number {
    const ratingScore =
      restaurant.rating * 15;

    const cheapestItem =
      this.getCheapestItemPrice(
        restaurant
      );

    const affordabilityScore =
      cheapestItem <= budget
        ? Math.max(
            0,
            25 -
              (
                cheapestItem /
                Math.max(budget, 1)
              ) *
                10
          )
        : 0;

    const deliveryMinutes =
      restaurant
        .estimated_delivery_minutes ??
      restaurant.delivery_time;

    const deliveryScore =
      Math.max(
        0,
        20 -
          deliveryMinutes / 2
      );

    const distanceScore =
      restaurant.distance_km !==
      undefined
        ? Math.max(
            0,
            20 -
              restaurant
                .distance_km *
                3
          )
        : 10;

    const deliveryFeeScore =
      Math.max(
        0,
        10 -
          restaurant.delivery_fee /
            5
      );

    return Number(
      (
        ratingScore +
        affordabilityScore +
        deliveryScore +
        distanceScore +
        deliveryFeeScore
      ).toFixed(2)
    );
  }

  private hasAffordableItem(
    restaurant: Restaurant,
    budget: number
  ): boolean {
    if (
      budget ===
      Number.MAX_SAFE_INTEGER
    ) {
      return true;
    }

    return restaurant
      .recommended_items
      .some(
        item =>
          item.price <= budget
      );
  }

  private getCheapestItemPrice(
    restaurant: Restaurant
  ): number {
    if (
      restaurant
        .recommended_items
        .length === 0
    ) {
      return restaurant.price_for_one;
    }

    return Math.min(
      ...restaurant
        .recommended_items
        .map(item => item.price)
    );
  }

  private matchesCuisine(
    restaurant: Restaurant,
    requestedCuisine: string
  ): boolean {
    const requested =
      requestedCuisine
        .toLowerCase();

    if (
      restaurant.name
        .toLowerCase()
        .includes(requested)
    ) {
      return true;
    }

    return restaurant
      .cuisines
      .some(cuisine => {
        const available =
          cuisine.toLowerCase();

        return (
          available.includes(
            requested
          ) ||
          requested.includes(
            available
          )
        );
      });
  }

  private calculateDeliveryFee(
    distanceKm: number
  ): number {
    if (distanceKm <= 2) {
      return 20;
    }

    if (distanceKm <= 5) {
      return 35;
    }

    return 50;
  }

  private normaliseCuisine(
    cuisine?: string
  ): string {
    if (!cuisine?.trim()) {
      return 'any';
    }

    const normalised =
      cuisine
        .trim()
        .toLowerCase();

    const unspecifiedValues = [
      'any',
      'anything',
      'all',
      'food',
      'restaurant',
      'restaurants'
    ];

    return unspecifiedValues.includes(
      normalised
    )
      ? 'any'
      : normalised;
  }

  private normaliseBudget(
    budget?: number
  ): number {
    const numericBudget =
      Number(budget);

    if (
      !Number.isFinite(
        numericBudget
      ) ||
      numericBudget <= 0
    ) {
      return Number.MAX_SAFE_INTEGER;
    }

    return numericBudget;
  }

  private isValidCoordinates(
    coordinates?: Coordinates
  ): coordinates is Coordinates {
    if (!coordinates) {
      return false;
    }

    return (
      Number.isFinite(
        coordinates.latitude
      ) &&
      Number.isFinite(
        coordinates.longitude
      ) &&
      coordinates.latitude >= -90 &&
      coordinates.latitude <= 90 &&
      coordinates.longitude >= -180 &&
      coordinates.longitude <= 180
    );
  }

  private cloneRestaurant(
    restaurant: Restaurant
  ): Restaurant {
    return {
      ...restaurant,

      cuisines: [
        ...restaurant.cuisines
      ],

      recommended_items:
        restaurant
          .recommended_items
          .map(
            item => ({ ...item })
          )
    };
  }
}