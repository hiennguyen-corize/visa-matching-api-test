import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { EmailData } from '@sendgrid/helpers/classes/email-address';

type ReportBugEmailPayload = {
  to: EmailData | EmailData[];
  error: Error;
};

type ReportBugPayload = {
  type: string;
  content: object;
};

@Injectable()
export class SlackService {
  constructor(private readonly configService: ConfigService) {}

  private async sendMessage(channelId: string, message: string) {
    const oAuthToken = this.configService.get<string>('SLACK_BOT_OAUTH_TOKEN');

    const result = await axios.post(
      'https://slack.com/api/chat.postMessage',
      {
        channel: channelId,
        text: message,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${oAuthToken}`,
        },
      },
    );

    if (result.data.ok === false) {
      throw new Error(result.data.error);
    }
  }

  private sendMessageToVisaChannel(message: string) {
    const channelId = this.configService.get<string>('SLACK_VISA_CHANNEL_ID');

    return this.sendMessage(channelId, message);
  }

  async reportSendMailFailed({ to, error }: ReportBugEmailPayload) {
    const message = `--- Gửi email thất bại ---\n
Email người nhận: ${to}\n
Error: ${error}`;

    return this.sendMessageToVisaChannel(message);
  }

  async reportRequestFailed({ type, content }: ReportBugPayload) {
    const message = `Environment: ${process.env.NODE_ENV} \n
    Type: ${type} \n
    Error: ${JSON.stringify(content)}`;

    return this.sendMessageToVisaChannel(message);
  }
}
