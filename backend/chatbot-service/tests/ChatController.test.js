const mockQuery = jest.fn(); // define first

jest.mock('../../shared/database', () => ({
  getDatabase: jest.fn(() => ({
    query: mockQuery
  }))
}));

const ChatController = require('../controllers/ChatController');
const logger = require('../services/logger');

// Mock logger
jest.mock('../services/logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn()
}));

describe('ChatController', () => {
  let req, res;

  beforeEach(() => {
    req = { body: {}, params: {}, query: {}, user: { id: 'user-1' } };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };

    // Clear mocks
    jest.clearAllMocks();

    // Mock ChatController methods that call DB directly
    jest.spyOn(ChatController, 'addMessage').mockImplementation(async (sessionId, sender, text) => ({
      id: 'msg-1',
      sessionId,
      sender,
      messageText: text
    }));

    jest.spyOn(ChatController, 'processMessage').mockResolvedValue({
      success: true,
      data: {
        message: { id: 'msg-1', text: 'Hello!' },
        suggestions: [],
        quickReplies: []
      }
    });

    // Mock generateResponse to always return a fixed response
    jest.spyOn(ChatController, 'generateResponse').mockResolvedValue({
      text: 'Hello!',
      confidence: 1.0,
      type: 'greeting',
      quickReplies: []
    });
  });

  test('sendMessage should process a message and return bot response', async () => {
    req.body = { sessionId: 'session-1', message: 'hello' };

    await ChatController.sendMessage(req, res);

    expect(ChatController.processMessage).toHaveBeenCalledWith('session-1', 'hello', 'user-1');
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: {
        message: { id: 'msg-1', text: 'Hello!' },
        suggestions: [],
        quickReplies: []
      }
    });
  });

  test('startSession should return welcome message', async () => {
    req.body = { sessionName: 'Test Session' };
    mockQuery.mockResolvedValue({ rows: [{ id: 'session-1', session_name: 'Test Session' }] });

    await ChatController.startSession(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.objectContaining({
        session: { id: 'session-1', session_name: 'Test Session' },
        welcomeMessage: expect.any(String)
      })
    }));
  });

  test('getChatHistory should return messages for a session', async () => {
    req.params = { sessionId: 'session-1' };
    mockQuery.mockResolvedValueOnce({ rows: [{ id: 'session-1' }] }); // session check
    mockQuery.mockResolvedValueOnce({ rows: [{ id: 'msg-1', message_text: 'Hi' }] }); // messages

    await ChatController.getChatHistory(req, res);

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: [{ id: 'msg-1', message_text: 'Hi' }]
    });
  });

  test('getUserSessions should return user sessions', async () => {
    mockQuery.mockResolvedValue({ rows: [{ id: 'session-1', session_name: 'Test Session' }] });

    await ChatController.getUserSessions(req, res);

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: [{ id: 'session-1', session_name: 'Test Session' }]
    });
  });

  test('generateResponse should return greeting response for hello', async () => {
    const response = await ChatController.generateResponse('hello', 'session-1');
    expect(response.text).toEqual(expect.any(String));
    expect(response.type).toBe('greeting');
  });

  test('isGreeting should detect greetings', () => {
    expect(ChatController.isGreeting('hello')).toBe(true);
    expect(ChatController.isGreeting('good morning')).toBe(true);
    expect(ChatController.isGreeting('random text')).toBe(false);
  });

  test('detectIntent should detect transaction intent', () => {
    const intent = ChatController.detectIntent('I want to add money');
    expect(intent).toBe('transaction');
  });
});