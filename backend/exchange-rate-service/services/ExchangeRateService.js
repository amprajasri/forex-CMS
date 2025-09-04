// Load environment variables - ensure they're available when this module is imported
const path = require('path');
// Load from both the service's .env and the root .env
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const axios = require('axios');
const { database, logger } = require('../../shared');

const serviceLogger = logger.createLogger('exchange-rate-service');

class ExchangeRateService {
  static async fetchRatesFromAPI() {
    try {
      // Using the real Exchange Rate API with the provided key
      const API_KEY = process.env.EXCHANGE_RATE_API_KEY;
      
      // Debug logging
      const envPath = path.resolve(__dirname, '../.env');
      serviceLogger.info('Environment check', {
        hasApiKey: !!API_KEY,
        apiKeyLength: API_KEY ? API_KEY.length : 0,
        nodeEnv: process.env.NODE_ENV,
        envPath: envPath,
        envFileExists: require('fs').existsSync(envPath),
        allEnvKeys: Object.keys(process.env).filter(key => key.includes('EXCHANGE')),
        cwdPath: process.cwd(),
        dirname: __dirname
      });
      
      if (!API_KEY) {
        throw new Error('Exchange Rate API key is not configured');
      }

      // Use the v6 API endpoint format as shown in your example
      const url = `https://v6.exchangerate-api.com/v6/${API_KEY}/latest/USD`;
      
      const response = await axios.get(url, {
        timeout: 10000
      });

      serviceLogger.info('API Response received', {
        status: response.status,
        hasData: !!response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
        hasRates: response.data ? !!response.data.conversion_rates : false,
        result: response.data ? response.data.result : null
      });

      if (response.data && response.data.result === 'success' && response.data.conversion_rates) {
        serviceLogger.info('Successfully fetched rates from API', { 
          ratesCount: Object.keys(response.data.conversion_rates).length,
          baseCode: response.data.base_code
        });
        return response.data.conversion_rates;
      }

      throw new Error('Invalid API response format');
    } catch (error) {
      serviceLogger.error('Failed to fetch rates from API', { error: error.message });
      
      // Return null instead of fallback data to indicate failure
      // The calling function should handle this appropriately
      throw new Error(`Exchange rate API is not available: ${error.message}`);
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
            INSERT INTO exchange_rates (base_currency_id, target_currency_id, rate, rate_date, source, is_current)
            VALUES ($1, $2, $3, CURRENT_DATE, 'API', true)
            ON CONFLICT (base_currency_id, target_currency_id, rate_date, source)
            DO UPDATE SET rate = $3, is_current = true
          `, [usdId, currencyId, rate]);

          // Also insert reverse rate
          await database.query(`
            INSERT INTO exchange_rates (base_currency_id, target_currency_id, rate, rate_date, source, is_current)
            VALUES ($1, $2, $3, CURRENT_DATE, 'API', true)
            ON CONFLICT (base_currency_id, target_currency_id, rate_date, source)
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
        JOIN currencies fc ON er.base_currency_id = fc.id
        JOIN currencies tc ON er.target_currency_id = tc.id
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
        JOIN currencies fc ON er.base_currency_id = fc.id
        JOIN currencies tc ON er.target_currency_id = tc.id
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
        JOIN currencies fc ON er.base_currency_id = fc.id
        JOIN currencies tc ON er.target_currency_id = tc.id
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
