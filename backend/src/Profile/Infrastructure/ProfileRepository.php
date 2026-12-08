<?php

namespace Ruta\Profile\Infrastructure;

use Illuminate\Database\ConnectionInterface;
use Ruta\Profile\Application\SavedProfile;
use Ruta\Profile\Domain\StudentProfile;
use Ruta\Shared\Domain\IsoInstant;

/** Tabla `profiles`: una fila por usuario, siempre filtrada por el `user_id` de la sesión. */
final class ProfileRepository
{
    private const COLUMNS = 'display_name, goal, exam_date::text as exam_date, target_level, minutes_per_day, days_per_week, updated_at';

    public function __construct(private readonly ConnectionInterface $db) {}

    public function find(string $userId): ?SavedProfile
    {
        return $this->map($this->db->selectOne('select '.self::COLUMNS.' from profiles where user_id = ?', [$userId]));
    }

    /** Crea o reemplaza el perfil entero del usuario (solo su propia fila). */
    public function save(string $userId, StudentProfile $p): SavedProfile
    {
        $row = $this->db->selectOne(
            'insert into profiles (user_id, display_name, goal, exam_date, target_level, minutes_per_day, days_per_week)
             values (?, ?, ?, ?::date, ?, ?, ?)
             on conflict (user_id) do update set
               display_name = excluded.display_name, goal = excluded.goal, exam_date = excluded.exam_date,
               target_level = excluded.target_level, minutes_per_day = excluded.minutes_per_day,
               days_per_week = excluded.days_per_week, updated_at = now()
             returning '.self::COLUMNS,
            [$userId, $p->displayName, $p->goal, $p->examDate, $p->targetLevel, $p->minutesPerDay, $p->daysPerWeek]);

        return $this->map($row) ?? throw new \RuntimeException('profiles: el guardado no devolvió fila');
    }

    private function map(?object $row): ?SavedProfile
    {
        if ($row === null) {
            return null;
        }

        return new SavedProfile(
            StudentProfile::fromStored((string) $row->display_name, (string) $row->goal, $row->exam_date,
                (string) $row->target_level, (int) $row->minutes_per_day, (int) $row->days_per_week),
            IsoInstant::fromPg((string) $row->updated_at),
        );
    }
}
