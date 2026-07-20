import axios from 'axios';

const CRYPTO_API = axios.create({
  baseURL: 'https://api.coinpaprika.com/v1',
});

const EXCHANGE_API = axios.create({
  baseURL: 'https://open.er-api.com/v6',
});

export const getTopCryptos = async () => {
  const { data } = await CRYPTO_API.get('/tickers');
  return data.slice(0, 50); 
};

export const getExchangeRates = async () => {
  const { data } = await EXCHANGE_API.get('/latest/USD');
  return data.rates; 
};

// NUEVO: Obtener historial de precios (últimos 30 días)
export const getCryptoHistory = async (id) => {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 30);
  
  const startStr = startDate.toISOString().split('T')[0] + 'T00:00:00Z';
  const endStr = endDate.toISOString().split('T')[0] + 'T23:59:59Z';
  
  const { data } = await CRYPTO_API.get(`/tickers/${id}/historical`, {
    params: {
      start: startStr,
      end: endStr,
      interval: '1d'
    }
  });
  return data; // Array de objetos: { timestamp, price, volume_24h, market_cap }
};