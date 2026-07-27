# Swiggy Autonomous Hostel Food Agent

## AI-Powered Hostel and College Food Planning Platform

Swiggy Autonomous Hostel Food Agent is a full-stack, multi-agent food-planning application designed for hostel students, student groups and college events.

The application understands natural-language meal requests, searches live restaurant and menu information through Swiggy Food MCP, checks the available budget and generates suitable meal plans.

It combines:

- Natural-language request processing
- Live Swiggy restaurant discovery
- Live menu-item search
- Budget optimisation
- Student-group meal planning
- College-event catering quotations
- Multi-agent orchestration
- Real-time agent activity
- Safe demonstration mode

---

## Table of Contents

- [Project Overview](#project-overview)
- [Current Demo Status](#current-demo-status)
- [Problem Statement](#problem-statement)
- [Proposed Solution](#proposed-solution)
- [Key Features](#key-features)
- [Example Request](#example-request)
- [How the System Works](#how-the-system-works)
- [Multi-Agent Architecture](#multi-agent-architecture)
- [Swiggy MCP Integration](#swiggy-mcp-integration)
- [Student Group Mode](#student-group-mode)
- [College Event Mode](#college-event-mode)
- [Budget Calculation](#budget-calculation)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [Testing Swiggy MCP](#testing-swiggy-mcp)
- [API Endpoints](#api-endpoints)
- [Example Prompts](#example-prompts)
- [Demo Safety](#demo-safety)
- [Current Limitations](#current-limitations)
- [Future Enhancements](#future-enhancements)
- [Security and Privacy](#security-and-privacy)
- [Disclaimer](#disclaimer)
- [Author](#author)
- [License](#license)

---

# Project Overview

Food ordering for hostel students and college groups often requires users to:

- Search for suitable restaurants
- Compare menu prices
- Check the total cost
- Calculate delivery fees
- Divide the amount among group members
- Stay within a fixed budget
- Coordinate food quantities
- Prepare quotations for college events

This project simplifies that process by allowing users to describe their requirements using natural language.

Example:

```text
Dinner for 2 members, chicken biryani from Samrudhi Biryani, under ₹800
```

The system extracts:

- Number of people
- Meal type
- Requested dish
- Preferred restaurant
- Food preference
- Available budget
- Order type

It then searches for matching restaurant and menu information and generates a detailed food plan.

---

# Current Demo Status

## Working Features

The current version supports:

- Natural-language meal requests
- Student-group meal planning
- College-event catering planning
- Number-of-people extraction
- Budget extraction
- Meal-type detection
- Requested-dish detection
- Preferred-restaurant detection
- Vegetarian and non-vegetarian preference detection
- Live Swiggy OAuth authentication
- Saved-address retrieval
- Live restaurant search
- Live menu search
- Restaurant availability checking
- Restaurant rating display
- Restaurant distance display
- Delivery-time estimation
- Menu-item price display
- Food-subtotal calculation
- GST calculation
- Delivery-fee calculation
- Final-total calculation
- Cost-per-person calculation
- Budget-remaining calculation
- Over-budget warnings
- Bulk-order capacity checking
- College-event quotations
- Management-approval workflow
- Real-time agent activity through Socket.IO
- Local planning fallback
- Safe demonstration mode

## Under Development

The following features are planned or partially implemented:

- Real Swiggy cart integration
- Coupon application
- Secure payment selection
- Real order placement
- Live order tracking
- Telugu voice ordering
- Predictive food recommendations
- Recurring meal automation
- Persistent user accounts
- Database-backed order history

---

# Problem Statement

Hostel students and college organisers face several challenges when planning food orders.

## Student Group Challenges

- Limited budgets
- Difficulty choosing restaurants
- Confusion about food quantity
- Delivery-fee calculation
- Dividing the final amount
- Coordinating vegetarian and non-vegetarian meals
- Finding suitable menu items quickly

## College Event Challenges

- Large number of attendees
- Bulk food quantities
- Vendor-capacity limits
- Quotation preparation
- GST and service charges
- Management approval
- Scheduled delivery requirements
- Special dietary requirements

Traditional food-ordering systems are usually designed for individual users and do not provide detailed planning for groups or college events.

---

# Proposed Solution

The Swiggy Autonomous Hostel Food Agent provides one platform for both small student-group orders and large college-event food planning.

The system uses intelligent agents to:

1. Understand the user's request
2. Identify the order type
3. Extract the restaurant, dish, quantity and budget
4. Search live Swiggy restaurant information
5. Search matching menu items
6. Calculate the complete order cost
7. Check whether the plan fits the budget
8. Display suitable plans
9. Generate quotations for bulk events
10. Request user approval before proceeding

---

# Key Features

## Natural-Language Meal Planning

Users can enter meal requirements using normal sentences.

Example:

```text
Dinner for 4 members, chicken dum biryani from Silver Dum Biryani, under ₹2500
```

The application automatically identifies:

- `4` people
- `Dinner` as the meal type
- `Chicken Dum Biryani` as the requested dish
- `Silver Dum Biryani` as the preferred restaurant
- `₹2500` as the budget

---

## Live Swiggy Restaurant Search

The project connects to Swiggy Food MCP and searches live restaurant data.

Displayed information includes:

- Restaurant name
- Restaurant ID
- Rating
- Distance
- Delivery time
- Availability status
- Cuisine information

Only restaurants marked as `OPEN` are recommended.

---

## Live Menu Search

After selecting a restaurant, the application searches its menu.

Displayed menu information includes:

- Item name
- Menu-item ID
- Price
- Rating
- Number of ratings
- Stock availability
- Add-on availability
- Variant availability

---

## Exact Restaurant Selection

When the user explicitly provides a restaurant name, the system attempts to match that restaurant instead of silently replacing it with another recommendation.

Example:

```text
Chicken biryani from Samrudhi Biryani
```

The application searches for `Samrudhi Biryani` and prioritises the exact or closest live match.

---

## Budget Optimisation

The system calculates whether the selected meal fits within the user's budget.

It displays:

- Food subtotal
- GST
- Delivery fee
- Final total
- Cost per person
- Remaining budget
- Amount exceeding the budget

---

## College Event Planning

College Event mode supports:

- Event name
- Event date
- Number of attendees
- Meal type
- Food preference
- Budget
- Delivery time
- Venue
- Special dietary requirements
- Vendor capacity
- Bulk discounts
- Quotations
- Management approval

---

## Real-Time Agent Activity

Socket.IO is used to show live status updates for the system agents.

Example statuses:

```text
Orchestrator Agent — Order mode detected
Recommendation Agent — Restaurant plans found
Budget Agent — Final cost calculated
Automation Agent — Waiting for request
Voice Agent — Waiting for request
```

---

# Example Request

```text
Dinner for 2 members, chicken biryani from Samrudhi Biryani, under ₹800
```

Example output:

```text
Order type: Student Group
People: 2
Budget: ₹800
Meal type: Dinner
Requested dish: Chicken Biryani
Preferred restaurant: Samrudhi Biryani
Source: Live Swiggy MCP
```

The application then displays the available restaurant and menu information, complete pricing and budget status.

---

# How the System Works

```text
User Natural-Language Request
              ↓
       Intent Parser
              ↓
      Order-Type Detection
              ↓
      Orchestrator Agent
              ↓
 ┌────────────┼─────────────┐
 ↓            ↓             ↓
Restaurant   Menu         Budget
Search       Search       Calculation
 ↓            ↓             ↓
 └────────────┼─────────────┘
              ↓
       Meal-Plan Generation
              ↓
       Frontend Presentation
              ↓
      User Review and Approval
```

---

# Multi-Agent Architecture

The project uses multiple specialised agents.

| Agent | Responsibility |
|---|---|
| Orchestrator Agent | Coordinates the complete request |
| Recommendation Agent | Finds suitable restaurants and meals |
| Budget Agent | Checks costs and budget limits |
| Automation Agent | Manages workflow-related actions |
| Delivery Agent | Processes delivery information |
| Memory Agent | Handles previous order preferences |
| Voice Agent | Supports future voice interaction |

## Orchestrator Agent

The Orchestrator Agent:

- Receives the user request
- Detects the order mode
- Coordinates the other agents
- Combines their results
- Returns the final meal plan

## Recommendation Agent

The Recommendation Agent:

- Searches restaurants
- Matches cuisine and dish preferences
- Filters open restaurants
- Prioritises suitable live results
- Provides local fallback plans when required

## Budget Agent

The Budget Agent calculates:

- Food subtotal
- GST
- Delivery fee
- Final payable amount
- Cost per person
- Remaining or exceeded budget

## Automation Agent

The Automation Agent is intended for:

- Scheduled meal workflows
- Recurring food planning
- Event reminders
- Future automated actions

## Memory Agent

The Memory Agent is designed to remember:

- Favourite cuisines
- Average budget
- Previous meal requests
- Frequently selected restaurants

## Voice Agent

The Voice Agent is planned to support:

- Telugu voice commands
- English voice commands
- Speech-to-text conversion
- Voice-generated responses

---

# Swiggy MCP Integration

The project connects to the Swiggy Food MCP server using browser-based OAuth authentication.

## MCP Endpoint

```text
https://mcp.swiggy.com/food
```

## Current MCP Workflow

```text
get_addresses
      ↓
search_restaurants
      ↓
User or system selects a restaurant
      ↓
search_menu
      ↓
Menu results displayed
```

## MCP Tools Tested

The connected Swiggy Food MCP currently exposes tools including:

- `get_addresses`
- `search_restaurants`
- `search_menu`
- `get_restaurant_menu`
- `get_food_cart`
- `update_food_cart`
- `flush_food_cart`
- `fetch_food_coupons`
- `apply_food_coupon`
- `get_food_orders`
- `get_food_order_details`
- `track_food_order`
- `get_food_delivery_status`
- `get_payment_options`
- `check_payment_status`
- `confirm_order`

The current demo primarily uses read-only discovery tools.

---

# Student Group Mode

Student Group mode is designed for small hostel or student orders.

It supports:

- Number of members
- Meal type
- Dish preference
- Restaurant preference
- Vegetarian or non-vegetarian preference
- Maximum budget
- Live Swiggy search
- Cost-per-person calculation
- Budget warnings

Example:

```text
Dinner for 3 members, chicken biryani from Paradise Biryani, under ₹1200
```

---

# College Event Mode

College Event mode is intended for bulk catering and scheduled events.

It supports:

- Event name
- Event date
- Number of attendees
- Venue
- Meal type
- Food preference
- Budget
- Delivery time
- Dietary restrictions
- Bulk quantity calculation
- Vendor-capacity verification
- Bulk-discount calculation
- Quotation creation
- Approval workflow

Large college-event requests continue to use planning and quotation mode instead of direct Swiggy ordering.

---

# Budget Calculation

The final total is calculated using:

```text
Food Subtotal
+ GST
+ Delivery Fee
- Applicable Discount
= Final Total
```

Cost per person:

```text
Final Total ÷ Number of People
```

Example:

```text
Food subtotal: ₹600
GST: ₹30
Delivery fee: ₹30
Final total: ₹660
People: 2
Cost per person: ₹330
Budget: ₹800
Budget remaining: ₹140
```

---

# Technology Stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS and JavaScript |
| Backend | Node.js and Express.js |
| Programming Language | TypeScript |
| Real-Time Communication | Socket.IO |
| Commerce Integration | Swiggy Food MCP |
| MCP Client | Model Context Protocol TypeScript SDK |
| Authentication | Browser OAuth through MCP |
| AI Integration | OpenAI API |
| Package Management | npm |
| Development Tools | VS Code and PowerShell |

---

# Project Structure

```text
swiggy-autonomous-hostel-food-agent/
│
├── public/
│   ├── index.html
│   └── images/
│
├── src/
│   ├── agents/
│   │   ├── orchestrator-agent.ts
│   │   ├── recommendation-agent.ts
│   │   ├── automation-agent.ts
│   │   ├── delivery-agent.ts
│   │   ├── memory-agent.ts
│   │   └── voice-agent.ts
│   │
│   ├── data/
│   │   └── restaurants.ts
│   │
│   ├── mcp/
│   │   ├── client.ts
│   │   ├── test-connection.ts
│   │   ├── test-tools.ts
│   │   ├── test-search-restaurants.ts
│   │   └── test-search-menu.ts
│   │
│   ├── services/
│   │   ├── intent-parser.ts
│   │   ├── group-order-planner.ts
│   │   ├── hostel-meal-service.ts
│   │   ├── location-service.ts
│   │   └── socket-service.ts
│   │
│   ├── utils/
│   ├── app.ts
│   └── config.ts
│
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

The exact structure may change as new features are added.

---

# Installation

## Prerequisites

Install:

- Node.js
- npm
- Git
- Visual Studio Code

Check the installed versions:

```bash
node --version
npm --version
git --version
```

## Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Navigate to the project:

```bash
cd swiggy-autonomous-hostel-food-agent
```

Install dependencies:

```bash
npm install
```

---

# Environment Variables

Create a `.env` file in the project root.

```env
PORT=5000
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-4o-mini
SWIGGY_ENABLE_REAL_ORDERS=false
```

## Important

Never upload the `.env` file to GitHub.

Your `.gitignore` should include:

```gitignore
node_modules/
dist/
.env
*.log
mcp-tools.txt
coverage/
```

Swiggy MCP authentication uses browser OAuth. A static Swiggy MCP API key is not required for the current implementation.

---

# Running the Application

Start the development server:

```bash
npm run dev
```

The terminal should display:

```text
Server running on http://localhost:5000
```

Open the application in your browser:

```text
http://localhost:5000
```

Keep the terminal running while using the application.

---

# Testing Swiggy MCP

## Test the MCP Connection

```bash
npx ts-node src/mcp/test-connection.ts
```

The browser may open for Swiggy OAuth authentication during the first run.

Complete the login only inside the official Swiggy browser page.

## List Available MCP Tools

```bash
npx ts-node src/mcp/test-tools.ts
```

## Test Restaurant Search

```bash
npx ts-node src/mcp/test-search-restaurants.ts
```

## Test Menu Search

```bash
npx ts-node src/mcp/test-search-menu.ts
```

These test scripts do not automatically place a real order.

---

# API Endpoints

## Health Check

```http
GET /health
```

Example response:

```json
{
  "status": "ok"
}
```

## Generate Hostel or College Meal Plan

```http
POST /api/hostel-meal
```

Example request:

```json
{
  "query": "Dinner for 2 members, chicken biryani from Samrudhi Biryani, under ₹800"
}
```

The exact request body may depend on the current frontend implementation.

---

# Example Prompts

## Student Group Request

```text
Dinner for 2 members, chicken biryani from Samrudhi Biryani, under ₹800
```

## Vegetarian Request

```text
Lunch for 5 students, vegetarian biryani under ₹1500
```

## Restaurant-Specific Request

```text
Chicken dum biryani from Silver Dum Biryani for 4 members under ₹2500
```

## Budget Request

```text
Suggest dinner for 3 members under ₹900
```

## College Event Request

```text
Plan lunch for a college event with 100 students, vegetarian meals, budget ₹20,000
```

---

# Demo Safety

Real ordering is disabled by default:

```env
SWIGGY_ENABLE_REAL_ORDERS=false
```

In this mode, the application can:

- Search restaurants
- Search menus
- Generate meal plans
- Calculate costs
- Display budget warnings
- Prepare quotations
- Show order-review interfaces

It does not automatically:

- Add items to the Swiggy cart
- Select a payment method
- Start a payment
- Place a real order

For project demonstrations, keep:

```env
SWIGGY_ENABLE_REAL_ORDERS=false
```

A visible label such as the following is recommended:

```text
Demo Mode — No real Swiggy order will be placed
```

---

# Current Limitations

- Real Swiggy ordering is disabled
- Cart functionality is under development
- Payment functionality is not enabled
- Restaurant-name parsing may require exact wording
- Complex restaurant names containing punctuation may need additional parser improvements
- Multiple dishes in one request may require separate item selection
- Local fallback data may differ from live Swiggy information
- Voice ordering is not fully implemented
- Telugu speech processing is planned
- User authentication is not currently included
- Persistent database storage is not currently included
- Prices and delivery times can change dynamically

---

# Future Enhancements

## Real Ordering Workflow

- Add selected items to cart
- Show the live Swiggy cart
- Apply coupons
- Display complete checkout charges
- Select payment methods
- Require final user confirmation
- Place orders securely
- Track order status

## Voice Ordering

- Telugu speech recognition
- English speech recognition
- Voice-based restaurant search
- Text-to-speech responses

## Personalisation

- Favourite restaurants
- Favourite cuisines
- Average budget
- Previous-order history
- Reorder suggestions

## Automation

- Scheduled dinner planning
- Late-night study-food suggestions
- Recurring meal reminders
- Exam-week food planning
- Hostel mess alternatives

## Analytics

- Daily food spending
- Weekly budget reports
- Most ordered cuisines
- Average order value
- Savings analysis

## Platform Improvements

- User authentication
- Persistent database
- Mobile-responsive improvements
- Admin dashboard
- Vendor dashboard
- Cloud deployment
- Notification system

---

# Security and Privacy

The project follows these security practices:

- Environment variables are stored in `.env`
- `.env` is excluded from Git
- OAuth tokens are not manually exposed
- MCP calls are performed from the backend
- Real ordering is disabled by default
- Payment details are not stored by the application
- Users must approve actions before an order is placed
- Saved addresses should not be printed in public logs
- API keys should never be shown in screenshots

If an API key is accidentally exposed, revoke it immediately and generate a replacement.

---

# Disclaimer

This project is created for educational, demonstration and development purposes.

Restaurant availability, prices, ratings, menu items, discounts and delivery times are controlled by the external food platform and may change at any time.

Swiggy, its logo, restaurant information and related trademarks belong to their respective owners.

This project is not an official Swiggy product.

No real order should be placed without the user's clear and explicit confirmation.

---

# Author

**Dasari Syamala**

Developed as a full-stack AI, multi-agent and Model Context Protocol integration project.

---

# License

This project is licensed under the MIT License.

---

Built with ❤️ for the Swiggy MCP ecosystem.