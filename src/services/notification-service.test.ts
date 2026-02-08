import { describe, expect, it, jest, beforeEach } from '@jest/globals';
import { NotificationService } from './notification-service';
import { logger } from '../utils/logger';
import nodemailer from 'nodemailer';
import type { SendMailOptions, SentMessageInfo } from 'nodemailer';

// Mock logger
jest.mock('../utils/logger');

// Mock nodemailer module
jest.mock('nodemailer');

describe('NotificationService', () => {
  const defaultConfig = {
    email: {
      enabled: true,
      from: 'test@example.com',
      to: ['admin@example.com']
    },
    slack: {
      enabled: false
    }
  };

  const mockHealthAlert = {
    serviceName: 'test-service',
    status: 'error' as const,
    error: 'Token expiring soon'
  };

  const mockMailResponse: SentMessageInfo = {
    messageId: 'test-id',
    accepted: [],
    rejected: [],
    response: 'ok'
  };

  let service: NotificationService;
  let mockSendMail: jest.MockedFunction<(options: SendMailOptions) => Promise<SentMessageInfo>>;
  let mockCreateTransport: jest.Mock;
  let capturedMailOptions: SendMailOptions | null;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    capturedMailOptions = null;

    // Create a properly typed mock for sendMail that captures the options
    mockSendMail = jest.fn<(options: SendMailOptions) => Promise<SentMessageInfo>>()
      .mockImplementation(async (options) => {
        capturedMailOptions = options;
        return mockMailResponse;
      });

    // Create mock transporter
    const transporter = { sendMail: mockSendMail };

    // Setup createTransport mock
    mockCreateTransport = jest.fn().mockReturnValue(transporter);
    (nodemailer.createTransport as jest.Mock) = mockCreateTransport;
  });

  it('should initialize with enabled email config', () => {
    service = new NotificationService(defaultConfig);
    expect(service.isEnabled()).toBe(true);
  });

  it('should initialize with all channels disabled', () => {
    service = new NotificationService({
      email: { ...defaultConfig.email, enabled: false },
      slack: { enabled: false }
    });
    expect(service.isEnabled()).toBe(false);
  });

  it('should send health alert when email is enabled', async () => {
    service = new NotificationService(defaultConfig);
    const result = await service.sendHealthAlert(mockHealthAlert);

    expect(result).toBe(true);
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    
    // Verify mail options
    expect(capturedMailOptions).toBeTruthy();
    expect(capturedMailOptions?.from).toBe(defaultConfig.email.from);
    expect(capturedMailOptions?.to).toEqual(defaultConfig.email.to);
    expect(typeof capturedMailOptions?.subject).toBe('string');
    expect(capturedMailOptions?.subject).toContain(mockHealthAlert.serviceName);
    expect(typeof capturedMailOptions?.text).toBe('string');
    expect(capturedMailOptions?.text).toContain(mockHealthAlert.error);
  });

  it('should not send alert when all channels are disabled', async () => {
    service = new NotificationService({
      email: { ...defaultConfig.email, enabled: false },
      slack: { enabled: false }
    });
    const result = await service.sendHealthAlert(mockHealthAlert);
    expect(mockSendMail).not.toHaveBeenCalled();
    expect(result).toBe(false);
  });

  it('should handle email send errors gracefully', async () => {
    service = new NotificationService(defaultConfig);
    mockSendMail.mockImplementationOnce(async () => {
      throw new Error('SMTP error');
    });

    const result = await service.sendHealthAlert(mockHealthAlert);
    expect(result).toBe(false);
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalled();
  });
});