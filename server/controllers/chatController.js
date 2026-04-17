const Chat = require('../models/Chat');
const { searchPubMed } = require('../services/pubmed');
const { searchOpenAlex } = require('../services/openalex');
const { searchClinicalTrials } = require('../services/clinicaltrials');
const { rankResults } = require('../services/ranker');
const { askOllama, expandQuery } = require('../services/ollama');

const handleChat = async (req, res) => {
  try {
    const { sessionId, disease, location, query } = req.body;

    // Step 1: Get or create chat session
    let chat = await Chat.findOne({ sessionId });
    if (!chat) {
      chat = new Chat({ sessionId, disease, location, messages: [] });
    }

    // Update disease/location if provided
    if (disease) chat.disease = disease;
    if (location) chat.location = location;

    // Use stored disease/location if not provided in request
    const activeDisease = disease || chat.disease;
    const activeLocation = location || chat.location;
    const activeQuery = query || activeDisease;

    // Step 2: Build context from previous messages
    const history = chat.messages
      .slice(-6)
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n');

    // Step 3: Expand query using Ollama
    const expandedQuery = await expandQuery(activeDisease, activeQuery, activeLocation);
    console.log('Expanded Query:', expandedQuery);

    // Step 4: Fetch from all 3 sources in parallel
    const [pubmedResults, openalexResults, trialResults] = await Promise.all([
      searchPubMed(expandedQuery),
      searchOpenAlex(expandedQuery),
      searchClinicalTrials(activeDisease, activeLocation),
    ]);

    // Step 5: Merge publications and rank them
    const allPublications = [...pubmedResults, ...openalexResults];
    const cleanedPublications = allPublications.map(pub => ({
      ...pub,
      title: String(pub.title ?? 'No Title'),
      abstract: typeof pub.abstract === 'object' ? JSON.stringify(pub.abstract) : String(pub.abstract ?? 'No Abstract'),
      year: String(pub.year ?? 'N/A'),
      authors: Array.isArray(pub.authors) ? pub.authors.map(a => String(a)) : [],
      source: String(pub.source ?? ''),
      url: String(pub.url ?? ''),
    }));
    const ranked = rankResults(cleanedPublications, expandedQuery);
    const topPublications = ranked.slice(0, 8);
    const topTrials = trialResults.slice(0, 6);

    // Step 6: Build prompt for Ollama
    const publicationContext = topPublications
      .map((p, i) =>
        `${i + 1}. Title: ${p.title}\n   Abstract: ${p.abstract?.slice(0, 150)}...\n   Year: ${p.year}\n   Source: ${p.source}`
      )
      .join('\n\n');

    const trialsContext = topTrials
      .map((t, i) =>
        `${i + 1}. Title: ${t.title}\n   Status: ${t.status}\n   Location: ${t.location}`
      )
      .join('\n\n');

    const prompt = `
You are a Medical Research Assistant. Answer based ONLY on the research provided below.
Be structured, accurate, and cite sources. Never hallucinate.

Patient Context:
- Disease: ${activeDisease}
- Query: ${activeQuery}
- Location: ${activeLocation || 'Not specified'}

Previous Conversation:
${history || 'No previous conversation'}

Research Publications:
${publicationContext || 'No publications found'}

Clinical Trials:
${trialsContext || 'No trials found'}

Provide a structured response with these sections:
1. Condition Overview
2. Key Research Insights (reference the publications)
3. Relevant Clinical Trials (if any)
4. Summary & Recommendations

Be specific, cite research titles, avoid generic answers.
`;

    // Step 7: Get response from Ollama
    const aiResponse = await askOllama(prompt);

    // Step 8: Save messages to MongoDB
    chat.messages.push({ role: 'user', content: activeQuery });
    chat.messages.push({ role: 'assistant', content: aiResponse });
    await chat.save();

    // Step 9: Send response to frontend
    res.json({
      success: true,
      response: aiResponse,
      publications: topPublications,
      trials: topTrials,
      expandedQuery,
    });
  } catch (err) {
    console.error('Chat Controller Error:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
};

module.exports = { handleChat };