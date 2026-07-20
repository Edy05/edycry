import { useState, useEffect } from 'react';
import { getTopCryptos, getExchangeRates, getCryptoHistory } from './services/api';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const POPULAR_FIAT = ['USD', 'EUR', 'MXN', 'ARS', 'COP', 'CLP', 'PEN', 'BRL', 'GBP', 'JPY', 'TWD', 'CAD', 'AUD'];

function App() {
  const [cryptos, setCryptos] = useState([]);
  const [exchangeRates, setExchangeRates] = useState({});
  const [fiatCurrency, setFiatCurrency] = useState('USD');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Estados para el gráfico
  const [selectedCrypto, setSelectedCrypto] = useState('btc-bitcoin');
  const [historyData, setHistoryData] = useState([]);
  const [loadingChart, setLoadingChart] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [cryptosData, rates] = await Promise.all([
          getTopCryptos(),
          getExchangeRates()
        ]);
        setCryptos(cryptosData);
        setExchangeRates(rates);
      } catch (error) {
        console.error('Error cargando datos:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Cargar historial cuando cambia la criptomoneda seleccionada
  useEffect(() => {
    const loadHistory = async () => {
      setLoadingChart(true);
      try {
        const history = await getCryptoHistory(selectedCrypto);
        setHistoryData(history);
      } catch (error) {
        console.error('Error cargando historial:', error);
      } finally {
        setLoadingChart(false);
      }
    };
    loadHistory();
  }, [selectedCrypto]);

  const filteredCryptos = cryptos.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.symbol.toLowerCase().includes(search.toLowerCase())
  );

  const formatPrice = (priceUsd) => {
    const rate = exchangeRates[fiatCurrency] || 1;
    const finalPrice = priceUsd * rate;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: fiatCurrency,
      minimumFractionDigits: finalPrice < 1 ? 6 : 2,
    }).format(finalPrice);
  };

  const formatLargeNumber = (valueUsd) => {
    const rate = exchangeRates[fiatCurrency] || 1;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: fiatCurrency,
      notation: "compact",
      maximumFractionDigits: 2
    }).format(valueUsd * rate);
  };

  const formatPercent = (changePercent) => {
    const color = changePercent >= 0 ? 'text-emerald-400' : 'text-red-400';
    const sign = changePercent >= 0 ? '+' : '';
    return <span className={color}>{sign}{changePercent.toFixed(2)}%</span>;
  };

  // Formatear fecha para el tooltip del gráfico
  const formatChartDate = (timestamp) => {
    return format(new Date(timestamp), 'dd MMM', { locale: es });
  };

  // Tooltip personalizado para el gráfico
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const rate = exchangeRates[fiatCurrency] || 1;
      const price = payload[0].value * rate;
      return (
        <div className="bg-slate-900 border border-gray-700 p-3 rounded-lg shadow-xl">
          <p className="text-gray-300 text-sm mb-1">{formatChartDate(label)}</p>
          <p className="text-emerald-400 font-bold font-mono">
            {new Intl.NumberFormat('en-US', { style: 'currency', currency: fiatCurrency }).format(price)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-2">
            🚀 Crypto <span className="text-emerald-500">Tracker</span>
          </h1>
          <p className="text-gray-400">
            Cotizador en tiempo real - Compara criptomonedas con monedas fiat
          </p>
        </header>

        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <input
            type="text"
            placeholder="Buscar criptomoneda (ej: Bitcoin, BTC)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-slate-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-emerald-500 text-white placeholder-gray-500"
          />
          <select
            value={fiatCurrency}
            onChange={(e) => setFiatCurrency(e.target.value)}
            className="bg-slate-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-emerald-500 text-white cursor-pointer"
          >
            {POPULAR_FIAT.map(currency => (
              <option key={currency} value={currency} className="bg-slate-800 text-white">
                {currency}
              </option>
            ))}
          </select>
        </div>

        {/* SECCIÓN DEL GRÁFICO */}
        <div className="bg-slate-800 rounded-xl p-6 shadow-2xl border border-gray-700 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white">
              Tendencia de 30 días: {cryptos.find(c => c.id === selectedCrypto)?.name || 'Cargando...'}
            </h2>
            <span className="text-sm text-gray-400">Haz clic en una fila de la tabla para cambiar</span>
          </div>
          
          {loadingChart ? (
            <div className="h-64 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={historyData}>
                  <defs>
                    <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis 
                    dataKey="timestamp" 
                    tickFormatter={formatChartDate} 
                    stroke="#94a3b8" 
                    tick={{ fontSize: 12 }}
                    minTickGap={30}
                  />
                  <YAxis 
                    stroke="#94a3b8" 
                    tick={{ fontSize: 12 }}
                    domain={['auto', 'auto']}
                    tickFormatter={(value) => formatPrice(value).replace(/[^\d.,]/g, '')} // Solo números en el eje Y
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area 
                    type="monotone" 
                    dataKey="price" 
                    stroke="#10b981" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#colorPrice)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* TABLA */}
        {loading ? (
          <div className="text-center py-20">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
            <p className="mt-4 text-gray-400">Cargando datos del mercado...</p>
          </div>
        ) : (
          <div className="bg-slate-800 rounded-xl overflow-hidden shadow-2xl border border-gray-700">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-900 text-gray-300 text-sm">
                  <tr>
                    <th className="px-4 py-3 text-left">#</th>
                    <th className="px-4 py-3 text-left">Moneda</th>
                    <th className="px-4 py-3 text-right">Precio ({fiatCurrency})</th>
                    <th className="px-4 py-3 text-right">24h %</th>
                    <th className="px-4 py-3 text-right">Market Cap</th>
                    <th className="px-4 py-3 text-right">Volumen (24h)</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCryptos.map((crypto) => {
                    const isSelected = crypto.id === selectedCrypto;
                    return (
                      <tr 
                        key={crypto.id} 
                        onClick={() => setSelectedCrypto(crypto.id)}
                        className={`border-t border-gray-700 transition cursor-pointer ${
                          isSelected ? 'bg-emerald-500/10 hover:bg-emerald-500/20' : 'hover:bg-slate-700/50'
                        }`}
                      >
                        <td className="px-4 py-4 text-gray-400">{crypto.rank}</td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <img 
                              src={`https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/${crypto.symbol.toLowerCase()}.png`} 
                              alt={crypto.name} 
                              className="w-8 h-8 rounded-full bg-white p-1"
                              onError={(e) => { e.target.src = 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/generic.png'; }}
                            />
                            <div>
                              <div className="font-semibold text-white">{crypto.name}</div>
                              <div className="text-xs text-gray-400 uppercase">{crypto.symbol}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right font-mono text-white font-medium">
                          {formatPrice(crypto.quotes.USD.price)}
                        </td>
                        <td className="px-4 py-4 text-right">
                          {formatPercent(crypto.quotes.USD.percent_change_24h)}
                        </td>
                        <td className="px-4 py-4 text-right font-mono text-sm text-gray-300">
                          {formatLargeNumber(crypto.quotes.USD.market_cap)}
                        </td>
                        <td className="px-4 py-4 text-right font-mono text-sm text-gray-300">
                          {formatLargeNumber(crypto.quotes.USD.volume_24h)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              
              {filteredCryptos.length === 0 && (
                <div className="text-center py-10 text-gray-400">
                  No se encontraron criptomonedas con ese nombre.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;