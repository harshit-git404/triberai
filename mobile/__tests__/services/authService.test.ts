import { authService } from '../../src/services/authService';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  multiRemove: jest.fn(),
}));

// Mock axios
jest.mock('axios', () => ({
  post: jest.fn(),
  get: jest.fn(),
}));

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should login successfully', async () => {
    const axios = require('axios');
    axios.post.mockResolvedValue({
      data: {
        user: { id: '1', email: 'test@example.com' },
        accessToken: 'token123',
        refreshToken: 'refresh123',
      },
    });

    const result = await authService.login('test@example.com', 'password123');
    
    expect(result).toHaveProperty('accessToken');
    expect(result).toHaveProperty('user');
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining('/auth/login'),
      { email: 'test@example.com', password: 'password123' },
    );
  });

  it('should throw error on invalid credentials', async () => {
    const axios = require('axios');
    axios.post.mockRejectedValue(new Error('Invalid credentials'));

    await expect(
      authService.login('test@example.com', 'wrongpassword'),
    ).rejects.toThrow();
  });
});







