<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * `users.password_hash` (cuenta-y-perfil): la misma sentencia idempotente que
 * db/schema.sql (SchemaParityTest y AdoptionTest lo comprueban). Aditiva: las filas
 * existentes quedan con null y siguen entrando por enlace mágico.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('alter table users add column if not exists password_hash text');
    }

    public function down(): void
    {
        // Vacío a propósito: nunca se borra una columna que puede tener datos de producción.
    }
};
