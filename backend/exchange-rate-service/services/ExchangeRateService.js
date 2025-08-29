const axios = require('axios');
const { database, logger } = require('../../shared');

const serviceLogger = logger.createLogger('exchange-rate-service');

class ExchangeRateService {
  static async fetchRatesFromAPI() {
    try {
      // Using a free exchange rate API (replace with your preferred provider)
      const API_KEY = process.env.EXCHANGE_API_KEY || 'demo_key';
      const BASE_URL = 'https://api.exchangerate-api.com/v4/latest/USD';
      
      const response = await axios.get(BASE_URL, {
        timeout: 10000
      });

      if (response.data && response.data.rates) {
        return response.data.rates;
      }

      throw new Error('Invalid API response format');
    } catch (error) {
      serviceLogger.error('Failed to fetch rates from API', { error: error.message });
      
      // Fallback to mock data for demo
      return {
        EUR: 0.8456,
        GBP: 0.7834,
        JPY: 148.75,
        AUD: 1.5234,
        CAD: 1.3567,
        CHF: 0.8923,
        CNY: 7.2845,
        INR: 83.2451,
        SGD: 1.3421
      };
    }
  }

  static async updateAllRates() {
    try {
      const rates = await this.fetchRatesFromAPI();
      
      // Get all currencies
      const currenciesQuery = 'SELECT id, code FROM currencies WHERE is_active = true';
      const currenciesResult = await database.query(currenciesQuery);
      const currencies = currenciesResult.rows;

      // Create currency map
      const currencyMap = {};
      currencies.forEach(currency => {
        currencyMap[currency.code] = currency.id;
      });

      const usdId = currencyMap['USD'];
      if (!usdId) {
        throw new Error('USD currency not found in database');
      }

      // Clear current rates
      await database.query('UPDATE exchange_rates SET is_current = false');

      // Insert new rates
      for (const [currencyCode, rate] of Object.entries(rates)) {
        const currencyId = currencyMap[currencyCode];
        if (currencyId) {
          await database.query(`
            INSERT INTO exchange_rates (from_currency_id, to_currency_id, rate, rate_date, source, is_current)
            VALUES ($1, $2, $3, CURRENT_DATE, 'API', true)
            ON CONFLICT (from_currency_id, to_currency_id, rate_date, source)
            DO UPDATE SET rate = $3, is_current = true
          `, [usdId, currencyId, rate]);

          // Also insert reverse rate
          await database.query(`
            INSERT INTO exchange_rates (from_currency_id, to_currency_id, rate, rate_date, source, is_current)
            VALUES ($1, $2, $3, CURRENT_DATE, 'API', true)
            ON CONFLICT (from_currency_id, to_currency_id, rate_date, source)
            DO UPDATE SET rate = $3, is_current = true
          `, [currencyId, usdId, 1 / rate]);
        }
      }

      serviceLogger.info('Exchange rates updated successfully', { 
        ratesCount: Object.keys(rates).length 
      });

      return rates;
    } catch (error) {
      serviceLogger.error('Failed to update exchange rates', { error: error.message });
      throw error;
    }
  }

  static async getCurrentRates() {
    try {
      const query = `
        SELECT 
          er.rate,
          fc.code as from_currency,
          tc.code as to_currency,
          fc.symbol as from_symbol,
          tc.symbol as to_symbol,
          er.created_at
        FROM exchange_rates er
        JOIN currencies fc ON er.from_currency_id = fc.id
        JOIN currencies tc ON er.to_currency_id = tc.id
        WHERE er.is_current = true
        ORDER BY fc.code, tc.code
      `;
      
      const result = await database.query(query);
      return result.rows;
    } catch (error) {
      serviceLogger.error('Failed to get current rates', { error: error.message });
      throw error;
    }
  }

  static async convertCurrency(amount, fromCurrency, toCurrency) {
    try {
      if (fromCurrency === toCurrency) {
        return {
          amount,
          convertedAmount: amount,
          rate: 1,
          fromCurrency,
          toCurrency
        };
      }

      const query = `
        SELECT er.rate
        FROM exchange_rates er
        JOIN currencies fc ON er.from_currency_id = fc.id
        JOIN currencies tc ON er.to_currency_id = tc.id
        WHERE fc.code = $1 AND tc.code = $2 AND er.is_current = true
        LIMIT 1
      `;
      
      const result = await database.query(query, [fromCurrency, toCurrency]);
      
      if (result.rows.length === 0) {
        throw new Error(`Exchange rate not found for ${fromCurrency} to ${toCurrency}`);
      }

      const rate = parseFloat(result.rows[0].rate);
      const convertedAmount = amount * rate;

      return {
        amount,
        convertedAmount: Math.round(convertedAmount * 100) / 100,
        rate,
        fromCurrency,
        toCurrency
      };
    } catch (error) {
      serviceLogger.error('Currency conversion failed', { error: error.message });
      throw error;
    }
  }

  static async getRateHistory(fromCurrency, toCurrency, days = 30) {
    try {
      const query = `
        SELECT 
          er.rate,
          er.rate_date,
          er.created_at
        FROM exchange_rates er
        JOIN currencies fc ON er.from_currency_id = fc.id
        JOIN currencies tc ON er.to_currency_id = tc.id
        WHERE fc.code = $1 AND tc.code = $2 
        AND er.rate_date >= CURRENT_DATE - INTERVAL '${days} days'
        ORDER BY er.rate_date DESC
      `;
      
      const result = await database.query(query, [fromCurrency, toCurrency]);
      return result.rows;
    } catch (error) {
      serviceLogger.error('Failed to get rate history', { error: error.message });
      throw error;
    }
  }
}

module.exports = ExchangeRateService;
