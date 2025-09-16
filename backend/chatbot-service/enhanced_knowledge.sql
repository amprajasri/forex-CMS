-- Enhanced Knowledge Base for Forex CMS Chatbot
-- Adding comprehensive knowledge entries for better user assistance

INSERT INTO knowledge_base (question, answer, category, keywords) VALUES

-- Transaction Management
('How do I create a new transaction?', 'To create a new transaction: 1) Go to the Transactions page from the navigation menu, 2) Click the "Add Transaction" or "New Transaction" button, 3) Fill in the required details including amount, currency pair, transaction type (buy/sell), and date, 4) Click "Save" to create the transaction. Make sure all required fields are completed before saving.', 'transactions', ARRAY['create', 'add', 'new', 'transaction', 'how to make transaction']),

('How can I edit or modify an existing transaction?', 'To edit a transaction: 1) Navigate to the Transactions page, 2) Find the transaction you want to modify in the transaction list, 3) Click the "Edit" button or icon next to the transaction, 4) Update the necessary fields (amount, currency, date, etc.), 5) Click "Save Changes" to apply the modifications. Note: Some transactions may not be editable if they are already processed or completed.', 'transactions', ARRAY['edit', 'modify', 'update', 'change', 'transaction']),

('How do I delete a transaction?', 'To delete a transaction: 1) Go to the Transactions page, 2) Locate the transaction you want to remove, 3) Click the "Delete" button or trash icon, 4) Confirm the deletion when prompted. Warning: Deleted transactions cannot be recovered, so please double-check before confirming the deletion.', 'transactions', ARRAY['delete', 'remove', 'cancel', 'transaction']),

('What transaction types are supported?', 'Forex CMS supports various transaction types including: Buy orders, Sell orders, Market orders, Limit orders, Stop-loss orders, Take-profit orders, Pending orders, and Closed positions. Each transaction type has specific parameters and conditions that can be configured when creating the transaction.', 'transactions', ARRAY['types', 'kinds', 'transaction types', 'order types']),

-- Exchange Rates and Currency
('How often are exchange rates updated?', 'Exchange rates in Forex CMS are updated in real-time during market hours. The system fetches live rates from multiple reliable financial data providers to ensure accuracy. Rates are typically updated every few seconds when markets are open. You can see the last update timestamp on the exchange rates page.', 'exchange-rates', ARRAY['rates', 'update', 'refresh', 'currency', 'exchange', 'real-time']),

('Where can I view current exchange rates?', 'Current exchange rates can be viewed on the Dashboard (summary view) or the dedicated Exchange Rates page accessible from the main navigation menu. The rates display includes major currency pairs, current bid/ask prices, percentage changes, and charts showing recent price movements.', 'exchange-rates', ARRAY['view', 'see', 'check', 'rates', 'currency', 'exchange rates']),

('Which currency pairs are available?', 'Forex CMS supports all major currency pairs including EUR/USD, GBP/USD, USD/JPY, USD/CHF, AUD/USD, USD/CAD, NZD/USD, and many cross-currency pairs like EUR/GBP, EUR/JPY, GBP/JPY. The system also supports exotic currency pairs and cryptocurrencies depending on your broker integration.', 'exchange-rates', ARRAY['currency pairs', 'supported currencies', 'available pairs']),

-- Reports and Analytics
('How do I generate a profit/loss report?', 'To generate a P&L report: 1) Navigate to the Reports section, 2) Select "Profit & Loss Report" from the report types, 3) Choose your date range (daily, weekly, monthly, or custom), 4) Select specific currency pairs or accounts if needed, 5) Click "Generate Report". The report will show your total profits, losses, win rate, and detailed transaction breakdown.', 'reports', ARRAY['profit', 'loss', 'P&L', 'report', 'generate', 'analytics']),

('What types of reports are available?', 'Forex CMS offers several report types: Profit & Loss Reports, Transaction History Reports, Performance Analytics, Monthly Summaries, Tax Reports, Account Statements, Risk Analysis Reports, and Custom Reports. Each report can be customized with different date ranges, filters, and export options.', 'reports', ARRAY['report types', 'available reports', 'analytics']),

('Can I export reports to Excel or PDF?', 'Yes, all reports can be exported in multiple formats including PDF, Excel (.xlsx), and CSV. To export: 1) Generate your desired report, 2) Click the "Export" button at the top of the report, 3) Choose your preferred format, 4) The file will be downloaded to your device. Large reports may take a few moments to generate.', 'reports', ARRAY['export', 'download', 'Excel', 'PDF', 'CSV', 'save']),

-- Account and Profile Management
('How do I change my password?', 'To change your password: 1) Go to your Profile page by clicking your name in the top navigation, 2) Click on "Security Settings" or "Change Password", 3) Enter your current password, 4) Enter your new password twice to confirm, 5) Click "Update Password". Make sure your new password is strong and contains a mix of letters, numbers, and special characters.', 'account', ARRAY['password', 'change password', 'security', 'update password']),

('How can I update my profile information?', 'To update your profile: 1) Click on your name or avatar in the top navigation bar, 2) Select "Profile" from the dropdown menu, 3) Edit the fields you want to update (name, email, phone, etc.), 4) Click "Save Changes". Some changes like email updates may require verification.', 'account', ARRAY['profile', 'update profile', 'personal information', 'edit profile']),

('How do I enable two-factor authentication?', 'To enable 2FA: 1) Go to your Profile page, 2) Navigate to Security Settings, 3) Find the "Two-Factor Authentication" section, 4) Click "Enable 2FA", 5) Scan the QR code with an authenticator app (Google Authenticator, Authy), 6) Enter the verification code from your app, 7) Save your backup codes in a safe place.', 'account', ARRAY['2FA', 'two-factor', 'authentication', 'security', 'enable 2FA']),

-- Cards and Payment Methods
('How do I add a new payment card?', 'To add a payment card: 1) Go to the Cards section from the main menu, 2) Click "Add New Card" or the "+" button, 3) Enter your card details (number, expiry date, CVV, cardholder name), 4) Verify your billing address, 5) Click "Add Card". The card will be verified and available for transactions once approved.', 'cards', ARRAY['add card', 'new card', 'payment method', 'credit card', 'debit card']),

('How can I view my card transactions?', 'To view card transactions: 1) Navigate to the Cards page, 2) Click on the specific card you want to view, 3) You will see a detailed transaction history including dates, amounts, merchant names, and transaction status. You can filter transactions by date range or transaction type.', 'cards', ARRAY['view transactions', 'card history', 'card transactions']),

('Is my card information secure?', 'Yes, all card information is highly secure. Forex CMS uses industry-standard encryption (SSL/TLS) and complies with PCI DSS standards. Card numbers are tokenized and encrypted, never stored in plain text. We also use secure payment processors and monitor for suspicious activities 24/7.', 'cards', ARRAY['security', 'safe', 'encryption', 'PCI', 'card security']),

-- Alerts and Notifications
('How do I set up price alerts?', 'To set up price alerts: 1) Go to the Alerts section, 2) Click "Create New Alert", 3) Select the currency pair you want to monitor, 4) Choose alert type (price reaches, percentage change, etc.), 5) Set your target price or threshold, 6) Choose notification method (email, SMS, in-app), 7) Click "Save Alert". You will be notified when the conditions are met.', 'alerts', ARRAY['price alerts', 'notifications', 'set alerts', 'create alert']),

('What types of alerts are available?', 'Forex CMS offers various alert types: Price Target Alerts (when price reaches a specific level), Percentage Change Alerts (when price moves by a certain percentage), Volume Alerts, Technical Indicator Alerts, News Alerts, Account Balance Alerts, and Margin Call Alerts. Each alert can be customized with different notification methods.', 'alerts', ARRAY['alert types', 'notification types', 'available alerts']),

-- Technical Issues and Support
('Why is my dashboard not loading properly?', 'If your dashboard is not loading: 1) Refresh your browser page (Ctrl+F5 or Cmd+R), 2) Clear your browser cache and cookies, 3) Check your internet connection, 4) Try using a different browser or incognito mode, 5) Disable browser extensions temporarily. If the issue persists, contact our support team.', 'support', ARRAY['dashboard', 'loading', 'not working', 'technical issue', 'troubleshooting']),

('How do I contact customer support?', 'You can contact our support team through multiple channels: 1) Use this chatbot for immediate assistance, 2) Email us at support@forexcms.com, 3) Call our support hotline during business hours, 4) Submit a support ticket through the Help section, 5) Use the live chat feature available on the website. Our team typically responds within 2-4 hours.', 'support', ARRAY['contact support', 'help', 'customer service', 'support team']),

('What should I do if I forgot my login credentials?', 'If you forgot your password: 1) Go to the login page, 2) Click "Forgot Password?", 3) Enter your email address, 4) Check your email for reset instructions, 5) Follow the link to create a new password. If you forgot your email, contact support with your account details for assistance.', 'support', ARRAY['forgot password', 'login issues', 'reset password', 'credentials']),

-- Advanced Features
('How does the auto-trading feature work?', 'Auto-trading allows you to set predefined rules for automatic trade execution. To set up: 1) Go to Advanced Settings, 2) Enable Auto-Trading, 3) Configure your trading parameters (risk level, stop-loss, take-profit), 4) Set position sizing rules, 5) Review and activate. The system will execute trades based on your criteria when market conditions are met.', 'advanced', ARRAY['auto-trading', 'automated trading', 'algorithmic trading']),

('Can I set custom risk management rules?', 'Yes, you can configure custom risk management: 1) Navigate to Risk Management in settings, 2) Set maximum daily/weekly loss limits, 3) Configure position sizing rules, 4) Set stop-loss and take-profit levels, 5) Enable margin call alerts, 6) Configure correlation limits for multiple positions. These rules help protect your account from excessive losses.', 'advanced', ARRAY['risk management', 'risk control', 'stop loss', 'position sizing']),

-- Mobile App
('Is there a mobile app available?', 'Yes, Forex CMS has mobile apps for both iOS and Android devices. The mobile app includes all core features: viewing exchange rates, managing transactions, checking account balance, receiving alerts, and accessing reports. Download from the App Store or Google Play Store and log in with your existing credentials.', 'mobile', ARRAY['mobile app', 'iOS', 'Android', 'smartphone', 'mobile version']),

('How do I sync data between web and mobile?', 'Data automatically syncs between web and mobile versions in real-time. Any changes made on one platform will immediately appear on the other. Make sure you are logged in with the same account on both platforms. If sync issues occur, try logging out and back in, or contact support.', 'mobile', ARRAY['sync', 'synchronization', 'data sync', 'mobile sync']);

-- Update existing entries to have better keywords and responses
UPDATE knowledge_base SET 
  answer = 'Welcome to Forex CMS! I can help you with: Managing transactions and trades, Viewing current exchange rates and market data, Generating reports and analytics, Setting up alerts and notifications, Managing your account and profile, Understanding platform features, Troubleshooting technical issues, Navigating the platform. What would you like to know about?',
  keywords = ARRAY['welcome', 'hello', 'help', 'what can you do', 'features', 'capabilities', 'introduction']
WHERE question = 'What can you help me with?';

UPDATE knowledge_base SET 
  keywords = ARRAY['dashboard', 'main page', 'home', 'overview', 'summary', 'account balance']
WHERE question = 'How do I access the dashboard?';

-- Add more specific transaction and platform guidance
INSERT INTO knowledge_base (question, answer, category, keywords) VALUES

('What is the minimum transaction amount?', 'The minimum transaction amount varies by currency pair and account type. Typically, the minimum is 0.01 lots (micro lot) for most major currency pairs. For specific minimums on your account type, check the Trading Specifications in your account settings or contact support for detailed information.', 'transactions', ARRAY['minimum amount', 'minimum transaction', 'lot size', 'micro lot']),

('How do I view my account balance and equity?', 'Your account balance and equity are displayed prominently on the Dashboard main page. You can also view detailed balance information including: Current Balance, Equity, Used Margin, Free Margin, and Margin Level in the Account Summary widget. Click on the balance for a detailed breakdown of your account metrics.', 'account', ARRAY['balance', 'equity', 'margin', 'account summary', 'view balance']),

('What are the trading hours for different markets?', 'Forex markets are open 24 hours, 5 days a week. Trading hours are: Asian Session (Tokyo): 12:00 AM - 9:00 AM GMT, European Session (London): 8:00 AM - 5:00 PM GMT, American Session (New York): 1:00 PM - 10:00 PM GMT. The platform shows current market status and next opening times on the dashboard.', 'trading', ARRAY['trading hours', 'market hours', 'session times', 'when can I trade']),

('How do I calculate profit and loss?', 'Profit/Loss is automatically calculated for all positions. The formula depends on the currency pair and position size. For direct quotes (like EUR/USD): P&L = (Close Price - Open Price) × Position Size × Exchange Rate. The platform shows unrealized P&L for open positions and realized P&L for closed positions in real-time.', 'trading', ARRAY['profit loss calculation', 'P&L', 'calculate profit', 'how to calculate']);

COMMIT;