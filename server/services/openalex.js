const axios = require('axios');

const searchOpenAlex = async (query) => {
  try {
    const res = await axios.get('https://api.openalex.org/works', {
      params: {
        search: query,
        'per-page': 25,
        page: 1,
        sort: 'relevance_score:desc',
      },
    });

    const works = res.data.results || [];

    return works.map((work) => ({
      title: work.title || 'No Title',
      abstract: work.abstract_inverted_index
        ? reconstructAbstract(work.abstract_inverted_index)
        : 'No Abstract',
      authors: (work.authorships || [])
        .slice(0, 3)
        .map((a) => a?.author?.display_name || 'Unknown'),
      year: work.publication_year || 'N/A',
      source: 'OpenAlex',
      url: work.primary_location?.landing_page_url || work.id || '',
    }));
  } catch (err) {
    console.error('OpenAlex Error:', err.message);
    return [];
  }
};

const reconstructAbstract = (invertedIndex) => {
  try {
    const words = {};
    for (const [word, positions] of Object.entries(invertedIndex)) {
      positions.forEach((pos) => { words[pos] = word; });
    }
    return Object.keys(words)
      .sort((a, b) => a - b)
      .map((k) => words[k])
      .join(' ');
  } catch {
    return 'No Abstract';
  }
};

module.exports = { searchOpenAlex };