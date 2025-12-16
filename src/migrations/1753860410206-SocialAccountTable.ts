import { MigrationInterface, QueryRunner } from 'typeorm';

export class SocialAccountTable1753860410206 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.social_account_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.social_account (
        id integer NOT NULL DEFAULT nextval('public.social_account_id_seq'::regclass),
        provider character varying(50) NOT NULL,
        provider_id character varying(255) NOT NULL,
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        CONSTRAINT "PK_a69e41dd6fa725d17b040eda5e6" PRIMARY KEY (id),
        CONSTRAINT "UQ_c962ce4d043286b7636668bdc9c" UNIQUE (provider, provider_id)
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.social_account_id_seq OWNED BY public.social_account.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.social_account;`);
  }
}
