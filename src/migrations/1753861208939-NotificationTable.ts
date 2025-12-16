import { MigrationInterface, QueryRunner } from 'typeorm';

export class NotificationTable1753861208939 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE public.notification_id_seq
        AS integer
        START WITH 1
        INCREMENT BY 1
        NO MINVALUE
        NO MAXVALUE
        CACHE 1;
    `);
    await queryRunner.query(`
      CREATE TABLE public.notification (
        id integer NOT NULL DEFAULT nextval('public.notification_id_seq'::regclass),
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        updated_at timestamp without time zone DEFAULT now() NOT NULL,
        deleted_at timestamp without time zone,
        title text NOT NULL,
        content text NOT NULL,
        "isRead" boolean DEFAULT false NOT NULL,
        type text DEFAULT 'SYSTEM'::text NOT NULL,
        status text DEFAULT 'INFO'::text NOT NULL,
        data jsonb,
        author_id integer,
        receiver_id integer,
        CONSTRAINT "PK_705b6c7cdf9b2c2ff7ac7872cb7" PRIMARY KEY (id),
        CONSTRAINT "FK_e3514baabd4e9662b4240c3b2d8" FOREIGN KEY (author_id)
          REFERENCES public."user"(id) ON DELETE CASCADE,
        CONSTRAINT "FK_90543bacf107cdd564e9b62cd20" FOREIGN KEY (receiver_id)
          REFERENCES public."user"(id) ON DELETE CASCADE
      );
    `);
    await queryRunner.query(`
      ALTER SEQUENCE public.notification_id_seq OWNED BY public.notification.id;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.notification;`);
  }
}
