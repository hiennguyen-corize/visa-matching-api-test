import { IsEmail, IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class InvoiceTemplateDataDto {
  @IsString()
  invoice_number: string;

  @IsString()
  invoice_date: string;

  @IsString()
  invoice_due_date: string;

  @IsString()
  payer_full_name: string;

  @IsEmail()
  payer_email: string;

  @IsString()
  payer_phone: string;

  @IsString()
  payer_address: string;

  @IsString()
  agency_name: string;

  @IsEmail()
  agency_email: string;

  @IsString()
  agency_phone: string;

  @IsString()
  agency_address: string;

  @IsString()
  invoice_service_name: string;

  @IsNumber()
  invoice_subtotal: number;

  @IsNumber()
  invoice_service_fee: number;

  @IsNumber()
  invoice_system_fee: number;

  @IsString()
  invoice_total: string;
}

export class SendInvoiceMailRequestDto {
  @IsEmail()
  to: string[];

  @IsString()
  subject: string;

  @IsNotEmpty()
  dynamicTemplateData: InvoiceTemplateDataDto;
}
