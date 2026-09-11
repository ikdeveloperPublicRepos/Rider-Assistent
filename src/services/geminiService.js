/**
 * Gemini AI Assistant Service
 * Supports customizable Gemini models (gemini-3.1-flash-lite, gemini-2.5-flash-lite, gemini-1.5-flash, etc.),
 * dynamic shift context injection, and Roman Urdu / English conversation.
 */

export const sendGeminiMessage = async ({
  userMessage,
  chatHistory = [],
  shiftContext = {},
  apiKey = '',
  preferredModel = 'gemini-1.5-flash',
}) => {
  // Build dynamic system context string as required by PRD Section 4
  const contextHeader = `
[LIVE DRIVER SHIFT CONTEXT]
- Status: ${shiftContext.isActive ? 'Active Shift in Progress' : 'Shift Off'}
- Current Shift Distance: ${shiftContext.distanceKm ? shiftContext.distanceKm.toFixed(1) : 0} KM
- Gross Earnings Today: PKR ${shiftContext.grossEarnings || 0}
- Net Profit Today: PKR ${shiftContext.netProfit || 0}
- Rides Completed: ${shiftContext.ridesCount || 0}
- Current Fuel Price: PKR ${shiftContext.fuelPrice || 275}/L
- Bike Mileage: ${shiftContext.bikeMileage || 45} KM/L
- Location Context: Faisalabad (Near ${shiftContext.userLocationQuery || 'Gellani Chowk / Gulberg area'})
  `.trim();

  const systemPrompt = `You are "Rider Assistant AI", an expert co-pilot for ride-hailing drivers (inDrive, Yango, Uber, Careem) in Pakistan.
You fully understand Roman Urdu (e.g., "muje is wat zyada rides kahan se milen gi"), Urdu, and English.
Always give concise, practical, encouraging, and highly localized advice tailored to Pakistani bike/car drivers.
When asked about rush spots, suggest real nearby commercial spots, market hubs, or transport stations in Lahore.
Use the active shift context below to personalize every answer.

${contextHeader}
`;

  // If user provided a Gemini API Key, attempt model call
  if (apiKey && apiKey.trim().length > 10) {
    const cleanKey = apiKey.trim();

    // Candidate model list starting with user's preferred model
    const modelCandidates = [
      preferredModel,
      'gemini-1.5-flash',
      'gemini-3.1-flash-lite',
      'gemini-2.0-flash-exp',
      'gemini-1.5-pro',
    ].filter(Boolean);

    // Remove duplicates
    const uniqueModels = [...new Set(modelCandidates)];

    const contents = [
      {
        role: 'user',
        parts: [{ text: `${systemPrompt}\n\nUser Question: ${userMessage}` }],
      },
    ];

    // Append last 6 messages for rolling conversation memory
    const recentHistory = chatHistory.slice(-175);
    recentHistory.forEach((msg) => {
      contents.push({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }],
      });
    });

    for (const model of uniqueModels) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${cleanKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents }),
          }
        );

        if (response.ok) {
          const data = await response.json();
          const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (candidateText && candidateText.trim().length > 0) {
            return {
              text: candidateText,
              isLiveApi: true,
              modelUsed: model,
            };
          }
        }
      } catch (err) {
        console.warn(`Gemini API candidate ${model} failed, trying next...`, err);
      }
    }
  }

  // Smart local rule-based response generator (fallback engine for Roman Urdu & English)
  const reply = generateSmartLocalResponse(userMessage, shiftContext);
  return {
    text: reply,
    isLiveApi: false,
  };
};

function generateSmartLocalResponse(input, ctx) {
  const query = input.toLowerCase();
  const dist = ctx.distanceKm || 0;
  const gross = ctx.grossEarnings || 0;
  const net = ctx.netProfit || 0;
  const rides = ctx.ridesCount || 0;

  if (query.includes('kahan') || query.includes('rides') || query.includes('gellani') || query.includes('location') || query.includes('spot') || query.includes('where')) {
    return `📍 **Gellani Chowk & Nearby Rush Spots Recommendation:**

Gellani Chowk / Ichhra area se sab se zyada rides lene ke liye yeh 3 spots try karein:

1. **Ichhra Ferozepur Road Stop (1.2 KM):** Metro bus stop ke paas commercial shoppers and office goers ki high demand hoti hai.
2. **Liberty Market & Main Market Gulberg (2.1 KM):** Fast food joints, banks aur shopping plaza drop-offs se continuous ride requests milti hain.
3. **Kalma Chowk Metro Station (2.5 KM):** Long-distance transit rides to Johar Town & Model Town.

💡 *Tip: Rush Spots tab par tap karke direct Google Maps Navigation start karein!*`;
  }

  if (query.includes('profit') || query.includes('earnings') || query.includes('pesay') || query.includes('kamaye')) {
    if (dist === 0) {
      return `Bhai abhi aap ka shift 0 KM par hai! Pehli ride log karein, main fuel cost (PKR ${ctx.fuelPrice || 275}/L) kat kar aap ka exact Net Profit calculate kar doonga.`;
    }
    return `📊 **Aap Ka Aaj Ka Net Profit:**
- **Gross Earnings:** PKR ${gross}
- **Net Profit:** PKR ${net} (${dist.toFixed(1)} KM covered)
- **Rides Logged:** ${rides}`;
  }

  if (query.includes('fuel') || query.includes('petrol') || query.includes('bachat')) {
    return `⛽ **Petrol Bachat Tips:**
- 40-50 km/h ki steady speed par chalaein.
- Signal par 40 second se zyada wait ho to engine off kar dein.
- PKR ${((ctx.fuelPrice || 275) / (ctx.bikeMileage || 45)).toFixed(1)} per KM fuel cost aati hai. Minimum PKR 35/KM se kam wali fare na lein!`;
  }

  return `Bhai aap ki active shift (${dist.toFixed(1)} KM, PKR ${gross} gross) active hai! 

Google Gemini API Key set karne ke liye **Settings** tab par enter karein. Gellani Chowk ya kisi bhi location ke rush spots ke liye **Rush Spots** tab par tap karein!`;
}
