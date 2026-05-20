# Example Usage Scenarios

Real-world examples of how to use the Swiggy Autonomous Hostel Food Agent system.

## Scenario 1: Budget-Conscious Student Finding Cheap Dinner

### User Request
```
"I have ₹100. Find me dinner options nearby with good ratings"
```

### System Processing

**Step 1: Intent Parsing**
- Intent: Search & Filter
- Budget: ₹100
- Time: Dinner
- Priority: Standard

**Step 2: Agent Orchestration**
1. **Recommendation Agent**: Searches restaurants with filters
2. **Budget Agent**: Analyzes pricing and value
3. **Orchestrator**: Aggregates results

**Step 3: Results**
```json
{
  "recommendations": [
    {
      "name": "Masala Dosa House",
      "rating": 4.2,
      "budget_score": 95,
      "suggested_items": [
        "Masala Dosa - ₹50",
        "Dahi - ₹15"
      ],
      "total": ₹65,
      "savings": ₹35
    },
    {
      "name": "Chai & Paratha Corner",
      "rating": 3.9,
      "budget_score": 92,
      "suggested_items": [
        "Butter Paratha - ₹30",
        "Paneer Curry - ₹60"
      ],
      "total": ₹90
    }
  ]
}
```

---

## Scenario 2: Telugu Voice Ordering During Late Night Study

### User Voice Command
```
నాకు కాఫీ936 చేయించండీ 50 రూపాయల లోపు
(Give me coffee for under ₹50)
```

### System Processing

**Step 1: Voice Processing**
- Audio → Text: "నాకు కాఫీ చేయించండీ 50 రూపాయల లోపు"
- Language Detected: Telugu
- Intent: Coffee + Budget ₹50
- Confidence: 92%

**Step 2: Multi-Agent Execution (Parallel)**
```
Stream A: Recommendation Agent
├─ Search: Coffee shops
├─ Filter: ₹50 budget
└─ Rank: By proximity + rating

Stream B: Voice Agent
├─ Generate Telugu response
└─ Text-to-Speech conversion
```

**Step 3: Voice Response (Generated in Telugu)**
```
"నీకు 50 రూపాయల లోపు కాఫీ ఆఫర్లు కనిపిస్తున్నాయి. 
కౌంట్ కాఫీ లేదా చాయ్ కాఫీ సెలెక్ట్ చేయ్"

("I found coffee offers under ₹50. 
Choose between cold coffee or tea coffee")
```

---

## Scenario 3: Autonomous Workflow - Daily Lunch Recommendation

### Workflow Setup
```json
{
  "name": "Daily Lunch Alert",
  "trigger": "daily_at_1pm_and_weekday",
  "action": "send_lunch_recommendation",
  "user_preferences": {
    "budget": ₹150,
    "cuisines": ["North Indian", "South Indian"],
    "healthy": true
  }
}
```

### Automation Execution

**Daily at 1 PM:**
1. System checks user's study pattern
2. Analyzes spending history
3. Considers weather (rainy? suggest hot food)
4. Generates personalized recommendation
5. Sends notification

**Notification Example:**
```
🍛 Lunch Recommendation
"You usually order biryani on Wednesdays. 
Behrouz has 20% off today!
₹120 (was ₹150) - Order in 1 click?"
```

---

## Scenario 4: Group Hostel Order Coordination

### User 1 Initiates
```
"Let's do a group order from Behrouz. 
How many people want to join?"
```

### System Response
```
✅ Group Order Created: ORDER_GRP_7829

Collaborative Cart Active:
- User1 (Admin): Chicken Biryani × 2
- User2: Paneer Biryani × 1
- User3: Raita × 3
- User4: Gulab Jamun × 4

Total Cost: ₹650
Per person estimate: ₹162.50

[Add Items] [View Cart] [Finalize Order]
```

---

## Scenario 5: Budget Analysis & Spending Insights

### User Request
```
"Show me my spending analysis"
```

### System Analytics

```json
{
  "weekly_analysis": {
    "total_spent": ₹2100,
    "average_daily": ₹300,
    "highest_day": "Friday (₹450)",
    "lowest_day": "Tuesday (₹200)",
    "trend": "increasing (+15% vs last week)"
  },
  "recommendations": [
    {
      "type": "alert",
      "message": "You're on pace for ₹4200/week. 
      Consider non-delivery home food 2x per week."
    },
    {
      "type": "tip",
      "message": "Breakfast delivery (6-8 AM) has 30% discounts. 
      Ordering combo meals saves ₹50-100."
    },
    {
      "type": "opportunity",
      "message": "Behrouz rewards membership costs ₹99 but 
      saves you ₹500+/month with free delivery."
    }
  ],
  "optimization": {
    "potential_daily_savings": ₹100,
    "optimized_weekly_budget": ₹1500
  }
}
```

---

## Scenario 6: Predictive Reorder on Gym Day

### Activity Detection
- User phones' gym activity tracker detected
- Gym session duration: 60 minutes
- Post-workout time: 5:30 PM

### System Prediction
```
🏋️ Post-Workout Meal Suggestion

Based on your routine, you usually order 
high-protein meals after gym:

✅ Fitness Bowl (Grilled Chicken + Brown Rice)
   - ₹180 | Delivery: 20 mins
   - Protein: 35g | Calories: 450

🥤 Protein Shake
   - ₹80 | Ready in 5 mins

💪 Combined: ₹260
[Order Now] [View More Options]
```

---

## Scenario 7: Multi-Service Intent (Food + Grocery)

### Complex User Request
```
"Order biryani dinner and get some cold drinks 
for the group - budget ₹400 total"
```

### Multi-Stream Execution

**Intent Atoms Detected:**
```
Atom 1 (Priority: High)
├─ Service: Swiggy Food
├─ Action: Search & Filter Biryani
└─ Budget: ₹250

Atom 2 (Priority: Standard)
├─ Service: Swiggy Instamart
├─ Action: Search Beverage
└─ Budget: ₹150
```

**Parallel Execution:**
```
Stream A → Food MCP
- search_restaurants(cuisines: ['Biryani'])
- get_restaurant_menu()
- update_food_cart()

Stream B → Instamart MCP
- search_products(query: 'cold drinks')
- get_prices()
- update_cart()
```

**Unified Response:**
```json
{
  "food_order": {
    "restaurant": "Hyderabadi House",
    "item": "Chicken Biryani",
    "qty": 2,
    "cost": ₹240
  },
  "grocery_order": {
    "items": [
      "Coca Cola 1.5L × 2 - ₹80",
      "Sprite 750ml × 1 - ₹40"
    ],
    "cost": ₹120
  },
  "total": ₹360,
  "status": "Ready for checkout"
}
```

---

## Scenario 8: Exam Preparation Workflow

### Scheduled Workflow
```
{
  "name": "Exam Mode Support",
  "trigger": "when_exam_calendar_detected",
  "frequency": "daily_during_exam_week",
  "actions": {
    "morning": "suggest_protein_breakfast",
    "noon": "remind_healthy_lunch",
    "evening": "suggest_light_affordable_dinner",
    "night": "midnight_snack_recommendation"
  }
}
```

### Daily Execution During Exam Week

```
🌅 MORNING (8 AM)
"Start your exam prep with energy!
Oatmeal Upma + Fruit - ₹40"

☀️ NOON (1 PM)
"Quick lunch between studies - 20 mins delivery
Paneer Thali - ₹100"

🌙 EVENING (6 PM)
"Light dinner to keep you fresh
Dal + Roti + Sabzi - ₹80"

🌃 NIGHT (10 PM)
"Late-night study fuel
Chai + Samosa - ₹40"

💰 Daily Total: ₹260 (within ₹300 exam budget)
```

---

## API Integration Example

### SDK Usage (Future)

```typescript
import { SwiggyAutonomousAgent } from '@swiggy-autonomous/sdk';

const agent = new SwiggyAutonomousAgent({
  apiKey: 'your_api_key',
  userId: 'user_123'
});

// Text-based ordering
const recommendation = await agent.findFood({
  budget: 100,
  cuisine: 'Biryani',
  language: 'en'
});

// Voice ordering
const voiceResult = await agent.orderByVoice({
  audio: audioBuffer,
  language: 'te'
});

// Create automation
const workflow = await agent.createWorkflow({
  name: 'Daily Lunch',
  trigger: 'daily_at_1pm',
  budget: 150
});
```

---

This project demonstrates real-world scenarios for autonomous AI-powered commerce!
