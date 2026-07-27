export type OrderMode =
  | 'student_group'
  | 'college_event';

export interface FoodIntent {
  originalQuery: string;

  orderMode: OrderMode;

  eventName: string;
  eventDate: string;
  deliveryTime: string;
  venue: string;
  contactPerson: string;

  groupSize: number;

  budget: number;
  budgetPerPlate: number;

  vegCount: number;
  nonVegCount: number;
  specialDietCount: number;
  flexibleCount: number;

  dish: string;
  requestedDish: string | null;
  preferredRestaurant: string | null;

  cuisine: string;
  mealType: string;

  maxDeliveryMinutes: number | null;

  avoidRepeat: boolean;
  spicyPreference: boolean;
  cheapPreference: boolean;
}

export class IntentParser {
  parse(query: string): FoodIntent {
    const originalQuery = query.trim();

    /*
     * Normalize spelling variations:
     * dhum -> dum
     * biriyani -> biryani
     * restaurent -> restaurant
     * remove commas from numbers: ₹45,000 -> ₹45000
     */
    const lower = originalQuery
      .toLowerCase()
      .replace(/,/g, '')
      .replace(/\bdhum\b/g, 'dum')
      .replace(/\bbiriyani\b/g, 'biryani')
      .replace(/\brestaurent\b/g, 'restaurant');

    const preferredRestaurant =
      this.extractPreferredRestaurant(lower);

    // Query text stripped of preferred restaurant clause for cleaner dish extraction
    const queryWithoutRestaurant = preferredRestaurant
      ? lower.replace(new RegExp(`from\\s+${preferredRestaurant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'), '')
      : lower;

    const initialGroupSize =
      this.extractGroupSize(lower);

    const preferenceCounts =
      this.extractFoodPreferences(
        lower,
        initialGroupSize
      );

    const groupSize = Math.max(
      initialGroupSize,
      preferenceCounts.vegCount +
        preferenceCounts.nonVegCount,
      1
    );

    const specialDietCount =
      this.extractSpecialDietCount(lower);

    const budgetPerPlate =
      this.extractBudgetPerPlate(lower);

    const budget = this.extractBudget(
      lower,
      groupSize,
      budgetPerPlate
    );

    const flexibleCount = Math.max(
      0,
      groupSize -
        preferenceCounts.vegCount -
        preferenceCounts.nonVegCount
    );

    const orderMode =
      this.detectOrderMode(
        lower,
        groupSize
      );

    const extractedDishName =
      this.extractDish(queryWithoutRestaurant);

    const requestedDish =
      extractedDishName !== 'any' ? extractedDishName : null;

    return {
      originalQuery,

      orderMode,

      eventName:
        this.extractEventName(
          lower,
          orderMode
        ),

      eventDate:
        this.extractEventDate(lower),

      deliveryTime:
        this.extractScheduledDeliveryTime(
          lower
        ),

      venue:
        this.extractVenue(lower),

      contactPerson:
        this.extractContactPerson(lower),

      groupSize,

      budget,

      budgetPerPlate:
        budgetPerPlate > 0
          ? budgetPerPlate
          : Math.floor(
              budget / groupSize
            ),

      vegCount:
        preferenceCounts.vegCount,

      nonVegCount:
        preferenceCounts.nonVegCount,

      specialDietCount,

      flexibleCount,

      dish: extractedDishName,

      requestedDish,

      preferredRestaurant,

      cuisine:
        this.extractCuisine(lower),

      mealType:
        this.extractMealType(lower),

      maxDeliveryMinutes:
        this.extractDeliveryTime(lower),

      avoidRepeat:
        this.extractAvoidRepeat(lower),

      spicyPreference:
        /\b(spicy|hot|extra spice|masala)\b/.test(
          lower
        ),

      cheapPreference:
        /\b(cheap|affordable|low cost|budget friendly|economical)\b/.test(
          lower
        )
    };
  }

  private detectOrderMode(
    query: string,
    groupSize: number
  ): OrderMode {
    const collegeEventKeywords =
      /\b(event|annual day|seminar|workshop|conference|college function|placement drive|sports day|college fest|festival|catering|bulk order|hostel mess|mess food|college management|college programme|college program)\b/;

    if (
      groupSize >= 20 ||
      collegeEventKeywords.test(query)
    ) {
      return 'college_event';
    }

    return 'student_group';
  }

  private extractPreferredRestaurant(
    query: string
  ): string | null {
    const patterns = [
      /(?:get\s+.*?\s+)?(?:order\s+)?from\s+([a-z0-9\s&'-]+?)(?=\s+(?:under|below|less than|within|for|using|with|budget|per|each|max|mins|minutes|address|my\s+home|\b\d)|[.,!?]|$)/i,
      /(?:restaurant|restaurent)\s*:?\s*([a-z0-9\s&'-]+?)(?=\s+(?:under|below|less than|within|for|using|with|budget|per|each|max|mins|minutes|address|my\s+home|\b\d)|[.,!?]|$)/i,
      /at\s+([a-z0-9\s&'-]+?)(?=\s+(?:under|below|less than|within|for|using|with|budget|per|each|max|mins|minutes|address|my\s+home|\b\d)|[.,!?]|$)/i
    ];

    for (const pattern of patterns) {
      const match = query.match(pattern);
      if (match && match[1].trim().length > 0) {
        let restName = match[1].trim();
        restName = restName.replace(/\s+(restaurant|restaurent)$/i, '').trim();
        if (restName.length > 0) {
          return restName;
        }
      }
    }

    return null;
  }

  private extractGroupSize(
    query: string
  ): number {
    const patterns = [
      /(?:for|feeding|serves?)\s*(\d+)\s*(?:students?|people|persons?|friends?|members?|guests?|attendees?)/,

      /(\d+)\s*(?:students?|people|persons?|friends?|members?|guests?|attendees?)/,

      /(?:we are|there are|total of)\s*(\d+)/,

      /(?:dinner|lunch|breakfast|food|meal|snacks?)\s+for\s+(\d+)/,

      /(\d+)\s*(?:meals?|plates?)\b/
    ];

    for (const pattern of patterns) {
      const match = query.match(pattern);

      if (match) {
        return Math.max(
          1,
          Number.parseInt(
            match[1],
            10
          )
        );
      }
    }

    return 1;
  }

  private extractBudgetPerPlate(
    query: string
  ): number {
    const patterns = [
      /(?:₹|rs\.?|rupees?)\s*(\d{1,6})\s*(?:per|each)\s*(?:plate|person|head|meal)/,

      /(?:budget|cost)\s*(?:per|for each)\s*(?:plate|person|head|meal)\s*(?:is|of|:)?\s*(?:₹|rs\.?|rupees?)?\s*(\d{1,6})/,

      /(\d{1,6})\s*(?:rupees?)?\s*(?:per|each)\s*(?:plate|person|head|meal)/
    ];

    for (const pattern of patterns) {
      const match = query.match(pattern);

      if (match) {
        return Math.max(
          1,
          Number.parseInt(
            match[1],
            10
          )
        );
      }
    }

    return 0;
  }

  private extractBudget(
    query: string,
    groupSize: number,
    budgetPerPlate: number
  ): number {
    const totalBudgetPatterns = [
      /(?:total|overall)\s+budget\s*(?:is|of|:)?\s*(?:₹|rs\.?|rupees?)?\s*(\d{2,8})/,

      /budget\s*(?:is|of|:)?\s*(?:₹|rs\.?|rupees?)?\s*(\d{2,8})/,

      /(?:under|below|less than|max(?:imum)?)\s*(?:₹|rs\.?|rupees?)?\s*(\d{2,8})(?!\s*(?:minutes?|mins?|km|people|students))/,

      /within\s*(?:₹|rs\.?|rupees?)\s*(\d{2,8})/,

      /(?:₹|rs\.?|rupees?)\s*(\d{2,8})(?!\s*(?:per|each)\s*(?:plate|person|head|meal))/
    ];

    for (
      const pattern of totalBudgetPatterns
    ) {
      const match = query.match(pattern);

      if (match) {
        return Math.max(
          1,
          Number.parseInt(
            match[1],
            10
          )
        );
      }
    }

    if (budgetPerPlate > 0) {
      return budgetPerPlate *
        groupSize;
    }

    /*
     * Default estimated budget:
     * ₹200 per person.
     */
    return groupSize * 200;
  }

  private extractFoodPreferences(
    query: string,
    groupSize: number
  ): {
    vegCount: number;
    nonVegCount: number;
    flexibleCount: number;
  } {
    const vegPatterns = [
      /(\d+)\s*(?:students?|people|persons?|friends?|guests?|meals?|plates?)?\s*(?:want|need|prefer|require|are|should be|must be)?\s*(?:pure\s*)?(?:vegetarian|veg)\b/,

      /(?:vegetarian|pure veg)\s*(?:food|meals?|plates?)?\s*(?:for)?\s*(\d+)/
    ];

    const nonVegPatterns = [
      /(\d+)\s*(?:students?|people|persons?|friends?|guests?|meals?|plates?)?\s*(?:want|need|prefer|require|are|should be|must be)?\s*(?:non[-\s]?veg(?:etarian)?|chicken|meat)\b/,

      /(?:non[-\s]?veg(?:etarian)?|chicken)\s*(?:food|meals?|plates?)?\s*(?:for)?\s*(\d+)/
    ];

    let vegCount =
      this.extractCount(
        query,
        vegPatterns
      );

    let nonVegCount =
      this.extractCount(
        query,
        nonVegPatterns
      );

    const containsPureVeg =
      /\b(pure\s+veg|vegetarian)\b/.test(query) ||
      (/\bveg\b/.test(query) && !/\bnon[-\s]?veg\b/.test(query) && !/\bchicken|mutton|fish|meat\b/.test(query));

    const containsNonVeg =
      /\b(non[-\s]?veg(?:etarian)?|chicken|mutton|fish|meat)\b/.test(
        query
      );

    if (
      vegCount === 0 &&
      nonVegCount === 0 &&
      containsPureVeg &&
      !containsNonVeg
    ) {
      vegCount = groupSize;
    }

    if (
      vegCount === 0 &&
      nonVegCount === 0 &&
      containsNonVeg &&
      !containsPureVeg
    ) {
      nonVegCount = groupSize;
    }

    const assignedCount =
      vegCount + nonVegCount;

    const resolvedGroupSize =
      Math.max(
        groupSize,
        assignedCount
      );

    return {
      vegCount,

      nonVegCount,

      flexibleCount: Math.max(
        0,
        resolvedGroupSize -
          assignedCount
      )
    };
  }

  private extractSpecialDietCount(
    query: string
  ): number {
    const pattern =
      /(\d+)\s*(?:students?|people|guests?|meals?|plates?)?\s*(?:want|need|require|are|should be|must be)?\s*(?:vegan|jain|gluten[-\s]?free|allergy[-\s]?friendly|special[-\s]?diet)\b/g;

    let total = 0;

    for (
      const match of query.matchAll(
        pattern
      )
    ) {
      total += Number.parseInt(
        match[1],
        10
      );
    }

    return total;
  }

  private extractCount(
    query: string,
    patterns: RegExp[]
  ): number {
    for (const pattern of patterns) {
      const match = query.match(pattern);

      if (match) {
        return Math.max(
          0,
          Number.parseInt(
            match[1],
            10
          )
        );
      }
    }

    return 0;
  }

  private extractEventName(
    query: string,
    orderMode: OrderMode
  ): string {
    const eventNames: Array<
      [RegExp, string]
    > = [
      [/\bannual day\b/, 'Annual Day'],
      [/\bsports day\b/, 'Sports Day'],
      [/\bcollege fest\b/, 'College Fest'],
      [/\bplacement drive\b/, 'Placement Drive'],
      [/\bseminar\b/, 'Seminar'],
      [/\bworkshop\b/, 'Workshop'],
      [/\bconference\b/, 'Conference'],
      [
        /\bcollege function\b/,
        'College Function'
      ],
      [
        /\bhostel mess\b|\bmess food\b/,
        'Hostel Mess Order'
      ]
    ];

    for (
      const [pattern, name] of eventNames
    ) {
      if (pattern.test(query)) {
        return name;
      }
    }

    return orderMode ===
      'college_event'
      ? 'College Event'
      : '';
  }

  private extractEventDate(
    query: string
  ): string {
    const monthNames =
      '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';

    const patterns = [
      new RegExp(
        `\\b(?:on|for)\\s+(\\d{1,2}(?:st|nd|rd|th)?\\s+${monthNames}(?:\\s+\\d{4})?)\\b`,
        'i'
      ),

      new RegExp(
        `\\b(?:on|for)\\s+(${monthNames}\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?)\\b`,
        'i'
      ),

      /\b(?:on|for)\s+(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/
    ];

    for (const pattern of patterns) {
      const match = query.match(pattern);

      if (match) {
        return match[1];
      }
    }

    return '';
  }

  private extractScheduledDeliveryTime(
    query: string
  ): string {
    const patterns = [
      /(?:delivery|deliver|arrive|serve|served|food)\s*(?:should\s*)?(?:be\s*)?(?:at|by|before)?\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm))/,

      /\b(?:by|before)\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm))\b/
    ];

    for (const pattern of patterns) {
      const match = query.match(pattern);

      if (match) {
        return match[1]
          .toUpperCase();
      }
    }

    return '';
  }

  private extractVenue(
    query: string
  ): string {
    const patterns = [
      /(?:venue|location)\s*(?:is|:|-)?\s*([a-z0-9][a-z0-9\s&,'-]{2,60})(?=,|\.|$)/
    ];

    for (const pattern of patterns) {
      const match = query.match(pattern);

      if (match) {
        return this.toTitleCase(
          match[1].trim()
        );
      }
    }

    return '';
  }

  private extractContactPerson(
    query: string
  ): string {
    const patterns = [
      /(?:contact person|contact|coordinator)\s*(?:is|:|-)?\s*([a-z][a-z\s.'-]{1,40})(?=,|\.|$)/
    ];

    for (const pattern of patterns) {
      const match = query.match(pattern);

      if (match) {
        return this.toTitleCase(
          match[1].trim()
        );
      }
    }

    return '';
  }

  private extractDish(
    query: string
  ): string {
    const dishes = [
      'chicken dum biryani',
      'dum biryani',
      'chicken biryani',
      'veg biryani',
      'paneer biryani',
      'fried rice',
      'chicken noodles',
      'veg noodles',
      'masala dosa',
      'chicken pizza',
      'veg pizza',
      'biryani',
      'pizza',
      'burger',
      'noodles',
      'dosa',
      'idli',
      'meals',
      'paneer',
      'chicken',
      'rice',
      'sandwich'
    ];

    return (
      dishes.find(
        dish =>
          query.includes(dish)
      ) || 'any'
    );
  }

  private extractCuisine(
    query: string
  ): string {
    const cuisineMap:
      Record<string, string> = {
        chinese: 'Chinese',
        asian: 'Asian',
        italian: 'Italian',
        pizza: 'Pizza',
        biryani: 'Biryani',
        mughlai: 'Mughlai',
        'north indian':
          'North Indian',
        'south indian':
          'South Indian',
        vegetarian:
          'Vegetarian',
        snacks: 'Snacks',
        beverages: 'Beverages'
      };

    for (
      const [keyword, cuisine]
      of Object.entries(cuisineMap)
    ) {
      if (query.includes(keyword)) {
        return cuisine;
      }
    }

    return 'any';
  }

  private extractMealType(
    query: string
  ): string {
    if (/\bbreakfast\b/.test(query)) {
      return 'breakfast';
    }

    if (/\blunch\b/.test(query)) {
      return 'lunch';
    }

    if (
      /\bdinner\b|\bnight food\b/.test(
        query
      )
    ) {
      return 'dinner';
    }

    if (
      /\bsnack\b|\bsnacks\b|\bevening food\b|\brefreshments\b/.test(
        query
      )
    ) {
      return 'snack';
    }

    return 'any';
  }

  private extractDeliveryTime(
    query: string
  ): number | null {
    const patterns = [
      /(?:delivery|deliver|arrive)(?:\s+time)?\s*(?:within|under|in|max(?:imum)?)?\s*(\d{1,3})\s*(?:minutes?|mins?)/,

      /(?:within|under|in|max(?:imum)?)\s*(\d{1,3})\s*(?:minutes?|mins?)/
    ];

    for (const pattern of patterns) {
      const match = query.match(pattern);

      if (match) {
        return Math.max(
          1,
          Number.parseInt(
            match[1],
            10
          )
        );
      }
    }

    return null;
  }

  private extractAvoidRepeat(
    query: string
  ): boolean {
    return (
      query.includes(
        "don't repeat"
      ) ||
      query.includes(
        'do not repeat'
      ) ||
      query.includes(
        'avoid yesterday'
      ) ||
      query.includes(
        'not yesterday'
      ) ||
      query.includes(
        'different restaurant'
      ) ||
      query.includes(
        'new restaurant'
      )
    );
  }

  private toTitleCase(
    value: string
  ): string {
    return value.replace(
      /\b\w/g,
      character =>
        character.toUpperCase()
    );
  }
}