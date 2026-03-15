import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface CaptchaResult {
  solved: boolean;
  token?: string;
  error?: string;
}

@Injectable()
export class CaptchaSolverService {
  private readonly logger = new Logger(CaptchaSolverService.name);
  private readonly apiKey: string;
  private readonly service: string;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('CAPTCHA_API_KEY') || '';
    this.service = this.configService.get<string>('CAPTCHA_SERVICE') || '2captcha';
  }

  async solveRecaptchaV2(
    siteKey: string,
    pageUrl: string,
  ): Promise<CaptchaResult> {
    if (!this.apiKey) {
      this.logger.warn('No CAPTCHA API key configured');
      return { solved: false, error: 'No API key' };
    }

    try {
      const taskId = await this.createTask(siteKey, pageUrl);
      if (!taskId) return { solved: false, error: 'Failed to create task' };

      const token = await this.pollResult(taskId);
      if (token) {
        this.logger.log('CAPTCHA solved successfully');
        return { solved: true, token };
      }
      return { solved: false, error: 'Timeout waiting for solution' };
    } catch (error) {
      this.logger.error(`CAPTCHA solve failed: ${error}`);
      return { solved: false, error: String(error) };
    }
  }

  private async createTask(
    siteKey: string,
    pageUrl: string,
  ): Promise<string | null> {
    const url =
      this.service === '2captcha'
        ? 'https://2captcha.com/in.php'
        : 'https://api.anti-captcha.com/createTask';

    if (this.service === '2captcha') {
      const params = new URLSearchParams({
        key: this.apiKey,
        method: 'userrecaptcha',
        googlekey: siteKey,
        pageurl: pageUrl,
        json: '1',
      });
      const res = await fetch(`${url}?${params}`);
      const data = (await res.json()) as { status: number; request: string };
      if (data.status === 1) return data.request;
      return null;
    }

    // Anti-Captcha
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientKey: this.apiKey,
        task: {
          type: 'RecaptchaV2TaskProxyless',
          websiteURL: pageUrl,
          websiteKey: siteKey,
        },
      }),
    });
    const data = (await res.json()) as { errorId: number; taskId: number };
    if (data.errorId === 0) return String(data.taskId);
    return null;
  }

  private async pollResult(taskId: string): Promise<string | null> {
    const maxAttempts = 60;
    const interval = 5000;

    for (let i = 0; i < maxAttempts; i++) {
      await new Promise((r) => setTimeout(r, interval));

      let token: string | null = null;

      if (this.service === '2captcha') {
        const params = new URLSearchParams({
          key: this.apiKey,
          action: 'get',
          id: taskId,
          json: '1',
        });
        const res = await fetch(
          `https://2captcha.com/res.php?${params}`,
        );
        const data = (await res.json()) as { status: number; request: string };
        if (data.status === 1) token = data.request;
        else if (data.request !== 'CAPCHA_NOT_READY') return null;
      } else {
        const res = await fetch(
          'https://api.anti-captcha.com/getTaskResult',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              clientKey: this.apiKey,
              taskId: Number(taskId),
            }),
          },
        );
        const data = (await res.json()) as {
          status: string;
          solution?: { gRecaptchaResponse: string };
        };
        if (data.status === 'ready' && data.solution) {
          token = data.solution.gRecaptchaResponse;
        }
      }

      if (token) return token;
    }

    return null;
  }
}
