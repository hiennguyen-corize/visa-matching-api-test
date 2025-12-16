import { MigrationInterface, QueryRunner } from 'typeorm';

export class StripeCustomerTable1753860948619 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.stripe_customers_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.stripe_customers (
        id integer NOT NULL DEFAULT nextval('public.stripe_customers_id_seq'::regclass),
        user_id integer NOT NULL,
        email character varying NOT NULL,
        stripe_customer_id character varying NOT NULL,
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        CONSTRAINT "PK_04d1cce981fe2fc3688e52bf2b6" PRIMARY KEY (id),
        CONSTRAINT "REL_a613fdabcd9ae32b5ca3645ba7" UNIQUE (user_id),
        CONSTRAINT "FK_a613fdabcd9ae32b5ca3645ba77" FOREIGN KEY (user_id)
          REFERENCES public."user"(id) ON DELETE CASCADE
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.stripe_customers_id_seq OWNED BY public.stripe_customers.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.stripe_customers;`);
  }
}
