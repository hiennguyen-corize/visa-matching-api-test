import { Module, Global, forwardRef } from '@nestjs/common';
import { MailService } from './mail.service';
import { SlackModule } from 'src/slack/slack.module';
import { MailController } from './mail.controller';
import { ConsultationRequestsModule } from 'src/consultationRequests/consultationRequests.module';

@Global()
@Module({
  imports: [SlackModule, forwardRef(() => ConsultationRequestsModule)],
  controllers: [MailController],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
