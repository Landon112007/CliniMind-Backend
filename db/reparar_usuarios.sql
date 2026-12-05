-- ============================================================================
-- CliniMind — Reparación de usuarios y hashes de contraseña
-- Base de datos: historias_clinicas_pg
-- ============================================================================
-- Uso: cuando la base fue restaurada de un backup y el login responde
--      "Usuario o contraseña incorrectos." aunque la contraseña sea correcta.
--
-- Causas que corrige:
--   1. El CHECK de roles solo permite 3 roles (falta DOCTOR y ADMINISTRACION).
--   2. Los usuarios tienen un hash bcrypt de relleno o texto plano, que el
--      backend no puede verificar (solo acepta scrypt$<salt>$<hash> o bcrypt real).
--
-- Es idempotente: se puede ejecutar varias veces. No borra filas ni toca
-- pacientes, historias, documentos ni auditoría.
--
--   psql -h localhost -p 5432 -U postgres -d historias_clinicas_pg \
--        -v ON_ERROR_STOP=1 -f db/reparar_usuarios.sql
--
-- Contraseña resultante para los 7 usuarios de demostración: 123456
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Permitir los 5 roles que usa la aplicación
-- ----------------------------------------------------------------------------
ALTER TABLE roles DROP CONSTRAINT IF EXISTS chk_roles_nombre;
ALTER TABLE roles
    ADD CONSTRAINT chk_roles_nombre CHECK (nombre IN (
        'ADMINISTRADOR',
        'MEDICO',
        'ENFERMERO',
        'DOCTOR',
        'ADMINISTRACION'
    ));

INSERT INTO roles (nombre, descripcion) VALUES
    ('ADMINISTRADOR',  'Acceso total al sistema: usuarios, auditoría y portal institucional.'),
    ('MEDICO',         'Médico colegiado: historias clínicas, diagnósticos CIE-10 y evoluciones.'),
    ('ENFERMERO',      'Enfermería colegiada: triaje, consulta de historias y carga de documentos.'),
    ('DOCTOR',         'Médico con acceso a Inicio, Pacientes e Historia clínica.'),
    ('ADMINISTRACION', 'Administrador con acceso completo al sistema.')
ON CONFLICT (nombre) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. Reparar los hashes de los usuarios que ya existen
-- ----------------------------------------------------------------------------
UPDATE usuarios u
SET password_hash = v.hash,
    id_rol        = r.id_rol,
    activo        = TRUE
FROM (VALUES
    ('admin.hma', 'ADMINISTRADOR',  'scrypt$fed06511b5e8e5207f5786dd90264ffa$67af08d2643fd7743ac95758a2ad7c47cd4e28783bc8e94704c32853de04be6c19c949dc764463984610baa6daee5ecff166ff33fb06d59e31c4177f54818450'),
    ('cmendoza',  'MEDICO',         'scrypt$de3ac4f89eea48e9245e09b890e9c365$d73efec371d0274c31f0ccd9a1265451902acc915b452cc11315e6132b1142989b261510eb85ef8e7522439947dceb76b856b05bf8137063e9e6e6df16ab155e'),
    ('mvargas',   'MEDICO',         'scrypt$09ec6fdbcae57806c9fc0d8cec7d0909$b568a3266519cba975cf272e0c15c4c6263d43c90394f8755950a132216b84319ec7524bc628c9f8d7d3cde020ee39745d7821e29dd95e3cb51422eed46efa0c'),
    ('jrojas',    'MEDICO',         'scrypt$617eed2df80373c7eceb0633621125b3$3115272e5b8cb52b92d601b682706aa3e7c2d4d72bc444fd0689522ee31695bd6fa64cffb0f338a2cf08e6b5d1d3b87e7b4c4b7eefd94bc562b43b48a38b4309'),
    ('rflores',   'ENFERMERO',      'scrypt$a15643bb4ec56b9d1bbe2e644a6d1977$b577ff57de3fe8a2108c002ee22ebee7fe6c3791da0035c9bc91fbaf21f442bc63768927767ae34c204d2db5091d8d25d03bf1c7b0c21bdcb7b02919b8366a5c'),
    ('doctor1',   'DOCTOR',         'scrypt$df55f1607d21152143010c1dd748fff7$4085ea6d690d1fe354ed85ea8a0c4268f00c1fbbdabf2a7e135a0f7ca06369a33d2ed10cc5602eca02d8c510942aed6a9052d71c05af91ed184bf4f51d1ddbf4'),
    ('admin1',    'ADMINISTRACION', 'scrypt$4830bef48654bee67dd2d33f6e630624$d02305ccf5ae27b495a0b6d5d0b93b30bfaee0eb9e86c7cf1e8a9be3fb7d8062b6d46e663f2b0f2cfce3816890ba61dad0d13a985e2b339d86e1e9eedb8b743a')
) AS v(username, rol, hash)
JOIN roles r ON r.nombre = v.rol
WHERE u.username = v.username;

-- ----------------------------------------------------------------------------
-- 3. Crear los que no existan
-- ----------------------------------------------------------------------------
INSERT INTO usuarios (id_rol, id_especialidad, dni, nombres, apellidos, colegiatura, username, password_hash, activo)
SELECT r.id_rol, v.id_especialidad, v.dni, v.nombres, v.apellidos, v.colegiatura, v.username, v.hash, TRUE
FROM (VALUES
    ('admin.hma', 'ADMINISTRADOR',  NULL::INT, '40112233', 'Ana Lucía',   'Quispe Paredes',   NULL::VARCHAR, 'scrypt$fed06511b5e8e5207f5786dd90264ffa$67af08d2643fd7743ac95758a2ad7c47cd4e28783bc8e94704c32853de04be6c19c949dc764463984610baa6daee5ecff166ff33fb06d59e31c4177f54818450'),
    ('cmendoza',  'MEDICO',         1,          '41223344', 'Carlos',      'Mendoza Huamán',   'CMP 054321',  'scrypt$de3ac4f89eea48e9245e09b890e9c365$d73efec371d0274c31f0ccd9a1265451902acc915b452cc11315e6132b1142989b261510eb85ef8e7522439947dceb76b856b05bf8137063e9e6e6df16ab155e'),
    ('mvargas',   'MEDICO',         4,          '42334455', 'María Elena', 'Vargas Salazar',   'CMP 061890',  'scrypt$09ec6fdbcae57806c9fc0d8cec7d0909$b568a3266519cba975cf272e0c15c4c6263d43c90394f8755950a132216b84319ec7524bc628c9f8d7d3cde020ee39745d7821e29dd95e3cb51422eed46efa0c'),
    ('jrojas',    'MEDICO',         3,          '43445566', 'Jorge Luis',  'Rojas Ccahuana',   'CMP 058712',  'scrypt$617eed2df80373c7eceb0633621125b3$3115272e5b8cb52b92d601b682706aa3e7c2d4d72bc444fd0689522ee31695bd6fa64cffb0f338a2cf08e6b5d1d3b87e7b4c4b7eefd94bc562b43b48a38b4309'),
    ('rflores',   'ENFERMERO',      1,          '44556677', 'Rosa Milagros','Flores Chávez',   'CEP 089432',  'scrypt$a15643bb4ec56b9d1bbe2e644a6d1977$b577ff57de3fe8a2108c002ee22ebee7fe6c3791da0035c9bc91fbaf21f442bc63768927767ae34c204d2db5091d8d25d03bf1c7b0c21bdcb7b02919b8366a5c'),
    ('doctor1',   'DOCTOR',         NULL,       '12345678', 'Carlos',      'Pérez',            'CMP-12345',   'scrypt$df55f1607d21152143010c1dd748fff7$4085ea6d690d1fe354ed85ea8a0c4268f00c1fbbdabf2a7e135a0f7ca06369a33d2ed10cc5602eca02d8c510942aed6a9052d71c05af91ed184bf4f51d1ddbf4'),
    ('admin1',    'ADMINISTRACION', NULL,       '87654321', 'María',       'López',            NULL,          'scrypt$4830bef48654bee67dd2d33f6e630624$d02305ccf5ae27b495a0b6d5d0b93b30bfaee0eb9e86c7cf1e8a9be3fb7d8062b6d46e663f2b0f2cfce3816890ba61dad0d13a985e2b339d86e1e9eedb8b743a')
) AS v(username, rol, id_especialidad, dni, nombres, apellidos, colegiatura, hash)
JOIN roles r ON r.nombre = v.rol
WHERE NOT EXISTS (SELECT 1 FROM usuarios u WHERE u.username = v.username)
ON CONFLICT DO NOTHING;

COMMIT;

-- ----------------------------------------------------------------------------
-- 4. Verificación: deben salir 7 usuarios con hash scrypt
-- ----------------------------------------------------------------------------
SELECT u.id_usuario,
       u.username,
       r.nombre AS rol,
       u.activo,
       LEFT(u.password_hash, 7) AS inicio_hash
FROM usuarios u
JOIN roles r ON r.id_rol = u.id_rol
WHERE u.username IN ('doctor1', 'admin1', 'admin.hma', 'cmendoza', 'mvargas', 'jrojas', 'rflores')
ORDER BY u.id_usuario;
