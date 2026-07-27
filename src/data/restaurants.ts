export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  vegetarian: boolean;
  category: string;
  image_url: string;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisines: string[];
  rating: number;

  delivery_time: number;
  delivery_fee: number;
  price_for_one: number;

  // Bulk and college-event order settings
  max_order_capacity: number;
  minimum_bulk_order: number;
  bulk_discount_percentage: number;
  supports_scheduled_orders: boolean;
  gst_percentage: number;

  latitude: number;
  longitude: number;

  recommended_items: MenuItem[];
}

export const restaurants: Restaurant[] = [
  {
    id: 'rest_001',
    name: 'Paradise Biryani',
    cuisines: [
      'Biryani',
      'North Indian'
    ],
    rating: 4.5,

    delivery_time: 30,
    delivery_fee: 35,
    price_for_one: 220,

    max_order_capacity: 400,
    minimum_bulk_order: 20,
    bulk_discount_percentage: 8,
    supports_scheduled_orders: true,
    gst_percentage: 5,

    latitude: 17.4215,
    longitude: 78.4698,

    recommended_items: [
      {
        id: 'item_001',
        name: 'Chicken Dum Biryani',
        description:
          'Hyderabadi chicken biryani served with raita.',
        price: 210,
        vegetarian: false,
        category: 'Biryani',
        image_url:
          '/images/food/chicken-biryani.jpg'
      },
      {
        id: 'item_002',
        name: 'Veg Biryani',
        description:
          'Vegetable biryani served with raita.',
        price: 160,
        vegetarian: true,
        category: 'Biryani',
        image_url:
          '/images/food/chicken-biryani.jpg'
      }
    ]
  },

  {
    id: 'rest_002',
    name: 'Behrouz Biryani',
    cuisines: [
      'Biryani',
      'Mughlai'
    ],
    rating: 4.3,

    delivery_time: 35,
    delivery_fee: 40,
    price_for_one: 250,

    max_order_capacity: 300,
    minimum_bulk_order: 20,
    bulk_discount_percentage: 10,
    supports_scheduled_orders: true,
    gst_percentage: 5,

    latitude: 17.424,
    longitude: 78.474,

    recommended_items: [
      {
        id: 'item_003',
        name: 'Chicken Royal Biryani',
        description:
          'Aromatic chicken biryani with Mughlai spices.',
        price: 240,
        vegetarian: false,
        category: 'Biryani',
        image_url:
          '/images/food/chicken-biryani.jpg'
      },
      {
        id: 'item_004',
        name: 'Paneer Biryani',
        description:
          'Paneer biryani prepared with fragrant rice.',
        price: 190,
        vegetarian: true,
        category: 'Biryani',
        image_url:
          '/images/food/chicken-biryani.jpg'
      }
    ]
  },

  {
    id: 'rest_003',
    name: 'Chinese Wok',
    cuisines: [
      'Chinese',
      'Asian'
    ],
    rating: 4.2,

    delivery_time: 25,
    delivery_fee: 30,
    price_for_one: 180,

    max_order_capacity: 250,
    minimum_bulk_order: 15,
    bulk_discount_percentage: 7,
    supports_scheduled_orders: true,
    gst_percentage: 5,

    latitude: 17.419,
    longitude: 78.466,

    recommended_items: [
      {
        id: 'item_005',
        name: 'Veg Fried Rice',
        description:
          'Fried rice with vegetables and Chinese sauces.',
        price: 140,
        vegetarian: true,
        category: 'Chinese',
        image_url:
          '/images/food/chicken-biryani.jpg'
      },
      {
        id: 'item_006',
        name: 'Chicken Noodles',
        description:
          'Noodles tossed with chicken and vegetables.',
        price: 180,
        vegetarian: false,
        category: 'Chinese',
        image_url:
          '/images/food/chicken-biryani.jpg'
      }
    ]
  },

  {
    id: 'rest_004',
    name: 'Sri Udupi Grand',
    cuisines: [
      'South Indian',
      'Vegetarian'
    ],
    rating: 4.4,

    delivery_time: 20,
    delivery_fee: 20,
    price_for_one: 120,

    max_order_capacity: 700,
    minimum_bulk_order: 25,
    bulk_discount_percentage: 12,
    supports_scheduled_orders: true,
    gst_percentage: 5,

    latitude: 17.417,
    longitude: 78.472,

    recommended_items: [
      {
        id: 'item_007',
        name: 'Masala Dosa',
        description:
          'Crispy dosa served with chutney and sambar.',
        price: 90,
        vegetarian: true,
        category: 'South Indian',
        image_url:
          '/images/food/chicken-biryani.jpg'
      },
      {
        id: 'item_008',
        name: 'South Indian Meals',
        description:
          'Rice, curry, dal, sambar and curd.',
        price: 130,
        vegetarian: true,
        category: 'Meals',
        image_url:
          '/images/food/chicken-biryani.jpg'
      }
    ]
  },

  {
    id: 'rest_005',
    name: 'Hostel Pizza Hub',
    cuisines: [
      'Italian',
      'Pizza',
      'Fast Food'
    ],
    rating: 4.1,

    delivery_time: 28,
    delivery_fee: 25,
    price_for_one: 200,

    max_order_capacity: 180,
    minimum_bulk_order: 10,
    bulk_discount_percentage: 5,
    supports_scheduled_orders: true,
    gst_percentage: 5,

    latitude: 17.426,
    longitude: 78.468,

    recommended_items: [
      {
        id: 'item_009',
        name: 'Veg Farm Pizza',
        description:
          'Pizza topped with onion, capsicum and tomato.',
        price: 190,
        vegetarian: true,
        category: 'Pizza',
        image_url:
          '/images/food/chicken-biryani.jpg'
      },
      {
        id: 'item_010',
        name: 'Chicken Pizza',
        description:
          'Cheesy pizza topped with spicy chicken.',
        price: 240,
        vegetarian: false,
        category: 'Pizza',
        image_url:
          '/images/food/chicken-biryani.jpg'
      }
    ]
  }
];