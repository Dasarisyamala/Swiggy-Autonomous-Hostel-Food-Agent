import dotenv from 'dotenv';

dotenv.config();

export const config = {
  // Server
  port: parseInt(process.env.PORT || '3000', 10),
  serverPort: parseInt(process.env.SERVER_PORT || '5000', 10),
  socketPort: parseInt(process.env.SOCKET_PORT || '5001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // APIs
  openaiKey: process.env.OPENAI_API_KEY,
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o',
  openaiTemperature: parseFloat(process.env.OPENAI_TEMPERATURE || '0.1'),
  openaiMaxTokens: parseInt(process.env.OPENAI_MAX_TOKENS || '4096', 10),

  // Swiggy MCP
  swiggyMcpKey: process.env.SWIGGY_MCP_KEY,
  swiggyFoodEndpoint: process.env.SWIGGY_MCP_FOOD_ENDPOINT,
  swiggyInstamarfEndpoint: process.env.SWIGGY_MCP_INSTAMART_ENDPOINT,
  swiggyDineoutEndpoint: process.env.SWIGGY_MCP_DINEOUT_ENDPOINT,

  // Database
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,

  // Redis
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  redisSessionTtl: parseInt(process.env.REDIS_SESSION_TTL || '86400', 10),

  // Voice
  whisperKey: process.env.WHISPER_API_KEY,
  supportedLanguages: (process.env.SUPPORTED_LANGUAGES || 'en,te').split(','),
  defaultLanguage: process.env.DEFAULT_LANGUAGE || 'en',
  teluguTtsEnabled: process.env.TELUGU_TTS_ENABLED === 'true',

  // Budget
  defaultDailyBudget: parseInt(process.env.DEFAULT_DAILY_BUDGET || '500', 10),
  defaultWeeklyBudget: parseInt(process.env.DEFAULT_WEEKLY_BUDGET || '3500', 10),

  // URLs
  appUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  apiUrl: process.env.API_URL || 'http://localhost:5000',

  // Logging
  logLevel: process.env.LOG_LEVEL || 'info',

  // Features
  enableCronJobs: process.env.ENABLE_CRON_JOBS === 'true',
  mealTimeCheckHour: parseInt(process.env.MEAL_TIME_CHECK_HOUR || '9', 10),
  studySessionAlertHour: parseInt(process.env.STUDY_SESSION_ALERT_HOUR || '22', 10)
};

export function validateConfig() {
  const required = [
    'openaiKey',
    'swiggyMcpKey'
  ];

  const missing = required.filter(key => !config[key as keyof typeof config]);

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}
