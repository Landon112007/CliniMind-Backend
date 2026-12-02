-- ============================================================================
-- CliniMind — Datos iniciales (roles, usuarios y datos de demostración)
-- Base de datos: historias_clinicas_pg
-- ============================================================================
-- Requiere haber ejecutado antes db/schema.sql.
-- Es idempotente: usa ON CONFLICT DO NOTHING.
--
--   psql -h localhost -p 5432 -U postgres -d historias_clinicas_pg \
--        -v ON_ERROR_STOP=1 -f db/seed.sql
--
-- CREDENCIALES DE DEMOSTRACIÓN (solo desarrollo):
--   doctor1 / 123456   -> rol DOCTOR
--   admin1  / 123456   -> rol ADMINISTRACION
--   admin.hma, cmendoza, mvargas, jrojas, rflores / 123456
--
-- Los password_hash están generados con scrypt (formato scrypt$<salt>$<hash>),
-- el mismo algoritmo que usa src/lib/password.ts. No son texto plano.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Roles del sistema
-- ----------------------------------------------------------------------------
INSERT INTO roles (nombre, descripcion) VALUES
    ('ADMINISTRADOR',  'Acceso total al sistema: usuarios, auditoría y portal institucional.'),
    ('MEDICO',         'Médico colegiado: historias clínicas, diagnósticos CIE-10 y evoluciones.'),
    ('ENFERMERO',      'Enfermería colegiada: triaje, consulta de historias y carga de documentos.'),
    ('DOCTOR',         'Médico con acceso a Inicio, Pacientes e Historia clínica.'),
    ('ADMINISTRACION', 'Administrador con acceso completo al sistema.')
ON CONFLICT (nombre) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. Especialidades del hospital
-- ----------------------------------------------------------------------------
INSERT INTO especialidades (id_especialidad, codigo, nombre, descripcion, activo) VALUES
    (1, '01', 'Medicina',            'Medicina Interna y especialidades clínicas para atención integral de adultos.', TRUE),
    (2, '02', 'Cirugía',             'Cirugía General, traumatología y procedimientos quirúrgicos.', TRUE),
    (3, '03', 'Gineco-obstetricia',  'Salud materna, control prenatal, obstetricia y ginecología.', TRUE),
    (4, '04', 'Pediatría',           'Atención médica para recién nacidos, niños y adolescentes.', TRUE),
    (5, '05', 'Oncología',           'Prevención, diagnóstico precoz, tratamiento y seguimiento oncológico.', TRUE),
    (6, '06', 'Apoyo al diagnóstico','Laboratorio clínico, anatomía patológica y diagnóstico por imágenes.', TRUE)
ON CONFLICT (codigo) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. Usuarios (contraseña de demostración: 123456)
-- ----------------------------------------------------------------------------
INSERT INTO usuarios (id_usuario, id_rol, id_especialidad, dni, nombres, apellidos, colegiatura, username, password_hash, activo) VALUES
    (1, (SELECT id_rol FROM roles WHERE nombre = 'ADMINISTRADOR'), NULL, '40112233', 'Ana Lucía', 'Quispe Paredes', NULL, 'admin.hma', 'scrypt$fed06511b5e8e5207f5786dd90264ffa$67af08d2643fd7743ac95758a2ad7c47cd4e28783bc8e94704c32853de04be6c19c949dc764463984610baa6daee5ecff166ff33fb06d59e31c4177f54818450', TRUE),
    (2, (SELECT id_rol FROM roles WHERE nombre = 'MEDICO'), 1, '41223344', 'Carlos', 'Mendoza Huamán', 'CMP 054321', 'cmendoza', 'scrypt$de3ac4f89eea48e9245e09b890e9c365$d73efec371d0274c31f0ccd9a1265451902acc915b452cc11315e6132b1142989b261510eb85ef8e7522439947dceb76b856b05bf8137063e9e6e6df16ab155e', TRUE),
    (3, (SELECT id_rol FROM roles WHERE nombre = 'MEDICO'), 4, '42334455', 'María Elena', 'Vargas Salazar', 'CMP 061890', 'mvargas', 'scrypt$09ec6fdbcae57806c9fc0d8cec7d0909$b568a3266519cba975cf272e0c15c4c6263d43c90394f8755950a132216b84319ec7524bc628c9f8d7d3cde020ee39745d7821e29dd95e3cb51422eed46efa0c', TRUE),
    (4, (SELECT id_rol FROM roles WHERE nombre = 'MEDICO'), 3, '43445566', 'Jorge Luis', 'Rojas Ccahuana', 'CMP 058712', 'jrojas', 'scrypt$617eed2df80373c7eceb0633621125b3$3115272e5b8cb52b92d601b682706aa3e7c2d4d72bc444fd0689522ee31695bd6fa64cffb0f338a2cf08e6b5d1d3b87e7b4c4b7eefd94bc562b43b48a38b4309', TRUE),
    (5, (SELECT id_rol FROM roles WHERE nombre = 'ENFERMERO'), 1, '44556677', 'Rosa Milagros', 'Flores Chávez', 'CEP 089432', 'rflores', 'scrypt$a15643bb4ec56b9d1bbe2e644a6d1977$b577ff57de3fe8a2108c002ee22ebee7fe6c3791da0035c9bc91fbaf21f442bc63768927767ae34c204d2db5091d8d25d03bf1c7b0c21bdcb7b02919b8366a5c', TRUE),
    (6, (SELECT id_rol FROM roles WHERE nombre = 'DOCTOR'), NULL, '12345678', 'Carlos', 'Pérez', 'CMP-12345', 'doctor1', 'scrypt$df55f1607d21152143010c1dd748fff7$4085ea6d690d1fe354ed85ea8a0c4268f00c1fbbdabf2a7e135a0f7ca06369a33d2ed10cc5602eca02d8c510942aed6a9052d71c05af91ed184bf4f51d1ddbf4', TRUE),
    (7, (SELECT id_rol FROM roles WHERE nombre = 'ADMINISTRACION'), NULL, '87654321', 'María', 'López', NULL, 'admin1', 'scrypt$4830bef48654bee67dd2d33f6e630624$d02305ccf5ae27b495a0b6d5d0b93b30bfaee0eb9e86c7cf1e8a9be3fb7d8062b6d46e663f2b0f2cfce3816890ba61dad0d13a985e2b339d86e1e9eedb8b743a', TRUE)
ON CONFLICT (username) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 4. Pacientes de demostración
--    (id_paciente y numero_hc se vinculan con MongoDB)
-- ----------------------------------------------------------------------------
INSERT INTO pacientes (id_paciente, numero_hc, dni, nombres, apellidos, fecha_nacimiento, sexo, grupo_sanguineo, factor_rh, telefono, direccion) VALUES
    (1, 'HC-2026-000001', '74859612', 'Juan Alberto', 'Pérez Mamani', '1984-05-18', 'M', 'O', '+', '987654321', 'Av. Los Héroes 450, San Juan de Miraflores, Lima'),
    (2, 'HC-2026-000002', '91234567', 'Mateo Sebastián', 'Cárdenas Soto', '2021-03-10', 'M', 'A', '+', '965432187', 'Jr. Miguel Iglesias 218, San Juan de Miraflores, Lima'),
    (3, 'HC-2026-000003', '78901234', 'Camila Sofía', 'Huertas Vilca', '2011-08-22', 'F', 'O', '+', '954321876', 'Av. Pachacútec 1120, Villa María del Triunfo, Lima'),
    (4, 'HC-2026-000004', '08451290', 'Carmen Rosa', 'Torres Condori', '1952-11-04', 'F', 'B', '+', '943210987', 'Calle Santa Rosa 315, Pamplona Baja, San Juan de Miraflores, Lima'),
    (5, 'HC-2026-000005', '46782319', 'Lucía Beatriz', 'Gamarra León', '1993-02-14', 'F', 'AB', '-', '932109876', 'Av. Billinghurst 890, San Juan de Miraflores, Lima')
ON CONFLICT (numero_hc) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 5. Documentos escaneados de demostración
-- ----------------------------------------------------------------------------
INSERT INTO documentos_escaneados (id_documento, id_paciente, id_usuario_subida, titulo, tipo_documento, ruta_archivo, formato, fecha_documento_original, resumen_manual) VALUES
    (1, 1, 5, 'Historia Clínica Física Antigua (2018-2020)', 'HC_FISICA_ANTIGUA', '/uploads/hc/HC-2026-000001/hc_antigua_2018_2020.pdf', 'PDF', '2020-06-14', 'Hospitalización por neumonía adquirida en la comunidad (2018) y apendicectomía laparoscópica sin complicaciones (2020).'),
    (2, 1, 2, 'Perfil Bioquímico y Hemoglobina Glicosilada HbA1c', 'LABORATORIO', '/uploads/hc/HC-2026-000001/lab_hba1c_20261110.pdf', 'PDF', '2026-11-10', 'Glucosa en ayunas: 118 mg/dL, Hemoglobina glicosilada HbA1c: 6.7%, Creatinina sérica: 0.9 mg/dL.'),
    (3, 4, 5, 'Radiografía de Tórax PA y Electrocardiograma', 'IMAGENES', '/uploads/hc/HC-2026-000004/rx_torax_ekg_20261028.jpg', 'JPG', '2026-10-28', 'Cardiomegalia grado I compensada, campos pulmonares libres de focos de consolidación aguda.'),
    (4, 5, 4, 'Ecografía Obstétrica Doppler del Tercer Trimestre', 'IMAGENES', '/uploads/hc/HC-2026-000005/eco_obstetrica_20261105.png', 'PNG', '2026-11-05', 'Gestación única activa de 34 semanas, presentación cefálica, líquido amniótico en rango normal.')
ON CONFLICT (id_documento) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 6. Auditoría de accesos de demostración (RF12)
-- ----------------------------------------------------------------------------
INSERT INTO auditoria_accesos (id_auditoria, id_usuario, id_paciente, accion, detalle, ip_origen, fecha_hora) VALUES
    (1, 2, NULL, 'LOGIN', 'Inicio de sesión exitoso en el sistema de historias clínicas.', '192.168.10.21', '2026-11-15 08:55:00'),
    (2, 2, 1, 'CREAR_HC', 'Apertura de historia clínica digital HC-2026-000001.', '192.168.10.21', '2026-11-15 09:00:00'),
    (3, 2, 1, 'AGREGAR_ATENCION', 'Registro de atención AT-20261115-01 en consulta externa de Medicina.', '192.168.10.21', '2026-11-15 09:30:00'),
    (4, 5, 1, 'SUBIR_DOC', 'Carga de documento escaneado: Historia Clínica Física Antigua (2018-2020).', '192.168.10.34', '2026-11-15 09:45:00'),
    (5, 2, 1, 'CONSULTA_CHATBOT', 'Consulta al asistente IA sobre alergias a fármacos antes de prescripción.', '192.168.10.21', '2026-11-15 09:48:00'),
    (6, 3, 2, 'VER_HC', 'Visualización integral del expediente pediátrico HC-2026-000002.', '192.168.10.25', '2026-11-15 10:15:00'),
    (7, 4, 5, 'EXPORTAR_PDF', 'Exportación a PDF estandarizado para referencia obstétrica.', '192.168.10.28', '2026-11-15 11:05:00')
ON CONFLICT (id_auditoria) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 7. Noticias y anuncios del portal institucional
-- ----------------------------------------------------------------------------
INSERT INTO noticias (id_noticia, id_usuario_autor, categoria, titulo, resumen, contenido, imagen_url, fecha_publicacion, activo) VALUES
    (1, 1, 'NOTICIA', 'Hospital María Auxiliadora implementa sistema digital de historias clínicas con apoyo de IA', 'La nueva plataforma agiliza la búsqueda de expedientes médicos y fortalece el cumplimiento de la NTS N.° 022-MINSA.', 'El Hospital María Auxiliadora de San Juan de Miraflores puso en marcha la plataforma de digitalización de historias clínicas para sus departamentos asistenciales. El sistema permite consultar evoluciones cronológicas, documentos físicos escaneados y un resumen clínico automático que resalta alergias y antecedentes críticos en menos de cinco segundos.', '/assets/img/noticias/digitalizacion-hc-hma.jpg', '2026-11-10', TRUE),
    (2, 1, 'ANUNCIO', 'Campaña gratuita de despistaje y control de Diabetes Mellitus e Hipertensión Arterial', 'Jornada preventiva dirigida a pacientes adultos y adultos mayores de Lima Sur en el patio central del hospital.', 'Se invita a los vecinos de San Juan de Miraflores, Villa María del Triunfo y Villa El Salvador a participar este sábado de 08:00 a 13:00 horas en la campaña gratuita de control de glucosa capilar, presión arterial y consejería nutricional a cargo del Departamento de Medicina.', '/assets/img/noticias/campana-diabetes-hma.jpg', '2026-11-12', TRUE),
    (3, 1, 'NOTICIA', 'Ampliación de turnos en Consultorios Externos de Pediatría y Gineco-obstetricia', 'Se habilitan nuevos horarios vespertinos para control CRED infantil y control prenatal integral.', 'Con el objetivo de reducir tiempos de espera y fortalecer la atención materno-infantil en Lima Sur, el Hospital María Auxiliadora amplía su oferta ambulatoria de lunes a viernes en turno tarde (14:00 a 18:00 horas) en las especialidades de Pediatría y Gineco-obstetricia.', '/assets/img/noticias/consultorios-materno-infantil.jpg', '2026-11-14', TRUE),
    (4, 1, 'ANUNCIO', 'Actualización obligatoria de códigos CIE-10 y colegiatura en registros clínicos', 'Recordatorio al personal médico y de enfermería sobre los lineamientos de la NTS N.° 022-MINSA/DGSP-V.02.', 'La Dirección Ejecutiva recuerda a todos los profesionales de salud que toda atención registrada en consultorio externo, emergencia u hospitalización debe consignar el diagnóstico codificado con CIE-10 sin siglas, así como los nombres completos y número de colegiatura del profesional responsable.', '/assets/img/noticias/normativa-minsa-cie10.jpg', '2026-11-15', TRUE)
ON CONFLICT (id_noticia) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 8. Sincronizar secuencias tras insertar IDs explícitos
-- ----------------------------------------------------------------------------
SELECT setval(pg_get_serial_sequence('roles', 'id_rol'), COALESCE((SELECT MAX(id_rol) FROM roles), 1), TRUE);
SELECT setval(pg_get_serial_sequence('especialidades', 'id_especialidad'), COALESCE((SELECT MAX(id_especialidad) FROM especialidades), 1), TRUE);
SELECT setval(pg_get_serial_sequence('usuarios', 'id_usuario'), COALESCE((SELECT MAX(id_usuario) FROM usuarios), 1), TRUE);
SELECT setval(pg_get_serial_sequence('pacientes', 'id_paciente'), COALESCE((SELECT MAX(id_paciente) FROM pacientes), 1), TRUE);
SELECT setval(pg_get_serial_sequence('documentos_escaneados', 'id_documento'), COALESCE((SELECT MAX(id_documento) FROM documentos_escaneados), 1), TRUE);
SELECT setval(pg_get_serial_sequence('auditoria_accesos', 'id_auditoria'), COALESCE((SELECT MAX(id_auditoria) FROM auditoria_accesos), 1), TRUE);
SELECT setval(pg_get_serial_sequence('noticias', 'id_noticia'), COALESCE((SELECT MAX(id_noticia) FROM noticias), 1), TRUE);

COMMIT;
