import { MigrationInterface, QueryRunner } from 'typeorm';

export class PaymentServiceTable1753861465913 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.payment_service_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.payment_service (
        id integer NOT NULL DEFAULT nextval('public.payment_service_id_seq'::regclass),
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        note text,
        stripe_payment_intent_id text,
        status public.payment_service_status_enum DEFAULT 'PENDING'::public.payment_service_status_enum NOT NULL,
        paid_at timestamp without time zone,
        consultation_request_id integer,
        service_id integer,
        price numeric(10,2) DEFAULT '0'::numeric NOT NULL,
        due_date timestamp without time zone,
        reject_reason text,
        price_breakdown jsonb,
        CONSTRAINT "PK_881fc70aa67c26e1007836b069c" PRIMARY KEY (id),
        CONSTRAINT "FK_ce02e3c732f3247b33922162c1e" FOREIGN KEY (consultation_request_id)
          REFERENCES public.consultation_request(id) ON DELETE CASCADE,
        CONSTRAINT "FK_1fcaadb568781037411a90007dc" FOREIGN KEY (service_id)
          REFERENCES public.service(id) ON DELETE CASCADE
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.payment_service_id_seq OWNED BY public.payment_service.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.payment_service;`);
  }
}
