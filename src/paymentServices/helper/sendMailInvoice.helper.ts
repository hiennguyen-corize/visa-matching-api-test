import { COMMISSION_RATE_NAME, CURRENCY } from 'src/config/payment.config';
import { MailService } from 'src/mails/mail.service';
import { StripeCustomerService } from 'src/stripeCustomer/stripeCustomer.service';
import { System } from 'src/system/entities/system.entity';
import { Repository } from 'typeorm';

type SendInvoiceMailParams = {
  user: {
    fullName: string;
    email: string;
    phoneNumber?: string;
    address?: string;
  };
  agency: {
    address?: string;
    user: {
      fullName: string;
      email: string;
      phoneNumber?: string;
    };
  };
  service: {
    name: string;
    price: number;
  };
  fixedPrice?: number;
  stripeCustomerService: StripeCustomerService;
  systemRepo: Repository<System>;
  mailService: MailService;
  currency?: string;
};

export async function sendInvoiceMail({
  user,
  agency,
  service,
  fixedPrice,
  stripeCustomerService,
  systemRepo,
  mailService,
  currency = CURRENCY,
}: SendInvoiceMailParams): Promise<void> {
  const invoice = await stripeCustomerService.createInvoice(
    user.email,
    fixedPrice ?? service.price,
    service.name,
  );

  const commission = await systemRepo.findOne({
    where: { key: COMMISSION_RATE_NAME },
  });
  const commissionRate = Number(commission?.value) || 0;

  const price = fixedPrice ?? service.price;
  const serviceFee = Math.round(price * commissionRate);
  const total = price;

  const recipients = [user.email, agency.user.email];

  await mailService.sendInvoiceMail({
    to: recipients,
    subject: `Invoice #${invoice.number}`,
    dynamicTemplateData: {
      invoice_number: invoice.number,
      invoice_date: new Date(invoice.created * 1000).toLocaleDateString(),
      invoice_due_date: new Date(invoice.due_date * 1000).toLocaleDateString(),

      payer_full_name: user.fullName,
      payer_email: user.email,
      payer_phone: user.phoneNumber ?? '',
      payer_address: user.address ?? '',

      agency_name: agency.user.fullName,
      agency_email: agency.user.email,
      agency_phone: agency.user.phoneNumber ?? '',
      agency_address: agency.address ?? '',

      invoice_service_name: service.name,
      invoice_subtotal: price,
      invoice_service_fee: serviceFee,
      invoice_system_fee: commissionRate,
      invoice_total: `${total} ${currency}`,
    },
  });
}
