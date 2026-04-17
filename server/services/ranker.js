const rankResults = (publications, query) => {
  if (!publications || publications.length === 0) return [];
  
  const queryWords = String(query).toLowerCase().split(' ');

  const scored = publications.map((pub) => {
    let score = 0;

    try {
      const titleLower = String(pub.title ?? '').toLowerCase();
      const abstractLower = String(pub.abstract ?? '').toLowerCase();

      queryWords.forEach((word) => {
        if (titleLower.includes(word)) score += 3;
        if (abstractLower.includes(word)) score += 1;
      });

      const year = parseInt(pub.year);
      if (!isNaN(year)) {
        if (year >= 2023) score += 4;
        else if (year >= 2020) score += 3;
        else if (year >= 2017) score += 2;
        else if (year >= 2014) score += 1;
      }

      if (pub.abstract && pub.abstract !== 'No Abstract') score += 1;
      if (pub.authors && pub.authors.length > 0) score += 1;
    } catch (e) {
      score = 0;
    }

    return { ...pub, score };
  });

  return scored.sort((a, b) => b.score - a.score);
};

module.exports = { rankResults };