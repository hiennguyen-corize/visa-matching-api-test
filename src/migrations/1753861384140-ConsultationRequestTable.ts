import { MigrationInterface, QueryRunner } from 'typeorm';

export class ConsultationRequestTable1753861384140
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.consultation_request_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.consultation_request (
        id integer NOT NULL DEFAULT nextval('public.consultation_request_id_seq'::regclass),
        full_name text NOT NULL,
        location text,
        has_passport boolean DEFAULT true NOT NULL,
        travel_date timestamp without time zone NOT NULL,
        note text,
        status public.consultation_service_status_enum DEFAULT 'PENDING'::public.consultation_service_status_enum NOT NULL,
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        user_id integer,
        agency_id integer,
        visa_type_id integer,
        mail_history jsonb,
        CONSTRAINT "PK_9ef5c8a296c245750ec3dc1ea47" PRIMARY KEY (id),
        CONSTRAINT "FK_21463bf6c3244811bb99bc3f854" FOREIGN KEY (user_id)
          REFERENCES public."user"(id) ON DELETE CASCADE,
        CONSTRAINT "FK_e7a0235ee6f0a84ce38f99fae5a" FOREIGN KEY (agency_id)
          REFERENCES public.agency(id) ON DELETE CASCADE,
        CONSTRAINT "FK_f066b3c8c05ef18b1e24a2e291c" FOREIGN KEY (visa_type_id)
          REFERENCES public.visa_type(id) ON DELETE CASCADE
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.consultation_request_id_seq OWNED BY public.consultation_request.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.consultation_request;`);
  }
}
