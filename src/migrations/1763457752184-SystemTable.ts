import { MigrationInterface, QueryRunner } from 'typeorm';

export class SystemTable1763457752184 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.system_id_seq AS integer START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;
    `);

    await queryRunner.query(`
      CREATE TABLE public.system (
        id integer NOT NULL DEFAULT nextval('public.system_id_seq'::regclass),
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        key character varying NOT NULL,
        value text NOT NULL,
        is_private boolean DEFAULT false NOT NULL,
        CONSTRAINT "PK_6b1e6b6f88da9888fde62379945" PRIMARY KEY (id),
        CONSTRAINT "UQ_system_key" UNIQUE (key)
      );
    `);

    await queryRunner.query(`
      ALTER SEQUENCE public.system_id_seq OWNED BY public.system.id;
    `);

    await queryRunner.query(`
      INSERT INTO public.system (key, value, is_private) VALUES
        ('AUTO_TRANSFER_DAYS', '0', true),
        ('COMMISSION_RATE', '10', false),
        ('JA_LANGUAGE', '', false),
        ('EN_LANGUAGE', '', false),
        ('PAYMENT_METHODS', 'card', false),
        ('CAPTURE_METHOD', 'manual', false),
        ('MODE_PAYMENT', 'payment', false),
        ('CURRENCY', 'USD', false),
        ('STRIPE_RATE', '2.9', false),
        ('JPY_RATE', '0', false),
        ('TERMS_OF_USE', '', false),
        ('PRIVACY_POLICY', '', false),
        ('SUBJECT_MAIL', 
          '{"default":"Visa Link","changePassword":"VISA Link - Change Password","forgotPassword":"VISA Link - Forgot Password","verifyMail":"VISA Link - Verify Email","updateStatus":"VISA Link - Update Status","newConsultation":"VISA Link - New Consultation Request","updateConsultation":"VISA Link - Update Consultation Request","newVisaApplication":"VISA Link - New Visa Application","updateVisaApplication":"VISA Link - Update Visa Application","paymentServiceStatus":"VISA Link - Payment Service Status","createPaymentService":"VISA Link - Create Payment Service","updatePaymentService":"VISA Link - Update Payment Service","sendRemind":"VISA Link - Remind","requestApprove":"VISA Link - Request Approve Agency","approveAgency":"VISA Link - Approve Agency","replyRating":"VISA Link - Reply Rating","commentRating":"VISA Link - Comment Rating","newComplaint":"VISA Link - New Complaint","responseComplaint":"VISA Link - Response Of Your Complaint"}',
          true
        ),
        ('MAIL_CONTENT', 
          '{"newUpdate":"You have a new update from system","newUpdateToAgency":"You have a new consultation request from user {{fullName}}.","newUpdateToUser":"Thank for your consultation request. We will contact as soon as possible.","newUpdateStatus":"User''s visa application named {{fullName}} has been {{status}}.","newVisaApplication":"User {{fullName}} has uploaded visa application successfully.","paymentServiceStatus":"{{fullName}} has paid for a service {{serviceName}} and status is {{status}}.","createPaymentService":"{{fullName}} has created a service {{serviceName}} for you and is waiting for your payment. The amount due is {{price}}{{currency}}, and the payment should be completed by {{dueDate}}.","updatePaymentService":"{{fullName}} has updated a service {{serviceName}} for you and is waiting for your payment. The amount due is {{price}}{{currency}}, and the payment should be completed by {{dueDate}}.","remindPaymentServiceOneDayLeft":"You have registered for the service {{serviceName}}. Your payment is one day left. Please make the payment as soon as possible.","remindPaymentServiceToday":"You have registered for the service {{serviceName}}. Your payment is due today. Please make the payment as soon as possible.","remindPaymentServiceExpired":"You have registered for the service {{serviceName}}. Your service has expired. Please contact the admin if you need assistance with updating your payment.","requestApproveAgency":"Agency {{fullName}} needs to be verified.","paymentServiceRejected":"{{fullName}} has rejected your payment for service {{serviceName}} and reason is {{rejectReason}}","approveAgency":"Your information has been verified.","replyRating":"You have a new reply rating from user: {{fullName}} with content: {{comment}}.","commentRating":"You have a new comment rating from user: {{fullName}} with content: {{comment}}."}',
          true
        ),
        ('STRIPE_FIXED_FEE', '0.30', false);
    `);

    await queryRunner.query(`
      SELECT setval('public.system_id_seq', (SELECT MAX(id) FROM public.system));
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM public.system;`);
    await queryRunner.query(`DROP TABLE public.system;`);
  }
}
