import { MigrationInterface, QueryRunner } from 'typeorm';

export class TwilioRoomTable1753862017237 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.twilio_room_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.twilio_room (
        id integer NOT NULL DEFAULT nextval('public.twilio_room_id_seq'::regclass),
        conversation_sid character varying(255) NOT NULL,
        title text,
        room_name text,
        status boolean DEFAULT true,
        "createdAt" timestamp without time zone DEFAULT now() NOT NULL,
        "updatedAt" timestamp without time zone DEFAULT now() NOT NULL,
        user_id integer,
        agency_id integer,
        consultation_id integer,
        CONSTRAINT "PK_9878ae6c59499a01b02324dfb09" PRIMARY KEY (id),
        CONSTRAINT "UQ_d72ab39f9a9107680d10c0d86eb" UNIQUE (conversation_sid),
        CONSTRAINT "REL_8a3f98562565272ebaa727ab7d" UNIQUE (consultation_id),
        CONSTRAINT "FK_7f2be979561acf45b2f4d73a56f" FOREIGN KEY (user_id)
          REFERENCES public."user"(id) ON DELETE CASCADE,
        CONSTRAINT "FK_13cc8cc3d71c55714f2128e9fac" FOREIGN KEY (agency_id)
          REFERENCES public.agency(id) ON DELETE CASCADE,
        CONSTRAINT "FK_8a3f98562565272ebaa727ab7dd" FOREIGN KEY (consultation_id)
          REFERENCES public.consultation_request(id) ON DELETE CASCADE
      );
    `);
    await queryRunner.query(`
      ALTER TABLE ONLY public.twilio_room
        ADD CONSTRAINT "UQ_8a3f98562565272ebaa727ab7dd" UNIQUE (consultation_id);
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.twilio_room_id_seq OWNED BY public.twilio_room.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE ONLY public.twilio_room DROP CONSTRAINT "UQ_8a3f98562565272ebaa727ab7dd";
    `);
    await queryRunner.query(`DROP TABLE public.twilio_room;`);
  }
}
