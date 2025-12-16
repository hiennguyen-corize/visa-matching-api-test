import { MigrationInterface, QueryRunner } from 'typeorm';

export class ConplaintTable1763457115030 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.complaint_id_seq AS integer START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.complaint (
        id integer NOT NULL DEFAULT nextval('public.complaint_id_seq'::regclass),
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        description text NOT NULL,
        consultation_request_id integer,
        status public.complaint_status_enum DEFAULT 'NEW'::public.complaint_status_enum NOT NULL,
        CONSTRAINT "PK_a9c8dbc2ab4988edcc2ff0a7337" PRIMARY KEY (id),
        CONSTRAINT "REL_560345c271009c6bb845a667d1" UNIQUE (consultation_request_id),
        CONSTRAINT "FK_560345c271009c6bb845a667d18" FOREIGN KEY (consultation_request_id) REFERENCES public.consultation_request(id) ON DELETE CASCADE
      );
    `);
    await queryRunner.query(
      `ALTER SEQUENCE public.complaint_id_seq OWNED BY public.complaint.id;`,
    );
  }
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.complaint;`);
  }
}
