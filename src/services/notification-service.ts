import nodemailer, { Transporter } from 'nodemailer';
import { logger } from '../utils/logger';

interface NotificationConfig {
  email?: {
    enabled: boolean;
    to: string[];
    from: string;
  };
  slack?: {
    enabled: boolean;
    webhook?: string;
  };
}

interface HealthAlert {
  serviceName: string;
  status: 'healthy' | 'unhealthy' | 'error';
  error?: string | null;
}

export class NotificationService {
  private config: NotificationConfig;
  private emailTransport: Transporter | null = null;
  private rateLimits: Map<string, number> = new Map();
  private readonly RATE_LIMIT_WINDOW = 300000; // 5 minutes

  constructor(config: NotificationConfig) {
    this.config = config;
    if (this.config.email?.enabled) {
      this.initEmailTransport();
    }
  }

  private initEmailTransport(): void {
    if (!this.config.email?.enabled) return;

    this.emailTransport = nodemailer.createTransport({
      host: 'smtp.example.com', // Replace with actual SMTP config
      port: 587,
      secure: false
    });
  }

  isEnabled(): boolean {
    return Boolean(this.config.email?.enabled || this.config.slack?.enabled);
  }

  async sendHealthAlert(alert: HealthAlert): Promise<boolean> {
    const now = Date.now();
    const lastNotification = this.rateLimits.get(alert.serviceName) || 0;

    if (now - lastNotification < this.RATE_LIMIT_WINDOW) {
      logger.debug(`Rate limited notification for service ${alert.serviceName}`);
      return false;
    }

    let success = false;

    if (this.config.email?.enabled && this.emailTransport) {
      try {
        await this.emailTransport.sendMail({
          to: this.config.email.to,
          from: this.config.email.from,
          subject: `Service Health Alert: ${alert.serviceName}`,
          text: this.formatHealthAlertEmail(alert)
        });
        success = true;
      } catch (error) {
        logger.error('Failed to send email notification:', error);
      }
    }

    if (this.config.slack?.enabled && this.config.slack.webhook) {
      try {
        await this.sendSlackMessage({
          webhook: this.config.slack.webhook,
          text: this.formatHealthAlertSlack(alert)
        });
        success = true;
      } catch (error) {
        logger.error('Failed to send Slack notification:', error);
      }
    }

    if (success) {
      this.rateLimits.set(alert.serviceName, now);
    }

    return success;
  }

  private async sendSlackMessage(params: { webhook: string, text: string }): Promise<void> {
    const response = await fetch(params.webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: params.text })
    });

    if (!response.ok) {
      throw new Error(`Slack API error: ${response.statusText}`);
    }
  }

  private formatHealthAlertEmail(alert: HealthAlert): string {
    return `
Service Health Alert

Service: ${alert.serviceName}
Status: ${alert.status.toUpperCase()}
${alert.error ? `Error: ${alert.error}` : ''}
Time: ${new Date().toISOString()}
    `.trim();
  }

  private formatHealthAlertSlack(alert: HealthAlert): string {
    const emoji = alert.status === 'healthy' ? '✅' : '❌';
    return `${emoji} *Service Health Alert*\n• Service: ${alert.serviceName}\n• Status: ${alert.status.toUpperCase()}${alert.error ? `\n• Error: ${alert.error}` : ''}`;
  }

  // For testing purposes
  clearRateLimits(): void {
    this.rateLimits.clear();
  }
}