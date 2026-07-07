import 'dotenv/config';
import { neon } from '@neondatabase/serverless';

if (!process.env.DATABASE_URL) {
  console.error(
    '\n[erro] DATABASE_URL não está definida.\n' +
    'Copie server/.env.example para server/.env e cole a Connection string do Neon.\n'
  );
  process.exit(1);
}

// Cliente Neon (Postgres serverless). `sql` é uma tagged template:
//   const linhas = await sql`select * from notas where id = ${id}`;
export const sql = neon(process.env.DATABASE_URL);
