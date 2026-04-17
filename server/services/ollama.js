const Groq = require('groq-sdk');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const askOllama = async (prompt) => {
  try {
    const completion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.1-8b-instant',
      temperature: 0.7,
      max_tokens: 1024,
    });
    return completion.choices[0]?.message?.content || 'No response generated.';
  } catch (err) {
    console.error('Groq Error:', err.message);
    return 'Sorry, AI model is currently unavailable.';
  }
};

const expandQuery = async (disease, query, location) => {
  return `${query} ${disease} treatment research`.trim();
};

module.exports = { askOllama, expandQuery };