const axios = require('axios');

const searchClinicalTrials = async (disease, location = '') => {
  try {
    const params = {
      'query.cond': disease,
      'filter.overallStatus': 'RECRUITING,COMPLETED,ACTIVE_NOT_RECRUITING',
      pageSize: 100,
      format: 'json',
    };

    if (location) {
      params['query.locn'] = location;
    }

    const res = await axios.get('https://clinicaltrials.gov/api/v2/studies', {
      params,
    });

    const studies = res.data.studies || [];

    return studies.map((study) => {
      const proto = study?.protocolSection;
      const id = proto?.identificationModule;
      const status = proto?.statusModule;
      const desc = proto?.descriptionModule;
      const eligibility = proto?.eligibilityModule;
      const contacts = proto?.contactsLocationsModule?.centralContacts?.[0];
      const locations = proto?.contactsLocationsModule?.locations?.[0];

      return {
        title: id?.briefTitle || 'No Title',
        status: status?.overallStatus || 'Unknown',
        description: desc?.briefSummary || 'No Description',
        eligibility: eligibility?.eligibilityCriteria || 'Not Specified',
        location: locations
          ? `${locations.city || ''}, ${locations.country || ''}`
          : location || 'Not Specified',
        contact: contacts
          ? `${contacts.name || ''} - ${contacts.email || ''}`
          : 'Not Available',
        url: `https://clinicaltrials.gov/study/${id?.nctId || ''}`,
      };
    });
  } catch (err) {
    console.error('ClinicalTrials Error:', err.message);
    return [];
  }
};

module.exports = { searchClinicalTrials };