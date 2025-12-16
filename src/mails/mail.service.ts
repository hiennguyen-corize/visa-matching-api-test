import { Injectable } from '@nestjs/common';

import * as SendGrid from '@sendgrid/mail';
import { OtpType } from 'src/auth/types/auth.type';
import { logger } from 'src/config/logger.config';
import { subjectMail } from 'src/config/mail.config';
import { SlackService } from 'src/slack/slack.service';
import { SendDynamicMailRequestDto } from './dto/SendDynamicMailRequest.dto';
import { SendInvoiceMailRequestDto } from './dto/sendInvoiceMailRequest.dto';

@Injectable()
export class MailService {
  constructor(private readonly slackService: SlackService) {
    if (process.env.NODE_ENV !== 'test') {
      SendGrid.setApiKey(process.env.SENDGRID_API_KEY);
    }
  }

  private async sendMailGrid(sendMailOption: SendGrid.MailDataRequired) {
    try {
      if (process.env.NODE_ENV !== 'test') {
        await SendGrid.send(sendMailOption);
      }
    } catch (error) {
      logger.error(`Email error: `, error.response?.body);

      if (process.env.NODE_ENV === 'production') {
        await this.slackService.reportSendMailFailed({
          to: sendMailOption.to,
          error,
        });
      }
    }
  }

  async sendMailForgotPassword(
    to: string,
    code: string,
    type: OtpType,
    viewLink: string,
  ): Promise<void> {
    const link = `${process.env.CLIENT_URL}/${viewLink}`;

    return this.sendMailGrid({
      to,
      from: process.env.MAIL_FROM,
      templateId: process.env.TEMPLATE_MAIL_AUTH,
      dynamicTemplateData: {
        subject:
          type === OtpType.CHANGE_PASSWORD
            ? subjectMail.changePassword
            : subjectMail.forgotPassword,
        code,
        email: to,
        view_link: link,
      },
    });
  }

  async sendCodeVerifyMail(
    to: string,
    code: string,
    viewLink: string,
  ): Promise<void> {
    const link = `${process.env.CLIENT_URL}/${viewLink}`;

    return this.sendMailGrid({
      to,
      from: process.env.MAIL_FROM,
      templateId: process.env.TEMPLATE_MAIL_AUTH,
      dynamicTemplateData: {
        subject: subjectMail.verifyMail,
        code,
        email: to,
        view_link: link,
      },
    });
  }

  async sendDynamicMail(payload: SendDynamicMailRequestDto): Promise<void> {
    const { to, content, viewLink, subject } = payload;

    const link = `${process.env.CLIENT_URL}/${viewLink}`;

    return this.sendMailGrid({
      to,
      from: process.env.MAIL_FROM,
      templateId: process.env.TEMPLATE__DYNAMIC_MAIL,
      dynamicTemplateData: {
        subject: subject ? subject : subjectMail.default,
        content,
        email: to,
        view_link: link,
      },
    });
  }

  async sendInvoiceMail(payload: SendInvoiceMailRequestDto): Promise<void> {
    const { to, subject, dynamicTemplateData } = payload;

    const recipients = Array.isArray(to) ? to : [to];

    await this.sendMailGrid({
      to: recipients,
      from: process.env.MAIL_FROM,
      templateId: process.env.TEMPLATE_INVOICE_MAIL,
      dynamicTemplateData: {
        subject,
        ...dynamicTemplateData,
      },
    });
  }
}
