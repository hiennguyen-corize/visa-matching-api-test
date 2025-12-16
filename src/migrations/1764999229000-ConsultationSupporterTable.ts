import { MigrationInterface, QueryRunner } from 'typeorm';

export class ConsultationSupporterTable1764999229000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.consultation_supporter_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.consultation_supporter (
        id integer NOT NULL DEFAULT nextval('public.consultation_supporter_id_seq'::regclass),
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        consultation_request_id integer NOT NULL,
        supporter_id integer NOT NULL,
        CONSTRAINT "PK_6d6a694c8977a879b5fde474d5c" PRIMARY KEY (id),
        CONSTRAINT "FK_1a222fb1771b23589864fb159e5" FOREIGN KEY (consultation_request_id) REFERENCES public.consultation_request(id),
        CONSTRAINT "FK_39543c24910058dad1899fae973" FOREIGN KEY (supporter_id) REFERENCES public.supporter(id)
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.consultation_supporter_id_seq OWNED BY public.consultation_supporter.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.consultation_supporter;`);
  }
}
