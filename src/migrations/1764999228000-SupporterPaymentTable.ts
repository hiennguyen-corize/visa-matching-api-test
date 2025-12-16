import { MigrationInterface, QueryRunner } from 'typeorm';

export class SupporterPaymentTable1764999228000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.supporter_payment_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.supporter_payment (
        id integer NOT NULL DEFAULT nextval('public.supporter_payment_id_seq'::regclass),
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        agency_id integer,
        note text,
        price numeric(10,2) DEFAULT '0'::numeric NOT NULL,
        payment_date date,
        stripe_payment_intent_id text,
        status public.supporter_payment_status_enum DEFAULT 'PENDING'::public.supporter_payment_status_enum NOT NULL,
        CONSTRAINT "PK_9b5416555c243a6da1062b7e6a0" PRIMARY KEY (id),
        CONSTRAINT "FK_f27ed7145c4ce0d2702e2847439" FOREIGN KEY (agency_id) REFERENCES public.agency(id)
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.supporter_payment_id_seq OWNED BY public.supporter_payment.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.supporter_payment;`);
  }
}
