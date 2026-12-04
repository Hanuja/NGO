import api, { unwrap } from './api';

export const bankAccountService = {
  getByCurrency: async (currency) => {
    const response = await api.get(`/bank-accounts?currency=${currency}`);
    return unwrap(response);
  },
};
