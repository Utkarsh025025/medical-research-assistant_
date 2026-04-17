const axios = require('axios');

const searchPubMed = async (query) => {
  try {
    const searchRes = await axios.get(
      'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi',
      {
        params: {
          db: 'pubmed',
          term: query,
          retmax: 10,
          sort: 'pub date',
          retmode: 'json',
        },
        timeout: 8000,
      }
    );

    const ids = searchRes.data.esearchresult.idlist;
    if (!ids || ids.length === 0) return [];

    const summaryRes = await axios.get(
      'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi',
      {
        params: {
          db: 'pubmed',
          id: ids.join(','),
          retmode: 'json',
        },
        timeout: 8000,
      }
    );

    const result = summaryRes.data.result;
    if (!result) return [];

    return ids.map((id) => {
      try {
        const article = result[id];
        if (!article) return null;
        return {
          title: String(article.title || 'No Title'),
          abstract: String(article.sorttitle || 'No Abstract'),
          authors: Array.isArray(article.authors)
            ? article.authors.slice(0, 3).map((a) => String(a.name || ''))
            : [],
          year: String(article.pubdate || 'N/A').split(' ')[0],
          source: 'PubMed',
          url: `https://pubmed.ncbi.nlm.nih.gov/${id}`,
        };
      } catch (e) {
        return null;
      }
    }).filter(Boolean);

  } catch (err) {
    console.error('PubMed Error:', err.message);
    return [];
  }
};

module.exports = { searchPubMed };