/** Estructura externa propia del sistema académico SIA (encapsulada en el adaptador, EAC-05). */
export interface RegistroExternoSIA {
  readonly numeroIdentificacion: string;
  readonly nombreCompleto: string;
  readonly esEstudianteActivo: boolean;
  readonly esEgresadoRegistrado: boolean;
  readonly programaAcademico?: string;
}

/** Datos semilla reproducibles para demostración de vínculos con la Universidad de Caldas (RT-08). */
export const DATOS_SEMILLA_SIA: readonly RegistroExternoSIA[] = [
  {
    numeroIdentificacion: '1053789012',
    nombreCompleto: 'Laura Gómez',
    esEstudianteActivo: true,
    esEgresadoRegistrado: false,
    programaAcademico: 'Ingeniería de Sistemas',
  },
  {
    numeroIdentificacion: '1053654321',
    nombreCompleto: 'Andrés Salgado',
    esEstudianteActivo: false,
    esEgresadoRegistrado: true,
    programaAcademico: 'Música',
  },
  {
    numeroIdentificacion: '1053999888',
    nombreCompleto: 'Valentina Ríos',
    esEstudianteActivo: true,
    esEgresadoRegistrado: true,
    programaAcademico: 'Artes Escénicas / Posgrado',
  },
  {
    numeroIdentificacion: '1053111222',
    nombreCompleto: 'Mateo Londoño',
    esEstudianteActivo: true,
    esEgresadoRegistrado: false,
    programaAcademico: 'Diseño Visual',
  },
  {
    numeroIdentificacion: '1053333444',
    nombreCompleto: 'Camila Osorio',
    esEstudianteActivo: false,
    esEgresadoRegistrado: true,
    programaAcademico: 'Licenciatura en Artes',
  },
  {
    numeroIdentificacion: '1053555666',
    nombreCompleto: 'Julián Restrepo',
    esEstudianteActivo: true,
    esEgresadoRegistrado: true,
    programaAcademico: 'Maestría en Cultura',
  },
];
