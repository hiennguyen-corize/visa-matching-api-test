import { MigrationInterface, QueryRunner } from 'typeorm';

export class VerifiedTable1753860522194 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.verified_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.verified (
        id integer NOT NULL DEFAULT nextval('public.verified_id_seq'::regclass),
        code character varying(10) NOT NULL,
        expires_at timestamp without time zone NOT NULL,
        is_used boolean DEFAULT false NOT NULL,
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        user_id integer,
        CONSTRAINT "PK_6fe25d75b7624dd951b23bb1252" PRIMARY KEY (id),
        CONSTRAINT "FK_7337b988974eb71bd9c1517238d" FOREIGN KEY (user_id)
          REFERENCES public."user"(id) ON DELETE CASCADE
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.verified_id_seq OWNED BY public.verified.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.verified;`);
  }
}
