export type CampoSimple =
  | { clave: string; etiqueta: string; tipo: "texto" | "textarea"; maxLongitud: number; requerido?: boolean }
  | { clave: string; etiqueta: string; tipo: "numero"; decimales: number; minimo: number; maximo: number; requerido?: boolean }
  | { clave: string; etiqueta: string; tipo: "date" | "time" | "datetime-local" | "booleano"; requerido?: boolean };

export type CampoHistoria = CampoSimple | {
  clave: string;
  etiqueta: string;
  tipo: "repetible";
  etiquetaAgregar: string;
  campos: CampoSimple[];
};

export interface SeccionHistoria {
  titulo: string;
  campos: CampoHistoria[];
}

export interface FormatoHistoria {
  id: string;
  categoria: string;
  nombre: string;
  version: number;
  secciones: SeccionHistoria[];
}

const texto = (clave: string, etiqueta: string, maxLongitud: number): CampoSimple =>
  ({ clave, etiqueta, tipo: "texto", maxLongitud });
const parrafo = (clave: string, etiqueta: string): CampoSimple =>
  ({ clave, etiqueta, tipo: "textarea", maxLongitud: 10000 });
const fecha = (clave: string, etiqueta: string): CampoSimple => ({ clave, etiqueta, tipo: "date" });
const entero = (clave: string, etiqueta: string): CampoSimple =>
  ({ clave, etiqueta, tipo: "numero", decimales: 0, minimo: 0, maximo: 32767 });
const decimal = (clave: string, etiqueta: string, digitos: number, decimales: number): CampoSimple =>
  ({ clave, etiqueta, tipo: "numero", decimales, minimo: 0, maximo: (10 ** digitos - 1) / 10 ** decimales });

const identificacion: SeccionHistoria = {
  titulo: "Datos de la atención",
  campos: [
    { ...fecha("fecha_atencion", "Fecha de atención"), requerido: true },
    { clave: "hora_atencion", etiqueta: "Hora de atención", tipo: "time", requerido: true },
  ],
};

const motivo = parrafo("motivo_consulta", "Motivo de consulta");
const alergias = parrafo("alergias", "Alergias");
const presion = texto("presion_arterial", "Presión arterial", 12);
const peso = decimal("peso_kg", "Peso (kg)", 5, 2);
const talla = decimal("talla_cm", "Talla (cm)", 5, 2);
const cie10 = texto("diagnostico_cie10", "Diagnóstico CIE-10", 10);
const ultimaRegla = fecha("fecha_ultima_regla", "Fecha de última menstruación");
const examenFisico = parrafo("examen_fisico", "Examen físico");
const antecedentesFamiliares = parrafo("antecedentes_familiares", "Antecedentes familiares");
const examenesSolicitados = parrafo("examenes_solicitados", "Exámenes solicitados");
const examenesComplementarios = parrafo("examenes_complementarios", "Exámenes complementarios");
const seguimiento = parrafo("plan_seguimiento", "Plan y seguimiento");
const indicaciones = parrafo("plan_indicaciones", "Plan e indicaciones");

function seccion(titulo: string, ...campos: CampoHistoria[]): SeccionHistoria {
  return { titulo, campos };
}

function formato(id: string, categoria: string, nombre: string, ...secciones: SeccionHistoria[]): FormatoHistoria {
  return { id, categoria, nombre, version: 2, secciones: [identificacion, ...secciones] };
}

export const formatosHistoria: FormatoHistoria[] = [
  formato(
    "medicina-general", "Medicina General", "Historia clínica general",
    seccion("Anamnesis", motivo, parrafo("enfermedad_actual", "Enfermedad actual"), parrafo("antecedentes", "Antecedentes personales y familiares"), alergias),
    seccion("Signos vitales y examen físico", presion, decimal("temperatura_c", "Temperatura (°C)", 4, 1), peso, talla, examenFisico),
    seccion("Diagnóstico y plan", cie10, indicaciones),
  ),
  formato(
    "pediatria", "Pediatría", "Historia clínica pediátrica",
    seccion("Cuidador y antecedentes",
      texto("nombre_cuidador", "Nombre del cuidador o acompañante", 150),
      fecha("fecha_nacimiento", "Fecha de nacimiento"),
      parrafo("antecedentes_perinatales", "Antecedentes perinatales"),
      antecedentesFamiliares,
    ),
    seccion("Vacunación y desarrollo", {
      clave: "vacunas", etiqueta: "Vacunas", tipo: "repetible", etiquetaAgregar: "Agregar vacuna",
      campos: [
        { ...texto("vacuna", "Vacuna", 150), requerido: true },
        fecha("fecha", "Fecha de vacunación"),
      ],
    }, peso, talla, parrafo("desarrollo", "Evaluación del desarrollo")),
    seccion("Consulta y examen", motivo, examenFisico),
    seccion("Diagnóstico e indicaciones", cie10, parrafo("indicaciones", "Tratamiento y seguimiento")),
  ),
  formato(
    "ginecologia", "Ginecología", "Historia clínica ginecológica",
    seccion("Consulta y antecedentes ginecológicos",
      motivo, parrafo("antecedentes_ginecologicos", "Antecedentes ginecológicos"), ultimaRegla,
      texto("ciclo_menstrual", "Características del ciclo menstrual", 80),
      entero("gestas_previas", "Gestaciones previas"), entero("partos_previos", "Partos previos"),
      texto("metodo_anticonceptivo", "Método anticonceptivo", 100),
    ),
    seccion("Síntomas y exploración", parrafo("sintomas_actuales", "Síntomas actuales"), parrafo("examen_ginecologico", "Examen ginecológico"), examenesSolicitados),
    seccion("Diagnóstico y plan", cie10, seguimiento),
  ),
  formato(
    "obstetricia", "Obstetricia", "Historia clínica obstétrica",
    seccion("Gestación y antecedentes obstétricos",
      ultimaRegla, fecha("fecha_probable_parto", "Fecha probable de parto"),
      decimal("edad_gestacional_sem", "Edad gestacional (semanas)", 4, 1),
      entero("numero_gestaciones", "Número de gestaciones"), entero("numero_partos", "Número de partos previos"),
      parrafo("antecedentes_obstetricos", "Antecedentes obstétricos"),
    ),
    seccion("Evaluación materna y fetal",
      presion, peso, decimal("altura_uterina_cm", "Altura uterina (cm)", 4, 1),
      entero("frecuencia_cardiaca_fetal", "Frecuencia cardíaca fetal (lpm)"), parrafo("signos_alarma", "Signos de alarma"),
    ),
    seccion("Control", parrafo("plan_control", "Plan de control y observaciones")),
  ),
  formato(
    "cardiologia", "Cardiología", "Historia clínica cardiológica",
    seccion("Consulta y antecedentes", motivo, parrafo("antecedentes_cardiovasculares", "Antecedentes cardiovasculares"), antecedentesFamiliares),
    seccion("Signos vitales y evaluación cardiovascular",
      presion, entero("frecuencia_cardiaca", "Frecuencia cardíaca (lpm)"),
      { clave: "saturacion_oxigeno", etiqueta: "Saturación de oxígeno (%)", tipo: "numero", decimales: 2, minimo: 0, maximo: 100 },
      parrafo("sintomas", "Síntomas"), parrafo("auscultacion", "Auscultación"),
    ),
    seccion("Exámenes, diagnóstico y plan", parrafo("electrocardiograma", "Electrocardiograma"), parrafo("otros_examenes", "Otros exámenes"), cie10, seguimiento),
  ),
  formato(
    "traumatologia", "Traumatología", "Historia clínica traumatológica",
    seccion("Consulta y datos de la lesión",
      motivo, parrafo("mecanismo_lesion", "Mecanismo de la lesión"), texto("region_afectada", "Región afectada", 120),
      fecha("fecha_lesion", "Fecha de la lesión"),
      { clave: "dolor_escala", etiqueta: "Dolor (0 a 10)", tipo: "numero", decimales: 0, minimo: 0, maximo: 10 },
    ),
    seccion("Exploración e imágenes", examenFisico, parrafo("estado_neurovascular", "Estado neurovascular"),
      parrafo("imagenes_solicitadas", "Imágenes solicitadas"), parrafo("resultado_imagenes", "Resultado de las imágenes"),
    ),
    seccion("Diagnóstico, procedimiento y control", cie10, parrafo("procedimiento_realizado", "Procedimiento realizado"), parrafo("plan_control", "Plan de control")),
  ),
  formato(
    "neurologia", "Neurología", "Historia clínica neurológica",
    seccion("Consulta y antecedentes", motivo,
      { clave: "inicio_sintomas", etiqueta: "Fecha y hora de inicio de los síntomas", tipo: "datetime-local" },
      parrafo("antecedentes_neurologicos", "Antecedentes neurológicos"),
    ),
    seccion("Examen neurológico", texto("estado_conciencia", "Estado de conciencia", 100), texto("orientacion", "Orientación", 100),
      parrafo("fuerza_muscular", "Fuerza muscular"), parrafo("sensibilidad", "Sensibilidad"),
      parrafo("reflejos", "Reflejos"), parrafo("marcha_coordinacion", "Marcha y coordinación"),
    ),
    seccion("Exámenes, diagnóstico y plan", examenesComplementarios, cie10, seguimiento),
  ),
  formato(
    "dermatologia", "Dermatología", "Historia clínica dermatológica",
    seccion("Consulta y antecedentes", motivo, parrafo("inicio_evolucion", "Inicio y evolución"),
      parrafo("sintomas_asociados", "Síntomas asociados"), parrafo("antecedentes_alergicos", "Antecedentes alérgicos"),
    ),
    seccion("Lesión y examen de piel", texto("ubicacion_lesion", "Ubicación de la lesión", 150),
      texto("tipo_lesion", "Tipo de lesión", 120), decimal("tamano_lesion_mm", "Tamaño de la lesión (mm)", 7, 2),
      texto("color_lesion", "Color de la lesión", 80), parrafo("examen_piel", "Examen de la piel"),
    ),
    seccion("Exámenes, diagnóstico y plan", examenesSolicitados, cie10, seguimiento),
  ),
  formato(
    "oftalmologia", "Oftalmología", "Historia clínica oftalmológica",
    seccion("Consulta y antecedentes", motivo, parrafo("antecedentes_oculares", "Antecedentes oculares"),
      { clave: "uso_lentes", etiqueta: "Uso habitual de lentes", tipo: "booleano" },
    ),
    seccion("Evaluación ocular",
      texto("agudeza_visual_od", "Agudeza visual · ojo derecho", 30), texto("agudeza_visual_oi", "Agudeza visual · ojo izquierdo", 30),
      decimal("presion_intraocular_od", "Presión intraocular · ojo derecho", 5, 2),
      decimal("presion_intraocular_oi", "Presión intraocular · ojo izquierdo", 5, 2),
      parrafo("examen_externo", "Examen externo"), parrafo("fondo_ojo", "Fondo de ojo"),
    ),
    seccion("Exámenes, diagnóstico e indicaciones", examenesComplementarios, cie10, indicaciones),
  ),
  formato(
    "odontologia", "Odontología", "Historia clínica odontológica",
    seccion("Consulta y antecedentes", motivo, parrafo("antecedentes_odontologicos", "Antecedentes odontológicos"), alergias),
    seccion("Odontograma y examen oral", {
      clave: "odontograma", etiqueta: "Odontograma", tipo: "repetible", etiquetaAgregar: "Agregar pieza dental",
      campos: [
        { ...texto("pieza_dental", "Pieza dental", 20), requerido: true },
        texto("hallazgo", "Hallazgo", 150),
        texto("estado", "Estado", 80),
      ],
    }, texto("higiene_oral", "Higiene oral", 100), texto("indice_caries", "Índice de caries", 80),
    texto("indice_placa", "Índice de placa", 80), parrafo("examen_oral", "Examen oral")),
    seccion("Diagnóstico, procedimiento y control", cie10, parrafo("procedimiento", "Procedimiento"),
      texto("pieza_dental", "Pieza dental del procedimiento", 20), parrafo("plan_control", "Plan de control"),
    ),
  ),
];
